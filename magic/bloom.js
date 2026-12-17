// Optional WebGL2 final pass. The HUD is live DOM above this, so it remains perfectly sharp.
(function () {
  'use strict';
  const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=p;
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
  const header = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D image;`;
  const down =
    header +
    `
uniform vec2 stepUV;
uniform float cutoff;
void main(){
 vec2 r=stepUV;
 vec3 c=texture(image,uv-r).rgb+texture(image,uv+r).rgb+
        texture(image,uv+vec2(r.x,-r.y)).rgb+texture(image,uv+vec2(-r.x,r.y)).rgb;
 c*=.25;
 float peak=max(c.x,max(c.y,c.z));
 c*=mix(1.,smoothstep(.64,.98,peak),cutoff);
 color=vec4(c,1.);
}`;
  const composite =
    header +
    `
uniform sampler2D nearGlow,midGlow,farGlow;
uniform float time,amount;
uniform vec4 waves[4];
uniform vec4 lenses[3];
const vec2 size=vec2(1280.,720.);
void main(){
 vec2 p=vec2(uv.x,1.-uv.y);
 vec2 delta=vec2(0.);
 float flash=0.;
 for(int i=0;i<4;i++){
  vec4 w=waves[i];
  if(w.w==0.)break;
  vec2 v=p*size-w.xy;
  float d=max(length(v),.01),t=(d-w.z)/21.;
  float ring=exp(-t*t)*w.w;
  delta+=v/d*ring*(t-0.3)*14.;
  flash+=ring*.078;
 }
 for(int i=0;i<3;i++){
  vec4 lens=lenses[i];
  if(lens.z==0.)break;
  vec2 v=p*size-lens.xy;
  float d=length(v)/lens.z;
  if(d<1.15){
   float k=1.-smoothstep(.1,1.15,d);
   if(lens.w>0.){
    delta+=vec2(-v.y,v.x)*(.36*k*lens.w);
    delta+=v*(.25*k*lens.w);
   }else{
    delta+=vec2(sin(v.y*.133+time*11.+v.x*.04),cos(v.x*.09+v.y*.035+time*7.))*k*3.*lens.w;
   }
  }
 }
 delta*=amount/size;
 vec3 base=texture(image,p+delta).rgb;
 base.r=mix(base.r,texture(image,p+delta*1.34).r,.65);
 base.b=mix(base.b,texture(image,p+delta*.73).b,.65);
 vec2 q=p+delta;
 vec3 glow=texture(nearGlow,q).rgb*.18+texture(midGlow,q).rgb*.33+texture(farGlow,q).rgb*.47;
 vec3 result=base+(1.-base*.81)*glow*amount+flash*amount;
 color=vec4(result,1.);
}`;
  class Bloom {
    constructor(canvas) {
      this.canvas = canvas;
      this.waves = new Float32Array(16);
      this.lenses = new Float32Array(12);
      this.ok = false;
      this.software = false;
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.ok = false;
        canvas.hidden = true;
      });
      canvas.addEventListener('webglcontextrestored', () => this.init());
      this.init();
    }
    init() {
      try {
        const gl = (this.gl = this.canvas.getContext('webgl2', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          preserveDrawingBuffer: false,
        }));
        if (!gl) return;
        const debug = gl.getExtension('WEBGL_debug_renderer_info');
        this.software =
          !!debug &&
          /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
        const program = (src) => {
          const p = gl.createProgram();
          for (const [type, text] of [
            [gl.VERTEX_SHADER, vertex],
            [gl.FRAGMENT_SHADER, src],
          ]) {
            const s = gl.createShader(type);
            gl.shaderSource(s, text);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
            gl.attachShader(p, s);
            gl.deleteShader(s);
          }
          gl.linkProgram(p);
          if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
          const uniforms = {};
          for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
            const info = gl.getActiveUniform(p, i);
            uniforms[info.name.split('[')[0]] = gl.getUniformLocation(p, info.name);
          }
          return { p, ...uniforms };
        };
        this.d = program(down);
        this.c = program(composite);
        gl.useProgram(this.c.p);
        for (const [i, name] of ['image', 'nearGlow', 'midGlow', 'farGlow'].entries())
          gl.uniform1i(this.c[name], i);
        this.chain = Array.from({ length: 6 }, (_, i) => {
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          return { tex, fb: i ? gl.createFramebuffer() : null };
        });
        this.width = 0;
        this.ok = true;
      } catch (err) {
        this.ok = false;
        console.warn('WebGL 2 unavailable, using Canvas 2D', err);
      }
    }
    draw(source, t, amount) {
      const gl = this.gl,
        d = this.d,
        c = this.c,
        chain = this.chain;
      if (!this.ok) return false;
      if (this.width !== source.width || this.canvas.height !== source.height) {
        this.canvas.width = this.width = source.width;
        this.canvas.height = source.height;
        gl.activeTexture(gl.TEXTURE0);
        chain.forEach((o, i) => {
          o.w = Math.max(2, source.width >> i);
          o.h = Math.max(2, source.height >> i);
          gl.bindTexture(gl.TEXTURE_2D, o.tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.w, o.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          if (i) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0);
            if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
              this.ok = false;
            }
          }
        });
        if (!this.ok) return false;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, chain[0].tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.useProgram(d.p);
      for (let i = 1; i < chain.length; i++) {
        const prev = chain[i - 1],
          next = chain[i];
        gl.bindFramebuffer(gl.FRAMEBUFFER, next.fb);
        gl.viewport(0, 0, next.w, next.h);
        gl.bindTexture(gl.TEXTURE_2D, prev.tex);
        gl.uniform2f(d.stepUV, 0.69 / prev.w, 0.69 / prev.h);
        gl.uniform1f(d.cutoff, i === 1 ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, source.width, source.height);
      gl.useProgram(c.p);
      [0, 2, 4, 5].forEach((ix, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, chain[ix].tex);
      });
      gl.uniform1f(c.time, t);
      gl.uniform1f(c.amount, amount);
      gl.uniform4fv(c.waves, this.waves);
      gl.uniform4fv(c.lenses, this.lenses);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    }
  }
  window.Bloom = Bloom;
})();

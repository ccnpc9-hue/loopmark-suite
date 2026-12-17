// Ultimate skill cut-ins. The artwork stays intact. Animated mattes, light, type and particles run on a separate clock.
(function () {
  const span = 1.24,
    clamp = (x) => Math.max(0, Math.min(1, x)),
    ease = (x) => 1 - (1 - clamp(x)) ** 3;
  const { PI, sin, cos } = Math;
  const sheets = {
    fire: [0, 0],
    storm: [0, 1],
    light: [1, 0],
    wind: [1, 1],
    specter: [2, 0],
    summoner: [2, 1],
  };
  const accents = {
    fire: '#ff8b39',
    storm: '#79dcff',
    light: '#ffe091',
    wind: '#86ffdf',
    specter: '#ff558e',
    summoner: '#beff80',
  };
  const colorStops = {
    fire: '#56150d',
    storm: '#061a48',
    light: '#322718',
    wind: '#06332f',
    specter: '#3b0926',
    summoner: '#123c27',
  };
  function star(c, x, y, h, v) {
    c.beginPath();
    c.moveTo(x - h, y);
    c.quadraticCurveTo(x, y - 1, x, y - v);
    c.quadraticCurveTo(x + 1, y, x + h, y);
    c.quadraticCurveTo(x, y + 1, x, y + v);
    c.quadraticCurveTo(x - 1, y, x - h, y);
    c.fill();
  }
  function frame(c, top, bottom) {
    c.beginPath();
    c.moveTo(0, top + 46);
    c.lineTo(1280, top - 21);
    c.lineTo(1280, bottom - 39);
    c.lineTo(0, bottom + 31);
    c.closePath();
  }
  class CutIn {
    constructor() {
      this.el = document.querySelector('#ultimate');
      this.ctx = this.el.getContext('2d');
      this.art = Array.from(document.querySelectorAll('.ultArt'));
      this.loaded = Promise.all(this.art.map((img) => img.decode().catch(() => false)));
      this.active = false;
      this.sounds = [];
    }
    reset() {
      this.sounds.length = 0;
      this.active = false;
      this.el.hidden = true;
      this.time = 0;
    }
    start(kind, flash) {
      this.reset();
      const [set, row] = sheets[kind],
        img = this.art[set];
      if (!img?.naturalWidth) return false;
      this.img = img;
      this.row = row;
      this.kind = kind;
      this.active = true;
      this.flash = flash;
      this.el.hidden = false;
      this.draw();
      Score.play('charged', 0, 0.85);
      return true;
    }
    step(dt) {
      if (!this.active) return;
      this.time += dt;
      if (this.time >= span) {
        this.active = false;
        this.el.hidden = true;
        for (const args of this.sounds) Score.play(...args);
        this.sounds.length = 0;
      } else this.draw();
    }
    draw() {
      const c = this.ctx,
        k = this.kind,
        m = Shrine.mages[k],
        img = this.img,
        accent = accents[k],
        t = this.time;
      const enter = ease(t / 0.235),
        leave = clamp((t - 0.951) / 0.29) ** 2,
        alpha = clamp(t * 14) * clamp((span - t) * 9);
      const a = enter * (1 - leave),
        top = 340 - a * 174,
        bottom = 340 + a * 185;
      c.save();
      c.setTransform(this.el.width / 1280, 0, 0, this.el.height / 720, 0, 0);
      c.clearRect(0, 0, 1280, 720);
      c.globalAlpha = 0.76 * alpha;
      c.fillStyle = '#020518';
      c.fillRect(0, 0, 1280, 720);
      c.globalAlpha = alpha;
      // Angled bands and foil borders travel a few frames ahead of the painting.
      c.save();
      c.globalAlpha *= 0.65;
      frame(c, top - 13, bottom + 12);
      c.fillStyle = colorStops[k];
      c.fill();
      c.strokeStyle = accent;
      c.lineWidth = 1.3;
      c.stroke();
      c.restore();
      c.save();
      frame(c, top, bottom);
      c.clip();
      const w = img.naturalWidth,
        h = img.naturalHeight * 0.5,
        drift = (1 - enter) * 143 - 6 * t + 129 * leave;
      c.fillStyle = colorStops[k];
      c.fillRect(0, 0, 1280, 720);
      c.drawImage(img, 1, h * this.row + 4, w - 2, h - 8, drift - 12, 142, 1302, 424);
      let g = c.createLinearGradient(0, 0, 679, 0);
      g.addColorStop(0, '#030616fe');
      g.addColorStop(0.28, colorStops[k] + 'de');
      g.addColorStop(0.6, colorStops[k] + '61');
      g.addColorStop(1, '#05071600');
      c.fillStyle = g;
      c.fillRect(0, 91, 720, 545);
      g = c.createLinearGradient(0, 150, 0, 555);
      g.addColorStop(0, '#03051485');
      g.addColorStop(0.27, '#01041000');
      g.addColorStop(0.65, '#02031400');
      g.addColorStop(1, '#020413aa');
      c.fillStyle = g;
      c.fillRect(0, 111, 1280, 470);
      c.save();
      c.translate(197, 373);
      c.rotate(0.35 * t);
      c.strokeStyle = accent;
      c.globalAlpha *= 0.29;
      for (const r of [118, 126, 161, 166]) {
        c.beginPath();
        c.arc(0, 0, r, 0, PI * 2);
        c.lineWidth = r === 126 ? 1.8 : 0.75;
        c.stroke();
      }
      for (let i = 0; i < 64; i++) {
        c.rotate(PI / 32);
        c.beginPath();
        c.moveTo(0, 124);
        c.lineTo(i % 4 === 0 ? 3 : 0, i % 4 === 0 ? 143 : 129);
        c.stroke();
      }
      c.restore();
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = accent;
      for (let i = 0; i < 85; i++) {
        const seed = (i * 47.71) % 1,
          rate = 54 + 226 * seed;
        const x = ((i * 231.66 + 1600 - t * rate) % 1510) - 90,
          y = 147 + ((i * 43.293) % 409) + 0.028 * (640 - x) + 13 * sin(t * 2 + i);
        if (x > 659 && x < 1125 && y > 211 && y < 439) continue;
        c.globalAlpha = alpha * (0.21 + 0.66 * seed);
        if (i % 4 === 0) {
          star(c, x, y, 3 + seed * 7, 4 + 5 * seed);
          continue;
        }
        if (k === 'wind' || k === 'summoner') {
          c.save();
          c.translate(x, y);
          c.rotate(t * 6 + i);
          c.fillStyle = k === 'wind' ? '#fc6b23' : '#ffb9d5';
          c.beginPath();
          c.ellipse(0, 0, 6 * seed + 1.1, 2.56, 0, 0, PI * 2);
          c.fill();
          c.restore();
        } else {
          c.fillRect(x, y, 1.7 + seed * (14 + 59 * (1 - a)), 1.17);
        }
      }
      c.restore();
      if (this.flash && t < 0.48) {
        const x = -240 + t * 3990;
        g = c.createLinearGradient(x - 189, 0, x + 119, 0);
        g.addColorStop(0, accent + '00');
        g.addColorStop(0.62, accent + '48');
        g.addColorStop(1, accent + '00');
        c.fillStyle = g;
        c.fillRect(x - 200, 0, 347, 720);
      }
      c.save();
      c.translate(68 - 106 * (1 - ease((t - 0.045) * 4.9)) - 232 * leave, 355);
      c.globalAlpha *= clamp((t - 0.055) * 6.4);
      c.fillStyle = accent;
      c.shadowColor = '#050519';
      c.shadowBlur = 8;
      c.font = 'bold 20px "Noto Serif SC",SimSun,serif';
      c.letterSpacing = '4px';
      c.fillText(m.title + '  /  ' + m.name, 10, -34);
      const title = UI.ultimates[k][0];
      c.font = '900 74px "Noto Serif SC","Songti SC",SimSun,serif';
      c.letterSpacing = '5px';
      g = c.createLinearGradient(0, -13, 0, 56);
      g.addColorStop(0, '#fffef3');
      g.addColorStop(0.52, '#fffce1');
      g.addColorStop(1, accent);
      c.strokeStyle = '#14081c8e';
      c.lineWidth = 4;
      c.strokeText(title, 2, 47);
      c.fillStyle = g;
      c.fillText(title, 2, 47);
      c.shadowBlur = 0;
      c.fillStyle = accent;
      star(c, 14, 81, 10, 14);
      c.fillRect(33, 80, 82, 1.5);
      c.fillRect(268, 80, 71, 1.5);
      c.font = 'bold 15px Georgia,serif';
      c.letterSpacing = '4px';
      c.fillText('ULTIMATE', 130, 86);
      c.restore();
      c.restore();
      c.shadowBlur = this.flash ? 12 : 2;
      c.shadowColor = accent;
      c.strokeStyle = accent;
      c.lineWidth = 2;
      frame(c, top, bottom);
      c.stroke();
      c.strokeStyle = '#fffbe5';
      c.lineWidth = 0.93;
      frame(c, top - 3, bottom + 3);
      c.stroke();
      c.fillStyle = '#fff8c3';
      const flare = 1280 * clamp(t * 1.6);
      star(c, flare, top + 46 - flare * 0.052, 46, 11);
      star(c, 1279 - flare, bottom - 39 + flare * 0.055, 48, 13);
      c.restore();
    }
  }
  window.CutIn = CutIn;
})();

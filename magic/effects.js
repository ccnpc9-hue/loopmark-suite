// Painterly additive particles, layered spell circles, arc discharges and impacts.
(function () {
  'use strict';
  const { PI, sin, cos, hypot, atan2, min, max, abs, floor, random, sqrt } = Math,
    T = PI * 2;
  const clamp = (n, l = 0, h = 1) => max(l, min(h, n)),
    ease = (t) => 1 - (1 - t) ** 3;
  const palette = {
    wind: ['#008a82', '#44facc', '#efffcf'],
    specter: ['#8013ab', '#ff235d', '#ffc0ff'],
    summoner: ['#22b66d', '#9df89b', '#fff5c1'],
    light: ['#1e68ff', '#ffce59', '#fffad3'],
    moon: ['#473aff', '#b692ff', '#eeffff'],
    prism: ['#9941ff', '#ff85f2', '#fff0fa'],
    lotus: ['#159969', '#ff90ad', '#fff4b0'],
    tide: ['#086eac', '#3affe4', '#d7ffff'],
    fire: ['#ff400b', '#ff982a', '#fff6a0'],
    storm: ['#1962ff', '#30deff', '#dbffff'],
    sun: ['#ff5b11', '#ffc645', '#fffee3'],
    curse: ['#990055', '#ff2672', '#ffd0e8'],
    frost: ['#378aff', '#94edff', '#ffffff'],
    thorn: ['#00ad6f', '#62f7ab', '#efffb0'],
    gold: ['#f78915', '#ffd982', '#fffbe1'],
    shade: ['#6221f4', '#e557ff', '#ffe6ff'],
  };
  const hash = (x) => {
    let n = sin(x * 13.327 + 4.55) * 29451;
    return n - floor(n);
  };
  function circle(c, x, y, r, color, width = 0, from = 0, to = T) {
    if (r <= 0) return;
    c.beginPath();
    c.arc(x, y, r, from, to);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function line(c, x, y, u, v, w, col) {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function star(c, x, y, r, col, angle = 0, slim = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(slim, 1);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * 0.08, -r * 0.08, r, 0);
    c.quadraticCurveTo(r * 0.08, r * 0.08, 0, r);
    c.quadraticCurveTo(-r * 0.08, r * 0.08, -r, 0);
    c.quadraticCurveTo(-r * 0.08, -r * 0.08, 0, -r);
    c.fill();
    c.restore();
  }
  const halos = new Map();
  function glow(c, x, y, r, color, alpha = 1) {
    if (r <= 0 || alpha <= 0) return;
    if (!halos.has(color)) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const k = canvas.getContext('2d'),
        g = k.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [v, a] of [
        [0, 'ff'],
        [0.12, 'bc'],
        [0.3, '68'],
        [0.56, '2a'],
        [0.8, '0b'],
        [1, '00'],
      ])
        g.addColorStop(v, color + a);
      k.fillStyle = g;
      k.fillRect(0, 0, 128, 128);
      halos.set(color, canvas);
    }
    const old = c.globalAlpha;
    c.globalAlpha *= clamp(alpha);
    c.drawImage(halos.get(color), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = old;
  }
  const wheels = new Map();
  function wheel(c, x, y, r, kind, rot, alpha = 1) {
    if (!wheels.has(kind)) {
      const el = document.createElement('canvas');
      el.width = el.height = 600;
      const k = el.getContext('2d'),
        [, main, light] = palette[kind];
      k.translate(300, 300);
      k.lineJoin = k.lineCap = 'round';
      for (const [d, w, col] of [
        [256, 3, main],
        [249, 1.5, light],
        [218, 1.8, main],
        [211, 2, main],
        [132, 1.4, main],
      ])
        circle(k, 0, 0, d, col, w);
      for (let i = 0; i < 96; i++) {
        k.rotate(T / 96);
        if (i % 12 === 0) {
          star(k, 0, -253, 30, light, 0, 0.54);
          circle(k, 0, -253, 15, main, 2);
          star(k, 0, -177, 13, light);
          k.beginPath();
          k.moveTo(0, -213);
          k.lineTo(73, -91);
          k.lineTo(0, -127);
          k.lineTo(-73, -91);
          k.closePath();
          k.strokeStyle = main;
          k.lineWidth = 2;
          k.stroke();
        } else {
          line(k, 0, -254, 0, i % 3 === 0 ? -270 : -260, 1.6, main);
          if (i % 2 === 0) {
            const h = hash(i + 8);
            line(k, -5, -228, 0, -240, 2, light);
            line(k, 0, -240, 6, -229 - h * 5, 2, light);
            if (h > 0.28) line(k, 0, -240, 1, -226, 2, light);
            if (h < 0.6) line(k, -5, -237, 8, -231, 2, light);
          }
        }
      }
      wheels.set(kind, el);
    }
    const size = (r * 600) / 256;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.globalAlpha *= clamp(alpha);
    c.drawImage(wheels.get(kind), -size / 2, -size / 2, size, size);
    c.restore();
  }
  // A tapering stream following a logarithmic curl, used for both vortices and nova fragments.
  function curl(c, x, y, r, start, turn, thick, col, squash = 1) {
    c.beginPath();
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        a = start + turn * t,
        d = r * (0.12 + 0.88 * t);
      c.lineTo(x + cos(a) * d, y + sin(a) * d * squash);
    }
    for (let i = 22; i >= 0; i--) {
      const t = i / 22,
        a = start + turn * t,
        d = r * (0.12 + 0.88 * t) - thick * sin(PI * t) * (0.2 + t);
      c.lineTo(x + cos(a) * d, y + sin(a) * d * squash);
    }
    c.fillStyle = col;
    c.fill();
  }
  function arcPath(points, seed, power = 1) {
    const parts = [];
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1],
        b = points[j],
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = hypot(dx, dy) || 1;
      const count = max(3, floor(d / 11)),
        points2 = [];
      for (let i = 0; i <= count; i++) {
        const t = i / count,
          h = (hash(seed + i + j * 71) - 0.5) * min(34, d * 0.33) * sin(PI * t) ** 0.5 * power;
        const x = a.x + dx * t + (h * dy) / d,
          y = a.y + dy * t - (h * dx) / d;
        points2.push([x, y]);
        if (i && i < count - 1 && hash(i + seed) > 0.79) {
          const sign = hash(i + seed + 4) > 0.5 ? 1 : -1;
          parts.push([
            [x, y],
            [x + (dx / d) * 10 + (dy / d) * 11 * sign, y + (dy / d) * 10 - (dx / d) * 11 * sign],
            [x + (dx / d) * 7 + (dy / d) * 22 * sign, y + (dy / d) * 7 - (dx / d) * 22 * sign],
            [x + (dx / d) * 20 + (dy / d) * 32 * sign, y + (dy / d) * 20 - (dx / d) * 32 * sign],
          ]);
        }
      }
      parts.unshift(points2);
    }
    return parts;
  }
  function lightning(c, parts, kind = 'storm', width = 1) {
    const [base, main, white] = palette[kind];
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineJoin = c.lineCap = 'round';
    for (const [w, col, opacity] of [
      [17, base, 0.13],
      [8, main, 0.32],
      [3.8, main, 0.68],
      [1.7, white, 1],
    ]) {
      c.save();
      c.globalAlpha *= opacity;
      c.lineWidth = w * width;
      c.strokeStyle = col;
      c.beginPath();
      for (const pts of parts) {
        c.moveTo(...pts[0]);
        for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
      }
      c.stroke();
      c.restore();
    }
    c.restore();
  }
  // The opening fan follows the player. Feathers trail the leading edge by a few frames.
  function flameMantle(c, age, low) {
    const rise = ease(clamp(age * 3.5));
    const lift = 0.28 * sin(4.7 * age - 0.6);
    const count = low ? 8 : 12;
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.rotate(-lift);
      glow(c, 78, -38, 135, '#ff3807', 0.64);
      glow(c, 152, -70, 103, '#ff5a10', 0.4);
      for (let i = 0; i < count; i++) {
        const f = i / (count - 1);
        const phase = clamp((age - 0.12 * f) * 4.4);
        if (!phase) continue;
        const l = ease(phase);
        const flutter = sin(age * 8 - f * 4);
        const x = (238 - 180 * f ** 1.62 + 10 * flutter) * l;
        const y = (-112 + 218 * f + 18 * flutter + 33 * (1 - l)) * l;
        const rootX = 9 + 31 * (1 - f);
        const rootY = -6 + 23 * f;
        c.beginPath();
        c.moveTo(rootX, rootY);
        c.bezierCurveTo(x * 0.56, y * 0.92 - 31, x * 0.72, y + 46, x, y);
        c.bezierCurveTo(x * 0.78, y + 70, x * 0.43, y * 0.97 + 14, rootX, rootY + 7);
        c.fillStyle = i % 2 ? '#ff481672' : '#ff720c99';
        c.fill();
        c.beginPath();
        c.moveTo(rootX, rootY + 4);
        c.bezierCurveTo(x * 0.5, y * 0.9 - 8, x * 0.77, y + 53, x, y);
        c.strokeStyle = i % 3 ? '#ffb13a' : '#fff6bc';
        c.lineWidth = i % 3 ? 1.35 : 2.4;
        c.stroke();
        if (!(i % 3)) {
          star(c, x, y, 9 + 5 * flutter, '#ffeda1', 0.42 + f, 0.47);
          glow(c, x, y, 25, '#ff5409', 0.78);
        }
      }
      // Sparks shed from both contours rather than the centre of the sprite.
      for (let i = 0; i < (low ? 12 : 24); i++) {
        const z = (hash(i + 72) + age * 1.55) % 1;
        const x = (65 + hash(i) * 160 + 48 * z) * rise;
        const y = 104 - 0.72 * x - z * 114 + hash(i + 15) * 56;
        star(c, x, y, (3 + hash(i + 2) * 7) * sin(z * PI), '#ffb133', 0.65, 0.38);
      }
      c.restore();
    }
  }
  // The arc endpoints are shared with the orbiting crystals so the bolts stay attached.
  function stormCrown(c, age, low, flash) {
    const r = 184 * ease(clamp(age * 3.2));
    const nodes = [];
    const spin = age * 1.64;
    c.save();
    c.rotate(-0.25);
    c.scale(1.07, 0.79);
    glow(c, 0, 0, r * 1.53, '#3922cb', 0.49);
    wheel(c, 0, 0, r * 0.89, 'storm', -spin * 0.64, 0.69);
    for (let i = 0; i < 6; i++) {
      const a = spin + (i * T) / 6;
      const x = cos(a) * r,
        y = sin(a) * r;
      nodes.push({ x, y });
      circle(c, 0, 0, r * 1.15, '#5374ff', 2.3, a + 0.07, a + 0.88);
      circle(c, 0, 0, r * 1.1, '#74d2ff', 1, a, a + 0.92);
      circle(c, 0, 0, r * 0.72, '#9d70ff', 4, a, a + 0.41);
      glow(c, x, y, 62, '#273efe');
      c.save();
      c.translate(x, y);
      c.rotate(a + PI / 2);
      c.fillStyle = '#4631d9';
      c.beginPath();
      c.moveTo(0, -31);
      c.lineTo(11, 0);
      c.lineTo(0, 19);
      c.lineTo(-11, 0);
      c.closePath();
      c.fill();
      c.strokeStyle = '#6ceaff';
      c.lineWidth = 1.8;
      c.stroke();
      star(c, 0, -2, 19, '#dffaff', 0, 0.36);
      c.restore();
    }
    const seed = floor(age * (flash ? 13 : 6));
    lightning(c, arcPath([...nodes, nodes[0]], seed, 0.89), 'storm', 0.84);
    if (!low) {
      c.globalAlpha *= 0.51;
      for (let i = 0; i < 3; i++) {
        const a = nodes[i * 2];
        lightning(c, arcPath([a, { x: a.x * 0.36, y: a.y * 0.36 }], seed + i, 1.27), 'moon', 0.69);
      }
    }
    c.restore();
  }
  function duetAura(c, g, low, flash) {
    const { p } = g;
    if (!p.ult || !p.duet) return;
    const age = g.time - p.duet.start;
    const fire = p.duet.caster === 'fire';
    const opening = clamp((1.58 - age) * 1.65);
    c.save();
    c.translate(p.x, p.y - 16);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = clamp(9 * age) * clamp(p.ult * 3) * (flash ? 1 : 0.65);
    // Keep only the small central seal after the opening animation.
    wheel(c, 0, 6, 90 + 4 * sin(age * 5), p.duet.caster, (fire ? 1 : -1) * age, 0.4);
    if (opening) {
      c.globalAlpha *= opening;
      if (fire) flameMantle(c, age, low);
      else stormCrown(c, age, low, flash);
    }
    c.restore();
  }
  function comet(c, x, y, r, a, kind, t) {
    const [base, main, white] = palette[kind];
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.translate(x, y);
    c.rotate(a);
    glow(c, 0, 0, r * 5.5, base, 0.9);
    for (let i = 0; i < 5; i++) {
      const scale = 1 - i * 0.14,
        tail = -r * (4.9 - i * 0.57 + 0.43 * sin(28 * t + i)),
        wave = r * 0.63 * sin(t * 21 + i);
      c.beginPath();
      c.moveTo(r * 0.5, -r * 0.88 * scale);
      c.bezierCurveTo(-r * r * 0.06, -1.7 * r * scale, tail * 0.66, wave, tail, wave * 0.85);
      c.bezierCurveTo(tail * 0.63, wave * 0.4, -1.2 * r, 1.4 * r * scale, r * 0.39, r * 0.82 * scale);
      c.closePath();
      c.fillStyle = [base + '75', base + 'be', main + 'a8', main + 'be', white][i];
      c.fill();
    }
    circle(c, 0, 0, r * 1.04, main);
    circle(c, r * 0.11, 0, r * 0.76, white);
    circle(c, r * 0.29, -r * 0.12, r * 0.38, '#ffffff');
    for (let i = 0; i < 7; i++) {
      const u = (hash(i) + t * 2) % 1;
      line(
        c,
        -u * r * 5,
        sin(i * 14) * r * (1 + u),
        -u * r * 5 - r * 0.5,
        sin(i * 14) * r * (1.1 + u),
        r * 0.1,
        main,
      );
    }
    c.restore();
  }
  // Feathers and tail plumes have different lengths and phase delays as the wings beat.
  function phoenix(c, s, t) {
    const u = s.age,
      flap = sin(14 * u),
      dual = s.kind === 'sun';
    c.save();
    c.translate(s.x, s.y - 12);
    c.rotate(s.a);
    c.globalAlpha = clamp(s.life * 4) * clamp(u * 14);
    c.globalCompositeOperation = 'lighter';
    glow(c, -19, 0, 125, '#f1510c', 0.46);
    glow(c, 9, 0, 59, '#ff9c11', 0.72);
    for (let i = -3; i <= 3; i++) {
      const l = 96 + cos(i * 7) * 27 + sin(t * 7) * 9,
        h = i * 9 + 11 * sin(i * 3 + u * 14);
      c.beginPath();
      c.moveTo(4, 0);
      c.bezierCurveTo(-37, i * 6, -48, h + 15, -l, h);
      c.bezierCurveTo(-38, h + 5, -64, i * 4, -5, 6);
      c.closePath();
      c.fillStyle = i === 0 ? '#ffde86' : dual && i < 0 ? '#0f9cffae' : '#ff711299';
      c.fill();
    }
    for (const sign of [-1, 1]) {
      const blue = dual && sign < 0;
      c.save();
      c.scale(1, sign * (0.86 + 0.22 * flap));
      const edge = blue ? '#6ffaff' : '#ffe489';
      for (let i = 0; i < 10; i++) {
        const q = i / 10,
          x = 20 - 90 * q + 14 * cos(14 * u - q * 2),
          y = 87 - q * q * 69 + 4 * sin(t * 20 + q);
        const root = 17 - 28 * q;
        c.beginPath();
        c.moveTo(root, -3);
        c.quadraticCurveTo(32 - 61 * q, 32, x, y);
        c.quadraticCurveTo(-4 - 45 * q, 33, root - 12, 5);
        c.closePath();
        c.fillStyle = blue ? '#137bf9a9' : '#ff590aaf';
        c.fill();
        c.beginPath();
        c.moveTo(root - 6, 4);
        c.quadraticCurveTo(27 - 61 * q, 27, x, y);
        c.strokeStyle = edge;
        c.lineWidth = i % 3 === 0 ? 2.3 : 1;
        c.stroke();
        if (i % 3 === 0) star(c, x - 18, y - 3, 4 + cos(t * 13 + i) * 2, edge, 0.28, 0.68);
      }
      c.restore();
    }
    c.beginPath();
    c.moveTo(-34, 0);
    c.bezierCurveTo(-17, -6, 6, -10, 23, -4);
    c.lineTo(34, -12);
    c.lineTo(30, -5);
    c.quadraticCurveTo(38, -5, 43, 2);
    c.lineTo(31, 3);
    c.quadraticCurveTo(10, 13, -34, 0);
    c.fillStyle = '#fff3b5';
    c.fill();
    star(c, 16, 0, 27, '#fffefd', PI / 2, 0.34);
    c.restore();
  }
  const partyEffects = window.makePartyEffects({
    palette,
    glow,
    star,
    hash,
    circle,
    line,
    wheel,
    curl,
    lightning,
    arcPath,
  });
  const spectacle = window.makeSpectacle({
    palette,
    glow,
    circle,
    line,
    star,
    hash,
    wheel,
    curl,
    lightning,
    arcPath,
  });
  class Effects {
    constructor(base, gpu, image) {
      this.canvas = base;
      this.c = base.getContext('2d', { alpha: false });
      this.img = image;
      this.gpu = new Bloom(gpu);
      this.reset();
      this.resize(1);
    }
    reset() {
      this.x = 320;
      this.y = 155;
      this.camX = 320;
      this.camY = 155;
      this.particles = [];
      this.fx = [];
      this.texts = [];
      this.shake = 0;
      this.red = 0;
      this.light = 0;
      this.t = 0;
      this.afters = [];
      this.fpsSlow = 0;
      this.low = false;
    }
    resize(scale) {
      const w = Math.round(1280 * scale);
      if (this.canvas.width === w) return;
      this.canvas.width = w;
      this.canvas.height = Math.round(720 * scale);
    }
    burst(x, y, kind, count, speed, life = 0.5, r = 3, dir = 0, spread = T) {
      if (this.low) count = Math.ceil(count * 0.6);
      for (let i = 0; i < count && this.particles.length < 1200; i++) {
        const a = dir + (random() - 0.5) * spread,
          v = (0.21 + 0.89 * random()) * speed,
          ttl = life * (0.55 + 0.72 * random());
        this.particles.push({
          x,
          y,
          vx: cos(a) * v,
          vy: sin(a) * v,
          ttl,
          life: ttl,
          kind,
          r: r * (0.34 + random() * 0.86),
          shape: i % 5,
          spin: random() * 6,
        });
      }
    }
    add(ev, life) {
      this.fx.push({ ...ev, life, ttl: life });
    }
    shock(e, r, strength = 1) {
      this.add({ x: e.x, y: e.y, type: 'shock', r, strength }, 0.48);
    }
    impact(v) {
      this.shake = max(this.shake, v);
    }
    handle(e, settings) {
      spectacle.events(this, e);
      if (['slipstream', 'cyclone', 'windwall', 'wear'].includes(e.type)) {
        this.burst(e.x, e.y, e.type === 'wear' ? 'gold' : 'wind', 18, 182, 0.54, 3);
        if (e.type === 'wear') this.impact(3);
      }
      const { x, y, r, kind } = e;
      switch (e.type) {
        case 'number':
          if (settings.numbers || kind === 'heal') {
            // Merge simultaneous multi-hit numbers so the target stays readable.
            const prev = e.id && this.texts.find((n) => n.id === e.id && n.age < 0.2);
            if (prev) {
              prev.label += e.label;
              prev.crit ||= e.crit;
              break;
            }
            if (this.texts.length >= 70) this.texts.shift();
            this.texts.push({
              ...e,
              x: x + random() * 18 - 9,
              y: y - (r || 17) * 1.55 - 14,
              age: 0,
              drift: random() * 46 - 23,
            });
          }
          break;
        case 'hit':
          this.burst(x, y, kind || 'gold', e.crit ? 8 : 4, 110, 0.28, 2.7);
          break;
        case 'die':
          this.burst(x, y, 'shade', e.kind === 'boss' ? 96 : e.elite ? 32 : 9, r * 7, 0.54, r * 0.19);
          this.add(e, 0.32);
          if (e.kind === 'boss') {
            this.shock(e, 340);
            this.impact(12);
            this.light = 0.29;
          }
          break;
        case 'blast':
        case 'reaction':
        case 'slam': {
          const k = e.type === 'slam' ? 'curse' : e.type === 'reaction' ? 'sun' : kind;
          this.burst(x, y, k, floor(min(70, r * 0.37)), r * 3.4, 0.5, min(r * 0.055, 6));
          this.add({ ...e, kind: k }, e.heavy ? 0.52 : 0.34);
          if (e.heavy || e.type === 'slam') {
            this.impact(e.heavy ? 8 : 4);
            this.shock(e, r * 1.45);
            this.light = 0.11;
          }
          break;
        }
        case 'arc':
          this.add(
            { ...e, segments: arcPath(e.points, random() * 80), second: arcPath(e.points, random() * 80) },
            0.235,
          );
          for (const p of e.points) this.burst(p.x, p.y, kind, 4, 116, 0.22, 2.2);
          break;
        case 'cast':
          this.add(e, 0.48);
          this.burst(x, y, kind, 14, 135);
          break;
        case 'swap':
        case 'up':
        case 'shield':
        case 'revive':
        case 'ult': {
          const k = kind || (e.type === 'shield' ? 'storm' : 'gold');
          if (e.type !== 'ult') this.add({ ...e, kind: k }, 0.67);
          this.burst(x, y, k, 32, 220, 0.56, 3.6);
          this.shock(e, 150, 0.68);
          if (e.type === 'ult' || e.type === 'revive') {
            this.light = 0.21;
            this.impact(8);
            this.shock(e, 315);
          }
          break;
        }
        case 'cross':
          this.burst(x, y, kind, 29, 251, 0.64, 3.8);
          this.shock(e, 122, 0.68);
          this.impact(4);
          break;
        case 'dash':
          this.burst(x, y, kind, 21, 230, 0.42, 3.3, atan2(-e.dy, -e.dx), 1.55);
          break;
        case 'combo':
          this.add(e, 0.85);
          this.burst(x, y, 'sun', 56, 290, 0.71, 4);
          this.impact(6);
          this.shock(e, 228);
          break;
        case 'portal':
          this.add(e, 1.35);
          this.burst(x, y, 'shade', 72, 240, 0.89, 5);
          this.impact(6);
          break;
        case 'hurt':
          this.impact(6);
          this.red = 0.46;
          this.burst(x, y, e.block ? 'storm' : 'curse', 16, 177);
          this.texts.push({ ...e, kind: 'hurt', label: '−' + e.n, age: 0, drift: 0, y: y - 58 });
          break;
        case 'thorn':
        case 'freeze':
          this.add(e, 1.2);
          this.burst(x, y, e.type === 'thorn' ? 'thorn' : 'frost', 32, 264, 0.71, 4.7);
          break;
        case 'rage':
          this.burst(x, y, 'curse', 66, 348, 0.8, 4);
          this.impact(10);
          this.shock(e, 257);
          break;
      }
    }
    update(dt, g, settings) {
      const p = g.p;
      this.t += dt;
      const targetX = clamp(p.x - 640, 0, 640),
        targetY = clamp(p.y - 367, 0, 360);
      this.camX += (targetX - this.camX) * (1 - Math.exp(-dt * 6.5));
      this.camY += (targetY - this.camY) * (1 - Math.exp(-dt * 6.5));
      const noise = settings.shake ? this.shake : 0;
      this.x = clamp(this.camX + (random() - 0.5) * noise * 2, 0, 640);
      this.y = clamp(this.camY + (random() - 0.5) * noise * 2, 0, 360);
      this.shake *= Math.exp(-dt * 11);
      this.red = max(0, this.red - dt * 1.55);
      this.light = max(0, this.light - dt * 0.99);
      if (p.dash > 0) this.afters.push({ ...p, life: 0.24 });
      for (const a of this.afters) a.life -= dt;
      this.afters = this.afters.filter((a) => a.life > 0);
      for (const a of this.particles) {
        a.life -= dt;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        const drag = 1 - dt * 2.7;
        a.vx *= drag;
        a.vy = a.vy * drag + dt * 51;
      }
      this.particles = this.particles.filter((a) => a.life > 0);
      for (const e of this.fx) e.life -= dt;
      this.fx = this.fx.filter((e) => e.life > 0);
      for (const n of this.texts) n.age += dt;
      this.texts = this.texts.filter((n) => n.age < 0.69);
    }
    ambient(c, t) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [x, y] of [
        [100, 381],
        [128, 715],
        [1788, 737],
        [1865, 485],
        [325, 87],
        [702, 48],
        [1677, 932],
      ]) {
        glow(c, x, y, 116, '#ff982a', 0.38 + 0.11 * sin(t * 5 + x));
      }
      for (let i = 0; i < 112; i++) {
        const x = hash(i) * 1920 + 19 * cos(t * 0.43 + i * 3),
          y = hash(i + 217) * 1080 + 25 * sin(t * 0.53 + i * 7),
          a = 0.5 + 0.5 * sin(t * 1.81 + i * 8),
          col = i % 4 ? '#9efbff' : '#ffdb90';
        if (x < this.x - 5 || x > this.x + 1285 || y < this.y - 5 || y > this.y + 725) continue;
        glow(c, x, y, 10, col, 0.28 * a);
        circle(c, x, y, 1.21 * a, col);
      }
      c.restore();
    }
    shrine(c, s, t) {
      const a = t * 1.5,
        alpha = s.t < 4 ? 0.74 + 0.24 * sin(t * 9) : 1;
      c.save();
      c.translate(s.x, s.y);
      c.globalAlpha = alpha;
      glow(c, 0, 0, 142, '#ffbe49', 0.46);
      wheel(c, 0, 0, 80, 'gold', -a * 0.17, 0.85);
      circle(c, 0, 0, 86, '#ffdc88', 3, -PI / 2, -PI / 2 + T * max(0.001, s.charge / 2.35));
      c.globalCompositeOperation = 'lighter';
      const beam = c.createLinearGradient(0, -154, 0, 0);
      beam.addColorStop(0, '#ffce6600');
      beam.addColorStop(1, '#ffdb7855');
      c.fillStyle = beam;
      c.fillRect(-11, -154, 22, 154);
      for (let i = 0; i < 12; i++) {
        const f = (t * 0.59 + hash(i)) % 1;
        star(c, cos(i * 13 + f) * 43, -f * 103, 3 * sin(f * PI), '#fff0ac', 0, 0.55);
      }
      const y = -27 + sin(a * 2) * 5;
      glow(c, 0, y, 61, '#ffb727');
      star(c, 0, y, 30, '#ffe499', 0, 0.67);
      star(c, 0, y, 17, '#fffdf2', PI / 4);
      c.globalCompositeOperation = 'source-over';
      label(c, '星坛  ·  停留祈愿   ' + Math.ceil(s.t) + 's', 0, -88, 15, '#fff0b6');
      c.restore();
    }
    area(c, a, t) {
      const { x, y, r, kind, delay, age } = a;
      c.save();
      c.translate(x, y);
      if (kind === 'warning') {
        if (delay > 0) {
          const k = clamp(age / a.span);
          circle(c, 0, 0, r, '#ff144332');
          circle(c, 0, 0, r * k, '#ff305444');
          circle(c, 0, 0, r, '#ff4866', 2.4);
          circle(c, 0, 0, r * k, '#ff9aa5', 1.7);
          star(c, 0, 0, 15, '#ffb5bb', PI / 4);
        }
        c.restore();
        return;
      }
      if (delay > 0) {
        const k = clamp(1 - delay / 0.56);
        wheel(c, 0, 0, r, 'fire', k, k);
        circle(c, 0, 0, r * k, '#ffb74d', 1.8);
        glow(c, 0, 0, r, '#ff4a0f', k * 0.7);
        c.restore();
        return;
      }
      const sun = kind === 'sun',
        mag = kind === 'storm',
        [base, main, light] = palette[kind];
      const fade = clamp(a.life * 3.2) * clamp(age * 8);
      c.globalAlpha = fade;
      if (mag || sun) {
        glow(c, 0, 0, r * 1.52, '#00000c', 1);
        circle(c, 0, 0, r * 0.73, '#08051b84');
      }
      c.globalCompositeOperation = 'lighter';
      glow(c, 0, 0, r * 1.63, base, 0.66);
      wheel(c, 0, 0, r, kind, -t * (sun ? 0.42 : 0.23), 0.84);
      for (let i = 0; i < 7; i++) {
        const ang = t * (mag ? -3 : 1.54) + (i * T) / 7;
        curl(
          c,
          0,
          0,
          r * (0.75 + 0.19 * sin(i * 4 + t)),
          ang,
          mag ? 3.65 : -2.8,
          8 + (i % 3) * 3,
          i % 2 ? base + '80' : main + '83',
        );
      }
      for (let i = 0; i < 34; i++) {
        const n = hash(i + 57),
          k = (hash(i) + t * (0.38 + n * 0.55)) % 1,
          ang = n * T + t * 0.25 + (mag ? k * 3 : 0),
          d = r * (mag ? 1 - k : 0.96 * hash(i + 113));
        const px = cos(ang) * d,
          py = sin(ang) * d - (mag ? 0 : k * 39);
        star(c, px, py, (2 + n * 6) * sin(k * PI), i % 3 ? main : light, ang, 0.44);
      }
      if (mag || sun) {
        for (let i = 0; i < 3; i++) {
          const a = t * 2.1 + (i * T) / 3,
            points = [
              { x: 0, y: 0 },
              { x: cos(a) * r * 0.84, y: sin(a) * r * 0.84 },
            ];
          lightning(c, arcPath(points, floor(t * 14) + i), 'storm', 0.61);
        }
      }
      c.restore();
    }

    core(c, a, t) {
      const { x, y, r, kind, delay } = a;
      if (delay > 0 && kind === 'fire') {
        const v = delay / 0.56;
        comet(c, x + v * 245, y - v * 570, a.minor ? 14 : 30, 1.975, 'fire', t);
        return;
      }
      if (delay > 0 || !(kind === 'sun' || kind === 'storm')) return;
      const sun = kind === 'sun',
        k = clamp(a.age * 6) * clamp(a.life * 4),
        size = sun ? (27 + a.age * 10) * k : 20 * k;
      if (size < 1) return;
      c.save();
      c.translate(x, y - (sun ? 22 : 0));
      c.globalAlpha = k;
      c.rotate(-0.24);
      const [base, main, light] = palette[kind];
      glow(c, 0, 0, size * 3.4, base, 0.86);
      if (!sun) {
        circle(c, 0, 0, size * 1.08, '#9df8ff');
        circle(c, 0, 0, size, '#080b27');
        circle(c, 0, 0, size * 0.83, '#040414');
      } else {
        const g = c.createRadialGradient(-size * 0.26, -size * 0.26, 0, 0, 0, size);
        for (const [v, col] of [
          [0, '#ffffe7'],
          [0.46, '#fff5ac'],
          [0.75, '#ffb818'],
          [0.92, '#ff4507'],
          [1, '#fffdd4'],
        ])
          g.addColorStop(v, col);
        circle(c, 0, 0, size, g);
      }
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const v = t * 3 + (i * T) / 6;
        curl(c, 0, 0, size * 1.6, v, 3, 6, i % 2 ? main + '8a' : base + 'aa');
      }
      for (let i = 0; i < 3; i++) {
        const v = t * (i + 3);
        c.strokeStyle = i === 1 ? '#74ecff' : light;
        c.lineWidth = 1.9;
        c.beginPath();
        c.ellipse(0, 0, size * (1.67 + i * 0.5), size * (0.32 + 0.1 * i), i * 0.17, v, v + 4);
        c.stroke();
      }
      glow(c, 0, 0, r * 0.35, main, sun ? 0.4 : 0.14);
      star(c, -size, -3, 12, light, t, 0.49);
      c.restore();
    }
    item(c, s, t) {
      const n = t * 3 + s.id,
        x = s.x,
        y = s.y + sin(n) * 2.3,
        heal = s.heal;
      const size = heal ? 10 : s.value > 3 ? 8 : s.value > 1 ? 6.5 : 5;
      const col = heal ? '#fe4663' : s.value > 3 ? '#ffca4f' : s.value > 1 ? '#ab89ff' : '#28eace';
      glow(c, x, y, size * 3.3, col, 0.66);
      c.save();
      c.translate(x, y);
      c.scale(size, size);
      if (heal) {
        c.rotate(PI / 4);
        c.fillStyle = '#dc1841';
        c.fillRect(-0.7, -0.7, 1.4, 1.4);
        circle(c, -0.7, 0, 0.7, '#fc3553');
        circle(c, 0, -0.7, 0.7, '#fc3553');
        circle(c, 0, -1, 0.21, '#ffecbd');
      } else {
        c.scale(0.8 + 0.18 * cos(n), 1.1);
        c.beginPath();
        c.moveTo(0, -1.2);
        c.lineTo(0.85, 0);
        c.lineTo(0, 1.2);
        c.lineTo(-0.85, 0);
        c.closePath();
        c.fillStyle = col;
        c.fill();
        c.strokeStyle = '#061e3c';
        c.lineWidth = 0.19;
        c.stroke();
        c.beginPath();
        c.moveTo(0, -1);
        c.lineTo(0, 0.33);
        c.lineTo(-0.68, 0);
        c.fillStyle = '#dbfffc';
        c.fill();
      }
      c.restore();
    }
    tether(c, b, e, t) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const dx = e.x - b.x,
        dy = e.y - b.y + 35,
        d = hypot(dx, dy),
        a = atan2(dy, dx);
      c.translate(b.x, b.y - 35);
      c.rotate(a);
      line(c, 0, 0, d, 0, 9, '#9747ff36');
      line(c, 0, 0, d, 0, 1.7, '#e260ffa3');
      for (let i = 0; i < 10; i++) {
        const k = (i / 10 + t * 0.39) % 1;
        star(c, d * (1 - k), 5 * sin(k * 12 + i * 2), 7 * sin(k * PI), '#ffd6ff', 0, 0.58);
      }
      c.restore();
    }
    crystal(c, e, t) {
      const pulse = sin(t * 3.2 + e.seed);
      glow(c, 0, 0, 76, '#bd3cff', 0.7);
      c.save();
      c.scale(1, 0.48);
      wheel(c, 0, 0, 39, 'shade', t * 0.72, 0.94);
      c.restore();
      c.translate(0, -16 + pulse * 4);
      c.rotate(0.08 * cos(e.seed + t));
      const edge = [
        [-2, -38],
        [17, -7],
        [12, 11],
        [0, 28],
        [-14, 9],
        [-18, -8],
        [-2, -38],
      ];
      const colors = ['#e5a1ff', '#9738ff', '#4d108e', '#7422e2', '#d151ff', '#ffc9fa'];
      c.lineJoin = 'round';
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(-1, -4);
        c.lineTo(...edge[i]);
        c.lineTo(...edge[i + 1]);
        c.closePath();
        c.fillStyle = e.hit > 0.07 ? '#fff2fb' : colors[i];
        c.fill();
        c.lineWidth = 1;
        c.strokeStyle = '#f5ceff90';
        c.stroke();
      }
      c.globalCompositeOperation = 'lighter';
      star(c, -3, -5, 17, '#fff3fb', 0, 0.33);
      glow(c, 0, -4, 31, '#f069f8', 0.69);
      for (let i = 0; i < 3; i++) {
        const angle = t * 1.86 + (T * i) / 3;
        star(c, 26 * cos(angle), 17 * sin(angle), 6, '#fff4ff', t, 0.5);
      }
    }
    actor(c, e, t, player = false) {
      c.save();
      const { x, y, r, kind } = e;
      if (!player && e.airUntil > t) {
        const v = clamp((t - e.airStart) / (e.airUntil - e.airStart));
        const rise = -Math.sin(PI * v) * 48;
        circle(c, x, y, 10, '#040b2090');
        line(c, x, y, x, y + rise, 1.4, '#94ffda85');
        c.translate(0, rise);
      }
      if (!player && e.steppedUntil > t)
        circle(c, x, y + 4, r + 6, '#8feac4ad', 1.45, -PI / 2, -PI / 2 + (T * (e.steppedUntil - t)) / 2.15);
      if (!player && e.hex)
        for (let i = 0; i < e.hex; i++) star(c, x - 4 + 10 * i, y - e.r * 2.1, 6, '#fd55ad', 0, 0.7);
      if (e.appear > 0) {
        const k = clamp(1 - e.appear / (kind === 'boss' ? 1.35 : kind === 'crystal' ? 0.72 : 0.54));
        glow(c, x, y, r * 3.9, '#8e28ff', 0.5);
        circle(c, x, y, r * (0.65 + k), '#ed65ff', 1);
        c.translate(x, y);
        c.scale(0.52 + 0.48 * k, 0.42 + 0.58 * k);
        c.translate(-x, -y);
        c.globalAlpha = k;
      }
      if (player) {
        const col = palette[kind][1];
        glow(c, x, y + 7, 44, col, 0.47);
        c.save();
        c.translate(x, y + 9);
        c.scale(1, 0.48);
        circle(c, 0, 0, 24, '#fff8cb', 1.8);
        circle(c, 0, 0, 27, col, 2, t * 2, t * 2 + 2.4);
        circle(c, 0, 0, 27, col, 2, t * 2 + PI, t * 2 + PI + 2.4);
        c.restore();
        if (e.inv > 0) c.globalAlpha = 0.86 + 0.12 * cos(t * 40);
      }
      if (kind === 'crystal') {
        c.save();
        c.translate(x, y);
        this.crystal(c, e, t);
        c.restore();
        line(c, x - 24, y + 26, x + 24, y + 26, 6, '#110627');
        line(c, x - 24, y + 26, x - 24 + 48 * clamp(e.hp / e.max), y + 26, 3, '#f69dff');
        c.restore();
        return;
      }
      const hitScale = player ? 0.36 : kind === 'boss' ? 0.68 : 0.17;
      if (player && e.windTime > 0) {
        const a = (1 - e.windTime / 1.28) * T;
        c.translate(cos(a * 2) * 36 * sin(a * 0.5), -68 * sin(a * 0.5));
      }
      SpiritActors.draw(
        c,
        { ...e, r: player ? r * 1.12 : r, hit: clamp(e.hit / hitScale) },
        e.freeze > 0 ? 0 : t,
      );
      if (e.veil) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        circle(c, x, y - 39, 90, '#722eff29');
        circle(c, x, y - 39, 90, '#ee92ffa4', 2);
        wheel(c, x, y - 39, 94, 'shade', t * 0.29, 0.53);
        c.restore();
      }
      if (player) {
        if (e.shield > 0) {
          circle(c, x, y - 17, 38, '#8efcff22');
          circle(c, x, y - 17, 38, '#9efbff99', 1.3);
          circle(c, x, y - 17, 36, '#e7ffff', 2, t * 1.75, t * 1.75 + 1.2);
        }
        if (kind === 'fire' || kind === 'storm')
          star(c, x + e.face * 28, y - 36, 8 + 2 * sin(6 * t), palette[kind][2], t, 0.45);
      } else {
        if ((kind === 'brute' || e.elite) && e.hp < e.max) {
          const w = r * 1.65,
            h = y + r * 0.86 + 5;
          line(c, x - w / 2, h, x + w / 2, h, 5, '#16081b');
          line(c, x - w / 2, h, x - w / 2 + w * clamp(e.hp / e.max), h, 3, e.elite ? '#ffc361' : '#ff638f');
        }
        if (e.freeze > 0) {
          circle(c, x, y, r * 1.21, '#72dfff73');
          star(c, x, y - r, r, '#d2faff');
        }
        if (e.root > 0) {
          circle(c, x, y + 7, r, '#9ef774', 2.2);
        }
        if (e.burn > 0 || e.zap > 0) {
          const col = e.burn > 0 ? '#ff7214' : '#17d9ff';
          c.globalCompositeOperation = 'lighter';
          glow(c, x, y, r * 2.1, col, 0.77);
          for (let i = 0; i < 3; i++) {
            const k = (t * 1.63 + hash(i)) % 1;
            star(
              c,
              x + cos(i * 7 + e.id) * r,
              y - k * r * 2.2,
              8 * sin(k * PI),
              col,
              e.zap ? t * 2 : 0.2,
              0.41,
            );
          }
        }
      }
      c.restore();
    }
    telegraph(c, e) {
      if (e.prep <= 0) return;
      c.save();
      c.translate(e.x, e.y);
      c.rotate(e.angle);
      const boss = e.kind === 'boss',
        w = e.r + 7,
        d = boss ? 434 : 256;
      c.fillStyle = '#ff0d4148';
      c.fillRect(0, -w, d, w * 2);
      for (const sign of [-1, 1]) line(c, 0, sign * w, d, sign * w, 2, '#ff4669');
      for (let i = 1; i < 6; i++) {
        const x = (d * (i - 0.16)) / 6 - e.prep * 32;
        line(c, x, -12, x + 12, 0, 2, '#ffb2bd');
        line(c, x, 12, x + 12, 0, 2, '#ffb2bd');
      }
      c.restore();
    }
    fxLayer(c, e, t, intensity) {
      const { x, y, r, kind, type } = e,
        k = clamp(1 - e.life / e.ttl),
        f = 1 - k,
        h = ease(k);
      const [base, main, light] = palette[kind] || palette.gold;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = f * intensity;
      if (type === 'arc') {
        lightning(c, k < 0.29 ? e.segments : e.second, kind, 1.3 - k * 0.65);
        for (const p of e.points) {
          glow(c, p.x, p.y, 35, main, 0.78);
          star(c, p.x, p.y, 19, light, 0.27, 0.56);
        }
      } else if (type === 'blast' || type === 'reaction' || type === 'slam') {
        glow(c, x, y, r * 1.6, base, 0.9);
        circle(c, x, y, r * h, main, 1 + f * 3);
        if (r > 45) circle(c, x, y, r * h * 0.84, light, 1.5);
        star(c, x, y, r * 0.68 * f, light, 0.42, 0.7);
        for (let i = 0; i < (e.heavy ? 20 : 9); i++) {
          const a = T * hash(i + 9),
            d = r * (0.47 + 0.6 * hash(i)) * h;
          const l = d * (0.44 + k * 0.54);
          line(
            c,
            x + cos(a) * l,
            y + sin(a) * l,
            x + cos(a) * d,
            y + sin(a) * d,
            1 + r * 0.051 * f,
            i % 2 ? main : light,
          );
        }
        if (type === 'reaction')
          lightning(
            c,
            arcPath(
              [
                { x: x - r * 0.77, y },
                { x, y: y - 27 },
                { x: x + r * 0.77, y },
              ],
              floor(t * 20),
            ),
            'storm',
            0.69,
          );
      } else if (type === 'die') {
        glow(c, x, y, r * 2.6, '#bf42eb', 0.67);
        star(c, x, y, r * 1.1 * f, '#ffcbff', k, 0.7);
      } else if (type === 'cast') {
        const a = atan2(e.to.y - y, e.to.x - x);
        glow(c, x, y, 52, main);
        for (let i = 0; i < 3; i++) curl(c, x, y, 57, a + (i * T) / 3 + h * 3, 2.5, 8, main);
      } else if (type === 'thorn' || type === 'freeze') {
        c.globalAlpha = clamp(f * 3);
        const frost = type === 'freeze',
          col = frost ? '#75dcff' : '#65ed95';
        const dist = r * ease(clamp(k * 4));
        circle(c, x, y, dist, col, 1.4);
        glow(c, x, y, r, col, 0.31 * f);
        for (let i = 0; i < 16; i++) {
          const a = (i * T) / 16,
            dx = x + cos(a) * dist * 0.78,
            dy = y + sin(a) * dist * 0.78;
          if (frost) star(c, dx, dy, 29 * hash(i + 23) + 8, '#b5f7ff', a + PI / 2, 0.19);
          else {
            c.beginPath();
            c.moveTo(dx, dy);
            c.quadraticCurveTo(dx - 17, dy - 18, dx + 7, dy - 24 - hash(i) * 30);
            c.lineWidth = 4;
            c.strokeStyle = col;
            c.stroke();
            star(c, dx - 5, dy - 20, 11, '#c9ff75', a, 0.45);
          }
        }
      } else if (type === 'portal') {
        wheel(c, x, y, 107 * h, 'shade', -t, 1);
        glow(c, x, y, 172, '#b13cff');
        star(c, x, y, 180, '#ffaaff', 0, 0.18);
      } else if (type === 'shock') {
        circle(c, x, y, r * h, '#a4dbff', f * 2);
      } else {
        const d = type === 'combo' ? 153 : 86;
        if (type === 'combo') c.globalAlpha *= 0.53;
        wheel(c, x, y, d * h, kind || 'gold', k * 1.66, 1);
        glow(c, x, y, d, main, 0.64);
        star(c, x, y, d * 0.62, light, 0, 0.15);
        for (let j = 0; j < 3; j++) curl(c, x, y, d * h, (j * T) / 3 + k * 5, 4, 12, main);
      }
      c.restore();
    }
    render(g, settings, aim) {
      const c = this.c,
        t = this.t,
        p = g.p;
      c.setTransform(this.canvas.width / 1280, 0, 0, this.canvas.height / 720, 0, 0);
      c.save();
      c.translate(-this.x, -this.y);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      const iw = this.img.naturalWidth,
        ih = this.img.naturalHeight;
      c.drawImage(
        this.img,
        (this.x * iw) / 1920,
        (this.y * ih) / 1080,
        (iw * 2) / 3,
        (ih * 2) / 3,
        this.x,
        this.y,
        1280,
        720,
      );
      if (g.phase >= 2) {
        c.fillStyle = g.phase === 2 ? '#28093424' : '#3303343a';
        c.fillRect(this.x, this.y, 1280, 720);
      }
      this.ambient(c, t);
      const visible = (e) =>
        e.x >= this.x - 100 && e.x <= this.x + 1380 && e.y > this.y - 105 && e.y < this.y + 859;
      for (const s of g.items) if (visible(s)) this.item(c, s, t);
      if (g.shrine) this.shrine(c, g.shrine, t);
      spectacle.draw(c, g.magic.forms, t, true);
      partyEffects(c, g, t, 0);
      for (const a of g.areas) this.area(c, a, t);
      duetAura(c, g, this.low, settings.flash);
      if (g.boss?.veil)
        for (const e of g.enemies) if (e.kind === 'crystal' && e.hp > 0) this.tether(c, g.boss, e, t);
      for (const e of g.enemies) if (e.kind !== 'boss' && e.prep > 0) this.telegraph(c, e);
      const actors = g.enemies.filter((e) => e.hp > 0 && visible(e));
      actors.push(p);
      actors.sort((a, b) => a.y - b.y);
      for (const a of this.afters) {
        c.save();
        c.globalAlpha = a.life * 1.6;
        c.globalCompositeOperation = 'lighter';
        SpiritActors.draw(c, a, t);
        c.restore();
      }
      for (const e of actors) if (e !== p && e.kind !== 'boss') this.actor(c, e, t);
      for (const o of g.orbs) {
        const a = atan2(o.y - p.y, o.x - p.x);
        circle(c, p.x, p.y, 81, palette[o.kind][1] + '90', 1.7, a - 1.4, a);
        comet(c, o.x, o.y, 8, a + PI / 2, o.kind, t);
      }
      if (p.ult > 0) {
        for (let i = 0; i < 2; i++) {
          const a = g.time * 3.6 + i * PI,
            x = p.x + 77 * cos(a),
            y = p.y + 77 * sin(a),
            kind = i ? 'storm' : 'fire';
          c.save();
          c.globalAlpha = 0.68;
          Actors.draw(c, { ...p, x, y, kind, r: 11, cast: 0.86 }, t);
          c.globalCompositeOperation = 'lighter';
          glow(c, x, y - 15, 52, palette[kind][1], 0.69);
          circle(c, p.x, p.y, 77, palette[kind][1], 2.3, a - 2, a);
          c.restore();
        }
      }
      for (const a of g.areas) this.core(c, a, t);
      spectacle.draw(c, g.magic.forms, t, false);
      partyEffects(c, g, t, 1);
      for (const s of g.shots)
        if (!s.enemy && visible(s)) {
          if (s.bird) phoenix(c, s, t);
          else comet(c, s.x, s.y, s.r, s.a, s.kind, t);
        }
      for (const e of this.fx) {
        // Keep the boss silhouette visible under stacked fireballs and procs.
        const crowd = g.isBoss && Math.hypot(e.x - g.boss.x, e.y - g.boss.y) < 108;
        if (!spectacle.ornament(c, e, t)) this.fxLayer(c, e, t, crowd ? 0.22 : 1);
      }
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const a of this.particles) {
        const [, main, light] = palette[a.kind] || palette.gold,
          ratio = a.life / a.ttl,
          r = a.r * sqrt(ratio),
          col = a.shape < 3 ? main : light;
        const dense = g.isBoss && abs(a.x - g.boss.x) < 85 && abs(a.y - g.boss.y) < 78;
        c.globalAlpha = clamp(ratio * 2) * (dense ? 0.28 : 1);
        if (!a.shape) {
          glow(c, a.x, a.y, r * 6, main, 0.72);
          star(c, a.x, a.y, r * 2, col, a.spin + t, 0.5);
        } else if (a.shape === 1) circle(c, a.x, a.y, r * 0.7, col);
        else line(c, a.x, a.y, a.x - a.vx * 0.047, a.y - a.vy * 0.047, r * 0.81, col);
      }
      c.restore();
      // Critical silhouettes and incoming projectiles stay visible through allied spells.
      partyEffects(c, g, t, 2);
      if (g.boss?.hp > 0) this.actor(c, g.boss, t);
      this.actor(c, p, t, true);
      for (const s of g.shots)
        if (s.enemy && visible(s)) {
          circle(c, s.x, s.y, s.r + 2.8, '#260021');
          glow(c, s.x, s.y, 27, '#ff104d', 0.98);
          circle(c, s.x, s.y, s.r, '#fb125f');
          circle(c, s.x, s.y, s.r, '#ffa0cd', 2);
          star(c, s.x, s.y, s.r * 0.83, '#fff2ee', t, 0.74);
        }
      if (g.boss?.prep > 0) this.telegraph(c, g.boss);
      if (aim) {
        const col = palette[p.kind][2];
        circle(c, aim.x, aim.y, 15, col, 1.4);
        for (let i = 0; i < 4; i++) {
          const a = (i * PI) / 2 + t * 0.8;
          line(c, aim.x + cos(a) * 11, aim.y + sin(a) * 11, aim.x + cos(a) * 20, aim.y + sin(a) * 20, 2, col);
        }
      }
      c.restore();
      const edge = c.createRadialGradient(640, 352, 230, 640, 352, 748);
      edge.addColorStop(0, '#03071a00');
      edge.addColorStop(0.75, '#02081c22');
      edge.addColorStop(1, '#010718a1');
      c.fillStyle = edge;
      c.fillRect(0, 0, 1280, 720);
      if (this.red > 0.01 || p.hp < 26) {
        const v = c.createRadialGradient(640, 360, 200, 640, 360, 712);
        v.addColorStop(0, '#ac002600');
        v.addColorStop(1, '#ea113b');
        c.save();
        c.globalAlpha = this.red + (p.hp < 26 ? 0.19 + 0.08 * cos(t * 4) : 0);
        c.fillStyle = v;
        c.fillRect(0, 0, 1280, 720);
        c.restore();
      }
      if (this.light > 0.001 && settings.flash) {
        c.save();
        c.globalAlpha = this.light;
        c.fillStyle = '#fff0cf';
        c.fillRect(0, 0, 1280, 720);
        c.restore();
      }
      const gpu = this.gpu;
      let active =
        gpu.ok && settings.bloom !== 'off' && (settings.bloom === 'on' || (!gpu.software && !this.low));
      if (active) {
        gpu.waves.fill(0);
        gpu.lenses.fill(0);
        let i = 0;
        if (settings.shake)
          for (const f of this.fx)
            if (f.type === 'shock' && i < 16) {
              const u = f.life / f.ttl;
              gpu.waves.set([f.x - this.x, f.y - this.y, f.r * (1 - u * u), u * f.strength], i);
              i += 4;
            }
        i = 0;
        for (const form of g.magic.forms) {
          if (i >= 12) break;
          if (form.id === 'abyss' || form.id === 'dragon') {
            const at = form.id === 'abyss' ? form.to : form.trail.at(-1);
            const fade = clamp(form.life * 4) * clamp(form.age * 4);
            gpu.lenses.set(
              [
                at.x - this.x,
                at.y - this.y,
                form.id === 'abyss' ? 171 : 93,
                (form.id === 'abyss' ? 0.86 : -0.87) * fade,
              ],
              i,
            );
            i += 4;
          }
        }
        for (const a of g.areas)
          if (a.delay <= 0 && a.team === 'ally' && i < 12) {
            gpu.lenses.set(
              [
                a.x - this.x,
                a.y - this.y,
                a.r,
                clamp(a.life * 3) * clamp(a.age * 5) * (a.kind === 'fire' ? -1 : 1),
              ],
              i,
            );
            i += 4;
          }
        try {
          active = gpu.draw(this.canvas, t, settings.flash ? 0.86 : 0.49);
        } catch (err) {
          active = gpu.ok = false;
          console.warn('Using Canvas 2D', err);
        }
      }
      gpu.canvas.hidden = !active;
      this.canvas.style.visibility = active ? 'hidden' : 'visible';
      this.active = active;
    }
    drawText(canvas) {
      const c = canvas.getContext('2d');
      c.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0);
      c.clearRect(0, 0, 1280, 720);
      for (const n of this.texts) {
        const u = n.age / 0.69,
          crit = n.crit,
          big = crit || n.kind === 'heal' || n.kind === 'hurt';
        const x = n.x - this.x + n.drift * u,
          y = n.y - this.y - ease(u) * 35;
        if (x < 0 || x > 1280 || y < 0 || y > 720) continue;
        const size = (big ? 23 : 15) * (1 + 0.24 * Math.exp(-u * 11) - 0.17 * u);
        const col =
          n.kind === 'heal'
            ? '#89ffba'
            : n.kind === 'hurt'
              ? '#ff8295'
              : crit
                ? '#ffe35a'
                : n.kind === 'storm'
                  ? '#bbfaff'
                  : '#fff1d2';
        c.globalAlpha = clamp((1 - u) * 2.6) * clamp((y - 62) / 64, 0.15, 1);
        label(c, n.label, x, y, Math.round(size), col, big ? 3.9 : 3);
      }
      c.globalAlpha = 1;
    }
  }
  function label(c, s, x, y, size, col, stroke = 3.8) {
    c.font = 'bold ' + size + 'px "Georgia","Microsoft YaHei",sans-serif';
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.strokeStyle = '#110e20d9';
    c.lineWidth = stroke;
    c.strokeText(s, x, y);
    c.fillStyle = col;
    c.fillText(s, x, y);
  }
  window.Effects = Effects;
})();

// Deterministic spell ornaments. Each point on a trail belongs to the corresponding combat form.
window.makeSpectacle = function ({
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
}) {
  const { PI, sin, cos, max, min, hypot, atan2, abs, floor, pow } = Math,
    T = PI * 2;
  const sat = (x) => max(0, min(1, x)),
    ease = (x) => 1 - (1 - sat(x)) ** 3;
  const ice = '#97ebff',
    gold = '#ffcc59',
    cream = '#fff2b6',
    aqua = '#38efff',
    blue = '#4372ff',
    white = '#fffeec';
  const spectrum = ['#ff397d', '#ff7624', '#ffe243', '#55ff91', '#1ef4ff', '#488dff', '#cc6aff'];
  function poly(c, fill, ...pts) {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  function ellipse(c, x, y, w, h, rot, col, thick = 1) {
    c.beginPath();
    c.ellipse(x, y, w, h, rot, 0, T);
    c.strokeStyle = col;
    c.lineWidth = thick;
    c.stroke();
  }
  function orient(c, a, b) {
    c.translate(a.x, a.y);
    c.rotate(atan2(b.y - a.y, b.x - a.x));
    return hypot(b.x - a.x, b.y - a.y);
  }
  // Finite ribbons with tapered tips let the swing read as a cutting edge.
  function slash(c, r, a, span, thick, color, slant = 1) {
    c.save();
    c.rotate(a);
    c.scale(1, slant);
    c.beginPath();
    for (let i = 0; i <= 38; i++) {
      const t = i / 38,
        v = span * (t - 0.5),
        d = r + sin(t * PI) * thick * 0.18;
      c.lineTo(cos(v) * d, sin(v) * d);
    }
    for (let i = 38; i >= 0; i--) {
      const t = i / 38,
        v = span * (t - 0.5),
        d = max(0, r - sin(t * PI) * thick);
      c.lineTo(cos(v) * d, sin(v) * d);
    }
    c.fillStyle = color;
    c.fill();
    c.restore();
  }
  function glitter(c, x, y, r, n, t, col, slow = false) {
    c.save();
    c.translate(x, y);
    for (let i = 0; i < n; i++) {
      const seed = hash(i + 295),
        v = (t * (slow ? 0.58 : 1.5) + seed) % 1;
      const a = hash(i + 834) * T + (slow ? -0.6 : 0.49) * v,
        d = r * (0.18 + 0.85 * hash(i)) * v ** 0.53;
      const dx = d * cos(a),
        dy = d * sin(a) - v * v * 22;
      if (i % 4 === 0) star(c, dx, dy, (3 + 7 * seed) * sin(v * PI), col, t + i, 0.48);
      else
        line(c, dx, dy, dx + cos(a) * r * 0.079, dy + sin(a) * r * 0.079 - 4, 1.5 * sin(v * PI) + 0.16, col);
    }
    c.restore();
  }
  function beam(c, x1, y1, x2, y2, w, outer, inner, t, sparks = 0) {
    const d = hypot(x2 - x1, y2 - y1);
    if (d < 1 || w < 0.1) return;
    c.save();
    c.translate(x1, y1);
    c.rotate(atan2(y2 - y1, x2 - x1));
    const g = c.createLinearGradient(0, -w * 1.45, 0, w * 1.45);
    for (const [v, col] of [
      [0, outer + '00'],
      [0.26, outer + '37'],
      [0.36, outer + 'b9'],
      [0.48, inner + 'd9'],
      [0.5, white],
      [0.52, inner + 'da'],
      [0.64, outer + 'bd'],
      [0.74, outer + '38'],
      [1, outer + '00'],
    ])
      g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, -w * 1.45, d, 2.9 * w);
    line(c, 0, 0, d, 0, max(1, w * 0.116), inner);
    if (sparks) {
      for (let i = 0; i < sparks; i++) {
        const u = (t * (2 + hash(i)) + hash(i + 8)) % 1,
          dx = u * d,
          v = (i % 2 ? 1 : -1) * (hash(i + 205) * 0.85 + 0.27);
        const y = w * v;
        line(
          c,
          dx,
          y,
          dx + min(d - dx, 16 + 63 * hash(i + 4)),
          y * 0.96,
          0.7 + hash(i) * 1.7,
          i % 3 === 0 ? inner : outer,
        );
        if (i % 5 === 0) star(c, dx, y, 9 * sin(u * PI), white, PI / 2, 0.23);
      }
    }
    c.restore();
  }
  function events(fx, e) {
    const { x, y, a, type, kind } = e;
    switch (type) {
      case 'slash': {
        fx.add(e, 0.29);
        const dir = a + (e.combo === 0 ? -0.58 : e.combo === 1 ? 0.58 : 0);
        fx.burst(x + cos(dir) * 96, y + sin(dir) * 96, 'light', 11, 139, 0.28, 2.2, dir, 2.45);
        break;
      }
      case 'step':
        fx.burst(x, y, 'light', 19, 257, 0.49, 3.4, a + PI, 1.38);
        fx.burst(e.end.x, e.end.y, 'gold', 16, 252, 0.44, 3);
        fx.shock(e.end, 113, 0.4);
        fx.impact(3);
        break;
      case 'radiate':
        fx.add(e, e.heavy ? 0.51 : 0.28);
        fx.burst(x, y, kind, min(59, Math.ceil(e.r * 0.31)), e.r * 2.7, 0.46, 3.35);
        if (e.heavy) {
          fx.shock(e, e.r * 1.26, 0.84);
          fx.impact(5.5);
        }
        break;
      case 'seal':
        fx.burst(x, y, kind, e.automatic ? 10 : 22, 189, 0.58, 3.2);
        if (!e.automatic) fx.add(e, 0.48);
        break;
      case 'beam':
        fx.shock(e, 281, 1);
        fx.impact(10);
        fx.burst(x, y, 'light', 62, 409, 0.7, 4.4);
        break;
      case 'judgement':
        fx.burst(x, y, 'gold', 41, 251, 0.72, 3.3);
        break;
    }
  }
  function ornament(c, e, t) {
    if (!['slash', 'radiate', 'seal'].includes(e.type)) return false;
    const u = 1 - e.life / e.ttl,
      k = ease(u),
      v = 1 - u;
    c.save();
    c.translate(e.x, e.y);
    c.globalCompositeOperation = 'lighter';
    if (e.type === 'slash') {
      c.translate(0, -13);
      c.rotate(e.a);
      c.globalAlpha = sat(v * 1.55);
      if (e.combo === 2) {
        beam(c, -19, 0, 178 * k, 0, v * 23, blue, cream, t, 12);
        star(c, 136 * k, 0, 31 * v, cream, 0, 0.41);
      } else {
        if (e.combo === 1) c.scale(1, -1);
        const a = -1.14 + 2.28 * ease(u * 1.64),
          span = 2.52 * ease(u * 2.15);
        const mid = a - span / 2,
          r = e.r * (0.86 + 0.14 * k);
        slash(c, r - 8, mid, span, 35, blue + '89');
        slash(c, r + 4, mid, span * 1.04, 16, aqua + 'ca');
        slash(c, r, mid, span, 8, gold);
        slash(c, r + 7, mid, span * 0.91, 2.25, white);
        slash(c, r * 0.74, mid - 0.05, span * 0.92, 4, gold);
        slash(c, 1.13 * r, mid + 0.11, span * 0.82, 1.65, ice);
        for (let j = 0; j < 15; j++) {
          const ang = a - span * hash(j + 87),
            d = r * (0.74 + hash(j) * 0.48);
          star(c, d * cos(ang), d * sin(ang), 3 + 5 * hash(j + 448), j % 2 ? gold : ice, ang, 0.38);
        }
        const hx = r * cos(a),
          hy = r * sin(a);
        glow(c, hx, hy, 43, gold, 0.72);
        star(c, hx, hy, 25, white, a, 0.4);
      }
    } else {
      const r = (e.r || 72) * k,
        [base, main, light] = palette[e.kind];
      c.globalAlpha = v * 0.9;
      glow(c, 0, 0, r * 1.35, base, 0.62);
      circle(c, 0, 0, r, main, 0.75 + v * 2);
      if (e.type === 'seal' || e.heavy) wheel(c, 0, 0, r * 0.94, e.kind, t * 0.6, 0.78);
      for (let i = 0; i < 5; i++)
        slash(c, r * (0.84 + hash(i) * 0.24), k * 2 + (i * T) / 5, 1.02, r * 0.07, i % 2 ? light : main);
      if (e.type !== 'seal') star(c, 0, 0, r * v * 0.56, light, 0.22, 0.37);
    }
    c.restore();
    return true;
  }
  function drawEdge(c, f, t) {
    const u = f.age / f.span;
    c.translate(f.x, f.y - 9);
    c.rotate(f.a);
    c.globalAlpha = sat((1 - u) * 4) * sat(u * 14);
    c.globalCompositeOperation = 'lighter';
    c.scale(f.scale, f.scale);
    c.translate(-66, 0);
    slash(c, 74, 0, 2.56, 27, blue + 'b8');
    slash(c, 74, 0, 2.45, 12, ice);
    slash(c, 79, 0, 2.84, 5, gold);
    slash(c, 81, 0, 2.6, 2.1, white);
    for (let i = 0; i < 23; i++) {
      const a = hash(i + 91) * 2.36 - 1.18,
        v = (t * 3.5 + hash(i)) % 1,
        x = cos(a) * 70 - 92 * v,
        y = sin(a) * 74;
      line(c, x, y, x + 30 * sin(PI * v), y, 1.4, i % 2 ? blue : cream);
    }
    star(c, 80, 0, 24, white, t, 0.35);
  }
  function drawStep(c, f, t) {
    const u = f.age / f.span,
      k = ease(u * 3.2),
      w = 1 - u;
    const d = orient(c, f.from, f.end);
    c.translate(0, -10);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = sat(w * 1.55);
    beam(c, -18, 0, d * k + 22, 0, (35 + 7 * f.index) * w, blue, cream, t, 24);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(1, sign);
      c.beginPath();
      c.moveTo(-28, 11);
      c.bezierCurveTo(d * 0.28, 82, d * 0.62, -48, d * k + 42, 26);
      c.quadraticCurveTo(d * 0.4, -17, -28, 13);
      c.fillStyle = sign > 0 ? gold + '8a' : aqua + '84';
      c.fill();
      c.restore();
    }
    star(c, d * k, 0, 66 * w, white, 0.54, 0.21);
    star(c, d * k, 0, 66 * w, ice, -0.54, 0.21);
  }
  // A broad faceted blade with a solar guard; the tip is at the local origin.
  function greatsword(c, scale) {
    c.save();
    c.scale(scale, scale);
    glow(c, 0, -115, 221, blue, 0.76);
    poly(c, '#72d8ff', 0, 0, -26, -39, -22, -211, 22, -211, 26, -39);
    poly(c, '#fff5a5', 0, -6, -19, -43, -17, -207, 17, -207, 19, -43);
    poly(c, '#eb9a23', 0, -22, 0, -208, -16, -207, -14, -52);
    poly(c, '#fffff0', 0, -11, -5, -53, 0, -202, 6, -48);
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      line(c, 21, -205, 24, -41, 3, white);
      for (let i = 0; i < 3; i++) {
        const w = 92 - 14 * i,
          y = -257 + 20 * i;
        poly(c, '#f5a128', 4, -226, w, y, w - 26, y + 32, 8, -196);
        poly(c, '#fff6ba', 9, -218, w - 4, y + 4, w - 27, y + 21, 12, -208);
      }
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      const y = -69 - i * 32;
      poly(c, '#ffe491', 0, y + 12, -6, y, 0, y - 12, 6, y);
      poly(c, '#2968d6', 0, y + 8, -3, y, 0, y - 8, 3, y);
      star(c, 0, y, 5, white);
    }
    for (const s of [-1, 1]) {
      line(c, s * 16, -190, s * 19, -56, 1.5, white);
      line(c, s * 16, -156, s * 6, -142, 2, '#ffc859');
      line(c, s * 16, -186, s * 6, -172, 2, '#ffc859');
    }
    line(c, 0, -218, 0, -292, 14, gold);
    line(c, 0, -218, 0, -284, 6, '#1468cc');
    for (let i = 0; i < 5; i++) line(c, -5, -238 - i * 10, 5, -242 - i * 10, 2, cream);
    circle(c, 0, -214, 26, '#cf7d16');
    circle(c, 0, -214, 22, cream);
    circle(c, 0, -214, 16, '#187bff');
    circle(c, 0, -295, 9, gold);
    star(c, 0, -214, 23, white, 0, 0.71);
    c.globalCompositeOperation = 'lighter';
    glow(c, 0, -214, 73, ice, 0.83);
    star(c, 0, -295, 17, white);
    c.restore();
  }
  function judgement(c, f, t) {
    const age = f.age;
    c.save();
    c.translate(f.to.x, f.to.y);
    if (age < 1.28) {
      const a = sat((1.28 - age) * 4);
      c.globalAlpha = a;
      c.save();
      c.scale(1, 0.64);
      wheel(c, 0, 0, 172 * ease(age * 3), 'gold', -t, 0.93);
      wheel(c, 0, 0, 129 * ease(age * 3), 'light', t * 1.25, 0.75);
      c.restore();
      c.globalCompositeOperation = 'lighter';
      glitter(c, 0, 0, 213, 70, t, gold);
      for (let i = 0; i < 29; i++) {
        const k = (age * 1.3 + hash(i)) % 1,
          x = 133 * sin(i * 19.3),
          y = -281 * k;
        line(c, x, y, x, y - 42 * sin(k * PI), 0.72 + hash(i), i % 2 ? gold : ice);
      }
      for (let sign of [-1, 1]) {
        c.save();
        c.scale(sign, 1);
        for (let j = 0; j < 7; j++) {
          const v = sat((age - 0.39) * 3.2),
            w = 84 + 131 * v - j * 12,
            y = -209 + j * 21;
          poly(c, j % 2 ? '#66ddff77' : '#eeb54a77', 3, -53, w, y - 46 * v, w - 22, y + 1, 10, -24);
          line(c, 4, -50, w, y - 46 * v, j % 2 ? 1 : 2, j % 2 ? ice : cream);
          star(c, w, y - 46 * v, 9, cream, t, 0.43);
        }
        c.restore();
      }
      c.translate(0, -436 * (1 - sat(age / 0.68) ** 2));
      c.globalCompositeOperation = 'source-over';
      greatsword(c, 1);
      c.globalCompositeOperation = 'lighter';
      if (age > 0.665) {
        const k = ease((age - 0.665) * 3);
        glow(c, 0, 0, 161, gold, 0.77);
        star(c, 0, 0, 168 * k, white, PI / 2, 0.19);
      }
    }
    c.restore();
    if (age < 0.95) return;
    const v = sat((age - 0.95) * 7) * sat(f.life * 6),
      w = f.r * 0.91 * (0.94 + 0.07 * cos(39 * t)) * v;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = v;
    beam(c, f.x, f.y, f.end.x, f.end.y, w, '#174dff', cream, t, 62);
    const breaks = [
      { x: f.x, y: f.y },
      { x: (f.x + f.end.x) / 2, y: (f.y + f.end.y) / 2 },
      { x: f.end.x, y: f.end.y },
    ];
    for (const sign of [-1, 1]) {
      const side = breaks.map((p, i) => ({
        x: p.x - sin(f.a) * w * sign * (0.77 + i * 0.14),
        y: p.y + cos(f.a) * w * sign * (0.77 + i * 0.14),
      }));
      lightning(c, arcPath(side, floor(t * 14), 1.46), sign === 1 ? 'light' : 'gold', 0.81);
    }
    const d = orient(c, f, f.end);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      for (let j = 0; j < 59; j++) {
        const x = (d * j) / 58,
          y = sin((i * PI) / 2 + t * 12 - x * 0.012) * w * (0.58 + i * 0.156);
        c.lineTo(x, y);
      }
      c.strokeStyle = i % 2 ? gold : ice;
      c.lineWidth = i % 2 ? 2.3 : 1.4;
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const v = (t * 1.8 + i / 8) % 1;
      ellipse(c, d * v, 0, 14, w * (0.65 + v * 0.68), 0, i % 2 ? ice + '8d' : gold + 'bb', 2);
    }
    star(c, 25, 0, 123, white, 0.05, 0.28);
  }
  function crystal(c, x, y, r, h, col) {
    poly(c, col, x, y - h, x + r, y - h * 0.25, x, y + h * 0.44, x - r, y - h * 0.25);
    poly(c, '#ffffffd0', x, y - h, x - r, y - h * 0.25, x, y + h * 0.44, x - r * 0.39, y - h * 0.25);
    poly(c, '#254dc5a0', x + r, y - h * 0.25, x, y + h * 0.44, x, y - h * 0.25);
    line(c, x, y - h, x + r, y - h * 0.25, 1.35, white);
  }
  function prism(c, f, t) {
    if (!f.rays) return;
    const v = f.age / f.span,
      k = sat((1 - v) * 7) * sat(v * 8),
      n = sat((v - 0.59) * 8);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = k;
    beam(c, f.x, f.y - 11, f.gem.x, f.gem.y, 12, '#944aff', ice, t);
    if (v < 0.73) {
      for (let i = 0; i < 7; i++) {
        const d = f.rays[i];
        c.globalAlpha = k * (1 - 0.84 * n) * 0.79;
        beam(c, f.gem.x, f.gem.y, d.x, d.y, 14 - 6 * n, spectrum[i], spectrum[i], t + i, 9);
      }
    }
    c.globalAlpha = k;
    if (n > 0) {
      const d = f.rays[3];
      beam(c, f.gem.x, f.gem.y, d.x, d.y, 55 * n, '#ae45ff', white, t, 34);
    }
    c.translate(f.gem.x, f.gem.y);
    wheel(c, 0, 0, 59, 'prism', t * 1.6, 0.69);
    glow(c, 0, 0, 88, '#995fff', 0.87);
    c.globalCompositeOperation = 'source-over';
    crystal(c, 0, 10, 18, 39, '#dc8aff');
    star(c, 0, 0, 18, white, t, 0.39);
  }
  function lotus(c, f, t) {
    const u = f.age / f.span;
    c.translate(f.to.x, f.to.y);
    c.globalAlpha = sat(f.life * 2.6);
    c.scale(1, 0.84);
    glow(c, 0, 0, 237, '#08d595', 0.76);
    wheel(c, 0, 0, 171 * ease(f.age * 2.3), 'lotus', t * 0.21, 0.71);
    c.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 3; j++) {
      c.save();
      c.rotate(t * (j % 2 ? 0.31 : -0.23));
      const count = 14 - j * 3;
      for (let i = 0; i < count; i++) {
        c.rotate(T / count);
        const r = (152 - j * 34 + 6 * cos(t * 6 + i * 0.31)) * ease(f.age * 2.3 - 0.15 * j);
        if (r < 1) continue;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(14, -r * 0.56, 33, -r * 0.63, 0, -r);
        c.bezierCurveTo(-33, -r * 0.63, -14, -r * 0.56, 0, 0);
        c.fillStyle = ['#22ff9f22', '#ff41892b', '#ff499438'][j];
        c.fill();
        c.strokeStyle = ['#52ffc281', '#ff749d9a', '#ffadbfbc'][j];
        c.lineWidth = 1.8;
        c.stroke();
        star(c, 0, -r, 8, j ? cream : aqua, t, 0.41);
      }
      c.restore();
    }
    glitter(c, 0, -12, 164, 38, t, '#ffc9e5', true);
    star(c, 0, 0, 37, white, t, 0.51);
    for (let i = 0; i < 26; i++) {
      const k = (hash(i) + u * 1.7) % 1,
        a = T * hash(i + 60) + k;
      const x = 141 * cos(a),
        y = 141 * sin(a) - k * 122;
      c.save();
      c.translate(x, y);
      c.rotate(a + t);
      c.globalAlpha *= sin(k * PI);
      c.fillStyle = i % 2 ? '#ff87b6' : '#ffbbd4';
      c.beginPath();
      c.moveTo(0, -10);
      c.quadraticCurveTo(10, 3, 1, 9);
      c.quadraticCurveTo(-7, 1, 0, -10);
      c.fill();
      c.restore();
    }
  }
  function abyss(c, f, t) {
    const u = f.age / f.span,
      u2 = sat((0.92 - u) * 9),
      k = u2 * ease(u * 4);
    if (!k) return;
    c.translate(f.to.x, f.to.y);
    c.scale(k, k);
    glow(c, 0, 0, 233, '#5800e6', 0.83);
    circle(c, 0, 0, 153, '#140e42ae');
    c.save();
    c.globalCompositeOperation = 'lighter';
    wheel(c, 0, 0, 172, 'shade', t * 0.82, 0.62);
    for (let i = 0; i < 9; i++)
      curl(
        c,
        0,
        0,
        193 - i * 5,
        t * (3 + i * 0.1) + (T * i) / 9,
        -4.76,
        9 + i,
        i % 2 ? '#be47ff9b' : '#476bff9b',
      );
    for (let i = 0; i < 83; i++) {
      const v = (hash(i) + t * 0.63) % 1,
        a = hash(i + 5) * T + v * 3.5,
        d = 204 - 165 * v;
      const x = d * cos(a),
        y = d * sin(a);
      star(c, x, y, (3 + hash(i + 71) * 8) * sin(v * PI), i % 4 ? '#be88ff' : white, a, 0.34);
    }
    c.restore();
    c.rotate(-0.33);
    const size = 43 + u * 17 + min(12, f.absorbed);
    circle(c, 0, 0, size + 4, '#bb71ff');
    circle(c, 0, 0, size + 1, '#f8ecff');
    circle(c, 0, 0, size, '#08031a');
    glow(c, 0, 0, size, '#04010c');
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) ellipse(c, 0, 0, 84 + i * 9, 12 + i * 2, 0.04 * i, '#b363ffbb', 2.7);
    star(c, 82, 5, 27, '#ffcfff', t, 0.33);
  }

  function rain(c, f, t) {
    const icefall = f.id === 'blizzard';
    c.save();
    c.globalCompositeOperation = 'lighter';
    if (icefall) {
      wheel(c, f.to.x, f.to.y, 164, 'frost', t * 0.4, sat(f.life * 3) * 0.72);
      glitter(c, f.to.x, f.to.y, 185, 58, t, white, true);
    }
    for (const d of f.drops) {
      const k = d.age / 0.29;
      if (k > 2.83) continue;
      c.save();
      c.translate(d.x, d.y);
      c.globalAlpha = sat((2.83 - k) * 0.89);
      if (k < 1) {
        circle(c, 0, 0, k * 55, icefall ? ice : gold, 1.9);
        star(c, 0, 0, 17 * k, white, 0.24, 0.57);
        if (icefall) {
          c.rotate(-0.39);
          c.translate(0, -333 * (1 - k * k));
          beam(c, 0, 0, 0, -139, 18, blue, ice, t, 9);
          crystal(c, 0, -20, 12, 77, ice);
        } else {
          for (let i = -2; i <= 2; i++) line(c, i * 9, 4, i * 9, -k * 108, 1, gold + '94');
        }
      } else if (icefall) {
        c.globalCompositeOperation = 'source-over';
        for (let i = -2; i <= 2; i++) {
          c.save();
          c.rotate(i * 0.32);
          crystal(
            c,
            0,
            -21,
            9 + (i % 2) * 2,
            (79 - abs(i) * 17) * ease((k - 1) * 6),
            i % 2 ? '#5ac7ff' : '#c2fbff',
          );
          c.restore();
        }
        c.globalCompositeOperation = 'lighter';
        glow(c, 0, -8, 72, blue, 0.88);
      } else {
        const seed = floor(t * 14) + d.index;
        const x1 = sin(d.index) * 123;
        if (k < 2.29) {
          wheel(c, 0, 0, 68, 'gold', -t * 0.82, 0.72);
          glitter(c, 0, -2, 105, 17, t, gold);
          beam(c, x1, -550, 0, 0, 22 * sat(2.05 - k), gold, cream, t, 9);
          lightning(
            c,
            arcPath(
              [
                { x: x1, y: -550 },
                { x: -32, y: -127 },
                { x: 0, y: 0 },
              ],
              seed,
              1.76,
            ),
            'gold',
            1.35,
          );
          lightning(
            c,
            arcPath(
              [
                { x: -39, y: -143 },
                { x: 56, y: -12 },
              ],
              seed + 72,
            ),
            'light',
            0.66,
          );
        }
        star(c, 0, 0, 68 * sat(2.3 - k), cream, 0, 0.4);
        glow(c, 0, 0, 66, gold);
      }
      c.restore();
    }
    c.restore();
  }
  function scythes(c, f, t) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = sat(f.life * 6);
    for (const b of f.blades) {
      c.save();
      for (let i = 1; i < b.trail.length; i++) {
        const v = i / b.trail.length,
          p = b.trail[i - 1],
          q = b.trail[i];
        line(c, p.x, p.y, q.x, q.y, 28 * v, '#843dff4c');
        line(c, p.x, p.y, q.x, q.y, 5 * v, '#b790ff8c');
        star(c, p.x + 19 * sin(t * 6 + i), p.y + 15 * cos(t * 7 + i), 6 * v, ice, t, 0.53);
      }
      c.translate(b.x, b.y);
      c.rotate(t * 13 + b.i * 1.45);
      glow(c, 0, 0, 76, '#7c48ff', 0.63);
      slash(c, 41, 0, 4.14, 16, '#9954ff');
      slash(c, 41, 0, 4.44, 6, ice);
      slash(c, 33, 0, 3.4, 3, white);
      slash(c, 45, PI, 2.82, 2, '#af99ff');
      star(c, 0, 0, 14, white, t, 0.59);
      c.restore();
    }
  }
  // Chinese constellation dragons follow the path swept by their actual collision volume.
  function dragon(c, f, t) {
    const pts = f.trail,
      n = pts.length;
    if (n < 2) return;
    const fire = f.id === 'dragon';
    const base = fire ? '#ff4615' : '#13a7ee',
      mid = fire ? '#ffaf34' : '#51ffef',
      core = fire ? '#fff3ac' : '#c0ffff';
    const dark = fire ? '#a12c21' : '#07588f';
    c.globalAlpha = sat(f.life * 5.5);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 1; i < n; i++) {
      const v = i / n,
        p = pts[i],
        q = pts[i - 1],
        a = atan2(p.y - q.y, p.x - q.x),
        side = i % 2 ? 1 : -1;
      const dx = cos(a + side * 1.99),
        dy = sin(a + side * 1.99),
        h = (16 + hash(i + 31) * 31) * v;
      // Spray and embers peel off along the two sides of the wake.
      c.save();
      c.translate(p.x, p.y);
      c.rotate(a);
      for (let j = 0; j < 3; j++) {
        const k = (t * 1.98 + hash(3 * i + j + 112)) % 1,
          x = -k * 69,
          y = (13 + k * 48) * side * v;
        c.globalAlpha = 0.62 * v * sin(PI * k);
        if (fire) {
          line(c, x, y, x - 18, y - side * 8, 1.7, mid);
          if (j === 0) star(c, x, y, 6, cream, 1.1, 0.35);
        } else {
          circle(c, x, y, 1.2 + 4.2 * k, ice, 1.12);
          circle(c, x - 1, y - 1, 1.25, white);
        }
      }
      if (i % 3 === 0) {
        c.scale(v, side * v);
        c.globalAlpha = 0.72;
        c.fillStyle = fire ? '#ff420e' : '#19a9d8';
        c.beginPath();
        c.moveTo(0, 7);
        c.quadraticCurveTo(-25, 63, -54, 23 + 13 * cos(t * 16 + i));
        c.quadraticCurveTo(-23, 31, -13, 3);
        c.fill();
      }
      c.restore();
      glow(c, p.x, p.y, 37 * v, base, 0.42);
      if (i % 2 === 0) {
        poly(
          c,
          base + 'ad',
          p.x + sin(a) * v * 12,
          p.y - cos(a) * v * 12,
          p.x + dx * h,
          p.y + dy * h,
          p.x - sin(a) * v * 12,
          p.y + cos(a) * v * 12,
        );
        star(c, p.x + dx * h, p.y + dy * h, (2 + 7 * hash(i)) * v, mid, t, 0.53);
      }
    }
    c.restore();
    for (let i = 1; i < n; i++) {
      const p = pts[i],
        q = pts[i - 1],
        a = atan2(p.y - q.y, p.x - q.x),
        v = i / n;
      line(c, p.x, p.y, q.x, q.y, v * 36, mid);
      line(c, p.x, p.y, q.x, q.y, v * 31, dark);
      line(c, p.x, p.y, q.x, q.y, v * 23, base);
      if (i % 2) {
        c.save();
        c.translate(q.x, q.y);
        c.rotate(a);
        slash(c, 14 * v, 0, PI, 5, mid);
        line(c, 7 * v, -11 * v, -5 * v, -9 * v, 2, core);
        c.restore();
      }
    }
    const p = pts.at(-1),
      q = pts.at(-2);
    c.translate(p.x, p.y);
    c.rotate(atan2(p.y - q.y, p.x - q.x));
    c.scale(1 + 0.08 * cos(t * 13), 1 + 0.04 * sin(t * 15));
    for (const s of [-1, 1]) {
      c.save();
      c.scale(1, s);
      for (let i = 0; i < 5; i++) {
        const x = -48 - i * 5,
          y = 45 - i * 5 + 5 * sin(t * 15 + i);
        poly(c, i % 2 ? base : mid, 7 - i * 4, 16, x, y, -16 - i * 6, 5);
      }
      const horn = fire ? gold : cream;
      line(c, 1, 13, -31, 36, 5, horn);
      line(c, -31, 36, -56, 35, 3, horn);
      line(c, -24, 31, -24, 44, 3, horn);
      line(c, -24, 44, -39, 51, 1.85, horn);
      poly(c, dark, -29, 0, -12, 24, 9, 21, 26, 10, 44, 8, 44, -1);
      poly(c, base, -19, -1, -12, 21, 4, 17, 21, 3, 39, 7, 43, -2);
      poly(c, core, 21, 6, 2, 14, 13, 7);
      poly(c, mid, 25, 10, 0, 20, -16, 33, -4, 16);
      poly(c, '#05213c', 1, 14, 22, 6, 13, 15);
      circle(c, 14, 10, 2.5, white);
      circle(c, 15, 10, 1.3, dark);
      poly(c, mid, 10, 2, 33, 1, 29, 5);
      line(c, 30, 6, 43, 5, 2, dark);
      c.strokeStyle = core;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(36, 6);
      c.bezierCurveTo(63, 21, 23, 49, -25, 47 + 12 * sin(t * 15));
      c.stroke();
      c.restore();
    }
    c.globalCompositeOperation = 'lighter';
    glow(c, 15, 0, 68, mid, 0.24);
    star(c, -3, 0, 12, core, 0, 0.57);
    star(c, 48, 0, 15 + 3 * cos(t * 13), core, t, 0.59);
    glitter(c, -24, 0, 81, 28, t, mid);
  }
  const drawers = {
    flashstep: drawStep,
    crescent: drawEdge,
    judgement,
    lotus,
    prism,
    abyss,
    scythe: scythes,
    dragon,
    serpent: dragon,
    blizzard: rain,
    thunder: rain,
  };
  function draw(c, forms, t, behind) {
    for (const f of forms) {
      if (behind !== (f.id === 'lotus' || f.id === 'abyss')) continue;
      c.save();
      drawers[f.id](c, f, t);
      c.restore();
    }
  }
  return { draw, events, ornament };
};

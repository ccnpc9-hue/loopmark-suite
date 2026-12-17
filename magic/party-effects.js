// Read-only presentation layer for the three autumn heroines.
window.makePartyEffects = function ({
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
}) {
  const { PI, sin, cos, hypot, atan2, abs, max, min, floor } = Math,
    T = PI * 2;
  const white = '#ffffec',
    mint = '#84ffd8',
    cyan = '#37fafa',
    jade = '#0ea688',
    crimson = '#ff2454',
    gold = '#ffdc70',
    purple = '#c768ff';
  const sat = (t) => min(1, max(0, t)),
    ease = (t) => 1 - (1 - sat(t)) ** 3;
  const maple = new Path2D(
    'M0 -11L2 -4L6 -7L5 -1L10 -3L8 0L11 1L5 4L6 6L1 5L0 11L-1 5L-6 6L-5 4L-11 1L-8 0L-10 -3L-5 -1L-6 -7L-2 -4Z',
  );
  function leaf(c, x, y, r, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(r * 0.1, r * 0.1);
    c.fillStyle = sin(a) > 0 ? '#ff532a' : '#fd9c28';
    c.fill(maple);
    c.lineWidth = 0.65;
    c.strokeStyle = '#ffe984';
    c.stroke(maple);
    line(c, 0, -7, 0, 6, 0.7, gold);
    c.restore();
  }
  function ribbon(c, pts, w, col) {
    c.beginPath();
    for (let i = 0; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i],
        q = pts[i - 1] || p,
        d = hypot(p.x - q.x, p.y - q.y) || 1,
        k = (w * sin((PI * i) / (pts.length - 1))) / d;
      c.lineTo(p.x - (p.y - q.y) * k, p.y + (p.x - q.x) * k);
    }
    c.fillStyle = col;
    c.fill();
  }
  function streak(c, x, y, len, w, a, col, col2) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const fill = c.createLinearGradient(0, 0, len, 0);
    fill.addColorStop(0, col + '00');
    fill.addColorStop(0.36, col + 'c6');
    fill.addColorStop(0.87, col2);
    fill.addColorStop(1, col + '00');
    c.globalCompositeOperation = 'lighter';
    c.beginPath();
    c.moveTo(-w, 0);
    c.bezierCurveTo(len * 0.4, -w, len * 0.65, -w * 0.69, len, 0);
    c.quadraticCurveTo(len * 0.62, w * 0.86, -w, 0);
    c.fillStyle = fill;
    c.fill();
    line(c, len * 0.28, 0, len * 0.92, 0, max(1, w * 0.13), white);
    star(c, len * 0.81, 0, w * 1.33, white, 0, 0.37);
    c.restore();
  }
  function cut(c, f, t) {
    const u = sat(f.age / f.span),
      k = ease(u * 1.91),
      r = f.r;
    const [base, mid, core] = palette[f.kind],
      shadow = f.kind === 'specter';
    c.globalAlpha = sat((1 - u) * 1.64);
    c.translate(f.x, f.y - 13);
    c.rotate(f.a);
    if (f.style === 0) {
      streak(c, -29, 0, r * k + 45, 16 * (1 - u) + 4, base, core, mid);
      for (let s of [-1, 1]) streak(c, 0, s * 8, r * k, 4, s * -0.045, mid, core);
    } else {
      if (f.style === 2) c.scale(1, -1);
      const pts = [],
        n = 42,
        span = f.style === 3 ? T : 2.84;
      for (let j = 0; j <= n; j++) {
        const q = j / n,
          a = span * (q * k - 0.5) + u * 0.39,
          d = r * (0.75 + 0.22 * k);
        pts.push({ x: d * cos(a), y: d * sin(a) * (f.style === 3 ? 0.76 : 1) });
      }
      ribbon(c, pts, r * 0.28, shadow ? '#270727cf' : '#005c6f8f');
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [s, v, col] of [
        [1, 0.17, base + 'b6'],
        [1.03, 0.1, mid + 'a4'],
        [1.024, 0.032, core],
        [1.08, 0.008, core],
        [0.78, 0.016, mid],
      ]) {
        c.save();
        c.scale(s, s);
        ribbon(c, pts, v * r, col);
        c.restore();
      }
      const tip = pts.at(-1);
      glow(c, tip.x, tip.y, 31, mid, 0.68);
      star(c, tip.x, tip.y, 18, white, u * 6, 0.35);
      c.restore();
    }
    for (let i = 0; i < 10; i++) {
      const v = hash(i + 23),
        h = f.style === 0 ? 0 : (v - 0.5) * 2.77,
        d = r * (0.28 + 0.68 * hash(i + 18) + u * 0.24),
        x = d * cos(h),
        y = d * sin(h) + 12 * sin(i * 6 + 1.2);
      if (f.kind === 'wind' && i % 3 === 0) leaf(c, x, y, 5.6, 3 * t + i);
      else star(c, x, y, hash(i + 1) * 8, mid, h, 0.25);
    }
  }
  function tornado(c, f, t) {
    const x = f.x,
      y = f.y,
      u = sat(f.age / f.span),
      k = ease(u * 6) * sat(f.life * 6),
      r = f.r;
    c.save();
    c.translate(x, y);
    c.scale((k * r) / 60, (k * r) / 60);
    c.globalAlpha = 0.84;
    glow(c, 0, -40, 104, '#34c897', 0.46);
    c.save();
    c.scale(1, 0.47);
    circle(c, 0, 0, 45, '#25ffe84d');
    circle(c, 0, 0, 55, mint, 1.4);
    for (let i = 0; i < 3; i++) curl(c, 0, 0, 75, (i * T) / 3 + 16 * t, 3, 11, mint);
    c.restore();
    const h = 119;
    for (let l = 0; l < 6; l++) {
      const pts = [];
      for (let j = 0; j <= 47; j++) {
        const v = j / 47,
          a = v * 11 + (l * T) / 6 - t * 14,
          d = 12 + v ** 1.4 * 55;
        pts.push({ x: d * cos(a) + v * 12 * sin(t * 5), y: -v * h + sin(a) * d * 0.28 });
      }
      c.globalCompositeOperation = 'source-over';
      ribbon(c, pts, 23, l % 2 ? '#17927ea3' : '#4effeb8f');
      c.globalCompositeOperation = 'lighter';
      ribbon(c, pts, 9, l % 2 ? '#57deb9aa' : '#93f9ff87');
      ribbon(c, pts, 2, l % 2 ? white : mint);
    }
    for (let j = 0; j < 23; j++) {
      const v = (hash(j) + t * 1.72) % 1,
        a = v * 12 + j * 3,
        d = 33 + v * 55;
      const px = d * cos(a),
        py = -v * 131 + sin(a) * d * 0.23;
      if (j % 2) {
        c.globalCompositeOperation = 'source-over';
        leaf(c, px, py, 5 + hash(j + 21) * 5, t * 7 + j);
      } else {
        c.globalCompositeOperation = 'lighter';
        star(c, px, py, 8, white, t * 4, 0.4);
      }
    }
    c.restore();
  }
  function wall(c, f, t) {
    const u = ease(f.age * 5) * sat(f.life * 3.1);
    c.translate(f.x, f.y);
    c.rotate(f.a);
    const d = f.len;
    glow(c, 0, 0, 132, jade, 0.4);
    c.globalAlpha = u;
    const gradient = c.createLinearGradient(-47, 0, 46, 0);
    gradient.addColorStop(0, '#14464c00');
    gradient.addColorStop(0.5, '#00b58e72');
    gradient.addColorStop(1, '#6affc500');
    c.fillStyle = gradient;
    c.fillRect(-47, -d, 94, 2 * d);
    for (let l = 0; l < 7; l++) {
      const pts = [];
      for (let j = 0; j <= 37; j++) {
        const v = j / 37;
        pts.push({
          x: sin(v * 13 + 8 * t + l) * 9 + cos(v * PI * 2) * 12 + (l - 3) * 7,
          y: (v - 0.5) * 2 * d * u,
        });
      }
      c.globalCompositeOperation = 'lighter';
      ribbon(c, pts, l % 2 ? 5 : 2, l % 2 ? '#65e8ba9e' : '#91fffcd9');
    }
    for (let i = 0; i < 29; i++) {
      const v = (t * 0.72 + hash(i + 12)) % 1,
        dy = (v - 0.5) * 2 * d;
      c.globalCompositeOperation = 'source-over';
      if (i % 3 === 0) leaf(c, cos(t * 7 + i) * 27, dy, 7, t * 5 + i);
      else line(c, sin(i) * 36, dy, sin(i) * 36 + 4, dy + 18, mix(i), mint);
    }
    c.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) {
      star(c, 9, d * s, 25, white, 0, 0.46);
      glow(c, 9, d * s, 51, cyan);
    }
  }
  function mix(i) {
    return 0.7 + hash(i) * 1.4;
  }
  function drawLunge(c, f, t) {
    const k = ease(f.age * 6.4),
      dx = f.end.x - f.x,
      dy = f.end.y - f.y,
      len = hypot(dx, dy);
    c.translate(f.x, f.y - 10);
    c.rotate(f.a);
    c.globalAlpha = sat(f.life * 4);
    for (let j = -1; j <= 1; j++) {
      const pts = [];
      for (let i = 0; i <= 23; i++) {
        const v = i / 23;
        pts.push({ x: len * v * k, y: (j * 23 + 12 * sin(v * 8 + 5 * t)) * sin(v * PI) });
      }
      c.globalCompositeOperation = 'lighter';
      ribbon(c, pts, 9, j ? '#28ffc9ae' : white);
    }
    for (let i = 0; i < 11; i++) {
      c.globalCompositeOperation = 'source-over';
      leaf(c, hash(8 + i) * len, sin(t * 8 + i) * 29, 3 + hash(i) * 5, i + t * 3);
    }
    star(c, len * k, 0, 28, mint, PI / 2, 0.38);
  }
  function ghostArray(c, f, t) {
    const r = f.r,
      k = ease(f.age * 4) * sat(f.life * 4);
    c.translate(f.x, f.y);
    c.globalAlpha = k;
    circle(c, 0, 0, r, '#2606369a');
    glow(c, 0, 0, r * 1.24, '#640461', 0.66);
    c.save();
    c.globalCompositeOperation = 'lighter';
    wheel(c, 0, 0, r, 'specter', -0.25 * t, 0.94);
    wheel(c, 0, 0, r * 0.65, 'shade', t * 0.52, 0.57);
    for (let i = 0; i < 5; i++) curl(c, 0, 0, r * 0.86, (i * T) / 5 - t * 0.7, 3.91, 21, '#9a1df377');
    c.restore();
    for (let i = 0; i < 5; i++) {
      const a = (i * T) / 5 - t * 0.68,
        x = r * 0.76 * cos(a),
        y = r * 0.76 * sin(a);
      c.save();
      c.translate(x, y);
      const w = sin(t * 6 + i);
      c.beginPath();
      c.moveTo(-15, 0);
      c.bezierCurveTo(-32, -27, w * 21, -32, 12, -61);
      c.bezierCurveTo(-2, -27, 33, -24, 14, 2);
      c.fillStyle = '#a325ffb8';
      c.fill();
      glow(c, 0, 0, 35, '#f63291', 0.61);
      SpiritActors.foxMask(c, 0, w * 5, 1.28 + sin(a) * 0.18, w * 0.17);
      c.restore();
    }
    for (let j = 0; j < 34; j++) {
      const v = (hash(j) + t * 0.56) % 1,
        a = hash(j + 19) * T - t * 0.31,
        d = r * hash(j + 156);
      star(c, d * cos(a), d * sin(a) - 41 * v, 7 * sin(PI * v), j % 2 ? '#ff5edf' : '#e0c5ff', 0.3, 0.44);
    }
  }
  function eclipse(c, f, t) {
    const u = f.age,
      a = sat((u - 0.19) * 2),
      v = sat((u - 0.62) / 0.34),
      s = sat(f.life * 2);
    c.save();
    c.translate(f.x, f.y - 89);
    c.globalAlpha = s;
    const r = 103 * ease(u * 2.7);
    glow(c, 0, 0, 248, crimson, 0.74);
    circle(c, 0, 0, r, '#110619');
    circle(c, 0, 0, r, crimson, 8);
    circle(c, 0, 0, r, white, 1.8, 0.7, 2.67);
    c.save();
    c.globalCompositeOperation = 'lighter';
    wheel(c, 0, 0, 139 * ease(u * 3), 'specter', t * 0.42, 0.74);
    for (let i = 0; i < 6; i++)
      curl(c, 0, 0, 172, (i * T) / 6 + t * 1.2, 3.41, 21, i % 2 ? '#b8247083' : '#aa3ddf83');
    for (let j = 0; j < 46; j++) {
      const h = hash(j),
        w = (t * 0.53 + hash(j + 91)) % 1,
        ang = h * T + u,
        d = 188 - w * 89;
      star(c, cos(ang) * d, sin(ang) * d, 7 * sin(w * PI), j % 2 ? crimson : purple, ang, 0.56);
    }
    c.restore();
    if (u < 0.92) SpiritActors.foxMask(c, 0, 0, a * 3.82, 0.04 * sin(t * 8));
    c.translate(0, 115 - 502 * (1 - v * v));
    c.rotate(0.15);
    const blade = new Path2D('M0 0L-45 -87L-29 -78L-38 -216L-49 -285L35 -282L24 -146L38 -153L20 -63Z');
    const grad = c.createLinearGradient(-45, 0, 39, 0);
    grad.addColorStop(0, crimson);
    grad.addColorStop(0.27, '#6d062e');
    grad.addColorStop(0.7, '#24082b');
    grad.addColorStop(1, '#fa234f');
    c.fillStyle = grad;
    c.fill(blade);
    c.strokeStyle = '#ff559d';
    c.lineWidth = 3;
    c.stroke(blade);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const d of [-1, 1]) {
      line(c, 0, -14, d * 8, -107, 3, crimson);
      line(c, d * 8, -107, -d * 14, -230, 2, purple);
      line(c, 0, -271, d * 95, -312, 8, crimson);
      line(c, d * 95, -312, d * 41, -249, 4, purple);
      line(c, d * 41, -249, d * 52, -207, 3, crimson);
    }
    glow(c, 0, -262, 72, '#fb0181');
    star(c, 0, -261, 42, white, 0.14, 0.38);
    c.restore();
    c.restore();
  }
  function launch(c, f, t) {
    c.save();
    c.translate(f.x, f.y - 34);
    const k = sat(f.life * 5) * ease(f.age * 6);
    c.globalAlpha = k;
    c.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 6; j++) {
      const pts = [];
      for (let i = 0; i < 31; i++) {
        const q = i / 30,
          a = q * 4 + (j * T) / 6 + t * 9;
        pts.push({ x: 166 * cos(a), y: sin(a) * 72 - q * 83 });
      }
      ribbon(c, pts, j % 2 ? 8 : 3, j % 2 ? '#67ffddb2' : '#fff4ada8');
    }
    if (f.age > 0.86) streak(c, 0, -378, 504, 34, PI / 2, '#06a998', white);
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 31; i++) {
      const a = i * 3 + t * 5,
        d = 66 + hash(i) * 156,
        h = (hash(i + 57) + t * 0.9) % 1;
      leaf(c, cos(a) * d, sin(a) * d * 0.41 - 144 * h, 7, a);
    }
    c.restore();
  }
  function transient(c, f, t) {
    const u = f.age / f.span,
      k = ease(u),
      v = sat((1 - u) * 1.8);
    if (f.id === 'thread') {
      const a = atan2(f.to.y - f.y, f.to.x - f.x),
        d = hypot(f.x - f.to.x, f.y - f.to.y),
        col = palette[f.kind][1];
      const x = f.x + (f.to.x - f.x) * k,
        y = f.y + (f.to.y - f.y) * k;
      c.globalAlpha = v;
      streak(c, f.x, f.y - 11, d * k, 9, a, col, white);
      c.globalCompositeOperation = 'lighter';
      glow(c, x, y - 9, 25, col, 0.84);
      star(c, x, y - 8, 13, white, t, 0.61);
    } else if (f.id === 'shadeWave') {
      c.globalAlpha = v;
      c.translate(f.x + (f.end.x - f.x) * k, f.y + (f.end.y - f.y) * k - 12);
      c.rotate(f.a);
      c.globalCompositeOperation = 'lighter';
      for (let s of [-1, 1]) {
        c.save();
        c.scale(1, s);
        c.beginPath();
        c.moveTo(-13, 0);
        c.quadraticCurveTo(0, 35, -51, 76);
        c.quadraticCurveTo(18, 42, 6, 0);
        c.fillStyle = crimson;
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = purple;
        c.stroke();
        c.restore();
      }
      glow(c, 0, 0, 47, '#ae145c');
      star(c, 0, 0, 29, white, t, 0.4);
    } else if (f.id === 'rift' || f.id === 'bloom') {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = v;
      const r = f.r * k,
        col = palette[f.kind][1];
      circle(c, f.x, f.y, r, col, 2.3);
      for (let i = 0; i < 12; i++) {
        const a = (i * T) / 12 + t * 0.75;
        const x = f.x + r * cos(a),
          y = f.y + r * sin(a);
        star(c, x, y, 17 * v, i % 3 ? col : white, a, 0.53);
        if (f.id === 'rift') streak(c, x, y, 117 * v, 9, -PI / 2 + 0.24 * cos(i), col, white);
      }
      if (f.id === 'bloom') {
        wheel(c, f.x, f.y, r * 0.88, 'summoner', t * 0.51, 0.8);
        for (let i = 0; i < 9; i++) curl(c, f.x, f.y, r, t + (i * T) / 9, 2, 16, '#58ff9090');
      }
    }
  }
  const special = {
    cut,
    cyclone: tornado,
    wall,
    slip: drawLunge,
    haunt: ghostArray,
    requiem: eclipse,
    skybreak: launch,
  };
  function render(c, g, t, layer) {
    const party = g.party;
    for (const f of party.forms) {
      const target = f.id === 'haunt' ? 0 : f.id === 'wall' ? 2 : 1;
      if (target !== layer) continue;
      c.save();
      (special[f.id] || transient)(c, f, t);
      c.restore();
    }
    if (layer === 1) {
      for (const pet of party.pets) {
        c.save();
        c.globalAlpha = min(1, pet.life * 1.2);
        for (let i = 1; i < pet.trail.length; i++) {
          const a = pet.trail[i - 1],
            b = pet.trail[i];
          line(c, a.x, a.y - 13, b.x, b.y - 13, i * 1.3, pet.kind === 'bird' ? '#ff992448' : '#4dffc740');
        }
        glow(
          c,
          pet.x,
          pet.y - 10,
          pet.kind === 'king' ? 87 : 31,
          pet.kind === 'bird' ? '#ff7815' : '#69ffad',
          0.54,
        );
        SpiritActors.familiar(c, pet, t);
        c.restore();
      }
      if (party.focus) {
        const e = party.focus;
        if (e.hp > 0) star(c, e.x, e.y - e.r * 2 - 19, 9, '#b6ff72', t, 0.64);
      }
    }
    if (layer === 2) {
      const p = g.p;
      if (p.kind === 'wind' && party.marked) {
        const m = party.marked;
        circle(c, m.x, m.y, 42 + 4 * cos(t * 7), mint, 2.1, t * 3, t * 3 + 4);
        star(c, m.x, m.y - 63, 10, mint, t, 0.62);
      }
      if (p.kind === 'specter')
        for (let i = 0; i < party.souls; i++) {
          const a = t * 1.63 + (i * T) / 6,
            x = p.x + 38 * cos(a),
            y = p.y - 8 + sin(a) * 18;
          glow(c, x, y, 19, purple, 0.73);
          star(c, x, y, 7, '#fface5', 0.23, 0.71);
        }
    }
  }
  return render;
};

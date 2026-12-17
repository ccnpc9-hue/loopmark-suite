// Layered vector rigs for the spirit blade, the summoner, and four independently animated familiars.
(function () {
  'use strict';
  const { PI, sin, cos, abs, max, min } = Math,
    T = PI * 2;
  const ink = '#21152d',
    ivory = '#fff4ce',
    gold = '#ffcb65',
    jade = '#36dfa2',
    crimson = '#ff315b';
  const shapes = new Map();
  function path(c, d, fill, edge = ink, w = 1.28) {
    if (!shapes.has(d)) shapes.set(d, new Path2D(d));
    const q = shapes.get(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(q);
    }
    if (edge && w) {
      c.lineWidth = w;
      c.strokeStyle = edge;
      c.stroke(q);
    }
  }
  function oval(c, x, y, w, h, col, border = null, rot = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, rot, 0, T);
    c.fillStyle = col;
    c.fill();
    if (border) {
      c.strokeStyle = border;
      c.lineWidth = 1.15;
      c.stroke();
    }
  }
  function grad(c, y0, y1, top, mid, bottom) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, top);
    g.addColorStop(0.58, mid);
    g.addColorStop(1, bottom);
    return g;
  }
  function line(c, x, y, x1, y1, w, col) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x1, y1);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  function gem(c, x, y, r, col, turn = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(r, r);
    path(c, 'M0 -1.3L.81 0 0 1.3 -.81 0Z', col, gold, 0.29);
    path(c, 'M0 -1.1L0 .25 -.58 -.02Z', '#fffbe7', null);
    c.restore();
  }
  function shine(c, x, y, r, col) {
    if (r < 0.1) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + 'e6');
    g.addColorStop(0.5, col + '45');
    g.addColorStop(1, col + '00');
    c.save();
    c.globalCompositeOperation = 'lighter';
    oval(c, x, y, r, r, g);
    c.restore();
  }
  function flower(c, x, y, r, col = ivory) {
    for (let j = 0; j < 5; j++) {
      const a = (T * j) / 5;
      oval(c, x + cos(a) * r * 0.62, y + sin(a) * r * 0.62, r * 0.6, r * 0.43, col, null, a);
    }
    oval(c, x, y, r * 0.42, r * 0.42, gold);
  }
  function foxMask(c, x, y, scale = 1, rot = 0, wear = 0) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(rot);
    path(
      c,
      wear === 2
        ? 'M0 -7L5 -6L9 -7L7 -3L11 0L8 4L4 4L5 7L0 10Q-8 7 -10 0L-9 -6L-6 -4L-5 -6Z'
        : 'M0 -7Q3 -7 5 -6L11 -13Q12 -6 10 0Q8 6 0 10Q-8 7 -10 0Q-12 -6 -11 -13L-5 -6Q-3 -7 0 -7Z',
      grad(c, -11, 10, '#ffffff', '#fff2da', '#d4a9d6'),
      ink,
      1.5,
    );
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      path(
        c,
        wear === 2 ? 'M2 1Q5 2 9 -3Q6 4 2 1Z' : 'M7 -5L10 -10 9 -3ZM2 1Q5 2 9 -3Q6 4 2 1ZM4 5L9 2 7 5Z',
        '#c31c46',
        null,
      );
      path(c, 'M1 1Q4 0 8 -2Q5 3 1 1Z', ink, null);
      c.restore();
    }
    if (wear < 2) gem(c, 0, -3.1, 1.7, crimson);
    oval(c, 0, 6, 0.86, 0.75, ink);
    if (wear) {
      path(c, 'M2 -6L-2 -1L2 1L-1 4L0 9M-1 4L-5 3L-8 5', null, ink, wear === 1 ? 1 : 1.8);
      if (wear === 2) {
        path(c, 'M1 1L7 -1L5 -4M-3 -1L-9 -4', null, ink, 1.2);
        path(c, 'M10 -9L13 -14L14 -8ZM-14 -5L-13 -11L-10 -8Z', ivory, '#ff5f6c', 0.7);
      }
    }
    c.restore();
  }
  function head(c, isMage, t, attack, wear) {
    const hair = isMage
      ? grad(c, -22, 12, '#fff7d4', '#ffb1be', '#de5a91')
      : grad(c, -21, 14, '#5c467f', '#201732', '#0f0b1b');
    const streak = isMage ? '#fff2cf' : '#e64971';
    if (isMage)
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        path(c, 'M12 -1L25 -8Q23 1 14 6Z', '#ffdfb6');
        path(c, 'M16 1L22 -5 19 1Z', '#db8b89', null);
        gem(c, 18, 6, 1.7, jade);
        c.restore();
      }
    path(
      c,
      'M-16 -4Q-16 -16 2 -16Q18 -16 17 -2L16 7Q15 14 3 16Q-9 16 -14 8Z',
      grad(c, -9, 15, '#ffc3ac', '#ffe4c5', '#fff6e1'),
    );
    const blink = t % 4.28 < 0.1;
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s < 0 ? -4.8 : 10, 3.5);
      c.scale(s * (s === 1 ? 0.85 : 1), blink ? 0.1 : 1);
      oval(c, 0, 0, 4, 5.8, ink);
      oval(c, -0.2, 0.6, 3.6, 4.9, '#fff4eb');
      oval(
        c,
        -0.9,
        0.5,
        2.92,
        4.6,
        grad(c, -3, 5, ink, isMage ? '#007769' : '#bd1258', isMage ? '#b6ffd1' : '#ffb180'),
      );
      oval(c, -1, -1, 1.1, 2.6, ink);
      oval(c, -1.8, -1.7, 1.32, 1.36, '#fff');
      oval(c, 0.45, 2.2, 0.81, 0.96, '#fff');
      c.translate(0, attack * 0.8);
      path(c, 'M-4 -3 Q-1 -7 3 -5L6 -6L4 -3L6 -3L3 -1Q0 -5 -4 -3Z', ink, null);
      c.restore();
    }
    oval(c, -8, 9, 3.9, 1.3, '#ff899453');
    oval(c, 13, 8, 2.2, 1.2, '#ff899474');
    if (isMage) path(c, 'M1 10 Q3 14 6 10Z', '#b7395a', '#8e373d', 0.66);
    else line(c, 2, 10.2, 5, 10, 0.85, '#a34b57');
    path(
      c,
      'M-16 9Q-24 -5 -16 -15Q-11 -23 2 -21Q17 -21 19 -7L21 4L17 1L16 11Q13 3 13 -7L11 -4L9 -11Q6 -5 3 -3L5 -10Q-2 -3 -10 -1L-7 -6Q-12 -2 -12 11L-14 8L-15 14Z',
      hair,
    );
    path(
      c,
      'M-14 -11Q-8 -20 7 -18Q-3 -18 -6 -12L-7 -14ZM8 -17Q15 -15 16 -9L12 -14Z',
      isMage ? '#fff5db' : '#b393ed',
      null,
    );
    path(c, 'M-14 -3Q-5 -8 -2 -13Q-4 -6 -14 -3ZM8 -12Q11 -8 11 -4Q7 -7 8 -12Z', streak, null);
    if (!isMage) {
      path(
        c,
        'M-17 -9Q-5 -24 12 -15L16 -6L17 9L13 9L12 -2H4L3 -6L2 -2H-2L-3 -5L-4 -2H-10L-12 10H-16Z',
        hair,
        ink,
        1.1,
      );
      path(c, 'M-6 -12Q1 -17 11 -12L4 -12L6 -10L-3 -11Z', '#775ba0', null);
      line(c, 9, -12, 9, -4, 0.6, '#a883c9');
      line(c, -12, -4, -14, 6, 0.86, '#b14069');
    }
    if (isMage) {
      for (let i = 0; i < 10; i++) {
        const a = -PI * 0.93 + i * 0.29;
        oval(c, 17 * cos(a), -8 + 10 * sin(a), 4.1, 2.2, i % 2 ? '#80e47c' : '#348756', null, a + 0.42);
      }
      for (const x of [-14, -8, 4, 12, 16])
        flower(c, x, -16 + abs(x) * 0.3, 2.68, x % 4 ? '#fffde3' : '#ff7c9f');
      gem(c, 0, -14, 3, jade);
      line(c, 14, -8, 18, 4, 0.95, gold);
    } else {
      foxMask(c, -12, -12, 0.92, -0.45, wear);
      line(c, -19, -6, -20, 9 + sin(t * 4) * 2, 1.1, gold);
      gem(c, -20, 10 + sin(t * 4) * 2, 2.6, crimson);
      gem(c, 16, 10, 1.95, crimson);
    }
  }
  function book(c, t, cast, wear = 0) {
    c.save();
    c.rotate(-0.18 + 0.1 * sin(t * 2));
    c.scale(1 + 0.18 * cast, 1 + 0.16 * cast);
    path(
      c,
      wear === 2
        ? 'M0 -6L-4 -9L-14 -8L-13 1L-8 0L-11 6L0 11L9 8L7 3L13 4L16 -9Q6 -11 0 -6Z'
        : 'M0 -6Q-6 -12 -14 -9L-12 6L0 11L13 6L16 -9Q6 -11 0 -6Z',
      '#136257',
      ink,
      2.3,
    );
    path(c, 'M0 -3L-14 -7L-14 -10Q-8 -11 0 -7Q9 -12 15 -10L15 -7Z', ivory, gold, 1);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate(-0.53 + 0.38 * i + sin(t * 5 + i) * 0.23);
      path(c, 'M0 -5L-9 -14Q-4 -15 1 -9Z', '#fffada', gold, 0.6);
      c.restore();
    }
    path(
      c,
      wear === 2 ? 'M-12 -5L-11 0M-8 6L0 8L6 6M12 1L13 -5' : 'M-12 -5L-10 5L0 8L11 5L13 -5M0 -5V9',
      null,
      gold,
      1.2,
    );
    if (wear < 2) gem(c, 0, 1, 4, jade);
    if (wear) {
      path(c, 'M-7 -6L-3 -2L2 -1L-1 3L2 8M1 -1L5 -2L9 1', null, ink, 2.15);
      path(c, 'M-7 -6L-3 -2L2 -1L-1 3L2 8M1 -1L5 -2L9 1', null, '#ff9561', 0.8);
    }
    if (wear === 2) {
      path(c, 'M-3 -3L3 -2L0 5L-3 4Z', ink, crimson, 0.85);
      gem(c, 12, 9, 2, jade);
      gem(c, -14, 5, 1.7, jade);
    }
    shine(c, 0, -10, (11 + cast * 16) * (wear === 2 ? 0.3 : 1), '#7dfdae');
    c.restore();
  }
  function ghostBlade(c, t, cast) {
    c.save();
    c.translate(-5, 0);
    line(c, -10, 0, 15, 0, 5, ink);
    line(c, -10, 0, 15, 0, 2, '#b17185');
    path(
      c,
      'M11 -5L30 -6L24 -3L47 -5L44 -3L74 0L42 4L36 3L37 6L13 5Z',
      grad(c, -7, 7, '#ffd4e5', '#d20053', '#24072e'),
      '#520e42',
      1.6,
    );
    path(c, 'M12 -4L31 2L41 -2L47 1L72 0L53 3L40 0L31 4Z', '#ffbaca', null);
    path(c, 'M7 0L4 -12L17 -6L21 -1L16 5L7 12Z', '#621749', gold, 1.2);
    gem(c, 11, 0, 4, crimson);
    shine(c, 31, 0, 13 + cast * 9, '#fb1557');
    shine(c, 63, 0, 9 + cast * 9, '#bd2aff');
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(25 + j * 16, sin(t * 5 + j) * 3);
      c.rotate(0.44 * sin(t * 4 + j));
      path(c, 'M0 3Q-6 -1 -2 -8L-2 -2L4 -12Q2 -7 4 -3L2 2Z', '#ed1c678a', null);
      c.restore();
    }
    c.restore();
  }
  function draw(c, a, t) {
    const mage = a.kind === 'summoner';
    if (!mage && a.kind !== 'specter') {
      Actors.draw(c, a, t);
      return;
    }
    const walk = a.move || 0,
      phase = sin(t * 17) * walk,
      cast = a.cast || 0,
      drift = sin(t * 3.7),
      pose = ((a.r || 16) / 17.92) * (mage ? 0.93 : 1.025);
    c.save();
    c.translate(a.x, a.y);
    c.scale(a.face < 0 ? -pose : pose, pose);
    c.lineCap = c.lineJoin = 'round';
    oval(c, 0, 11, 21, 6, '#0812247d');
    const main = mage ? '#237465' : '#432450',
      edge = mage ? '#9aef9f' : '#ff3763',
      hair = mage ? '#ff98ad' : '#45245b';
    if (a.hit > 0) {
      c.globalAlpha *= 1 - 0.37 * a.hit;
      shine(c, 0, -18, 41, '#fff1dd');
    }
    c.translate(0, abs(phase) * -3 + drift * 1.13);
    // Long layered locks, cloak and independent loose strands.
    if (mage) {
      // Two high tails spring independently as she runs.
      for (const sign of [-1, 1]) {
        c.save();
        c.translate(sign * 13, -45);
        c.scale(sign, 1);
        c.rotate(-0.19 - 0.08 * sin(4 * t + sign) + sign * 0.23 * walk);
        path(
          c,
          'M-2 4Q5 -16 15 -6C27 2 18 18 23 22Q32 30 22 35Q27 27 16 27Q9 20 14 10L10 16L7 7Z',
          grad(c, -8, 30, '#ffded8', '#ff98b5', '#df5486'),
          ink,
          1.65,
        );
        path(c, 'M4 0Q13 -10 17 3Q8 -3 4 0ZM16 8Q14 22 21 24Q11 20 16 8Z', '#fff2cb', null);
        path(c, 'M1 -2L-3 -10Q4 -13 6 -5L13 -10L12 -1L5 1L9 8L0 5Z', '#0e8153', gold, 0.85);
        gem(c, 4, -2, 2.2, '#60fbc9');
        c.restore();
      }
    } else {
      c.save();
      c.translate(0, -37);
      c.rotate(0.04 * drift + 0.3 * walk + 0.09 * cast);
      path(
        c,
        'M-15 -7Q-10 -20 5 -15Q16 -13 17 4L19 40L11 37L10 41L1 39L-4 35L-5 41L-19 40L-26 37L-21 34Z',
        grad(c, -10, 43, '#4d3874', '#141027', '#311649'),
        ink,
        1.55,
      );
      path(c, 'M-15 -4L-18 38L-16 37L-13 7ZM11 5L15 38L13 37Z', '#7152a7', null);
      line(c, -13, 9, -15, 40, 1.12, '#d33e63');
      c.restore();
    }
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(-8, -15);
      c.rotate(0.36 + j * 0.29 + walk * 0.47 + sin(t * 5 + j) * 0.18);
      path(c, 'M1 0Q-8 5 -6 13Q-5 25 -12 32Q1 26 4 15L6 12Z', j === 1 ? edge : main, ink, 1.1);
      line(c, -6, 17, -7, 23, 0.98, gold);
      c.restore();
    }
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * 5, 0);
      c.rotate(s * phase * 0.71);
      path(c, 'M-4 -4H3L4 6L7 9Q3 13 -4 10Z', main, ink, 1.8);
      line(c, -4, 5, 3, 4, 1.3, gold);
      c.restore();
    }
    path(
      c,
      'M-10 -20L10 -21L8 -11L17 0L9 4L3 2L-4 5L-10 1L-17 3L-11 -10Z',
      grad(c, -19, 4, main, main, mage ? '#72c77f' : '#241537'),
      ink,
      1.8,
    );
    path(c, 'M-7 -18L2 -13L8 -20L5 -8L12 1L3 -1L-5 2L-2 -9Z', mage ? ivory : '#803056', gold, 0.94);
    line(c, -9, -9, 8, -10, 2.3, gold);
    gem(c, -1, -9, 2.7, edge);
    c.save();
    c.translate(0, -34 + cast * 0.7);
    c.rotate(0.07 * phase - 0.05 * cast);
    head(c, mage, t, cast, a.wear);
    c.restore();
    if (mage) {
      flower(c, -16, -37, 3);
      line(c, 6, -15, 16, -9, 9, ink);
      line(c, 6, -15, 16, -9, 7, ivory);
      c.save();
      c.translate(19 + cast * 5, -13 + 2 * sin(t * 4) - cast * 5);
      book(c, t, cast, a.wear);
      c.restore();
    } else {
      c.save();
      c.translate(5, -14);
      const local = a.face < 0 ? PI - a.swingAngle : a.swingAngle || 0;
      const target = atanSafe(local) + (a.combo === 0 ? -1 : 1) * (cast * 2 - 1) * 0.82;
      c.rotate(-0.91 + cast * (target + 0.91));
      line(c, 0, 0, 13, 0, 9, ink);
      line(c, 0, 0, 13, 0, 6, main);
      c.translate(14, 0);
      ghostBlade(c, t, cast);
      oval(c, -4, 0, 4, 4, '#dbc2bd', ink);
      c.restore();
      for (let i = 0; i < 3; i++) {
        const x = cos(t * 2 + i * 2.1) * 29,
          y = -12 + sin(t * 2 + i * 2.1) * 10;
        shine(c, x, y, 7, '#fc339c');
      }
    }
    c.restore();
  }
  function atanSafe(a) {
    return Math.atan2(sin(a), cos(a));
  }

  function gear(c, kind, wear, x, y, size) {
    if (!['specter', 'summoner'].includes(kind)) return Actors.gear(c, kind, wear, x, y, size);
    c.save();
    c.lineCap = c.lineJoin = 'round';
    c.translate(x, y);
    const v = size / (kind === 'summoner' ? 38 : 33);
    c.scale(v, v);
    if (kind === 'summoner') book(c, 0, 0, wear);
    else foxMask(c, 0, 1, 1, 0, wear);
    c.restore();
    return true;
  }
  function familiar(c, pet, t) {
    const king = pet.kind === 'king',
      bird = pet.kind === 'bird',
      bell = pet.kind === 'bell';
    const scale = king ? 1.84 : bird ? 0.92 : bell ? 0.81 : 0.9;
    c.save();
    c.translate(pet.x, pet.y);
    c.scale(pet.face * scale, scale);
    c.lineCap = c.lineJoin = 'round';
    const flap = sin(t * 14 + pet.phase),
      u = pet.cast,
      h = king ? 5 : bird ? 24 : bell ? 16 : 9;
    oval(c, 0, 8, 14, 4, '#0d17396b');
    c.translate(0, -h + 2.5 * sin(t * 5 + pet.phase) - u * 5);
    c.rotate(flap * 0.06);
    if (bird) {
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        c.translate(-3, 0);
        c.rotate(-0.52 + flap * 0.74);
        path(
          c,
          'M0 1Q9 -19 28 -16L20 -10L27 -10Q17 2 3 6Z',
          grad(c, -12, 7, '#fff6a6', '#ff9327', '#c72541'),
          '#763449',
        );
        path(c, 'M1 1L19 -12L9 -2L18 -5L4 3Z', '#ffed89', null);
        c.restore();
      }
      path(c, 'M-2 6L-19 15L-12 3L-26 7L-7 -5Z', crimson, ink);
      oval(c, 1, 0, 10, 12, '#ff9931', ink);
      oval(c, 4, 4, 6, 6, ivory);
      path(c, 'M-8 -8L-6 -17L-1 -11L5 -17L7 -8Z', '#ff5554', gold);
      oval(c, 6, -2, 1.7, 2.4, ink);
      path(c, 'M9 -2L16 0L9 3Z', gold, ink, 0.74);
      shine(c, -13, 9, 13, '#ff8130');
    } else if (bell) {
      for (let i = 0; i < 7; i++) {
        const a = (i * T) / 7 + t * 1.2;
        oval(c, 12 * cos(a), 12 * sin(a), 9, 5, i % 2 ? '#84f17f' : '#ffc2df', ink, a);
      }
      oval(c, 0, 0, 12, 12, '#fffae2', '#276759');
      gem(c, 0, -9, 3, jade);
      for (const s of [-1, 1]) oval(c, s * 5, 0, 2, 3, '#056c62');
      line(c, -1, 4, 2, 4, 1.6, '#9f415d');
      gem(c, 0, 16, 4, gold);
      shine(c, 0, 0, 18, '#8effb8');
    } else {
      for (let i = 0; i < (king ? 5 : 2); i++) {
        c.save();
        c.translate(-5, 3);
        c.rotate(0.9 * sin(i * 1.4 + t * 3) * 0.32 + i * 0.26);
        path(
          c,
          'M1 1Q-15 15 -27 -7Q-35 -12 -31 -23Q-27 -16 -19 -17Q-11 -19 -5 -6Z',
          grad(c, -21, 7, '#adffde', '#f5fff1', '#49beba'),
          '#204b59',
        );
        path(c, 'M-31 -21Q-27 -9 -20 -12L-14 -8L-16 -15Q-25 -11 -31 -21Z', '#58d9bb', null);
        c.restore();
      }
      for (const s of [-1, 1]) {
        c.save();
        c.rotate(flap * s * 0.29);
        line(c, s * 6, 0, s * 7 + 2, 11, 4.3, '#e6faec');
        c.restore();
      }
      oval(c, 0, 0, 13, 9, '#b1e8d6', ink);
      if (king) {
        for (const sign of [-1, 1]) {
          c.save();
          c.translate(5, -13);
          c.scale(sign, 1);
          path(
            c,
            'M5 5L12 -8L11 -20L15 -15L19 -21L17 -9L25 -15L23 -8L14 -4L10 5Z',
            '#efb85a',
            '#7e643d',
            0.79,
          );
          line(c, 9, -1, 15, -11, 1.26, ivory);
          shine(c, 20, -17, 9, '#fed48b');
          c.restore();
        }
      }
      c.translate(6, -7 - u);
      path(
        c,
        'M-11 -3L-16 -18L-3 -10Q2 -12 6 -8L15 -18L13 -4L15 2L11 3L15 6Q1 16 -14 6L-11 2L-15 3Z',
        grad(c, -12, 8, '#ecfff6', '#fffadd', '#a7ebd6'),
        ink,
      );
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        path(c, 'M9 -6L14 -15L12 -4Z', '#3bceab', null);
        oval(c, 6, 1.5, 1.94, 2.78, '#04494d', null, 0.28);
        oval(c, 6.4, 1, 0.63, 0.93, '#ffffff');
        c.restore();
      }
      gem(c, 0, -5, 2.3, gold);
      oval(c, 0, 5, 1.2, 0.83, ink);
      path(c, 'M-6 10Q0 15 8 10', null, gold, 1.65);
      gem(c, 0, 13, 2, jade);
      if (king) shine(c, 0, -8, 20, '#ffdf8b');
    }
    if (u > 0.15) shine(c, 11, 0, 13 * u, bird ? '#ff9846' : '#5affc9');
    c.restore();
  }
  window.SpiritActors = { draw, gear, familiar, foxMask, book };
})();

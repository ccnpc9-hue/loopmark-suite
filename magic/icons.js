/* 星烬双生 — spellbook miniatures. Art is painted once per spell and cached as a PNG. */
(() => {
  'use strict';
  const cache = new Map();
  const PI = Math.PI, TAU = PI * 2;
  const sin = Math.sin, cos = Math.cos;
  let ctx, state;

  // Palettes run from shadow to flame, then light and reflected glint.
  const ember = ['#450f30', '#b31c18', '#ff4a0a', '#ffae16', '#fff493', '#fffef2'];
  const ether = ['#1a135b', '#3838c9', '#008dff', '#19e8ff', '#9affff', '#ffffff'];
  const aurora = ['#1c134a', '#5930b6', '#a052ff', '#eb77ff', '#ffceff', '#fff9ff'];
  const petal = ['#490d32', '#a20740', '#fb1959', '#ff7370', '#ffcbb8', '#fffdeb'];
  const jade = ['#022b37', '#04674e', '#01c56b', '#99f724', '#f3ff92', '#fffdf2'];
  const gold = ['#451732', '#a44a22', '#e58d25', '#ffd664', '#fff0a7', '#fffef5'];

  function rand(a = 0, b = 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return a + (b - a) * (state / 4294967296);
  }
  function at(x, y, rot, sx, sy, render) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(sx, sy);
    render();
    ctx.restore();
  }
  function both(render) {
    for (const dir of [-1, 1]) at(0, 0, 0, dir, 1, render);
  }
  function fade(opacity, render) {
    const old = ctx.globalAlpha;
    ctx.globalAlpha *= opacity;
    render();
    ctx.globalAlpha = old;
  }
  function glowInk(render) {
    const old = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    render();
    ctx.globalCompositeOperation = old;
  }
  function stops(gradient, colors) {
    colors.forEach((value, i) => {
      if (Array.isArray(value)) gradient.addColorStop(...value);
      else gradient.addColorStop(i / (colors.length - 1), value);
    });
    return gradient;
  }
  const linear = (x1, y1, x2, y2, ...colors) =>
    stops(ctx.createLinearGradient(x1, y1, x2, y2), colors);
  const radial = (x, y, r, ...colors) =>
    stops(ctx.createRadialGradient(x, y, 0, x, y, r), colors);
  function draw(path, fill, stroke, width = 1) {
    if (typeof path === 'string') path = new Path2D(path);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
    return path;
  }
  function oval(x, y, rx, ry, fill, stroke, width, rot = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, rot, 0, TAU);
    return draw(p, fill, stroke, width);
  }
  function dot(x, y, r, fill) { oval(x, y, r, r, fill); }
  function line(path, stroke, width) { return draw(path, null, stroke, width); }
  function polygon(points, fill, stroke, width) {
    const p = new Path2D();
    points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
    p.closePath();
    return draw(p, fill, stroke, width);
  }
  function clip(p, render) {
    ctx.save();
    ctx.clip(p);
    render();
    ctx.restore();
  }
  function glow(x, y, r, color, a = .85) {
    glowInk(() => fade(a, () => dot(x, y, r, radial(x, y, r,
      color, [.20, color + 'ac'], [.50, color + '43'], color + '00'))));
  }
  // Four-point lens star, with independent rays and a small incandescent core.
  function star(x, y, size, tone = gold, rot = 0, stretch = 1) {
    at(x, y, rot, size * stretch, size, () => {
      glow(0, 0, 1.52, tone[2], .85);
      glow(0, 0, .59, tone[3], .75);
      const p = 'M0 -1 Q.05 -.08 .15 -.055 L.79 0 Q.08 .06 .058 .18 L0 1 Q-.055 .09 -.15 .055 L-.79 0 Q-.075 -.05 -.055 -.15Z';
      draw(p, tone[4]);
      at(0, 0, .78, .4, .4, () => draw(p, tone[5]));
      dot(0, 0, .115, '#ffffff');
    });
  }
  function motes(tone, count = 52, angle = null) {
    glowInk(() => {
      for (let i = 0; i < count; i++) {
        const t = rand(0, TAU), d = rand(28, 135);
        const x = d * cos(t), y = d * sin(t);
        const r = .45 + rand() ** 4 * 2.3;
        const color = tone[rand() > .7 ? 3 : 2];
        const rot = (angle ?? t) + rand(-.14, .14);
        fade(rand(.22, .92), () => {
          oval(x, y, r * rand(1.1, angle === null ? 1.8 : 4.1), r * .70, color, null, 0, rot);
          if (r > 1.6) glow(x, y, r * 4.5, color, .56);
        });
      }
    });
  }
  function backdrop(tone, wind = null) {
    ctx.fillStyle = radial(-6, -8, 140, tone[1], [.45, tone[0]], [.81, '#100c24'], '#070717');
    ctx.fillRect(-100, -100, 200, 200);
    // Smoky diagonal brushwork behind the glyph.
    const angle = wind ?? -.68;
    at(0, 0, angle, 1, 1, () => {
      for (let i = 0; i < 24; i++) {
        const x = rand(-100, 100), y = rand(-90, 90);
        at(x, y, rand(-.09, .09), rand(1.5, 4), rand(.2, 1.2), () => {
          if (i % 3) glow(0, 0, rand(15, 52), tone[1], rand(.12, .31));
          else dot(0, 0, 46, radial(0, 0, 46, '#08091faf', '#08091f00'));
        });
      }
      for (let i = 0; i < 18; i++) {
        const h = rand(-120, 120);
        const w = rand(.1, 6);
        const p = new Path2D();
        p.moveTo(-155, h);
        p.quadraticCurveTo(-27, h + w, 163, h - rand(4, 17));
        p.quadraticCurveTo(-22, h + 2 * w, -155, h);
        fade(rand(.06, .19), () => draw(p, tone[i % 3]));
      }
    });
    motes(tone, 68, wind);
  }
  function rim(tone, secondary) {
    motes(secondary || tone, 26);
    ctx.fillStyle = radial(0, 0, 141, '#06070e00', [.54, '#07071700'], [.77, '#0707193e'], '#03031baf');
    ctx.fillRect(-100, -100, 200, 200);
  }

  // Tapered strokes allow broken rings, arcs of plasma, tendrils and lightning.
  function ribbon(points, width, color) {
    const a = [], b = [];
    const N = points.length - 1;
    for (let i = 0; i <= N; i++) {
      const [x, y] = points[i];
      const last = points[Math.max(0, i - 1)], next = points[Math.min(N, i + 1)];
      const dx = next[0] - last[0], dy = next[1] - last[1];
      const w = width(i / N) / Math.max(.001, Math.hypot(dx, dy)) * .5;
      a.push([x + w * dy, y - w * dx]);
      b.push([x - w * dy, y + w * dx]);
    }
    polygon(a.concat(b.reverse()), color);
  }
  function arc(x, y, r, angle, length, w, color, grow = 0, rough = 0, squash = 1) {
    const points = [];
    const n = Math.max(8, Math.ceil(Math.abs(length) * 13));
    for (let i = 0; i <= n; i++) {
      const f = i / n, t = angle + length * f;
      const d = r + grow * f + rand(-rough, rough);
      points.push([x + cos(t) * d, y + sin(t) * d * squash]);
    }
    ribbon(points, t => w * sin(PI * t) ** .74, color);
  }
  function bolt(nodes, w, palette) {
    const points = [nodes[0]];
    for (let i = 1; i < nodes.length; i++) {
      const [ax, ay] = nodes[i - 1], [bx, by] = nodes[i];
      const d = Math.hypot(bx - ax, by - ay);
      const n = Math.max(2, Math.ceil(d / 8));
      for (let j = 1; j < n; j++) {
        const dx = rand(-.09, .09), dy = rand(-.08, .08);
        points.push([ax + (bx - ax) * j / n + dx * d, ay + (by - ay) * j / n + dy * d]);
      }
      points.push(nodes[i]);
    }
    const taper = t => w * (.13 + .87 * sin(PI * t) ** .47) * (1.3 - t);
    fade(.39, () => ribbon(points, t => 3.4 * taper(t), palette[1]));
    ribbon(points, t => 1.85 * taper(t), palette[2]);
    ribbon(points, taper, palette[3]);
    ribbon(points, t => .41 * taper(t), palette[5]);
  }

  function comet(rock = false) {
    glow(-26, 0, 92, ember[2], .95);
    for (let i = 0; i < 16; i++) {
      const h = rand(-50, 50), w = rand(55, 175), x = rand(-42, 20);
      const p = new Path2D();
      p.moveTo(x, h);
      p.quadraticCurveTo(34, h * 1.3, w, h * .77);
      p.quadraticCurveTo(12, h * 1.4, x - 8, h - rand(.8, 5));
      fade(rand(.16, .72), () => draw(p, ember[i % 3 + 1]));
    }
    const flame = 'M-67 3 C-72 -39 -30 -48 1 -43 Q-11 -42 -18 -35 C19 -42 27 -62 64 -54 Q50 -53 41 -44 C69 -49 76 -32 120 -52 Q112 -38 83 -28 Q111 -17 155 -41 Q125 -9 84 -6 C97 3 120 7 147 -7 C135 12 98 31 58 30 Q73 41 89 34 Q70 53 29 45 C-11 38 -18 66 -51 36 Q-63 27 -67 3Z';
    draw(flame, linear(-60, 0, 132, 10, '#ff9c00', '#fe3e02', '#ff301198', '#fe230d24'), '#ff51066b', 2.2);
    draw('M-66 1 C-65 -25 -39 -35 -13 -32 Q7 -32 29 -45 Q21 -37 12 -31 C41 -39 53 -29 90 -45 Q75 -36 70 -30 Q95 -26 120 -36 Q111 -27 92 -22 C56 -7 56 -23 42 -10 Q71 -12 114 4 Q89 6 69 2 Q85 13 120 7 Q83 29 35 24 L58 29 Q30 39 4 33 C-46 50 -59 34 -66 1Z',
      linear(-48, 0, 132, 0, '#fff77c', '#ffb100', '#ff5400', '#ff480118'));
    draw('M-54 9 C-60 -14 -38 -32 -2 -25 Q42 -24 60 -36 Q42 -17 22 -15 Q74 -17 84 -9 Q50 -10 43 -3 Q55 2 76 0 Q57 13 27 10 Q40 20 59 16 Q43 26 24 22 C-7 15 -39 48 -54 9Z',
      linear(-30, 0, 75, 0, '#fffedd', '#ffef5b', '#ff7804c9'));
    for (let i = 0; i < 22; i++) {
      const h = rand(-28, 28);
      const x = rand(0, 95);
      const p = new Path2D();
      p.moveTo(x - 8, h);
      p.quadraticCurveTo(x + 19, h - 7, x + rand(24, 57), h + rand(-4, 5));
      p.quadraticCurveTo(x + 10, h - 4, x, h + rand(0, 4));
      fade(rand(.2, .72), () => draw(p, i % 2 ? '#ffe524' : '#ff3900'));
    }
    draw('M-52 -20 Q-39 -43 3 -37 Q-32 -35 -52 -20 M-41 27 C4 54 27 14 68 28 Q43 21 6 37 Q-18 49 -41 27', '#fff085');
    if (rock) {
      const rockPath = 'M-67 -3 L-58 -23 -34 -38 -11 -35 6 -20 13 6 -4 27 -25 36 -48 30 -64 14Z';
      draw(rockPath, linear(-55, -32, 0, 29, '#fb600d', '#692037', '#271534', '#e63507'), '#ffd126', 3.2);
      draw('M-67 -3 L-58 -23 -34 -38 -38 -21 -46 -20Z M-25 -2 L-4 -20 9 7 -5 14Z M-46 -14 L-39 -16 -42 9 -59 11Z', '#fd4e09');
      draw('M-24 -5 L-3 -16 9 4 -13 2 -23 10Z M-51 -18 L-15 -30 -25 -21Z M-44 15 L-39 -7 -34 10 -25 16 -32 29Z', '#330f27');
      draw('M-54 -24 L-39 -19 -27 -28 4 -21 -24 -23 -36 -16 -24 -6 -22 9 0 20 -25 14 -34 24 -38 30 -35 20 -28 11 -30 -2 -40 -17 -48 -15 -64 8 -59 -6 -51 -17Z', '#ff9314');
      line('M-58 -23 L-39 -17 -26 -25 3 -21 M-39 -17 L-27 -5 -24 11 -2 20 M-39 -17 L-49 -15 -63 4 M-25 11 L-36 23', '#ffef70', 2.3);
      star(-39, -17, 14, ember, .51);
      star(-24, 11, 9, ember, .51);
      glow(-54, -20, 31, '#ff4a00', .73);
    } else {
      dot(-27, 0, 39, radial(-32, -5, 45, '#ffffff', [.49, '#fffd9f'], [.75, '#ffb603'], '#fe500800'));
      draw('M-53 11 C-58 -3 -46 -18 -29 -20 Q-3 -20 16 -29 Q4 -19 -1 -17 Q20 -17 37 -10 Q20 -14 6 -5 Q18 2 32 -1 Q19 8 5 9 Q12 17 28 14 C3 25 -39 38 -53 11Z',
        linear(-54, 0, 31, 0, '#fffed4', '#fffefa', '#ffeb65'));
      arc(-27, 0, 41, 1.5, 3.25, 3.6, '#fff6b3', -4);
      arc(-27, 0, 42, 1.9, 1.9, 2, '#ffdf26', 3);
      star(-48, -24, 15, ember, .65, 1.5);
    }
    star(-59, 19, 8, ember);
  }
  function fire() {
    backdrop(ember, -.68);
    at(-2, 1, -.68, 1, 1, () => comet());
    motes(ember, 38, -.68);
  }
  function meteor() {
    backdrop(ember, -.98);
    at(51, 4, -.98, .47, .47, () => comet(true));
    at(-44, -36, -.98, .42, .42, () => comet(true));
    at(2, 2, -.98, .88, .88, () => comet(true));
    motes(ember, 36, -.98);
    at(-54, 27, -.8, 1, 1, () => {
      draw('M-20 25 L-13 16 2 12 -4 24 -12 27Z M22 -42 L39 -50 36 -41 24 -39Z M7 42 L13 41 24 49 3 49Z',
        '#822236', '#ff9314', 1.6);
    });
  }
  function storm() {
    backdrop(ether, -1.03);
    glow(0, 0, 93, ether[1], .9);
    glow(-49, 64, 42, ether[2]);
    glow(40, -65, 47, ether[2]);
    bolt([[76, -113], [8, -78], [20, -65], [-36, -35], [-33, -63], [-72, -30], [-69, -17], [-92, 2]], 3.8, ether);
    bolt([[32, -69], [-21, -47], [-22, -34], [-62, -13], [-52, 4], [-91, 40], [-104, 38]], 6, ether);
    bolt([[-26, 56], [11, 31], [17, 48], [39, 4], [61, 15], [68, -3], [112, -13]], 5.6, ether);
    bolt([[-59, 91], [-14, 65], [-12, 81], [43, 29], [63, 40], [87, 21]], 3.7, ether);
    bolt([[33, 0], [53, -26], [65, -18], [85, -38], [114, -31]], 2.9, ether);
    glow(-9, 3, 68, ether[2]);
    const p = 'M9 -81 L-8 -39 -1 -41 -50 19 -9 10 -25 39 -16 36 -65 95 6 46 -5 47 51 -22 5 -12 30 -43 21 -40 76 -99Z';
    draw(p, linear(45, -73, -36, 71, '#3a9dff', '#a1ffff', '#199dff', '#adffff'), '#0067ff', 5);
    draw('M20 -83 L-1 -40 8 -46 -40 12 0 4 -16 33 -5 28 -65 95 12 31 1 35 41 -16 -6 -6 25 -41 13 -35 76 -99Z',
      '#ddffff', '#39fcff', 2.2);
    draw('M41 -88 L-27 5 22 -9 -44 76 37 -15 -31 9 63 -98Z', '#ffffff');
    star(-34, 10, 21, ether, .4);
    star(33, -13, 19, ether, .25);
    star(-50, 77, 15, ether, .8, 2.3);
    star(34, -70, 16, ether);
  }

  function field() {
    backdrop(ether);
    const mint = ['#08122c', '#1447b4', '#00bff7', '#12fff1', '#acffff', '#ffffff'];
    glow(35, -11, 102, '#00b7ba', .7);
    glow(-48, 22, 96, '#0648c3', .74);
    at(0, 0, -.48, 1, 1, () => {
      // Long accelerating strands sweep inwards toward the event horizon.
      for (let i = 0; i < 30; i++) {
        const t = rand(-3.14, 3.14);
        const r = rand(77, 152);
        fade(rand(.19, .78), () => arc(0, 0, r, t, -rand(1.8, 5.2), rand(.65, 6.6),
          mint[1 + i % 3], 39 - r, rand(.1, 1.4), .61));
      }
      arc(0, 0, 122, 5.1, -3.4, 5, mint[4], -73, .45, .56);
      arc(0, 0, 121, 1.84, -3.8, 3, mint[4], -70, .65, .56);
      arc(0, 0, 104, 5.64, -3.2, 2.4, '#b4a5ff', -51, .33, .57);
      arc(0, 0, 98, 2.38, -3.3, 1.9, '#b4a5ff', -40, .32, .57);
      for (let i = 0; i < 8; i++) {
        const t = rand(0, TAU), r = rand(56, 101);
        at(cos(t) * r, sin(t) * r * .62, t, rand(.4, 1), 1, () =>
          draw('M-4 0 L2 -7 4 2 -1 8Z', '#211158', '#81f9f5', .9));
      }
      oval(0, 0, 100, 43, radial(0, 0, 95, '#18fff0', '#1effeb33', '#008dec00'));
      glow(0, 0, 85, mint[3]);
      oval(0, 0, 48, 43, '#121f64', '#43e9ff', 3);
      arc(0, 0, 46, 2.3, TAU, 9, '#9bffff', 0, .4, .9);
      oval(0, 0, 41, 37, radial(1, 0, 41, '#02021a', [.66, '#060422'], [.84, '#150d51'], '#104cb2'), '#dbfffb', 2.5);
      arc(0, 0, 35, 2.7, 4, 1.7, '#9f9bfd', -3, .35, .92);
      arc(0, 0, 32, -.3, 3.9, 2, '#4d61cf', 1, .3, .89);
      at(0, 14, 0, 1, .22, () => {
        glow(-30, 0, 85, mint[2], .93);
        glow(42, -5, 77, mint[3], .8);
      });
      draw('M-122 3 Q-22 27 124 -5 Q11 41 -122 3Z',
        linear(-115, 0, 115, 0, '#37ebff00', '#68ffff', '#4afdfb', '#e1ffff', '#0dfffb00'));
      draw('M-98 9 Q-3 29 107 1 Q7 34 -98 9Z', '#e8fffe');
      draw('M-100 0 Q-44 18 99 1 Q-20 22 -100 0Z', '#5ffef9');
      arc(0, -3, 75, 0, 3.4, 1.8, '#ffffff', 11, .23, .476);
      star(-46, 13, 17, mint, .33, 1.5);
      star(36, -23, 14, mint, .72);
      star(47, 14, 10, mint, .11);
    });
    star(-22, -54, 7, mint);
    star(23, 60, 7, aurora);
  }
  function sun() {
    backdrop(ether);
    glow(0, 0, 122, ember[1], .94);
    for (let i = 0; i < 28; i++) {
      const t = TAU * i / 28 + rand(-.08, .08);
      at(0, 0, t, rand(.37, 1.05), rand(.77, 1.16), () => {
        draw('M-30 -31 C-17 -59 -4 -70 24 -76 Q10 -68 7 -61 Q17 -62 31 -69 Q8 -50 15 -35Z',
          linear(-12, -43, 24, -74, '#ff5500', '#fe3000c9', '#d212130b'));
        draw('M-17 -39 Q-11 -65 16 -73 Q-4 -61 1 -42Z',
          linear(-8, -41, 23, -75, '#fff657', '#ff8808ae', '#ff6c1600'));
      });
    }
    for (let i = 0; i < 32; i++) {
      const t = rand(0, TAU);
      fade(rand(.2, .82), () => arc(0, 0, rand(39, 51), t, rand(.5, 1.85),
        rand(.9, 3.5), ember[2 + i % 3], rand(6, 40), rand(.25, 1.65)));
    }
    glow(0, 0, 85, ember[3], .67);
    const disk = oval(0, 0, 49, 49, radial(0, 0, 51,
      '#fffbd1', [.33, '#ffe11a'], [.76, '#ff7905'], [.9, '#ffac0d'], '#fffac9'), '#fffa9d', 2.4);
    clip(disk, () => {
      for (let i = 0; i < 42; i++) {
        const t = rand(0, TAU), d = rand(7, 45);
        at(cos(t) * d, sin(t) * d, t, 1, rand(1, 1.8), () => {
          const r = rand(3, 27);
          dot(0, 0, r, radial(0, 0, r, i % 3 ? '#ff3000a6' : '#ffff5c', '#ff9c0600'));
        });
      }
      for (let i = 0; i < 16; i++) {
        const d = rand(10, 48);
        fade(rand(.3, .95), () => arc(0, 0, d, rand(0, TAU), rand(.7, 3.2),
          rand(.8, 4.3), ember[i % 3 + 2], -9, rand(.5, 2.7), .94));
      }
      // Fluid currents curl around the solar core.
      draw('M-44 -8 Q-37 -47 10 -42 C-9 -42 -19 -30 -24 -28 Q-8 -36 -3 -33 C-26 -18 -30 -32 -44 -8Z M14 -31 C42 -21 45 -2 29 17 Q38 2 26 -13 Q26 -3 21 -1 Q22 -20 14 -31Z M-37 12 C-31 37 7 44 23 27 Q-7 34 -14 22 Q-5 24 14 17 Q-19 23 -37 12Z', '#d22b0fa6');
      draw('M-39 4 C-44 -35 -4 -43 17 -37 C-11 -36 -25 -28 -30 -13 Q-17 -28 -10 -26 Q-29 -16 -39 4Z M14 -23 Q28 -30 36 -8 Q34 -20 14 -23Z M27 12 C19 38 -17 35 -33 20 C-20 29 15 30 27 12Z M-13 34 Q34 46 38 1 Q41 45 -13 34Z', '#ffe976');
      glow(-10, -12, 34, '#ffb91a', .9);
      glow(0, 0, 20, '#fffa52', .84);
    });
    bolt([[-96, 10], [-74, -12], [-81, -24], [-45, -28], [-42, -57], [-16, -49], [18, -67], [34, -58], [76, -89]], 5, ether);
    bolt([[26, -86], [57, -44], [52, -35], [75, 1], [60, 7], [65, 25], [23, 44], [17, 66], [-2, 58], [-35, 79]], 5.7, ether);
    bolt([[-68, -67], [-75, -12], [-52, 28], [-68, 32], [-22, 58], [-46, 61], [6, 88]], 4, ether);
    bolt([[97, -26], [70, -25], [48, 7], [27, 9], [11, 26], [-22, 20], [-53, 38], [-73, 35], [-92, 66]], 4, ether);
    star(-47, -22, 22, gold, .53);
    star(42, 35, 17, ether, .1);
    star(70, 2, 13, ether, .74);
    star(-19, 21, 15, ether, .77);
  }
  function starball(tone, r = 20) {
    at(0, 0, 0, r / 20, r / 20, () => {
      glow(0, 0, 48, tone[2], .62);
      dot(0, 0, 20, radial(-4, -7, 27, tone[5], [.35, tone[3]], [.7, tone[2]], [.86, tone[1]], tone[3]));
      arc(0, 0, 20, -3.45, 4.3, 1.6, tone[4]);
      arc(0, 0, 16, .6, 2.1, 2, tone[3]);
      glow(-5, -5, 14, tone[4]);
      star(-7, -9, 12, tone, .27);
    });
  }
  function switchSpell() {
    backdrop(aurora);
    glow(-46, -40, 92, ember[1]);
    glow(35, 37, 97, ether[1]);
    at(0, 0, -.56, 1, 1, () => {
      for (let i = 0; i < 2; i++) {
        const t = i ? ether : ember;
        at(0, 0, i * PI, 1, 1, () => {
          for (let j = 0; j < 8; j++) {
            const angle = rand(2.62, 3.91);
            arc(0, 0, rand(65, 89), angle, rand(.93, 3.5), rand(1, 3.6),
              t[2 + j % 2] + 'ad', rand(-20, 6), rand(.2, 1));
          }
          const shape = 'M-67 19 C-82 -26 -40 -86 22 -67 L10 -63 Q36 -65 63 -37 L53 -40 C74 -13 56 14 55 17 C52 -13 36 -18 6 -9 Q-15 3 -31 8 Q-54 16 -67 19Z';
          draw(shape, linear(-46, -34, 60, 4, t[2], t[2], t[1], t[1] + '79'), t[2], 1.1);
          draw('M-64 8 C-77 -18 -46 -63 -14 -62 Q-20 -59 -22 -56 C1 -65 30 -54 47 -38 Q15 -48 15 -43 C47 -39 52 -20 54 -17 C27 -34 12 -28 -9 -17Z',
            linear(-55, -55, 43, -22, t[4], t[3], t[2], t[1]));
          draw('M-60 6 Q-75 -10 -48 -40 Q-29 -61 11 -57 Q-12 -55 -20 -44 Q-6 -49 20 -39 Q-9 -37 -22 -13Z', t[4]);
          draw('M-49 -30 Q-26 -62 23 -50 Q-8 -53 -17 -46 Q14 -51 39 -31 Q-7 -49 -37 -15Z', t[3]);
          arc(0, 0, 75, PI, 2.46, 3, t[4], -12, .45);
          arc(0, 0, 66, PI - .29, 2.23, 2.5, t[5], -5, .32);
          at(-38, -7, 0, 1, 1, () => starball(t, 30));
          glow(-36, -5, 36, t[3]);
          star(-41, -9, 16, t, .57);
          star(17, -62, 9, t);
        });
      }
    });
  }
  function orbit() {
    backdrop(aurora);
    glow(0, 0, 81, '#7031cd', .9);
    const sphere = (x, y, r, t) => at(x, y, 0, 1, 1, () => starball(t, r));
    at(0, 0, -.67, 1, 1, () => {
      for (let i = 0; i < 3; i++) {
        const t = [gold, ether, petal][i];
        at(0, 0, i * PI / 3, 1, 1, () => {
          oval(0, 0, 80, 31, null, t[2], 2.1);
          oval(0, 0, 78, 30, null, t[4], 1.1);
          arc(0, 0, 80, i === 1 ? 3 : 0, PI, 3.2, t[5], -.45, .1, .39);
          arc(0, 0, 85, i === 1 ? 1 : -2, PI, 1.3, t[3], -2, .25, .42);
        });
      }
      sphere(62, -17, 19, gold);
      sphere(-59, -33, 20, ether);
      sphere(-11, 57, 22, petal);
    });
    glow(0, 0, 30, aurora[3]);
    draw('M0 -26 L6 -7 18 0 6 7 0 26 -6 7 -18 0 -6 -7Z', '#fff2fd', '#f9beff', 2);
    star(0, 0, 37, aurora, .08);
    star(43, 53, 9, petal);
    star(-60, -47, 8, ether);
  }

  // A swept layered wing. The same feather rig is gilded for the heart charm.
  function wing(t) {
    draw('M-54 51 Q-70 3 -46 -27 Q-44 -42 -19 -44 Q36 -46 88 -77 L63 -36 80 -39 53 -9 70 -9 35 16 47 16 20 33 26 34 -17 51Z',
      linear(-43, 53, 45, -48, t[0], t[1], t[3]), t[1], 3.2);
    const feathers = [
      'M-33 43 L-24 24 Q-4 35 31 27 Q10 50 -33 43Z',
      'M-31 36 L-23 13 Q7 26 53 10 Q25 39 -31 36Z',
      'M-34 24 L-23 2 Q20 10 70 -14 Q40 24 -34 24Z',
      'M-35 11 L-24 -20 Q16 -5 81 -43 Q46 7 -35 11Z',
      'M-43 -9 Q-46 -39 -19 -43 Q33 -45 88 -77 Q62 -23 -43 -9Z'
    ];
    const veins = [
      'M-27 33 Q-9 43 24 31 Q-3 44 -27 38Z',
      'M-28 26 Q15 35 46 15 Q16 35 -22 31Z',
      'M-28 14 Q27 22 58 -4 Q25 22 -26 19Z',
      'M-26 0 Q30 -3 67 -31 Q29 1 -28 5Z',
      'M-29 -19 Q29 -27 75 -65 Q46 -28 -32 -15Z'
    ];
    for (let i = 0; i < feathers.length; i++) {
      const y = [29, 21, 6, -10, -38][i];
      draw(feathers[i], linear(-10, y + 19, -19, y - 10, t[2], t[4], t[5], t[3]), t[1], 1.3);
      draw(veins[i], t[5]);
    }
    draw('M-51 53 C-74 23 -65 -9 -47 -31 C-36 -46 -20 -43 11 -48 L-12 -36 Q7 -37 25 -44 Q9 -30 -17 -27 L-5 -27 Q-13 -20 -30 -17 L-18 -16 Q-38 -1 -29 15 Q-25 28 -7 32 Q-23 49 -51 53Z',
      linear(-53, 33, -25, -44, t[1], t[2], t[3], t[5]), t[4], 1.3);
    draw('M-58 18 Q-61 -35 1 -45 Q-32 -36 -43 -8 Q-40 -11 -34 -11 Q-49 3 -39 24Z',
      linear(-47, 29, -36, -28, t[2], t[5], t[5]));
    draw('M-55 9 Q-50 -17 -34 -25 Q-46 -9 -47 8Z M-40 10 Q-36 21 -22 26 Q-37 25 -40 10Z', t[4]);
    line('M-61 17 Q-65 -20 -33 -40 M-16 -40 Q41 -46 84 -75', t[5], 2.4);
  }
  function dash() {
    backdrop(ether, -.28);
    glow(-23, -18, 96, '#09b6d1', .74);
    at(0, 0, -.28, 1, 1, () => {
      for (let i = 0; i < 22; i++) {
        const h = rand(-60, 68);
        const x = rand(-6, 110);
        const p = new Path2D();
        p.moveTo(-133, h);
        p.lineTo(x, h - rand(-1, 1));
        p.lineTo(x - rand(22, 88), h + rand(1, 5));
        fade(rand(.12, .83), () => draw(p, ether[2 + i % 3]));
      }
    });
    wing(ether);
    draw('M-76 80 Q-52 42 -57 23 Q-41 25 -22 -4 Q-30 17 -13 27 Q-43 31 -76 80Z',
      linear(-61, 51, -25, 15, gold[2], gold[4], gold[3]), gold[1], 1.7);
    draw('M-68 72 L-40 26 -25 6 -33 28Z', '#fffde1');
    star(-40, 30, 35, gold, .72, .7);
    star(39, -46, 13, ether, .33);
    star(38, 19, 8, ether, .5);
    star(-49, -27, 11, ether);
  }
  function heal() {
    backdrop(petal);
    glow(-14, -24, 101, '#e33b27', .9);
    for (let i = 0; i < 20; i++) {
      at(0, 8, rand(0, TAU), rand(.2, 1), rand(.6, 1.4), () =>
        draw('M-6 32 L0 120 6 32Z', linear(0, 32, 0, 120, '#ffbb4d9d', '#ff660000')));
    }
    both(() => at(46, 2, -.14, .6, .72, () => wing(gold)));
    at(0, 11, 0, 1, 1, () => {
      const heart = 'M0 -36 C-20 -70 -63 -48 -54 -11 C-47 12 -22 31 0 52 C22 31 47 12 54 -11 C63 -48 20 -70 0 -36Z';
      draw(heart, '#51122d', '#5c0e23', 10);
      draw(heart, null, linear(-13, -50, 9, 53, gold[4], gold[2], gold[5], gold[1], gold[4]), 6.5);
      draw(heart, radial(-19, -26, 82, '#ff7487', [.46, '#f7083d'], [.82, '#a30043'], '#fa1f2a'), '#f64d27', 1.4);
      draw('M0 -28 Q31 -67 50 -26 C33 -33 30 -11 14 -8 Q2 -7 -14 -10 Q-26 -11 -44 -4 Q-53 -38 -32 -42 Q-13 -48 0 -28Z',
        linear(0, -45, 0, -4, '#ffdee8a1', '#ff777ba3', '#ff879a27'));
      draw('M-47 -3 L-33 -11 -7 30 0 49 -40 12Z M47 -4 L25 -15 0 49 28 22Z M0 -31 L-18 -9 4 0 23 -12Z', '#ff547846');
      draw('M-42 -2 Q-25 20 0 46 Q-9 18 -42 -2Z M0 46 Q40 1 51 -15 Q45 5 0 46Z', '#ffad6790');
      draw('M-45 -17 Q-43 -38 -20 -39 Q-37 -34 -45 -17Z', '#fff6be');
      star(-36, -35, 19, gold, .33);
      star(35, -39, 11, gold, .51);
      star(0, 47, 16, petal);
      glow(0, -1, 37, '#ff6231', .7);
      draw('M-6 -22 H6 V-8 H20 V4 H6 V19 H-6 V4 H-20 V-8 H-6Z', '#fff8d4', '#ffbd73', 1.7);
    });
    star(0, -51, 15, gold, 0, .68);
    star(56, 34, 8, gold);
  }

  // The crystal is formed of separate crown, bevel and pavilion planes.
  function crystal(t) {
    const body = 'M0 -72 L33 -25 28 23 0 64 -27 29 -31 -27Z';
    draw(body, linear(-31, -32, 31, 16, t[2], t[4], t[1], t[3]), t[4], 2.2);
    draw('M0 -72 L-31 -27 -12 -14Z', linear(-28, -31, 0, -56, t[4], t[3], t[5]));
    draw('M0 -72 L-12 -14 12 -20Z', linear(0, -70, 0, -15, t[5], t[3], t[2]));
    draw('M0 -72 L12 -20 33 -25Z', linear(1, -66, 35, -21, t[3], t[1], t[2]));
    draw('M-31 -27 L-12 -14 -9 20 -27 29Z', linear(-24, -27, -17, 26, t[2], t[3], t[4]));
    draw('M-12 -14 L12 -20 13 20 -9 20Z', linear(-8, -15, 9, 20, t[4], t[2], t[1], t[3]));
    draw('M12 -20 L33 -25 28 23 13 20Z', linear(23, -21, 17, 21, t[4], t[3], t[2], t[0]));
    draw('M-27 29 L-9 20 0 64Z', linear(-22, 28, 0, 62, t[3], t[1], t[4]));
    draw('M-9 20 L13 20 0 64Z', linear(0, 20, 0, 64, t[2], t[1], t[4]));
    draw('M13 20 L28 23 0 64Z', linear(17, 20, 5, 66, t[2], t[3], t[5]));
    draw('M-31 -27 L-12 -14 11 -20 33 -25 -12 -11Z M-9 20 L-25 29 13 20 25 23Z', t[4]);
    line('M-31 -27 L-12 -14 12 -20 33 -25 M0 -72 L-12 -14 -9 20 0 64 M12 -20 L13 20 M-27 29 L-9 20 13 20', t[4] + 'c0', 1.2);
    draw('M-19 -39 L-6 -59 -14 -21Z M20 -20 L30 -23 26 -4 17 11Z', '#fffdf175');
    star(-13, -14, 18, t, .36);
    star(20, 21, 10, t, .34);
  }
  function frost() {
    backdrop(ether, -1.21);
    glow(0, 28, 90, '#1aaefd');
    for (let i = 0; i < 24; i++) {
      const t = rand(-1.9, 2), d = rand(38, 103), scale = rand(.22, 1.15);
      at(d * sin(t), 28 - d * cos(t), t + rand(-.4, .4), scale, scale, () => {
        draw('M0 -16 L8 0 0 10 -4 -2Z', linear(-5, 0, 8, 0, ether[2], ether[4], ether[2]));
        draw('M0 -16 L0 10 -4 -2Z', ether[4]);
      });
    }
    at(-33, 8, -.69, .65, .83, () => crystal(ether));
    at(33, 12, .84, .64, .85, () => crystal(ether));
    at(4, -6, .18, .82, 1, () => crystal(ether));
    at(23, 34, 1.1, .46, .67, () => crystal(ether));
    at(-17, 26, -.74, .61, .68, () => crystal(ether));
    draw('M-79 39 L-52 26 -31 43 -12 32 4 47 14 29 32 38 71 26 52 40 66 41 11 58 38 65 -23 64 -37 52 -70 53 -50 44Z',
      linear(0, 29, 0, 64, '#ffffff', '#95f5ff', '#126beb', '#4947c1'));
    line('M-67 47 L-36 46 -17 55 7 51 22 57 49 44 M7 51 L12 39 M-36 46 L-35 36', '#efffff', 2);
    glow(0, 37, 38, ether[3]);
    star(13, -66, 20, ether);
    star(-38, 37, 20, ether, .08, 1.4);
    star(39, -11, 16, ether, .4);
  }
  function magnet() {
    backdrop(aurora);
    glow(-16, 17, 97, '#6e0ac8', .9);
    for (let i = 0; i < 16; i++) {
      const t = rand(0, TAU), radius = rand(78, 122);
      fade(rand(.29, .87), () => arc(0, 0, radius, t, -rand(1.1, 2.5), rand(.8, 3.6),
        aurora[i % 3 + 2], 39 - radius, .24, .85));
    }
    at(0, 4, .29, 1.02, 1.02, () => crystal(aurora));
    at(0, 0, -.32, 1, 1, () => {
      arc(0, 0, 95, -.35, 3.82, 4.8, '#ff99ff', -7, .22, .36);
      arc(0, 0, 91, .16, 3, 2.6, '#fff8fa', -5, .13, .36);
      arc(0, 0, 103, .22, 2.6, 1.4, '#ffbdff', -5, .08, .4);
    });
    for (const [x, y, s] of [[-57, -16, 19], [-50, 50, 13], [46, 55, 20], [58, -30, 14], [-24, -63, 8]]) {
      const d = Math.hypot(x, y);
      const t = Math.atan2(y, x);
      arc(0, 0, d, t, 1.19, s * .19, '#fff397', 51, .04);
      arc(0, 0, d - 5, t, .95, s * .09, '#ffb63c', 48);
      star(x, y, s, gold, .24);
    }
    star(15, -54, 16, aurora, .25);
  }

  function thorn() {
    backdrop(jade);
    glow(16, 22, 106, '#029355', .8);
    for (let i = 0; i < 11; i++) {
      const t = rand(0, TAU), d = rand(52, 95);
      at(cos(t) * d, sin(t) * d, t + rand(-1.5, 1.5), rand(.4, 1), rand(.5, 1.3), () => {
        draw('M0 -16 Q-14 -4 -4 4 L0 11 Q13 -1 0 -16Z',
          linear(-6, -4, 7, 2, jade[3], jade[2], jade[1]));
        draw('M0 -15 L0 11 -3 -5Z', jade[4]);
      });
    }
    function briar(x, y, angle, scale) {
      at(x, y, angle, scale, scale, () => {
        draw('M-17 16 Q0 10 -7 -25 Q4 -7 14 0 Q16 6 17 11Z',
          linear(-12, -16, 8, 10, jade[4], jade[3], jade[2], '#035136'), jade[0], 1.1);
        draw('M-6 -22 Q0 -8 11 0 L8 6Z', '#f5ffb9');
        draw('M-7 -25 Q-4 -4 -11 9 L-3 4Z', jade[4]);
      });
    }
    // An under-crossing branch winds through the illuminated stem.
    draw('M-78 -61 Q-29 -72 -17 -19 Q-12 5 23 3 Q63 0 75 52 Q51 19 26 26 C-15 28 -32 12 -32 -18 Q-34 -55 -78 -61Z',
      linear(-33, 16, 53, -22, '#032f3c', jade[1], jade[2], jade[3]), jade[2], 1.4);
    draw('M-70 -60 Q-31 -67 -20 -21 Q-32 -63 -70 -60Z M5 8 Q61 -10 75 52 Q57 11 26 15Z', jade[3]);
    briar(-38, -48, -.16, .87);
    briar(42, 12, .43, 1);
    briar(48, 19, 3.55, .81);
    draw('M-59 89 C-88 26 -71 1 -31 -9 Q-13 -13 3 -13 C51 -13 36 -54 18 -74 C74 -49 72 13 9 19 C-22 22 -48 16 -36 75Z',
      linear(-29, -36, -4, 20, jade[1], jade[3], '#79e12d', jade[2], '#053b33'), '#06352c', 2.4);
    draw('M-59 89 C-98 7 -42 -15 -9 -11 C38 -6 45 -37 18 -74 C48 -40 53 -10 13 -2 Q-78 2 -59 89Z',
      linear(-68, 74, 3, -36, jade[2], jade[3], jade[4], jade[3], jade[2]));
    draw('M-45 83 C-66 12 -28 4 1 3 C46 1 63 -32 21 -70 Q64 -42 43 -7 C18 20 -72 -6 -45 83Z',
      '#135032');
    briar(-60, 30, -1, 1.08);
    briar(-41, 32, 1.29, 1.19);
    briar(-44, 0, -.52, 1.14);
    briar(-6, -9, -.2, 1.38);
    briar(10, 16, 2.59, 1);
    briar(32, -21, -.72, 1.07);
    briar(49, -10, 1.18, 1.15);
    briar(43, -42, .78, .78);
    draw('M-54 38 Q-49 -4 -13 -2 Q-45 3 -54 38Z M-14 -2 C45 -11 47 -28 18 -74 Q69 -4 -14 -2Z M-64 63 Q-81 13 -33 -4 Q-74 18 -64 63Z', '#f4ffa8');
    draw('M-59 90 Q-82 41 -59 15 Q-69 41 -54 65 Q-55 53 -49 48 Q-46 64 -36 75Z',
      linear(-63, 43, -41, 72, '#22d151', jade[1], '#082f2c'));
    briar(-57, 63, -1.13, .74);
    line('M-53 86 Q-67 58 -61 43', jade[3], 1.5);
    line('M-40 65 Q-53 19 -15 17 M17 10 Q47 5 47 -19', jade[2], 2.2);
    // A curled offshoot makes the thorn silhouette distinct from a slash.
    draw('M-38 61 Q-15 66 7 49 C33 21 65 37 67 62 Q46 36 27 55 Q-10 94 -38 73Z',
      linear(-7, 37, 13, 77, jade[4], jade[3], jade[1], '#032f3d'), jade[1], 1.4);
    briar(13, 63, 2.68, .82);
    briar(-17, 60, -.41, .92);
    draw('M-37 64 Q-7 68 15 46 Q44 26 65 59 Q41 33 18 51 Q-18 78 -37 64Z', '#b3fd4f');
    star(43, -34, 15, jade, .17);
    star(-47, 8, 16, jade, .6);
    star(0, -5, 13, jade);
    star(27, 44, 8, jade);
  }

  function jewel(x, y, w, h, t) {
    at(x, y, 0, w, h, () => {
      draw('M0 -1 L.83 0 0 1 -.83 0Z', t[2], '#532135', .25);
      draw('M0 -1 L.83 0 0 1 -.83 0Z', linear(-1, 0, 1, 0, t[5], t[2], t[1]), gold[3], .13);
      draw('M0 -1 L0 -.18 .73 .01Z', t[4]);
      draw('M-.73 0 L0 -.18 0 .88Z', t[1]);
      draw('M.73 0 L0 -.18 0 .88Z', t[2]);
      draw('M0 .03 L0 .76 .42 .01Z', t[3]);
      star(-.22, -.38, .38, t, .27);
    });
  }
  function goldLeaf(x1, y1, x2, y2) {
    return linear(x1, y1, x2, y2, gold[1], [.08, gold[2]], [.18, gold[5]], [.30, gold[3]], [.43, gold[1]],
      [.54, gold[2]], [.65, gold[4]], [.86, gold[2]], gold[1]);
  }
  function haste() {
    backdrop(gold);
    glow(0, 0, 111, '#d65510', .56);
    for (let i = 0; i < 2; i++) {
      const r = i ? 76 : 82;
      oval(0, 0, r, r, null, '#ffbb5876', i ? 1.3 : 2.1);
      arc(0, 0, r, 3.5, 2.44, 1.6, gold[3]);
      arc(0, 0, r, .2, 2.51, 1.6, gold[4]);
    }
    for (let i = 0; i < 48; i++) {
      at(0, 0, i * TAU / 48, 1, 1, () => {
        if (i % 4 === 0) draw('M0 -81 L3 -74 0 -62 -3 -74Z', '#ffe896');
        else line('M0 -79 L0 -73', '#ffb740bd', 1.6);
      });
    }
    at(0, 0, .26, 1, 1, () => {
      both(() => {
        draw('M39 -53 L45 -53 Q55 0 45 53 H39 Q48 0 39 -53Z', goldLeaf(41, 0, 53, 0), gold[1], 1.6);
        line('M46 -49 Q53 0 46 49', '#ffdf81', 2);
        jewel(48, 0, 7, 14, ether);
      });
      const glass = 'M-36 -48 C-39 -12 -6 -14 -6 0 C-6 11 -36 10 -36 48 H36 C36 10 6 11 6 0 C6 -14 39 -12 36 -48Z';
      draw(glass, linear(-36, 0, 36, 0, '#97ebff', '#41639d', '#17294e', '#454177', '#acfbff'), '#32122b', 6.6);
      line(glass, '#d8f8ff', 2.45);
      clip(new Path2D(glass), () => {
        draw('M-37 -34 Q-19 -29 -8 -33 Q20 -41 37 -34 L7 -5 H-6Z',
          linear(0, -33, 0, -4, '#ffffba', '#ffbb28', '#ff6d05', '#ffec52'));
        draw('M-35 48 Q-27 41 -11 34 Q0 25 12 33 Q25 39 37 39 V52Z',
          linear(-4, 31, 0, 48, '#ffffb8', '#ffb208', '#f26808'));
        line('M-37 -34 Q-19 -29 -8 -33 Q20 -41 37 -34 M-37 48 Q-14 38 0 30 Q22 43 36 37', '#fffcc4', 2.4);
        for (let i = 0; i < 84; i++) {
          const y = rand(-29, 49), w = y <= 1 ? Math.abs(y) : y * .21;
          dot(rand(-w, w), y, rand(.22, 1.6), gold[2 + i % 4]);
        }
        draw('M-4 -12 L3 -14 1 31 -1 31Z', gold[5]);
        line('M-27 -41 Q-31 -26 -15 -16 M-11 13 Q-34 26 -27 42 M32 44 Q34 23 14 16', '#faffeabf', 3.5);
        glow(0, -3, 26, '#ffbd16', .99);
        glow(3, 27, 22, '#ffc827', .82);
      });
      for (let i = 0; i < 2; i++) {
        at(0, 0, 0, 1, i ? -1 : 1, () => {
          draw('M-54 -62 Q0 -76 54 -62 L50 -50 Q0 -43 -50 -50Z',
            goldLeaf(-51, -51, 54, -61), '#571824', 2.8);
          draw('M-47 -62 Q0 -75 46 -62 Q0 -55 -47 -62Z', '#ac5c24', gold[3], 2);
          line('M-49 -59 Q0 -52 49 -59 M-49 -51 Q0 -46 49 -51', '#ffedaa', 1.9);
          jewel(0, -55, 10, 13, ether);
        });
      }
      star(-25, -64, 17, gold);
      star(37, 50, 17, gold);
      star(0, -4, 12, gold);
      star(-7, 32, 8, gold);
    });
  }
  function crit() {
    backdrop(petal, -.82);
    glow(9, -3, 87, '#ef194a', .74);
    at(0, 0, -.69, 1, 1, () => {
      for (let i = 0; i < 26; i++) {
        const y = rand(-72, 72), x = rand(-110, 32);
        fade(rand(.23, .76), () => polygon([[x, y], [rand(72, 165), y + 5], [x + 27, y + rand(1, 7)]], petal[i % 3 + 1]));
      }
    });
    draw('M-89 26 Q-4 -53 115 -64 Q-10 -32 -89 26Z M-70 84 Q20 25 104 37 Q10 13 -70 84Z',
      linear(-70, 0, 115, 0, '#ff1b4a00', '#ff7f68', '#ffe2ab', '#ff0a4700'));
    at(-6, 4, .72, 1, 1, () => {
      draw('M-8 32 L-6 75 6 75 8 34Z', linear(-8, 0, 8, 0, '#511328', '#cf3155', '#21132c'), gold[2], 2.6);
      for (let i = 0; i < 4; i++) line('M-6 ' + (42 + i * 7) + ' l12 6', gold[3], 2.6);
      jewel(0, 75, 12, 13, petal);
      draw('M-17 34 L-13 -59 0 -100 13 -59 17 34Z',
        linear(-13, 0, 14, 0, '#fffafb', '#d4eefa', '#6a617e', '#3e274b', '#a3ceff'), '#301431', 4.5);
      draw('M0 -100 L15 34 H-1Z', '#594679');
      draw('M-17 34 L-13 -59 0 -100 -9 -56 -8 34Z M17 34 L13 -59 0 -100 9 -56 8 34Z', '#fffcec');
      draw('M-5 33 L0 -99 2 33Z', '#ffffff');
      draw('M0 -29 L-3 18 0 25 3 18Z', '#fe3364');
      draw('M-41 9 L-28 22 0 27 28 22 41 9 37 35 7 42 -7 42 -37 35Z',
        goldLeaf(-33, 19, 34, 38), '#67203a', 2.6);
      line('M-39 14 L-26 27 0 32 26 27 39 14', '#fff4bf', 3);
      jewel(0, 32, 15, 18, petal);
      star(-32, 21, 12, gold);
    });
    at(29, -38, .19, 1, 1, () => {
      for (let i = 0; i < 16; i++) {
        const s = rand(.55, 1.21);
        at(0, 0, i * PI / 8, 1, s, () =>
          draw('M-5 -4 L0 -69 3 -2Z', linear(0, 0, 0, -69, '#fffefa', '#ffdb76', '#ff5d407d')));
      }
      star(0, 0, 54, gold, 0, 1.78);
      star(0, 0, 28, petal, .76);
      dot(0, 0, 7.2, '#ffffff');
    });
    star(-18, -16, 12, petal);
    star(0, 18, 10, gold);
  }
  function shield() {
    backdrop(ether, -1.3);
    glow(0, -7, 95, '#009cd6', .87);
    for (let i = 0; i < 14; i++) {
      const x = rand(-82, 83), y = rand(-12, 110);
      fade(rand(.1, .5), () => polygon([[x, y], [x + 3, -131], [x + 5, y]], ether[i % 3 + 1]));
    }
    const body = 'M0 -76 Q28 -50 66 -51 Q64 48 0 79 Q-64 48 -66 -51 Q-28 -50 0 -76Z';
    draw(body, goldLeaf(-64, -19, 66, 13), '#07264b', 5);
    line(body, linear(-40, -61, 42, 72, gold[5], gold[2], gold[4], gold[1]), 2.6);
    draw('M0 -74 Q21 -54 62 -50 L52 -40 Q14 -45 0 -58Z M0 75 Q-53 44 -64 -45 L-49 -37 Q-46 31 0 63Z', '#ffed8c');
    at(0, 0, 0, .82, .81, () => {
      draw(body, radial(-23, -47, 117, '#4be9ff', '#147ae3', '#1f3994', '#080c36'), '#752821', 4.9);
      line(body, gold[4], 1.85);
      draw('M0 -74 Q24 -52 64 -48 Q61 47 0 76Z', '#07104464');
      draw('M-62 -47 Q-24 -48 0 -72 V-56 Q-27 -37 -54 -38 Q-47 20 0 67 Q-55 33 -62 -47Z', '#75f8ff69');
      at(0, 0, 0, .83, .83, () => line(body, '#63edffbd', 2.4));
    });
    draw('M0 -64 L10 -16 44 -21 20 1 24 19 10 13 0 57 -10 13 -24 19 -20 1 -44 -21 -10 -16Z',
      goldLeaf(-42, -20, 40, 17), '#633023', 2.2);
    draw('M0 -62 L0 56 -10 8 -42 -20 -9 -15Z', '#ffef9e');
    jewel(0, -4, 24, 31, ether);
    both(() => {
      draw('M55 -39 Q53 11 24 41 Q45 7 47 -32Z', '#56d7ffb0');
      dot(58, -42, 3.6, gold[1]);
      dot(57, -43, 2.4, gold[5]);
      dot(30, 44, 2.6, gold[1]);
      dot(29, 43, 1.6, gold[5]);
    });
    star(-49, -50, 22, gold, .23);
    star(42, 29, 14, gold, .72);
    star(-8, -13, 17, ether);
    star(12, -64, 9, gold);
  }

  function multi() {
    backdrop(aurora, -.83);
    glow(0, 0, 85, '#a218e3', .61);
    // Three trajectories share the same point of origin.
    function missile(angle, length, scale, t) {
      at(-64, 64, angle, scale, length / 158, () => {
        for (let i = 0; i < 10; i++) {
          const x = rand(-22, 22);
          fade(rand(.15, .73), () => polygon([[x, rand(-146, -114)], [x / 4, 22], [x + rand(1, 3), -65]], t[i % 3 + 1]));
        }
        glow(0, -125, 53, t[2], .84);
        draw('M0 -155 L24 -99 11 -107 Q3 -63 0 55 Q-3 -62 -11 -107 L-24 -99Z',
          linear(0, -140, 0, 29, t[4], t[2], t[1] + '42'));
        draw('M0 -134 Q8 -101 5 -55 L0 49 -5 -55 Q-8 -101 0 -134Z',
          linear(0, -134, 0, 38, t[5], t[3], t[2] + '2b'));
        draw('M0 -117 L2 -92 0 24 -2 -92Z', t[5]);
        draw('M0 -158 L23 -102 0 -114 -23 -102Z',
          linear(-22, -115, 22, -118, t[3], t[5], t[2], t[4]), t[4], 2.1);
        draw('M0 -158 L0 -114 -21 -104Z', t[5]);
        draw('M0 -158 L5 -123 19 -107Z', t[3]);
        draw('M-20 -93 L0 -104 20 -93 0 -98Z M-13 -84 L0 -92 13 -84 0 -87Z', t[5]);
        star(0, -139, 17, t, .21, 1.76);
      });
    }
    missile(.25, 127, .87, aurora);
    missile(1.32, 127, .87, aurora);
    missile(.785, 173, 1.02, gold);
    star(-62, 62, 15, aurora, .76);
  }
  function nova() {
    backdrop(aurora);
    glow(0, 0, 119, '#e31066', .57);
    glow(0, 0, 97, '#f84113', .58);
    for (let i = 0; i < 88; i++) {
      const t = rand(0, TAU), r = rand(68, 157), w = rand(.7, 7);
      at(0, 0, t, 1, 1, () => {
        draw('M-3 -14 L0 -' + r + ' ' + w + ' -45Z',
          linear(0, -14, 0, -r, '#ff1e0600', petal[2 + i % 3] + 'dd', '#ff64bb00'));
      });
      if (i % 4 === 0) {
        const d = rand(70, 112);
        at(cos(t) * d, sin(t) * d, t + .39, rand(.36, 1.1), rand(.4, 1.2), () => {
          draw('M-9 -4 L2 -7 12 0 -3 5Z', '#51133f', '#ad2e75', 1.4);
          draw('M-9 -4 L2 -7 0 -3 -3 5Z', '#ff9f55');
        });
      }
    }
    for (let i = 0; i < 30; i++) {
      const t = rand(0, TAU), d = rand(47, 79);
      fade(rand(.45, .93), () => arc(0, 0, d, t, rand(1, 3),
        rand(1, 6.1), petal[1 + i % 4], rand(-9, 12), rand(.85, 3.64), .92));
    }
    oval(0, 0, 59, 54, radial(0, 0, 61, '#fff06e', [.43, '#e03138'], [.65, '#ab1240'], [.78, '#e92654'], [.91, '#ff974b'], '#fff567'), '#fff899', 3.8);
    for (let i = 0; i < 18; i++) {
      const t = rand(0, TAU), d = rand(44, 57);
      fade(rand(.4, .92), () => arc(0, 0, d, t, rand(1, 2),
        rand(1, 5.6), gold[2 + i % 3], rand(0, 12), rand(1.8, 5.1), .92));
    }
    arc(0, 0, 69, 4.5, 3.1, 2.9, '#f7aca4', -4, .31, .94);
    arc(0, 0, 64, 1.85, 3.4, 2.4, '#fff7e5', 3, .45, .96);
    arc(0, 0, 85, 3.86, 3, 1.7, '#ffa5fc', -3, .36, .94);
    arc(0, 0, 90, .9, 2.4, 1.9, '#ffa5fc', -4, .35, .96);
    at(0, 0, -.21, 1, 1, () => {
      for (let i = 0; i < 12; i++) {
        at(0, 0, TAU * i / 12, 1, i % 2 ? .60 : 1, () =>
          draw('M-6 -4 L0 -44 6 -4Z', linear(0, -4, 0, -44, gold[5], gold[3], '#ffc46c37')));
      }
      star(0, 0, 51, gold, 0, 1.42);
    });
    star(-53, -22, 18, gold, .65);
    star(53, 18, 15, gold, .4);
    star(28, -49, 10, petal);
  }
  function phoenix() {
    backdrop(ember, -1.34);
    glow(0, 0, 94, ember[2], .62);
    both(() => {
      for (let i = 0; i < 9; i++) {
        const t = rand(-.55, 1.22), d = rand(50, 105);
        const length = Math.min(rand(.66, 1.86), t + 1.16);
        arc(0, 0, d, t, -length, rand(1, 6.2), ember[i % 3 + 1] + 'ba', -14, .91);
      }
      draw('M5 0 Q31 -6 40 -36 Q46 -60 78 -74 Q53 -49 51 -26 Q81 -75 95 -43 Q87 -54 83 -37 Q62 8 86 3 Q73 19 55 20 Q65 28 76 17 Q62 48 26 31 L8 11Z',
        linear(24, 32, 88, -59, '#c41416', '#fc2d08', '#ff640514'));
      draw('M0 3 Q37 10 53 32 Q67 55 79 44 Q72 65 50 55 Q29 41 0 9Z',
        linear(14, 13, 77, 53, '#fff526', '#ff5604', '#ff040040'));
      const feathers = [
        'M4 6 C23 11 43 16 50 49 Q42 35 29 36 Q14 31 4 6Z',
        'M5 10 Q52 26 67 15 Q57 46 12 24Z',
        'M6 8 Q51 6 82 -17 Q73 29 13 19Z',
        'M10 7 C48 -1 74 -39 90 -43 Q82 4 14 12Z',
        'M9 7 C51 -14 40 -47 81 -66 Q69 -55 66 -36 Q58 -5 9 7Z',
        'M13 3 C41 -27 30 -62 65 -77 Q50 -61 51 -44 Q50 -14 13 3Z',
        'M9 6 C38 -29 19 -50 45 -64 Q37 -48 39 -27 Q36 -4 9 6Z'
      ];
      for (let i = 0; i < feathers.length; i++) {
        draw(feathers[i], linear(7, 5, i > 4 ? 49 : 71, 40 - 17 * i,
          '#fff5a4', '#ffcc0d', '#ff5802', '#ff2204'), '#ca2c00', 1.35);
      }
      draw('M11 13 Q37 16 60 24 Q39 23 28 22 L46 38 Q26 28 11 13Z M9 10 Q45 5 70 -5 Q52 6 30 9 Q53 11 65 6 Q35 17 9 10Z M9 9 Q59 -8 80 -35 Q55 -12 36 -8 Q46 -15 56 -41 Q40 -14 30 -9 Q37 -25 35 -42 Q35 -20 9 9Z',
        linear(9, 10, 64, -28, '#ffffff', '#fff779', '#ffb213'));
      draw('M8 5 Q20 -18 33 -17 L26 -4 Q39 -12 46 -12 L37 1 Q60 -1 68 -6 Q49 8 30 10 L41 17 Q19 18 8 14Z',
        linear(5, 12, 52, -11, '#fff7a1', '#ffb303', '#ff8103'));
      draw('M11 9 Q44 10 59 0 Q36 16 11 13Z M12 7 Q26 -9 32 -12 Q24 3 12 7Z', '#fffeb9');
      // The two longest tail feathers curl away from the center.
      draw('M0 17 Q8 37 38 44 Q66 53 48 76 Q53 59 32 55 Q9 53 0 17Z',
        linear(6, 27, 41, 68, '#fff561', '#ff8800', '#fe2b023d'));
      draw('M1 22 Q6 39 34 52 Q12 47 1 22Z', '#ffe04b');
      draw('M0 18 C9 43 39 46 24 83 Q29 62 10 52 Q1 43 0 18Z',
        linear(0, 17, 28, 82, '#fff896', '#ffb700', '#ff3009aa'));
    });
    // Curved neck, pointed beak, swept crest and single blazing central plume.
    draw('M-2 0 C-20 -18 -7 -29 -28 -43 Q-12 -41 -10 -39 Q-22 -55 -16 -66 Q-12 -45 3 -45 Q13 -45 19 -36 L29 -33 15 -29 C0 -24 18 -14 17 7 Q14 30 7 40 Q18 56 1 91 Q8 72 -6 51 Q-13 41 -6 24 C-16 9 -17 3 -18 -10Z',
      linear(0, -66, 0, 91, '#ff3803', '#ffbf04', '#fffab1', '#ffb400', '#ff3403'), '#ff8c0c', 1.2);
    draw('M-13 -55 Q-10 -41 3 -42 Q-4 -40 0 -34 L-14 -40 Q-2 -33 -1 -22 Q4 -3 14 4 Q2 14 4 33 Q2 25 -3 21 Q-15 5 -11 -17 Q-11 0 -3 1 Q-3 -16 -8 -28Z',
      linear(-8, -49, 9, 33, '#fffe9e', '#fffdef', '#fff582'));
    draw('M-3 -45 Q-25 -53 -31 -70 Q-26 -52 -12 -47 Q-6 -41 7 -42Z M0 -40 Q-19 -42 -31 -51 Q-22 -39 -5 -36Z', '#ffb704');
    draw('M-10 -48 Q-19 -53 -24 -57 Q-15 -46 -2 -44Z M-6 -42 Q16 -55 21 -36 Q4 -45 -6 -42Z', '#fff7a7');
    draw('M1 -41 L18 -36 7 -32Z', '#8e2924');
    draw('M7 -37 L15 -36 10 -34Z M15 -37 Q31 -39 31 -28 Q29 -32 15 -31Z', '#fffcd4');
    draw('M-4 27 Q7 50 1 70 Q1 58 -4 47 Q-8 37 -4 27Z', '#fff48f');
    glow(0, 8, 37, '#ffad28', .77);
    star(-2, 7, 24, gold, 0, .86);
    star(-53, -31, 13, ember, .4);
    star(60, -1, 11, gold, .29);
  }
  function crown() {
    backdrop(aurora);
    glow(0, -17, 112, '#d1204b', .42);
    glow(-21, 13, 85, '#f9932f', .72);
    for (let i = 0; i < 16; i++) {
      at(0, 12, TAU * i / 16, 1, rand(.8, 1.3), () =>
        draw('M-5 -15 L0 -108 5 -15Z', linear(0, -15, 0, -108, '#ffb734cb', '#ffd76b00')));
    }
    at(0, 5, -.15, 1, 1, () => {
      draw('M-70 -32 L-51 45 Q0 27 51 45 L70 -32 45 -3 35 -55 8 -6 -8 -6 -35 -55 -45 -3Z',
        linear(0, -43, 0, 38, '#ffd167', '#b85815', '#591731', '#bd5520'), '#662126', 3);
      draw('M-56 23 Q-45 -42 0 -45 Q45 -42 56 23Z',
        radial(-13, -26, 64, '#fb435a', '#b70d3b', '#4b0a34'));
      both(() => {
        draw('M26 -35 Q37 -21 37 10 L32 9 Q32 -20 26 -35Z', '#ffac4d');
        jewel(35, -48, 8, 13, petal);
      });
      draw('M-77 -39 Q-30 11 -15 -34 L0 -64 15 -34 Q30 11 77 -39 L53 44 Q0 26 -53 44Z',
        goldLeaf(-74, -23, 75, 5), '#833326', 3.2);
      draw('M-76 -38 Q-33 10 -15 -34 L0 -63 -7 -26 Q-29 13 -65 -18 L-48 28 -56 30Z', '#fff4a1');
      draw('M0 -63 L16 -31 Q30 9 76 -38 Q30 22 9 -22Z', '#ffef9d');
      draw('M0 -54 L30 14 -30 14Z', goldLeaf(-18, 18, 18, -53));
      draw('M-56 21 Q0 2 56 21 L52 51 Q0 36 -52 51Z',
        goldLeaf(-53, 36, 56, 36), '#914621', 2.7);
      line('M-55 21 Q0 2 55 21 M-52 49 Q0 33 52 49', '#fff4a4', 3);
      line('M-54 28 Q0 11 54 28 M-54 42 Q0 26 54 42', '#8d421e', 2);
      both(() => {
        jewel(39, 2, 10, 14, ether);
        jewel(73, -38, 9, 11, petal);
        for (let i = 0; i < 3; i++) {
          const x = 22 + i * 11, y = 27 + i * 2;
          dot(x, y, 4.9, gold[1]);
          dot(x, y, 4, radial(x - 1, y - 1, 6, gold[5], gold[3], gold[1]));
        }
      });
      jewel(0, -58, 11, 15, petal);
      jewel(0, 3, 24, 35, petal);
      star(-26, -13, 17, gold, .34);
      star(39, 13, 12, gold);
      star(0, -58, 15, petal, .1);
      star(-49, 32, 11, gold);
    });
  }
  function moon() {
    backdrop(aurora);
    glow(-11, -2, 109, '#0b73fe', .7);
    motes(ether, 47);
    for (let i = 0; i < 5; i++) {
      const t = rand(.81, 2.7);
      arc(0, 0, 81 + 3 * i, t, rand(2.2, 4.4), rand(.72, 1.88), ether[i % 3 + 2] + 'aa', -11, .34);
    }
    at(0, 0, .25, 1, 1, () => {
      const crescent = 'M12 -72 A70 70 0 1 0 61 34 C-6 54 -35 -34 12 -72Z';
      const p = draw(crescent, linear(-48, -60, -3, 65, '#fffcef', '#93faff', '#7379ff', '#fff2ff'), '#d7f8ff', 2.1);
      clip(p, () => {
        dot(-24, -6, 76, radial(-37, 4, 68, '#c9fbff', '#a4deff8c', '#b3c9fa00'));
        for (let i = 0; i < 22; i++) {
          const t = rand(1, 4.43), d = rand(35, 62), r = rand(1.2, 6.8);
          const x = cos(t) * d, y = sin(t) * d;
          dot(x, y, r, radial(x - r * .4, y + r * .3, r + 3, '#496dc611', '#3b80cc61', '#d2ffe079'));
          arc(x, y, r, -.24, 2.54, 1, '#f3fbff9b');
        }
        draw('M15 -72 C-72 -44 -63 68 64 33 C-12 51 -32 -42 15 -72Z',
          linear(-14, -64, 17, 53, '#9ffcff', '#f3fffa', '#deeaff', '#fff0bd'));
      });
      line(crescent, '#ffffe5', 2.3);
      star(-53, 35, 15, ether);
      star(57, 38, 12, gold);
      star(9, -68, 11, gold);
    });
    glow(30, -18, 54, '#6464fb', .72);
    star(28, -15, 34, gold, .27, .86);
    star(-8, -73, 11, ether);
    star(61, -48, 10, aurora, .1);
    star(-67, -30, 9, ether);
    star(-34, 56, 12, aurora);
  }

  // Celestial sword arts: one gold and lapis motif at three different scales.
  function light() {
    backdrop(ether, -.7);
    glow(-6, 3, 117, '#028bc4', .79);
    at(0, 0, .83, 1, 1, () => {
      for (let i = 0; i < 17; i++) {
        const x = rand(-76, 76), y = rand(-128, -39);
        fade(rand(.12, .73), () => polygon([[x, y], [x + 1, y + 34], [x, rand(50, 142)], [x - .9, 30]], ether[2 + i % 3]));
      }
      for (let i = 0; i < 3; i++) {
        const r = 52 + i * 12;
        oval(0, -13, r, r, null, i === 1 ? '#92faff' : '#1595ee', i === 1 ? 2.3 : 1.8);
        arc(0, -13, r - 3, PI + i * .66, 2.7, 1.6, '#b7ffff');
      }
      for (let i = 0; i < 24; i++) {
        at(0, -13, i * PI / 12, 1, 1, () => {
          if (i % 3) line('M0 -65 V-58', ether[3], 1.4);
          else draw('M0 -77 L4 -64 0 -55 -4 -64Z', gold[4]);
        });
      }
      at(0, -24, 0, .4, 1.56, () => glow(0, 0, 78, '#ffc52b', .98));
      draw('M-8 36 L-6 79 H6 L8 36Z', linear(-7, 0, 7, 0, '#563227', '#284687', '#081327'), gold[2], 2.1);
      for (let i = 0; i < 3; i++) line('M-6 ' + (48 + i * 8) + ' l6 5 6 -5', gold[3], 1.75);
      jewel(0, 78, 10, 14, ether);
      draw('M0 -104 L15 -55 13 8 19 19 9 37 -9 37 -19 19 -13 8 -15 -55Z',
        linear(-14, 0, 14, 0, '#ffac09', '#ffffea', '#ffffa0', '#fffffc', '#ffae20'), '#cc6222', 3);
      draw('M0 -104 L13 -54 11 9 0 28 -11 9 -13 -54Z', '#fff8b1', '#fffff3', 2.1);
      draw('M0 -103 L7 -48 4 7 0 20 -6 5 -8 -49Z', '#ffffff');
      draw('M0 -103 L11 -55 5 -47Z M0 -74 L2 -2 0 11 -2 -2Z M-11 -55 L-10 6 -4 15Z',
        linear(0, -86, 0, 12, '#ffc333', '#fff2ab', '#ffc833'));
      both(() => {
        draw('M0 28 L22 24 45 2 40 20 27 32 39 29 30 40 7 43Z',
          goldLeaf(17, 10, 31, 44), '#7a4026', 2.3);
        draw('M18 26 L44 4 34 21 20 30 33 27 22 34 9 36Z', '#fff3a6');
        line('M8 32 L25 26 37 15', gold[5], 2.1);
        draw('M16 31 L34 20 24 31Z', '#3baded');
      });
      draw('M0 3 L11 22 25 26 11 35 0 54 -11 35 -25 26 -11 22Z',
        goldLeaf(-17, 8, 17, 43), '#855129', 1.9);
      jewel(0, 30, 12, 20, ether);
      star(11, -55, 21, gold, .41, 1.8);
      star(-34, 13, 14, ether, .36);
      star(-4, 26, 10, ether, .26);
      star(64, -12, 10, ether);
      star(0, -90, 12, gold);
      glow(0, -26, 30, '#fff07a', .63);
    });
  }
  function flashstep() {
    backdrop(ether, -.73);
    glow(7, -3, 92, '#1243ff', .89);
    function glintCut(t) {
      at(12, 0, 0, 1.61, .27, () => glow(0, 0, 86, t[2], .81));
      for (let i = 0; i < 18; i++) {
        const x = rand(-65, 142), y = rand(-37, 31), w = rand(.85, 4.2);
        fade(rand(.15, .81), () => polygon([[x, y], [x - 45, y + w], [rand(-185, -95), y - rand(-7, 7)]], t[i % 3 + 2]));
      }
      draw('M-160 -32 Q-61 -11 -26 -19 L-39 -12 Q38 -19 147 -26 Q84 -14 70 -6 L99 -7 Q32 17 -132 27 L-75 14 Q-95 7 -160 -32Z',
        linear(-94, -2, 104, -9, t[1] + '3f', t[2], t[1] + 'a4'));
      draw('M-151 -26 Q-68 -8 -5 -13 L-38 -7 Q45 -13 154 -26 Q51 -7 6 9 L15 6 Q-43 24 -127 18 Q-87 8 -78 6Z',
        linear(-142, 0, 141, 0, t[2] + '1d', t[3], t[3], t[4]));
      draw('M-158 -11 Q-78 -4 -41 -5 L-81 1 Q11 0 133 -22 Q51 -4 -14 6 Q-80 18 -108 13 Q-61 8 -52 6Z', t[4]);
      draw('M-135 8 Q56 -3 137 -21 Q18 4 -135 8Z M-42 2 L-1 -3 30 0 -52 5Z', '#ffffff');
      draw('M-112 35 Q38 11 89 -8 Q33 18 -112 35Z M-28 -19 L-75 -19 89 -34Z', t[3]);
      star(66, -13, 12, t, .12, 2.1);
      star(-49, 7, 9, t, .24, 1.5);
    }
    at(-4, -1, .78, .95, .82, () => glintCut(gold));
    at(0, 0, -.58, 1.08, 1.07, () => glintCut(ether));
    star(0, 0, 41, gold, .17, .77);
    star(0, 0, 27, ether, .88, 1.73);
    dot(0, 0, 7.4, '#ffffff');
    at(51, -60, -.61, 1, 1, () => {
      draw('M-26 -17 L22 1 -30 15 0 1Z M-51 -12 L-16 1 -57 13 -34 1Z',
        linear(-27, 3, 20, -3, '#29bdff14', '#a4ffff', '#ffffff'));
    });
  }
  function judgement() {
    backdrop(gold, -PI / 2);
    glow(0, -47, 118, '#e98611', .81);
    glow(0, 62, 105, '#ee5e15', .87);
    for (let i = 0; i < 30; i++) {
      const x = rand(-110, 110), y = rand(-56, 105);
      fade(rand(.17, .5), () => polygon([[x, -114], [x * .57, y], [x + rand(1, 8), -114]],
        linear(0, -98, 0, y, gold[3 + i % 3], '#ffb23600')));
    }
    for (let i = 0; i < 3; i++) {
      const r = 52 + i * 13;
      oval(0, -32, r, r, null, '#f2be489c', 1.4);
      arc(0, -32, r, -.91, 3.1, 2.3, gold[4]);
      arc(0, -32, r, 2.32, 3.42, 2.3, gold[4]);
    }
    for (let i = 0; i < 28; i++) {
      at(0, -32, i * TAU / 28, 1, 1, () =>
        draw('M0 -81 L3 -73 0 -63 -3 -73Z', i % 2 ? '#f8c744' : '#fff4ac'));
    }
    both(() => {
      draw('M16 -29 Q53 -29 87 -73 Q77 -43 52 -27 L75 -36 Q68 -17 39 -15 L54 -15 Q49 -6 30 -8 L19 -10Z',
        linear(27, -46, 52, -8, gold[3], gold[4], gold[2], gold[1]), '#904715', 2);
      draw('M31 -23 Q60 -34 79 -57 Q58 -31 48 -28 Q56 -28 66 -33 Q56 -24 40 -22 L54 -21 32 -16Z', gold[5]);
      draw('M13 -26 L30 -26 41 -44 35 -19 21 -12Z', goldLeaf(14, -38, 30, -6), '#7c3f0a', 1.6);
    });
    draw('M-9 -84 L-9 -33 H9 V-84 L0 -100Z', goldLeaf(-9, 0, 9, 0), '#924c17', 2.4);
    jewel(0, -78, 11, 16, ether);
    draw('M-21 -27 L-23 19 0 78 23 19 21 -27Z',
      linear(-22, 0, 22, 0, gold[2], gold[5], gold[2], gold[4], gold[2]), '#8a3318', 3.1);
    draw('M-18 -23 L-19 20 0 78 19 20 18 -23Z', '#fff6a2', '#fffdec', 2.2);
    draw('M0 78 L-12 6 0 -12 12 6Z', linear(0, -13, 0, 72, gold[2], '#fff861', '#fffef0'));
    draw('M0 -18 L0 62 10 7Z M-16 20 L0 76 -18 28Z', '#ffffff');
    draw('M-36 -33 L-15 -45 0 -60 15 -45 36 -33 21 -19 0 8 -21 -19Z',
      goldLeaf(-29, -52, 28, -23), '#8f4a16', 2);
    jewel(0, -29, 18, 27, ether);
    for (const [r, y] of [[76, -48], [54, 11]]) {
      arc(0, y, r, .01, PI, 4.6, gold[2], 0, .06, .19);
      arc(0, y, r, .01, PI, 2.2, '#fff8c1', 0, .05, .19);
      star(-r * .7, y + r * .14, 12, gold);
    }
    for (let i = 0; i < 17; i++) {
      at(0, 68, rand(-PI * .5, PI * .5), 1, rand(.56, 1.56), () =>
        draw('M-4 1 L0 -59 5 1Z', linear(0, 0, 0, -59, '#ffffff', '#fffb88', '#ff810404')));
    }
    star(0, 68, 47, gold, 0, 2.52);
    star(-4, -39, 18, ether, .31);
    star(56, -45, 10, gold);
  }
  function blizzard() {
    backdrop(ether, -1.23);
    glow(0, 14, 115, '#04a8c9', .74);
    for (let i = 0; i < 42; i++) {
      const t = rand(0, TAU), d = rand(51, 115), r = rand(.17, .69);
      at(cos(t) * d, sin(t) * d, rand(-.74, .14), r, r, () =>
        draw('M0 -18 L6 3 0 14 -6 -3Z', linear(-5, -6, 6, 4, ether[3], ether[5], ether[2])));
    }
    function spear() {
      glow(0, -93, 38, ether[2]);
      draw('M0 -143 L17 -74 11 -79 9 -18 0 -2 -9 -18 -11 -79 -17 -74Z',
        linear(-15, -112, 13, -63, '#dffeff', '#85fffc', '#1aa6ff', '#1540ad', '#3ed6ff'),
        '#0a2979', 3.4);
      draw('M0 -143 L17 -74 7 -85 0 -16 -7 -85 -17 -74Z',
        linear(-9, -82, 18, -80, '#ffffff', '#61ffff', '#097ce7', '#cdcfff'), ether[4], 1.5);
      draw('M0 -142 L0 -85 -15 -77Z M-7 -82 L0 -20 -1 -81Z', '#ffffff');
      draw('M0 -141 L15 -77 4 -87Z M0 -54 L9 -74 3 -28Z', '#3093df');
      line('M16 -74 L0 -84 -16 -74 M0 -134 L0 -16', ether[5], 1.4);
      draw('M-7 -68 L-1 -49 7 -68 0 -78Z', '#efffff');
    }
    both(() => {
      at(0, 58, 1.06, .67, .65, spear);
      at(0, 58, .71, .75, .79, spear);
      at(0, 58, .35, .83, .92, spear);
    });
    at(0, 58, 0, .98, 1.02, spear);
    both(() => {
      draw('M3 24 Q47 38 78 10 Q57 33 48 59 Q26 49 0 65Z',
        linear(18, 15, 42, 61, '#91ffff', '#163d9d', '#0d1a5f', '#70c7ff'), '#99faff', 2);
      draw('M10 41 Q47 50 76 12 Q46 31 15 31Z', '#92ebff');
      draw('M18 41 Q40 42 70 19 L48 40 26 48Z', '#38b3fa');
      line('M16 56 L45 52 53 42', '#e2ffff', 1.7);
    });
    at(0, 32, 0, 1, 1, () => {
      for (let i = 0; i < 6; i++) {
        at(0, 0, i * PI / 3, 1, 1, () => {
          draw('M0 -38 L4 -22 12 -27 8 -17 4 -14 1 -1 -3 -1 -4 -14 -8 -17 -12 -27 -4 -22Z',
            linear(0, -37, 0, -2, '#ffffff', '#8beeff', '#114ba8'), '#b9fbff', 1.3);
          line('M0 -30 V-9', '#ffffff', 1.6);
        });
      }
      jewel(0, 0, 15, 21, ether);
      star(-4, -6, 14, ether);
    });
    star(50, -34, 14, ether);
    star(-49, -33, 14, ether);
    star(0, -72, 18, ether);
    star(-60, 27, 11, ether, .6);
  }
  function prism() {
    backdrop(aurora, -.18);
    glow(-38, 16, 88, '#0474fa', .71);
    glow(35, 3, 104, '#9421ed', .68);
    at(-8, 3, -.16, 1, 1, () => {
      const spectrum = ['#ff2557', '#ff731e', '#fff021', '#47ff68', '#43ffff', '#3263ff', '#be50ff'];
      const projection = 'M0 -77 L66 54 -66 54Z';
      draw(projection, linear(-31, 59, 14, -46, '#3521bb', '#8625fd', '#9526f4', '#3d83fa'), '#cca3ff', 3.3);
      draw('M0 -74 L-46 44 -65 53Z M0 -74 L20 15 -21 9Z',
        linear(0, -74, 0, 54, '#efffff', '#72eaff', '#da83ff'));
      draw('M0 -74 L64 52 32 25Z M-64 54 L5 28 45 49Z',
        linear(0, -74, 0, 53, '#5eb9f6', '#9213d7', '#62bcff'));
      draw('M-43 29 L-9 -43 20 19Z', '#7269ff');
      draw('M-62 51 L-39 26 -9 25 36 47Z', '#b7a8ff60');
      line('M-64 52 L-43 44 0 -76 29 22 65 53 -64 53 M-49 44 L29 22 50 48 -49 44',
        '#ffe4ff', 1.8);
      at(-77, 3, 0, 1.6, .33, () => glow(0, 0, 58, '#b5ffff'));
      draw('M-143 -7 L-37 -2 8 -6 -35 11 -143 18Z',
        linear(-129, 0, 0, 1, '#82dbff6b', '#85fdff', '#ffffff'));
      draw('M-131 3 L-35 1 5 -5 -34 7 -131 10Z', '#fffefa');
      for (let i = 0; i < 7; i++) {
        const theta = (i - 3) * .24;
        at(7, -4, theta, 1, 1, () => {
          const color = spectrum[i];
          draw('M0 -1 L153 -20 153 20 0 1Z', linear(0, 0, 151, 0,
            '#fffafa', [.21, color], [.68, color + 'd7'], color + '0b'));
          draw('M0 -1 L147 -5 147 2Z', linear(0, 0, 147, 0, '#ffffff', color, '#ffffff55'));
          for (let j = 0; j < 7; j++) {
            const x = rand(58, 132);
            const y = rand(-.11, .11) * x;
            line('M' + x + ' ' + y + ' l' + rand(4, 32) + ' ' + rand(-1, 1), color, rand(.52, 2.27));
          }
        });
      }
      line('M-34 -7 L0 -76 65 53 -64 53 -37 -3', '#f4ecffbc', 1.8);
      star(-37, 3, 18, ether, .04);
      star(7, -4, 38, aurora, .1);
      star(0, -69, 14, ether, .1);
      star(-58, 48, 13, aurora);
    });
  }
  function abyss() {
    backdrop(aurora);
    // Counter-rotating nebular filaments spiral into a dark core.
    const voidFlare = ['#20083b', '#551991', '#9d32fb', '#ee36d4', '#ffa2ff', '#ffffff'];
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 + .42;
      const tone = i % 2 ? aurora : voidFlare;
      const r = i % 2 ? 144 : 113;
      arc(0, 0, r, a, 3.4, 28, tone[1] + 'a1', 15 - r, 3);
      for (let j = 0; j < 11; j++) {
        const d = rand(23, r);
        const t = a + 3.4 * (r - d) / (r - 15) + rand(-.18, .24);
        glow(cos(t) * d, sin(t) * d, rand(10, 37), tone[2 + j % 2], rand(.35, .76));
      }
      for (let j = 0; j < 10; j++) {
        const d = r + rand(-9, 12);
        fade(rand(.39, .82), () => arc(0, 0, d, a + rand(-.17, .21), 3.4,
          rand(.61, 4.82), tone[j % 3 + 2], 15 - d, rand(.72, 3.45)));
      }
      arc(0, 0, r, a, 3.4, 2.8, tone[4], 15 - r, 1.51);
      arc(0, 0, r + 5, a, 3.31, 1.2, '#fff3fc', 9 - r, .58);
    }
    for (let i = 0; i < 21; i++) {
      const t = rand(0, TAU), d = rand(47, 100), s = rand(.33, 1.43);
      at(cos(t) * d, sin(t) * d, t, s, s, () => {
        draw('M-8 7 L-7 -2 -1 -11 7 -4 5 3Z', '#150b32', '#8c31df', 1.3);
        draw('M-8 7 L-7 -2 -1 -11 -3 0Z', '#ff78eb');
        draw('M-8 7 L-3 0 5 3Z', '#721ea8');
      });
    }
    glow(0, 0, 60, '#f944d2', .82);
    dot(0, 0, 30, radial(0, 0, 30, '#05031a', [.72, '#070418'], [.86, '#511085'], '#ffbeff'));
    for (let i = 0; i < 3; i++) {
      arc(0, 0, 29, i * TAU / 3, 2.35, 2.4, '#fff6ff', 1.8, .18);
    }
    at(0, 0, -.16, 1, 1, () => {
      draw('M0 -21 Q3 -4 15 -2 L20 0 Q4 1 2 11 L0 22 Q-2 3 -19 0 Q-4 -3 0 -21Z',
        linear(0, -20, 0, 21, '#7231fa', '#ffcdfa', '#a057fb'));
      star(0, 0, 14, aurora);
    });
    star(50, -31, 12, aurora);
    star(-32, 54, 15, aurora);
    star(-51, -43, 9, ether);
  }
  const mint = ['#032534', '#0d4972', '#00bba8', '#2cffe0', '#c0ffeb', '#fcffff'];
  function lotus() {
    backdrop(mint, -1.43);
    glow(0, -27, 94, '#df2996', .62);
    glow(0, 26, 88, '#0c9b74', .72);
    const rose = ['#60124b', '#a7196b', '#f13ba1', '#ff72aa', '#ffd5d5', '#ffffe5'];
    for (const [r, y] of [[92, 51], [71, 53], [51, 55]]) {
      oval(0, y, r, r * .2, null, '#1abeb683', 1.4);
      arc(0, y, r, .42, 2.58, 2.1, mint[4], 1.1, .35, .19);
    }
    function leaf(t) {
      const outline = 'M0 -89 C8 -65 46 -42 0 0 C-46 -42 -7 -65 0 -89Z';
      draw(outline, linear(-6, -80, 5, 0, t[4], t[3], t[2], t[1]), t[1], 3.3);
      draw('M0 -89 C-7 -62 -1 -31 0 -1 Q54 -47 0 -89Z',
        linear(8, -81, -8, -3, t[5], t[3], t[1]));
      draw('M0 -85 C-38 -39 -23 -31 0 -5 C-19 -26 -27 -48 0 -85Z M0 -82 Q8 -56 0 -4 Q16 -42 0 -82Z', t[4]);
      line(outline, t[4], 1.2);
    }
    both(() => {
      at(0, 49, 1.49, .82, .94, () => leaf(mint));
      at(0, 45, 1.1, 1.12, 1.04, () => leaf(mint));
      at(0, 31, .56, 1.1, 1.1, () => leaf(rose));
    });
    at(0, 27, 0, 1.1, 1.09, () => leaf(rose));
    both(() => {
      at(0, 38, .94, 1.18, .97, () => leaf(rose));
      at(0, 42, .61, .92, .8, () => leaf(rose));
      at(0, 51, 1.26, .72, .65, () => leaf(mint));
    });
    at(0, 48, 0, 1.04, .73, () => leaf(rose));
    draw('M0 -28 Q28 5 0 22 Q-28 5 0 -28Z', linear(0, -28, 0, 22, '#ffae18', '#ffffce', '#ff9a42'), '#fff4ad', 1.6);
    star(0, -1, 23, gold);
    star(0, -67, 17, gold);
    star(-56, 45, 12, mint);
    star(58, -6, 12, rose, .45);
    star(24, 59, 11, mint, .16);
    for (const [x, y] of [[-13, -46], [44, -35], [-44, -17], [27, 23]]) {
      dot(x, y, 3.4, radial(x - 1, y - 1, 5, '#fffdee', '#ffe0fa', '#ff94ba'));
    }
  }

  function thunder() {
    backdrop(aurora, -1.35);
    glow(0, 21, 117, '#fd5425', .52);
    const spark = ['#510e3d', '#e64717', '#ff930e', '#ffe836', '#fffbb7', '#ffffff'];
    for (let i = 0; i < 31; i++) {
      const x = rand(-110, 116), y = rand(-24, 97);
      fade(rand(.1, .73), () => line('M' + x + ' ' + y + ' l-10 53', aurora[3 + i % 2], rand(.51, 1.7)));
    }
    // A cloud bank rim-lit from underneath by the descending bolts.
    const cloud = 'M-90 -10 Q-114 -37 -80 -49 Q-76 -73 -48 -68 C-23 -109 24 -100 34 -76 Q66 -81 74 -52 Q112 -39 85 -13 Q76 -6 59 -19 Q33 -12 20 -25 Q-9 -18 -25 -28 Q-46 -15 -57 -22 Q-81 -6 -90 -10Z';
    draw(cloud, linear(0, -96, 0, -13, '#24235d', '#413276', '#7f3362', '#ff9c3c'),
      linear(0, -81, 0, -13, '#544b9f', '#76538c', '#ffca62'), 1.7);
    clip(new Path2D(cloud), () => {
      for (const [x, y, r] of [[-66, -29, 33], [66, -32, 28], [43, -52, 32], [-32, -55, 29], [-14, -61, 32], [14, -42, 26], [-32, -35, 22], [23, -86, 26], [-72, -66, 22], [-29, -87, 34]]) {
        dot(x, y, r, radial(x - 2, y - 8, r + 5, '#24235d', [.57, '#35225b'], [.84, '#ae4372'], '#ffb836'));
        arc(x, y, r - 1, .04, 2.33, 2, '#ffea72');
      }
    });
    glow(-28, -30, 47, '#ffaf23');
    glow(45, -24, 42, '#ffaf23');
    bolt([[-22, -71], [5, -56], [0, -41], [33, -47], [50, -35], [68, -56], [92, -50]], 4, spark);
    bolt([[-91, -44], [-60, -39], [-41, -53], [-30, -41], [8, -49]], 4.5, spark);
    bolt([[-35, -48], [-63, -2], [-45, -8], [-71, 28], [-52, 23], [-82, 63]], 9.5, spark);
    bolt([[55, -34], [33, 8], [55, 5], [33, 43], [48, 36], [19, 87]], 9.3, spark);
    bolt([[48, -3], [74, 23], [69, 32], [84, 52]], 3.7, spark);
    bolt([[-2, 1], [-8, 27], [-34, 35], [-44, 68]], 3.3, spark);
    glow(0, 10, 72, '#ff8306', .9);
    draw('M3 -44 L-24 -6 -14 -7 -38 22 -3 16 -40 89 24 14 12 17 34 -10 -2 -5 31 -48Z',
      linear(-13, -44, 2, 58, spark[4], spark[3], spark[4]), spark[2], 5.5);
    draw('M8 -47 L-17 -5 -9 -8 -32 18 4 11 -40 89 16 16 7 19 28 -5 -10 2 26 -47Z', '#ffffff');
    glow(-34, 77, 38, '#ffb81e', .73);
    star(-30, 72, 23, gold, .15, 2.68);
    star(13, -45, 22, gold, .14);
    star(-52, -13, 12, gold);
    star(46, -12, 12, gold);
  }
  function scythe() {
    backdrop(ether);
    glow(-29, -18, 94, '#057bd5', .79);
    glow(36, 28, 80, '#4a43ff', .78);
    for (let i = 0; i < 14; i++) {
      const t = rand(0, TAU);
      fade(rand(.4, .91), () => arc(0, 0, rand(69, 113), t, -rand(.92, 3.6), rand(1.1, 4.2),
        ether[i % 3 + 1], -23, .39));
    }
    // The seal splits into three moonblades on cast.
    for (let i = 0; i < 3; i++) {
      at(0, 0, i * TAU / 3 - .32, 1, 1, () => {
        draw('M-10 -4 Q-13 -33 -32 -48 L12 -57 Q-4 -36 12 -7Z',
          goldLeaf(-18, -50, -13, -9), '#4a2a53', 2);
        line('M-4 -10 L-18 -41', gold[4], 2);
        const blade = 'M-41 -17 Q-47 -75 0 -80 Q64 -84 85 -9 C45 -58 -24 -52 -41 -17Z';
        draw(blade, linear(-10, -75, 4, -31, '#ffffff', '#d9fbff', '#749df8', '#2843af', '#7287ff'), '#b5f4ff', 2.2);
        draw('M-41 -17 Q-47 -75 0 -80 Q64 -84 85 -9 Q29 -88 -41 -17Z', '#f5fff9');
        draw('M-41 -17 Q-38 -77 13 -76 Q53 -73 80 -18 Q32 -87 -41 -17Z',
          linear(-30, -46, 24, -64, '#3f95ff', '#72dfff', '#5343da', '#61d8ff'));
        draw('M-32 -37 Q2 -74 53 -40 Q10 -62 -32 -37Z', '#71b2fe');
        line('M-39 -30 Q-21 -87 39 -66 M-16 -42 Q14 -60 58 -35', '#d5ffff', 1.4);
        arc(0, 0, 88, 3.56, 2.51, 4.1, '#18cfff', -7, .21);
        arc(0, 0, 88, 3.56, 2.51, 1.2, '#ffffff', -7, .21);
        star(-21, -66, 16, ether, .26);
        star(69, -34, 10, ether, .65);
      });
    }
    dot(0, 0, 20, goldLeaf(-15, -13, 15, 16));
    dot(0, 0, 16, '#162856');
    at(0, 0, .45, 1, 1, () => jewel(0, 0, 15, 20, ether));
    star(-6, -4, 12, ether);
  }

  // Eastern dragons. A long ridged muzzle, branching horns and flowing whiskers
  // stay legible even when the head is reduced to fit the coiled water spirit.
  function dragonHead(t, crest) {
    const accent = linear(-30, -60, -9, 13, t[4], t[2], t[3], t[1]);
    const goldHorn = linear(-26, -71, -44, -31, crest[4], crest[3], crest[2], crest[4], crest[2]);
    draw('M16 -28 Q22 -44 -6 -60 Q-14 -69 -12 -84 Q-8 -62 9 -63 Q20 -65 24 -78 Q25 -66 15 -57 L5 -56 Q27 -48 33 -28Z',
      goldHorn, crest[1], 2);
    // High swept crest behind the jaw.
    draw('M-6 -18 Q-22 -40 -69 -36 Q-51 -27 -49 -19 Q-78 -25 -91 -14 Q-64 -13 -57 -4 Q-76 12 -89 6 Q-73 24 -55 15 Q-66 30 -87 31 Q-64 45 -37 29 Q-44 53 -68 60 Q-34 61 -8 30Z',
      linear(-88, -20, -22, 23, t[2], t[3], t[1], t[2]), t[1], 2.5);
    draw('M-67 -35 Q-41 -29 -38 -14 Q-53 -20 -82 -16 Q-53 -12 -40 -3 Q-66 17 -80 11 Q-53 20 -30 -3 Q-45 -17 -50 -18Z M-75 32 Q-45 34 -27 7 L-38 27 Q-52 40 -75 32Z',
      linear(-79, -34, -30, 34, t[4], t[2], t[4]));
    draw('M-14 -17 Q-30 -43 -58 -48 Q-73 -52 -87 -73 Q-73 -63 -56 -60 Q-67 -72 -62 -83 Q-58 -60 -38 -55 Q-41 -68 -34 -74 Q-34 -54 -20 -50 Q1 -45 4 -24Z',
      goldHorn, crest[1], 2.7);
    draw('M-62 -81 Q-59 -59 -44 -53 Q-63 -54 -85 -71 Q-67 -55 -49 -52 Q-24 -48 -14 -31 Q-22 -48 -30 -51 Q-37 -63 -34 -73 L-39 -54 Q-54 -56 -62 -81Z', crest[4]);
    draw('M-3 2 Q24 -3 58 0 L35 15 47 27 Q21 41 -2 25Z', '#1c0930');
    // Teeth, lower jaw and pointed beard.
    draw('M24 27 L27 13 32 29 41 30 48 16 49 35Z', crest[5]);
    draw('M-12 4 C9 3 4 31 37 27 Q54 22 63 31 L60 38 Q49 37 44 49 L39 41 Q30 46 33 58 Q19 49 23 37 Q7 43 8 56 Q-3 44 0 25 L-23 32Z',
      linear(9, 21, 5, 49, t[3], t[2], t[1]), t[1], 2);
    draw('M-3 12 Q19 36 39 30 Q55 26 62 35 Q42 32 32 38 Q12 34 -3 12Z M30 38 Q24 44 32 55 Q29 46 35 39Z', t[4]);
    draw('M28 -6 L35 9 42 -7 47 -3 50 9 60 -3 62 13 70 -7Z',
      linear(0, -7, 0, 13, crest[3], crest[5]));
    // Snout, cheek and brow.
    draw('M-50 -12 Q-38 -32 -18 -36 L2 -45 14 -40 Q31 -39 32 -23 L43 -18 54 -27 Q78 -35 81 -14 L72 -3 Q59 -9 48 -4 Q9 -1 2 19 Q-3 36 -24 39 Q-18 27 -21 21 Q-37 32 -57 29 Q-44 23 -36 14 Q-54 16 -69 4 Q-34 4 -50 -12Z',
      linear(-14, -41, -30, 22, t[3], t[2], t[1], t[3]), t[1], 2.5);
    draw('M-56 4 Q-27 8 -25 -15 Q-11 4 -1 0 Q-3 14 -20 20 Q-16 15 -17 7 Q-25 12 -39 11Z',
      linear(-30, -6, -11, 21, t[2], t[1], t[0]));
    draw('M-2 5 Q23 -1 33 -18 L47 -15 54 -23 Q75 -29 77 -15 L69 -8 Q58 -13 49 -9 L34 -7 Q16 -9 -2 5Z', accent);
    draw('M-13 18 Q-7 -3 18 -7 Q42 -18 51 -12 Q61 -18 74 -12 Q58 -12 47 -6 Q3 -6 -13 18Z',
      linear(-4, 11, 66, -9, t[3], t[4], t[3], t[4]));
    draw('M57 -21 Q73 -28 75 -15 Q69 -17 61 -12Z', t[0]);
    draw('M54 -22 Q62 -31 73 -25 Q61 -27 57 -17Z M26 -33 Q27 -23 44 -19 L31 -16Z', t[4]);
    draw('M-54 -26 Q-25 -37 -2 -20 Q9 -18 23 -10 Q2 -1 -11 -1 Q-14 -17 -33 -17Z', t[0]);
    draw('M-33 -24 Q-20 -18 -11 -16 L16 -11 Q-17 3 -33 -24Z', t[5], t[3], 1.2);
    draw('M-16 -18 L-10 -17 -10 -7Z', t[0]);
    glow(-5, -12, 15, t[3], .74);
    draw('M-64 -43 Q-42 -37 -28 -39 Q-12 -39 9 -24 L18 -14 Q0 -18 -17 -25 Q-45 -25 -64 -43Z',
      linear(-13, -40, -21, -13, t[2], t[4], t[3]));
    draw('M-47 -34 Q-8 -40 13 -18 Q-19 -35 -47 -34Z M1 -38 L21 -34 15 -30Z M-24 7 Q-43 11 -60 5 Q-39 18 -24 7Z',
      t[4]);
    // Hair-fine taper on the whiskers and forward-curled crest.
    draw('M52 -9 C65 -22 80 -16 89 -35 C93 -48 80 -60 68 -52 Q79 -56 86 -45 C91 -23 61 -28 52 -9Z',
      crest[4]);
    draw('M53 -14 C70 -14 96 11 80 36 Q74 43 80 56 Q68 47 75 34 C92 12 64 -8 53 -9Z', crest[3]);
    draw('M45 -6 C1 -4 -1 34 -36 33 C-58 32 -71 51 -57 69 Q-70 45 -40 37 C-14 39 10 -3 45 -6Z', crest[4]);
    star(-4, -12, 9, crest, .38);
  }
  function dragon() {
    backdrop(ember);
    glow(-26, -33, 96, '#ff3c00', .66);
    for (let i = 0; i < 25; i++) {
      const t = rand(-.9, 3.2), r = rand(52, 110);
      fade(rand(.35, .85), () => arc(0, 0, r, t, rand(.45, 1.62), rand(.9, 5.4), ember[1 + i % 3], -20, .98));
    }
    at(-2, 2, -.1, .93, .93, () => {
      draw('M-5 -6 Q-104 30 -31 86 Q-47 68 -35 57 Q-24 83 13 87 Q-4 69 -2 56 Q10 72 33 69 Q3 49 21 27Z',
        linear(-60, 46, 12, 70, ember[1], ember[2], ember[3], ember[2]));
      draw('M-51 45 Q-39 38 -14 38 Q-21 64 9 83 Q-21 76 -35 54 Q-39 49 -51 45Z', ember[3]);
      line('M-14 22 Q-25 46 12 64 M-19 31 Q-41 62 -8 76 M-29 38 Q-46 58 -33 77', ember[4], 2.2);
      dragonHead(ember, gold);
      at(50, 16, 0, .98, .98, () => starball(ember, 13));
      star(-46, -56, 11, gold);
      star(57, 19, 16, ember);
      star(-47, 37, 9, gold);
    });
  }
  function serpent() {
    backdrop(mint);
    glow(26, 8, 108, '#017c9c', .73);
    for (let i = 0; i < 14; i++) {
      const t = rand(0, TAU);
      arc(0, 0, rand(77, 106), t, -rand(.6, 2.2), rand(1.1, 3.1), mint[1 + i % 3] + 'bc', -15, .49);
    }
    // A receding tail loop slips under the broad foreground of the coil.
    draw('M-59 29 C-66 68 -9 92 48 58 Q67 44 86 64 Q74 38 46 46 Q68 39 74 23 Q43 46 16 50 Q-28 60 -36 28Z',
      linear(-37, 44, 16, 78, mint[0], mint[2], '#1673b2'), mint[3], 2.3);
    draw('M-54 32 Q-59 74 26 62 Q48 55 55 49 Q13 76 -27 53Z', mint[4]);
    draw('M-18 -47 C17 -79 39 -55 66 -61 Q54 -49 34 -46 Q63 -43 78 -51 Q75 -34 53 -28 Q69 -27 85 -32 L69 -16 Q87 -19 91 -3 C83 -6 72 3 68 12Z',
      linear(26, -71, 70, 2, mint[4], mint[2], mint[1]), mint[3], 1.6);
    draw('M-23 -37 C18 -69 67 -45 70 -8 C74 36 38 41 -6 43 C-30 44 -49 47 -30 70 C-91 51 -64 5 -1 4 C25 4 44 -2 34 -13 C26 -21 2 -19 -24 -11Z',
      linear(-10, -45, 6, 53, mint[3], '#0279b9', '#123782', mint[2], mint[1]), mint[4], 2.5);
    draw('M-11 -23 Q35 -40 39 -16 Q49 0 18 4 C44 5 62 -1 51 -17 Q37 -51 -16 -32Z M-44 62 C-79 13 -16 4 14 5 C57 5 57 -18 52 -24 Q82 14 -3 16 C-27 17 -69 22 -44 62Z',
      linear(43, -33, -12, 39, '#27ffde', '#96ffee', '#26d6e6', '#affff6'));
    draw('M-32 68 C-69 41 -31 32 2 31 C51 30 65 11 68 -1 C76 33 31 45 -11 43 Q-52 43 -32 68Z',
      linear(0, 11, 0, 67, mint[4], mint[3], '#258ee4'));
    line('M-19 42 Q-9 31 -4 32 M-1 42 Q8 31 12 31 M16 41 Q24 31 27 29 M33 38 Q36 31 40 26 M50 32 L51 20', '#106b91', 1.75);
    for (const [x, y, t] of [[-39, 29, .5], [-23, 23, .2], [-9, 20, 0], [6, 20, -.03], [23, 18, -.19], [39, 14, -.4], [53, 5, -.9], [59, -9, -1.9], [50, -27, -2.23]]) {
      at(x, y, t, 1, 1, () => draw('M-8 -3 Q0 10 8 -3 L0 2Z', mint[3]));
    }
    at(-15, -27, .04, -.72, .72, () => dragonHead(mint, mint));
    at(-52, -17, 0, 1, 1, () => starball(mint, 9));
    draw('M-96 25 Q-86 -5 -69 19 Q-51 47 -20 13 Q-27 33 -47 32 Q-21 39 -8 26 Q-14 53 -44 45 C-66 37 -65 10 -96 25Z',
      linear(-19, 11, -25, 51, '#ffffff', mint[3], '#1775da'));
    line('M-90 17 Q-76 4 -65 23 Q-47 44 -21 14 M-52 31 Q-28 45 -5 24', '#d5ffff', 2.2);
    for (let i = 0; i < 18; i++) {
      const t = rand(.25, 3.02), d = rand(60, 104);
      oval(cos(t) * d, sin(t) * d, rand(.8, 2.9), rand(1.1, 5.4), mint[4], null, 0, t);
    }
    star(-50, -22, 15, mint, .24);
    star(53, 11, 15, mint);
    star(-31, 40, 11, ether);
  }

  // Verdigris currents and scarlet foliage identify the wanderer's four techniques.
  const breeze = ['#052334','#025964','#04ad8a','#43ffd0','#c9fff0','#fffffb'];
  function maple(x, y, r, angle) {
    at(x, y, angle, r / 21, r / 21, () => {
      glow(0, 0, 33, '#ff3108', .42);
      draw('M0 14L-15 16 -12 10 -23 3 -13 3 -18 -12 -7 -7 -1 -25 6 -8 19 -14 13 1 23 0 15 10 18 16Z',
        linear(-8,-20,10,17,'#ffce53','#ff460e','#bc0c35'), '#ff963a',1.8);
      draw('M0 13L-1 -22 5 -5 17 -12 1 9 17 4 0 13Z','#ff8950');
      line('M-1 -17L0 13 -13 -5 M0 12L13 -7 M0 12Q1 20 6 25','#ffe286',1.3);
    });
  }
  function wind() {
    backdrop(breeze, -.73);
    glow(-25,-16,106,'#038276');
    for (let i=0;i<16;i++) {
      const r=rand(62,102);
      fade(rand(.21,.71),()=>arc(13,11,r,rand(.55,3.45),rand(.8,3.3),rand(.8,4.3),breeze[2+i%2],-9,.28));
    }
    draw('M96 -50C-1 -161 -164 15 4 89Q-49 41 -15 -14Q16 -68 96 -50Z',
      linear(-53,-45,0,22,'#b9fff0','#0cdab7','#047096','#042d58'));
    draw('M96 -50C-13 -132 -127 4 4 89C-154 16 -6 -158 96 -50Z M-23 -31Q-48 -8 -31 42Q-62 -10 -23 -31Z',
      '#e8fff6');
    draw('M-9 86Q-83 32 -35 -35Q-64 5 -40 39Q-50 11 -39 -3Q-46 33 -9 86Z',breeze[3]);
    draw('M-73 8Q-66 -65 33 -73Q-69 -52 -73 8Z',breeze[4]);
    maple(-51,-53,14,-.94);
    at(-4,5,.66,1,1,()=>{
      draw('M-9 33L-6 87 8 87 9 33Z',linear(-8,0,8,0,'#4a2538','#1c5c55','#020e27'),gold[2],2.2);
      for(let i=0;i<5;i++)at(0,46+i*8,0,1,1,()=>draw('M-7 -3L0 1 7 -3 7 0 0 6 -7 0Z','#fbc060'));
      oval(1,84,9,5,goldLeaf(-8,84,8,84),gold[3],1.4);
      draw('M-10 35Q-13 -33 20 -105Q14 -36 10 35Z','#03132a','#052141',6);
      draw('M-10 35Q-13 -33 20 -105Q14 -36 10 35Z',
        linear(-11,0,19,0,'#fcffff','#c1ffff','#539bc6','#326098','#9ce4ec'),breeze[3],2.3);
      draw('M-10 32Q-11 -33 20 -105Q-1 -37 -1 32Z','#f9fffb');
      draw('M4 23Q4 -10 16 -72Q9 -14 8 27Z','#153760');
      line('M-7 20Q-8 -26 16 -90','#ffffff',2.3);
      oval(0,33,30,8,goldLeaf(-26,31,26,36),'#482825',2.6);
      draw('M-33 39Q-20 18 -12 21L-8 27 8 27Q18 36 31 25Q29 42 8 40L-9 39Q-21 29 -33 39Z',
        goldLeaf(-21,24,20,33),gold[4],1.8);
      jewel(0,32,11,13,breeze);
      star(12,-69,14,breeze,.23,1.7);
    });
    draw('M6 68C67 43 36 4 111 -45C77 -8 68 48 6 68Z',linear(43,0,66,72,'#28f0e3c4','#fffdeb','#1bd8ac00'));
    maple(44,38,21,.67);
    maple(62,-14,10,.13);
    star(-61,-3,13,breeze);
    star(-4,-6,17,breeze,.46);
  }
  function slipstream() {
    backdrop(breeze,-.59);
    at(4,-4,-.64,1,1,()=>{
      for(let i=0;i<28;i++){
        const y=rand(-85,85),x=rand(2,138);
        fade(rand(.24,.72),()=>polygon([[-154,y+10],[x,y],[-100,y+rand(10,19)]],breeze[1+i%3]));
      }
      glow(23,-2,86,breeze[2],.79);
      draw('M-138 -9Q-62 -10 -30 -39Q-24 -45 -34 -55C27 -43 50 -22 122 -17Q62 -5 19 -14L6 -17Q21 -8 67 -5L107 0Q53 4 17 17L43 19Q3 42 -38 46Q-16 32 -46 29C-77 21 -93 33 -139 42Q-65 14 -34 5Q-72 4 -138 -9Z',
        linear(-118,9,93,-7,'#00f9bd00','#00798b','#07ffcb','#9bffec'));
      draw('M-111 4L55 -6 36 -13 110 0 26 14 51 6Z M-89 -10 Q-55 -10 -19 -35 Q-8 -43 -23 -51Q19 -27 48 -25Q-17 -37 -89 -10Z M26 22Q-23 26 -74 62Q-25 17 26 22Z',
        linear(-107,0,101,0,'#23f7e815','#4fffe3','#fffffe','#e2fff2'));
      draw('M-107 73C-41 -29 11 16 20 -10 C-17 -3 -69 -46 -120 -32L-89 -43 -117 -51 C-57 -63 -21 -14 51 -12 C18 19 -39 -3 -88 66 L-84 51Z',
        linear(-95,-26,47,-3,'#b1122e','#ff4a0d','#ff6f14','#ec1624'),'#7c122f',1.7);
      line('M-99 -42C-43 -63 -11 -8 47 -12 M-86 43Q-65 11 -24 5','#ffa03e',2.7);
      draw('M-125 26Q-53 -4 92 -4L65 3Q-42 0 -125 26Z',linear(-103,0,92,0,'#6fffea22','#ddffff','#fffdf7'));
      draw('M2 -43L81 -2 11 43 48 1Z',linear(17,-47,57,27,'#68eebc','#ffffff','#afffff','#00ddb4'));
      draw('M-14 -53L70 0 18 31 60 0Z','#ffffff');
      star(70,0,38,breeze,0,1.65);
      star(12,-23,16,gold,.27);
      star(-35,9,16,breeze,.74);
    });
    maple(-56,-19,13,-1.04);
    maple(46,42,13,.87);
    motes(gold,14,-.7);
  }
  function windwall(){
    backdrop(breeze,-1.28);
    glow(-40,0,118,'#00c3ac',.77);
    const wall='M-73 -88Q-18 -48 14 -71L43 -91Q1 9 34 66L12 61 -13 92 -42 69Q-82 23 -73 -88Z';
    const sail=draw(wall,linear(-73,8,41,5,'#44c8c44a','#018a89','#6af4d3','#1198ad','#154d94'),'#0c646d',5.2);
    clip(sail,()=>{
      for(let i=0;i<19;i++){
        const x=rand(-77,43);
        const p=new Path2D();p.moveTo(x,-112);p.quadraticCurveTo(x-47,-1,x+7,115);
        p.quadraticCurveTo(x-29,7,x,-112);
        fade(rand(.17,.68),()=>draw(p,breeze[i%3+2]));
      }
      at(-22,-2,.1,.65,1,()=>{
        draw('M0 -53Q5 -12 36 -1Q12 3 0 51Q-3 7 -37 2Q-8 -6 0 -53Z',breeze[5]);
        line('M0 -65L44 -1 0 64 -43 -1Z',breeze[4],3);
      });
    });
    line(wall,linear(-37,-68,-27,67,breeze[4],breeze[2],breeze[5]),2.4);
    draw('M54 -110C12 -50 -20 14 59 100L32 78C-34 5 12 -83 54 -110Z',
      linear(16,-86,39,89,breeze[2],breeze[4],breeze[3]));
    line('M46 -95Q-25 0 48 87 M60 -98Q-5 -13 46 62',breeze[5],3.3);
    draw('M-91 53Q-35 16 22 48 Q1 34 -14 39Q-61 20 -91 53Z M-99 -51Q-37 -11 27 -50Q-14 -12 -99 -51Z',breeze[4]);
    for(const [x,y,r,a] of [[50,-39,12,-.87],[44,13,16,.25],[63,52,8,.84]]){
      at(x,y,a,1,1,()=>{
        draw('M0 -10Q21 -11 89 3Q39 4 0 8Z',linear(0,0,84,0,'#ffbce8','#ff1272','#b3178400'));
        line('M0 -7L65 -3','#ff40ab',2.4);
        starball(petal,r);
        star(-r-3,0,19,gold,.5,1.41);
      });
    }
    maple(-55,43,15,.67);maple(-53,-42,11,-.51);star(14,-7,14,breeze);
  }
  function skybreak(){
    backdrop(breeze,-1.51);
    glow(-2,-31,94,breeze[2],.66);
    const widths=[13,19,23,38,46,64,77];
    // Nested funnels spiral around a narrow shaft of sunlight.
    for(let i=0;i<widths.length;i++){
      const r=widths[i],y=61-i*17;
      at(-4+7*sin(i*1.15),y,-.18,r/74,.92,()=>{
        oval(0,0,78,22,linear(0,-16,0,16,'#253e6e','#14706c','#14396b'),breeze[2],1.8);
        draw('M-79 -1Q-74 26 48 11Q-38 24 -73 -4Q-81 -11 -70 -16Q-77 -1 -11 -9Q59 -13 93 -2 C89 10 68 36 -35 33 C15 31 54 22 69 10 C25 33 -53 37 -79 -1Z',
          linear(-47,0,63,24,breeze[1],breeze[3],breeze[2],'#1e6bca'));
        arc(0,-1,81,.01,3.06,6,breeze[4],-7,.5,.32);
        arc(0,3,75,.7,2.46,2,breeze[5],-11,.75,.36);
        arc(0,0,91,2.43,2.5,3.4,breeze[3],-34,.49,.35);
      });
    }
    for(let i=0;i<26;i++){
      const x=rand(-78,78),y=rand(-118,18);
      fade(rand(.23,.71),()=>polygon([[x,y],[x+2,y-21],[x+4,y]],i%2?gold[3]:breeze[4]));
    }
    oval(0,-46,72,19,'#143451aa',gold[3],3.7,-.14);
    draw('M-15 -42 L-10 30 0 82 10 30 15 -42Z',
      linear(-14,0,16,0,gold[2],gold[4],gold[5],gold[3],gold[1]),breeze[1],2.4);
    draw('M-8 -38L0 78 9 -39 0 -27Z',gold[5]);
    draw('M0 -93L8 -58 44 -74 34 -41 4 -27 -3 -27 -41 -44 -49 -74 -10 -58Z',
      goldLeaf(-43,-64,38,-42),'#57293a',2);
    line('M-46 -69L-10 -50 0 -81 9 -50 42 -69',gold[4],3.2);
    jewel(0,-46,15,20,breeze);
    star(-35,-53,20,gold,.12);star(10,-34,15,gold,.55);
    arc(3,0,64,-.06,2.84,4,breeze[3],-23,.55,.36);
    arc(-4,34,37,.1,2.74,2.2,breeze[4],-4,.3,.41);
    star(0,69,22,gold,.1,1.6);
    maple(48,19,11,.51);maple(-44,29,8,.22);
  }

  // The spectral set uses black iron edged in ruby fire, with an amethyst afterglow.
  const spirit = ['#260a24','#6a113f','#de0925','#ff4646','#ffbd89','#fffaf1'];
  function wraithfire(x,y,a,r){
    at(x,y,a,r/20,r/20,()=>{
      glow(0,0,39,aurora[2],.64);
      draw('M-17 1C-23 -15 3 -31 -8 -48Q8 -43 6 -22Q15 -25 11 -34C39 -2 6 2 13 15Q-4 27 -19 11Z',
        linear(0,-40,0,22,'#9e15d520','#8923ff','#ee64ff','#7624cf'));
      draw('M-12 1Q-10 -15 4 -30Q-2 -14 11 -10Q10 -16 18 -19Q12 -10 15 -5Q7 11 3 14C-6 21 -16 8 -12 1Z',
        linear(0,-24,0,16,aurora[2],aurora[4],aurora[3]));
      draw('M-3 13Q-13 0 6 -9Q2 2 8 1Z',aurora[5]);
    });
  }
  function specter(){
    backdrop(aurora,-.8);
    glow(35,6,96,spirit[2],.6);
    glow(-48,-62,91,'#8911ff',.43);
    for(const [x,y,a,r] of [[19,9,.35,23],[-45,3,-.29,17],[1,-28,.12,23],[42,-27,.61,19],[19,41,.13,20],[46,34,.7,15],[-46,-32,.33,10]])
      wraithfire(x,y,a,r);
    at(-7,8,.7,1,1,()=>{
      // Facets alternate between dark crystal and a reflected red sky.
      const blade='M-20 33L-25 -5 -16 1 -20 -51 -12 -42 0 -114 17 -45 21 -55 17 0 25 -14 18 34Z';
      line(blade,'#620625',10);
      draw(blade,linear(-21,0,21,0,'#ff858e','#df003d','#310d2a','#bd061f','#ff9f6d'),'#ff2435',3.6);
      draw('M0 -105L9 -25 16 -42 9 10 19 2 11 34 -14 34 -18 10 -8 18 -15 -39 -8 -21Z',
        linear(-8,-81,5,29,'#301446','#16061e','#75003e','#0a0a21'));
      draw('M-18 19L-6 28 0 -95 5 -19 15 -36 6 3 10 24 0 32Z','#120721');
      draw('M-1 17L-6 -7 0 -50 5 -19Z',spirit[2]);
      line('M-18 -39L-15 3 -23 -4 -19 20 M21 -42L17 -2 23 -10 M-6 -64L0 -109',spirit[5],2.3);
      draw('M0 -108L14 -47 9 -56 13 -14 5 -36 8 -44Z',linear(0,-102,15,-29,spirit[4],spirit[5],spirit[3]));
      bolt([[-6,32],[-2,14],[-4,0],[2,-12],[0,-39]],2.3,spirit);
      draw('M-8 38L-6 85 0 91 7 83 8 39Z',linear(-8,0,8,0,'#b7436e','#231231','#09071d'),spirit[3],2);
      for(let i=0;i<5;i++)line('M-6 '+(46+7*i)+'l12 6','#eab2cf',2);
      both(()=>{
        draw('M0 27Q33 34 44 -11L48 10 59 7Q46 27 32 29L52 32Q33 35 23 46L23 37 0 48Z',
          linear(9,16,41,38,'#86124a','#46133d','#0b0926'),spirit[3],3);
        draw('M6 30Q33 36 43 -4Q45 26 26 29L43 31 22 33 12 41Z',spirit[2]);
        line('M40 5Q30 26 22 28L13 31',spirit[4],1.8);
        draw('M22 -4Q24 -29 30 -38Q28 -16 40 -21L30 -8Z',spirit[3]);
      });
      jewel(0,36,15,21,spirit);
      star(0,34,12,spirit,.4);
      star(-15,-36,12,spirit,.39);
      star(17,-10,23,spirit,.08);
      star(-1,-67,9,spirit,.69);
    });
    bolt([[75,-101],[63,-59],[77,-28],[83,-51],[95,-32]],4,aurora);
    motes(spirit,48,-.74);
  }
  function haunt(){
    backdrop(spirit,1.46);
    glow(4,6,114,'#9623cf',.66);
    for(let i=0;i<3;i++)oval(0,0,73+i*9,73+i*9,null,i===1?'#ff9985':'#ff2445',i===0?3:1.6);
    for(let i=0;i<36;i++){
      at(0,0,i*TAU/36,1,1,()=>{
        if(i%3===0)draw('M0 -91L6 -79 0 -68 -6 -79Z',spirit[2],spirit[4],1.2);
        else line('M0 -78L0 -83',spirit[3],2);
      });
    }
    both(()=>{
      wraithfire(60,32,.13,18);
      wraithfire(69,51,.48,9);
      wraithfire(52,-24,.74,23);
      wraithfire(22,-45,.22,19);
    });
    // The ivory mask floats between two voidflame fox ears.
    draw('M0 -39Q27 -42 63 -67Q66 -34 51 -14L64 4 53 4 61 19 49 18Q36 44 7 65L0 70 -7 65Q-36 44 -49 18L-61 19 -53 4 -64 4 -51 -14Q-66 -34 -63 -67Q-27 -42 0 -39Z',
      linear(-61,-29,64,18,'#b28dff','#ffffef','#eae2ff','#9463d7','#562294'),'#20052d',4);
    both(()=>{
      draw('M54 -55Q54 -34 43 -23L28 -36Z',linear(47,-26,58,-56,'#3b134b','#ee1556','#3d0c36'),aurora[3],2);
      draw('M12 -35Q23 -48 25 -72L35 -47 28 -24 15 -16Z',linear(18,-56,32,-50,spirit[5],spirit[3],spirit[1]),'#6b0b43',1.8);
      draw('M9 22Q11 33 6 56L17 47 12 51 24 26 20 39 46 11 22 17Z','#622886');
      draw('M36 21L53 5 48 20 15 52Z',aurora[4]);
      draw('M8 4L27 -11 48 -18 30 -5 43 -7 23 0 13 9Z',spirit[2]);
      draw('M8 11Q19 3 41 0L50 -8Q48 20 22 23Z','#200727');
      draw('M13 11Q28 10 42 4L31 15 22 19Z','#ff135a');
      draw('M16 13L41 5 29 15 22 16Z','#ffdaab'); 
      glow(30,12,21,spirit[2],.79);
      draw('M39 27L27 35 36 25 18 39 25 27Z',spirit[2]);
      draw('M0 51Q17 47 18 40Q17 53 0 56Z','#351433');
      line('M1 -35Q7 -34 10 -25L5 -16',spirit[2],2);
      star(52,3,10,aurora,.38);
      star(76,-24,9,spirit);
    });
    jewel(0,-12,11,18,aurora);
    draw('M-11 38L-4 34 5 34 11 38 0 47Z','#340c3c');
    draw('M-5 38L0 36 7 38 0 39Z','#e486b4');
    star(0,-13,11,aurora);star(-49,-52,12,spirit,.44);
  }
  function requiem(){
    backdrop(aurora,-1.2);
    glow(11,2,129,spirit[2],.89);
    for(let i=0;i<72;i++){
      at(5,1,i*TAU/72,1,rand(.66,1.4),()=>{
        fade(rand(.28,.94),()=>draw('M-8 -43L0 -94 3 -39Z',linear(0,-38,0,-94,spirit[3],spirit[2],spirit[2]+'00')));
      });
    }
    dot(4,1,65,'#ff1632');
    dot(4,0,60,radial(10,-7,68,'#10091b','#12041e','#32091b','#ff4445'));
    arc(4,0,62,-.98,4,5,spirit[4]);
    arc(4,0,61,.1,1.75,2.15,spirit[5]);
    arc(4,0,62,3.1,1.53,3.2,spirit[4]);
    arc(4,0,69,.6,3.8,2,spirit[3]);
    arc(4,0,76,-.95,2,1.8,spirit[4]);
    at(1,4,.47,1,1,()=>{
      // A broad, descending black blade eclipses the suspended red sun.
      const shape='M-36 -61L-23 -73 25 -72 35 -58 28 -18 37 -26 22 20 28 13 0 96 -28 12 -17 22 -38 -28 -28 -14Z';
      line(shape,'#ff041f',11);
      draw(shape,'#180721',spirit[4],2.5);
      draw('M-25 -50L0 -71 18 -47 30 -51 0 84 -7 31 -18 0 -16 18Z',
        linear(0,-55,0,71,'#321147','#7a113e','#300b3f','#260c32'));
      draw('M0 -64L-5 -31 -19 -39 -7 9 -18 -2 0 75 15 -3 8 1 24 -38 6 -19Z','#0b0818');
      draw('M0 -48L8 -11 0 28 -9 -9Z',spirit[2]);
      draw('M0 -37L4 -14 0 14 -4 -11Z',spirit[4]);
      both(()=>{
        draw('M5 -46L59 -77 36 -44 49 -43 26 -30 12 -33 0 -14Z',
          linear(16,-64,32,-28,'#530646','#ff1e24','#370327'),spirit[3],2.8);
        draw('M2 -43L45 -63 17 -37 31 -37 9 -29Z','#17091c');
        line('M5 -43L48 -67 M24 -29L44 -41 M15 28L5 66',spirit[4],1.9);
      });
      jewel(0,-44,14,19,spirit);
      star(1,-47,22,spirit,.3,1.5);
      star(-3,-5,10,spirit,.14);
      star(0,82,30,spirit,0,1.7);
    });
    draw('M-104 -15Q-8 20 112 -56Q74 -6 -46 5Z',linear(-88,0,98,-16,'#ec096b00','#f31153','#ffffd6','#ff315b'));
    line('M-92 0Q-11 17 121 -56','#ff8691',1.7);
    star(45,-19,15,spirit,.43);
    star(-46,37,16,spirit,.5);
    motes(spirit,21,1.32);
  }

  // The pact's shared device is a four-petal star, cut from rose quartz.
  const glade = ['#122639','#0d594e','#17cb7b','#a6ff8c','#fffdc3','#fffaf9'];
  const blush = ['#4d1437','#a13069','#fa5b95','#ffabc3','#fff1ce','#fffaff'];
  function rosette(x,y,r){
    at(x,y,.12,r/20,r/20,()=>{
      glow(0,0,33,blush[2],.56);
      for(let i=0;i<4;i++)at(0,0,i*PI/2,1,1,()=>{
        draw('M0 1Q-12 -8 -7 -15L0 -22 8 -14Q12 -6 0 1Z',
          linear(-7,-16,8,-9,blush[2],blush[3],blush[4],blush[2]),gold[4],1.3);
      });
      dot(0,0,6,gold[3]);dot(0,0,3.7,'#ffffff');
    });
  }
  function feather(x,y,r,a){
    at(x,y,a,r/42,r/42,()=>{
      draw('M-35 13Q-29 -20 43 -13L23 -3 30 -2 17 3 22 4 1 9 6 11 -15 13 -11 16Z',
        linear(0,-16,0,15,'#ffffff',glade[4],blush[3]));
      line('M-45 22Q-17 -6 31 -11',glade[5],2.2);
    });
  }
  function summoner(){
    backdrop(glade,-1.46);
    glow(0,-21,100,glade[2],.71);
    for(let i=0;i<34;i++){
      const x=rand(-72,72),y=rand(-8,26);
      fade(rand(.09,.45),()=>polygon([[x,y],[x*1.54,rand(-107,-29)],[x+rand(2,13),y]],glade[2+i%3]));
    }
    at(0,-7,.07,1,.48,()=>{
      oval(0,0,88,88,null,glade[3],2.2);
      oval(0,0,78,78,null,glade[3],3);
      for(let i=0;i<36;i++)at(0,0,TAU*i/36,1,1,()=>line('M0 -88L0 -78',glade[4],2));
    });
    feather(-64,-46,25,.97);feather(59,-41,28,-.63);
    both(()=>{
      draw('M0 6Q22 -11 75 -15L86 52 54 51 11 69 0 72Z',
        linear(0,30,88,0,'#6b1f3a','#ed6699','#b22d5a','#631c40'),gold[3],3.6);
      draw('M0 6Q15 -2 65 -21L78 41Q45 41 0 61Z',
        linear(24,27,30,54,'#9c5e54',gold[3],gold[4],'#c28046'),gold[1],2.3);
      line('M4 56Q36 40 76 38 M12 48Q44 36 72 34','#fff6be',2);
      draw('M0 8Q22 -14 60 -17L72 34Q36 34 0 53Z',
        linear(0,11,72,-1,'#f18c7c','#fff9bc','#fffde5','#c6ffc0'),gold[4],2.5);
      draw('M4 7Q18 -17 53 -21L65 28Q25 30 4 46Z',
        linear(1,8,49,-23,blush[3],blush[4],glade[5],glade[3]),gold[4],1.6);
      for(let i=0;i<5;i++){
        at(11+1.3*i,9+i*6.6,-.27,1,1,()=>line(i===2?'M0 0Q7 -5 18 -4':'M0 0Q11 -6 35 -4','#c078637d',1.7));
      }
      draw('M2 21Q10 -18 39 -34Q10 -28 0 -2Z',linear(0,23,26,-20,glade[5],glade[3]+'30'));
      line('M4 61Q38 45 83 46',gold[4],1.8);
    });
    jewel(0,60,11,13,glade);
    draw('M30 43L32 73 43 62 53 64 47 39Z',linear(28,37,48,66,blush[2],blush[1]),gold[3],1.5);
    rosette(0,-38,31);
    star(0,-34,25,blush,.59);
    star(0,9,19,gold,.01,2.2);
    star(54,35,15,gold,.31);star(-59,32,11,glade,.54);
    star(30,-61,13,glade);star(-28,-54,8,blush);
  }
  function pact(){
    backdrop(glade,.61);
    glow(9,-8,104,'#55ff94',.42);
    for(let i=0;i<11;i++) {
      const t=rand(0,TAU);
      fade(rand(.25,.65),()=>arc(0,6,rand(73,109),t,rand(.81,2.31),rand(1.2,4),glade[1+i%4],-16,.41,.88));
    }
    both(()=>{
      at(49,-8,-.12,.55,.55,()=>wing(blush));
      at(50,17,.24,.51,.48,()=>wing(glade));
      draw('M0 58Q32 85 58 55Q58 24 80 29Q71 31 70 53Q68 79 41 82Q4 83 0 58Z',
        linear(1,60,75,46,'#0e8b78',glade[3],glade[4]));
      draw('M4 53Q24 68 43 54Q36 76 5 65Z',glade[4]);
      draw('M13 -19Q11 -54 47 -71Q50 -33 38 -8Z',
        linear(25,-59,32,-13,'#c9ffcf','#fffdf2',blush[3]),'#453345',3.6);
      draw('M23 -23Q25 -43 43 -60Q42 -32 35 -17Z',linear(27,-51,43,-17,blush[2],blush[3]));
    });
    draw('M0 13C-28 9 -42 42 0 77C42 42 28 9 0 13Z',linear(0,17,0,79,'#00bab7',glade[3],glade[4]),'#07354a',3.5);
    draw('M0 -35Q31 -35 44 -5L56 6 46 10 49 19 35 18Q33 32 0 35Q-33 32 -35 18L-49 19 -46 10 -56 6 -44 -5Q-31 -35 0 -35Z',
      radial(-3,-15,59,'#ffffff','#fff8d8','#d2ffdb',blush[3]),'#2a3543',3.2);
    both(()=>{
      draw('M37 1Q29 -17 19 -20L26 -7 14 -11 21 -4Z','#2bb98f');
      oval(19,6,7.9,10,'#163a53','#1c5855',1.7);
      dot(17,4,3.5,'#ffffff');dot(22,10,2.2,glade[3]);
      oval(31,15,6.7,3.8,blush[3]);
      line('M0 16Q3 22 9 17','#654743',2);
      oval(19,42,9,13,glade[5],'#3d7c7d',2.4,.36);
    });
    dot(0,13,3.4,'#544358');
    rosette(-2,41,14);jewel(0,-18,8,12,glade);
    oval(0,-57,31,8,null,gold[3],4,-.16);star(-21,-59,13,gold,.6);
    star(-73,-33,12,blush);star(64,41,11,glade,.74);
    rosette(-46,46,9);
  }
  function menagerie(){
    backdrop(glade,-1.49);
    glow(0,-9,109,glade[2],.75);
    for(let i=0;i<48;i++){
      at(0,0,TAU*i/48,1,rand(.78,1.33),()=>{
        fade(rand(.14,.53),()=>draw('M0 -107L7 -55 -5 -33Z',linear(0,-100,0,-50,glade[3]+'00',glade[i%2+3])));
      });
    }
    oval(0,0,78,78,null,gold[3]+'bd',2.1);
    oval(0,0,69,69,null,glade[3]+'bc',1.5);
    both(()=>{
      const horn='M21 -12Q46 -23 31 -60L46 -42 44 -82Q54 -75 55 -48Q74 -53 76 -77Q89 -62 62 -38L81 -35 93 -55Q94 -9 56 -24Q45 -21 34 -3Z';
      draw(horn,linear(27,-22,69,-68,'#f57e75','#fff2b1','#e6924f','#fff9bd'),gold[1],3);
      line('M25 -11Q47 -27 45 -33L48 -64 M45 -33Q65 -47 74 -58M56 -30Q85 -16 90 -44',gold[5],2.5);
      draw('M1 53Q52 31 44 10Q69 29 59 46Q70 45 87 28Q78 58 58 62Q62 71 73 71Q47 82 33 68L43 85 11 74Z',
        linear(52,20,39,87,glade[4],glade[2],'#006074','#153d67'),glade[3],2.2);
      draw('M25 44Q54 35 48 26Q62 31 44 51Q55 55 69 46Q53 66 36 60L46 69Q27 67 25 44Z',glade[3]);
      draw('M29 4Q51 -19 82 -13Q65 17 40 20Z',linear(44,-14,69,13,glade[5],glade[4],blush[3]),'#063a51',3.5);
      draw('M40 11Q56 -10 75 -10Q54 10 40 11Z','#bf5980');
    });
    draw('M0 -29Q30 -27 44 -3L46 23 37 21 35 34 23 44 15 68 0 76 -15 68 -23 44 -35 34 -37 21 -46 23 -44 -3Q-30 -27 0 -29Z',
      linear(-42,10,42,-7,'#69cabe','#eeffff','#fff9df','#98fdd5','#5ba5bc'),'#0a4356',3);
    both(()=>{
      draw('M17 -10L40 -6 29 1 31 8 22 3 21 12 10 26 15 2Z',glade[2]);
      draw('M13 21L40 9 33 21 22 29 16 39Z','#0a3347');
      draw('M16 22L33 15 20 27Z','#ffce50');
      line('M16 46L26 32 37 27 M22 5L38 -2',gold[2],2.5);
      draw('M13 57L20 43 24 57Z',glade[1]);
      glow(21,23,17,glade[2],.47);
    });
    draw('M-12 59L0 56 12 59 0 68Z','#19435b');
    draw('M0 -88L13 -48 33 -58 23 -23 0 -4 -23 -23 -33 -58 -13 -48Z',
      goldLeaf(-35,-47,31,-28),'#633743',2.4);
    line('M-30 -53L-9 -39 0 -81 9 -39 30 -53',gold[5],2.3);
    jewel(0,-32,14,21,blush);
    star(0,-35,16,blush,.08);star(0,2,15,gold,.07);
    rosette(-44,-37,13);rosette(47,-34,10);
    star(-64,23,11,glade,.32);star(67,30,14,glade,.8);
  }

  const book = new Map(Object.entries({
    summoner: [summoner,glade,blush], pact: [pact,glade,blush], menagerie: [menagerie,glade,gold],
    specter: [specter,spirit,aurora], haunt: [haunt,aurora,spirit], requiem: [requiem,spirit],
    wind: [wind,breeze,ember], slipstream: [slipstream,breeze,ember],
    windwall: [windwall,breeze,petal], skybreak: [skybreak,breeze,gold],
    fire: [fire, ember], storm: [storm, ether], meteor: [meteor, ember],
    field: [field, ether], sun: [sun, ember, ether], switch: [switchSpell, ether, ember], orbit: [orbit, aurora],
    dash: [dash, ether], heal: [heal, petal, gold], frost: [frost, ether], magnet: [magnet, aurora],
    haste: [haste, gold], crit: [crit, petal], shield: [shield, ether, gold], thorn: [thorn, jade],
    multi: [multi, aurora, gold], nova: [nova, petal, aurora], phoenix: [phoenix, ember],
    crown: [crown, gold], moon: [moon, aurora, ether],
    light: [light, ether, gold], flashstep: [flashstep, ether, gold], judgement: [judgement, gold],
    blizzard: [blizzard, ether], prism: [prism, aurora, ether], abyss: [abyss, aurora], lotus: [lotus, mint, petal],
    thunder: [thunder, gold, aurora], scythe: [scythe, ether],
    dragon: [dragon, ember, gold], serpent: [serpent, mint, ether]
  }));

  function url(id) {
    if (cache.has(id)) return cache.get(id);
    const [paint, base, accent] = book.get(id) || book.get('storm');
    state = 173;
    for (const ch of String(id)) state = (31 * state + ch.charCodeAt(0)) >>> 0;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 200;
    ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    ctx.translate(100, 100);
    ctx.lineJoin = ctx.lineCap = 'round';
    paint();
    rim(base, accent);
    const src = canvas.toDataURL();
    cache.set(id, src);
    ctx = null;
    return src;
  }
  let warming = false;
  function preload() {
    if (warming) return;
    warming = true;
    const queue = [...book.keys()];
    const idle = window.requestIdleCallback ? fn => window.requestIdleCallback(fn) : fn => setTimeout(fn, 64);
    idle(function next() {
      while (queue.length && cache.has(queue[0])) queue.shift();
      if (!queue.length) return;
      url(queue.shift());
      if (queue.length) idle(next);
    });
  }
  window.Sigils = Object.freeze({ url, preload });
})();

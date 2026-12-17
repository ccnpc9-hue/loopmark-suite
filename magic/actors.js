/* 星烬双生 · articulated character art
 * The paths are painted once. Movement, magic and reactions then use the
 * cached, independently posed parts. The local art grid is 2x game scale.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2, {sin, cos} = Math;
  const ink = '#140f25', gold = '#efad4b', glint = '#fff1ac';
  const cache = Object.create(null);
  const mipmaps = new WeakMap();
  let pen;

  function canvas(w, h) {
    const a = document.createElement('canvas');
    a.width = w;
    a.height = h;
    return a;
  }

  // Parts have a common coordinate system within each articulated joint.
  function part(x, y, w, h, render, density = 1.5) {
    const bitmap = canvas(Math.ceil(w * density), Math.ceil(h * density));
    const old = pen;
    pen = bitmap.getContext('2d');
    pen.setTransform(bitmap.width / w, 0, 0, bitmap.height / h, 0, 0);
    pen.translate(-x, -y);
    pen.lineJoin = pen.lineCap = 'round';
    render();
    pen = old;
    return {bitmap, x, y, w, h};
  }

  // Minifying full-size paths with only a bilinear filter makes gold trim
  // and eye highlights shimmer during movement. Keep two smaller versions
  // for the playfield and retain the detailed originals for close-ups.
  function halfSize(art) {
    let smaller = mipmaps.get(art);
    if (smaller) return smaller;
    smaller = {};
    for (const key of Object.keys(art)) {
      const {bitmap: source, x, y, w, h} = art[key];
      const bitmap = canvas(Math.ceil(source.width / 2), Math.ceil(source.height / 2));
      bitmap.getContext('2d').drawImage(source, 0, 0, bitmap.width, bitmap.height);
      smaller[key] = {bitmap, x, y, w, h};
    }
    mipmaps.set(art, smaller);
    return smaller;
  }

  function stops(g, colors) {
    for (let i = 0; i < colors.length; i++) {
      g.addColorStop(i / (colors.length - 1), colors[i]);
    }
    return g;
  }

  const grad = (x, y, u, v, ...colors) => stops(pen.createLinearGradient(x, y, u, v), colors);
  const glow = (x, y, r, ...colors) => stops(pen.createRadialGradient(x, y, 0, x, y, r), colors);

  function paint(shape, fill, stroke, lineWidth) {
    if (fill) {
      pen.fillStyle = fill;
      pen.fill(shape);
    }
    if (stroke) {
      pen.lineWidth = lineWidth;
      pen.strokeStyle = stroke;
      pen.stroke(shape);
    }
  }

  function path(d, fill, stroke, lineWidth = 2) {
    paint(new Path2D(d), fill, stroke, lineWidth);
  }

  function line(d, color, width = 2) {
    path(d, null, color, width);
  }

  function oval(x, y, rx, ry, fill, stroke, lineWidth = 2, angle = 0) {
    const shape = new Path2D();
    shape.ellipse(x, y, rx, ry, angle, 0, TAU);
    paint(shape, fill, stroke, lineWidth);
  }

  function flip(fn) {
    pen.save();
    pen.scale(-1, 1);
    fn();
    pen.restore();
  }

  function pair(fn) {
    fn();
    flip(fn);
  }

  function star(x, y, r, color, wide = 0.7) {
    pen.save();
    pen.translate(x, y);
    pen.scale(r * wide, r);
    path('M0-1 Q.1-.1 1 0 Q.1.1 0 1 Q-.1.1-1 0 Q-.1-.1 0-1Z', color);
    pen.restore();
  }

  function light(x, y, radius, color) {
    oval(x, y, radius, radius, glow(x, y, radius, color + 'ed', color + '66', color + '00'));
  }

  function jewel(x, y, size, dark, color, bright, edging = gold) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    path('M0-1 L.72-.15 .48.55 0 1-.6.38-.73-.18Z', dark, edging, 0.2);
    path('M0-1 L.72-.15 .48.55-.28.04Z', color);
    path('M0-1 L.72-.15-.28.04Z', bright);
    path('M-.28.04 L.48.55 0 1Z', color);
    line('M-.73-.18 L0-1 .72-.15', '#fff8cf', 0.11);
    pen.restore();
  }

  function blit(c, part, x = 0, y = 0, hit = 0) {
    const {bitmap, w, h} = part;
    x += part.x;
    y += part.y;
    c.drawImage(bitmap, x, y, w, h);
    if (hit > 0.015) {
      if (!part.flash) {
        const mask = part.flash = canvas(bitmap.width, bitmap.height);
        const m = mask.getContext('2d');
        m.drawImage(bitmap, 0, 0);
        m.globalCompositeOperation = 'source-in';
        m.fillStyle = '#fff4eb';
        m.fillRect(0, 0, mask.width, mask.height);
      }
      const a = c.globalAlpha;
      c.globalAlpha = a * Math.min(0.91, hit * 1.05);
      c.drawImage(part.flash, x, y, w, h);
      c.globalAlpha = a;
    }
  }

  function pose(c, part, x, y, angle, sx = 1, sy = 1, hit = 0) {
    c.save();
    c.translate(x, y);
    if (angle) c.rotate(angle);
    c.scale(sx, sy);
    blit(c, part, 0, 0, hit);
    c.restore();
  }

  function sharedArt() {
    return {
      shadow: part(-40, -15, 80, 30, () => {
        pen.scale(1, 0.375);
        oval(0, 0, 40, 40, glow(0, 0, 40, '#08041ce5', '#060519ac', '#07071b00'));
      }),
      spark: part(-7, -10, 14, 20, () => star(0, 0, 10, '#fffbdf')),
      elite: part(-22, -15, 44, 30, () => {
        light(0, 0, 14, '#ff631d');
        path('M-13-4 L-6 0 0-10 6 0 13-4 10 6 Q0 10-10 6Z', grad(0, -7, 0, 7, glint, gold, '#c35123'), ink, 2.5);
        line('M-10-2 L-6 1 0-8 6 1 10-2', '#fff6bb', 1.6);
        jewel(0, 2, 4, '#bc154b', '#f73679', '#ffe6e1');
      })
    };
  }

  // The two sorceresses share a rig but have different hair, tailoring,
  // headpieces, staff silhouettes and spell effects.
  const fire = {
    top: '#ff9551', mid: '#e63c29', shade: '#9b1630', deep: '#4b122c',
    hair: ['#ffd269', '#ff7335', '#d62726', '#801533'],
    eye: '#ff8e25', lit: '#ffde53', spell: '#ff6815', orb: '#ffffb3',
    trim: '#f6ab44', lining: '#ffb938', bead: '#f94723', hot: true
  };
  const storm = {
    top: '#5b91e6', mid: '#374997', shade: '#222259', deep: '#120f3f',
    hair: ['#fffef2', '#dedfff', '#a8acdf', '#676aa9'],
    eye: '#36bdff', lit: '#6dffff', spell: '#21ceff', orb: '#caffff',
    trim: '#f7cc85', lining: '#10dddb', bead: '#30e7ed', hot: false
  };

  function hat(p) {
    // Broad, asymmetric, gold-bound brim seen from slightly above.
    path('M-54-62 Q-54-74-24-80 Q8-88 33-77 Q48-72 51-63 Q52-55 35-51 Q-10-41-46-51 Q-56-55-54-62Z',
      grad(-4, -76, 1, -45, p.shade, p.mid, p.deep), ink, 4);
    path('M-54-63 Q-57-53-34-53 Q-8-53 11-59 Q42-70 50-61 Q53-55 34-51 Q-4-43-43-49 Q-54-51-54-63Z',
      grad(0, -61, 0, -47, p.shade, p.deep, ink));
    line('M-54-62 Q-53-52-33-53 Q-11-53 11-60 Q41-70 50-61', p.trim, 3.6);
    line('M-54-63 Q-52-57-46-56 M-12-55 Q-2-57 10-61 M30-65 Q43-67 49-62', glint, 1.9);
    path('M-48-68 Q-42-73-26-75 L-31-69 Q-43-64-48-68Z', p.top);
    path('M19-70 Q42-75 47-67 Q31-70 19-70Z', p.top);
    // Sagging cone, bent tip and deep fabric fold.
    path('M-35-67 Q-28-84-23-90 Q-31-95-40-89 Q-42-91-35-98 Q-28-106-13-108 Q-4-112 6-106 L16-92 Q25-83 29-72 Q1-58-35-67Z',
      grad(-27, -103, 17, -67, p.top, p.mid, p.mid, p.shade, p.deep), ink, 3.5);
    path('M-39-90 Q-33-103-15-105 L-2-105 Q-19-103-22-89 Q-31-95-39-90Z', p.shade);
    path('M-36-97 Q-26-106-12-107 L-1-108 Q-19-104-22-101 Q-29-102-36-97Z', p.top);
    line('M-34-98 Q-28-105-12-107', p.hot ? '#ffd387' : '#9bc8ff', 2);
    path('M-22-87 Q-13-95-8-93 Q-12-90-10-88 L-20-83Z', p.top);
    path('M9-100 Q12-93 6-88 L15-91 23-81 Q15-85 0-83 Q15-95 9-100Z', p.shade);
    path('M-30-79 Q-3-76 23-86 L29-72 Q-2-58-35-67Z', grad(-34, -78, 23, -70, '#432239', '#2c1636', '#151028'), ink, 2.5);
    line('M-30-79 Q-3-76 23-86 M-35-67 Q-2-58 29-72', p.trim, 2.9);
    line('M-30-79 L-15-78 M8-81 L17-83 M-32-67 L-19-65 M6-66 L19-69', glint, 1.6);
    // Gold sun and star brooches echo the portraits.
    const ribbon = p.hot ? '#ff4b32' : '#25dfdb';
    path('M-24-77 Q-37-93-53-82 Q-43-84-37-77 Q-45-76-47-71 Q-40-72-27-69Z',
      grad(-46, -83, -28, -71, ribbon, p.shade), ink, 2.2);
    line('M-49-84 Q-38-87-29-79 M-42-74 Q-37-76-30-73', ribbon, 1.7);
    line('M-22-67 Q-5-53 11-73', p.trim, 1.6);
    star(11, -74, 4, glint);
    pen.save();
    pen.translate(-21, -73);
    pen.rotate(-0.2);
    for (let i = 0; i < 8; i++) {
      path(i % 2 ? 'M-3-6 L0-13 3-6Z' : 'M-3-5 L0-18 3-5Z', i % 2 ? p.trim : glint, '#844532', 1);
      pen.rotate(Math.PI / 4);
    }
    oval(0, 0, 10, 10, grad(-7, -9, 7, 9, p.trim, glint, '#cd7036'), '#743845', 1.5);
    oval(0, 0, 7.7, 7.7, p.deep);
    if (p.hot) {
      jewel(0, 0, 8.5, '#7f093a', '#fb2b17', '#ffe594', glint);
      star(-2, -2, 4, glint);
    } else {
      star(0, 0, 12, '#16cbff', 1);
      star(0, 0, 7, '#fff', 1);
    }
    pen.restore();
    // A pair of hat-chain swags and a fine crescent next to the star.
    line('M-33-71 Q-41-62-51-67 M-32-69 Q-40-59-48-63', p.trim, 1.6);
    path('M11-78 Q22-77 22-84 Q26-74 11-76Z', glint);
    if (p.hot) {
      line('M-14-73 L-9-69 -3-75 1-72 8-76 12-74 17-79 22-77', '#be4131', 3);
      line('M-11-75 L-8-73 M-2-76 L1-74 M9-77 L11-76 M19-80 L22-78', glint, 1.2);
    } else {
      line('M-15-70 Q-2-70 1-80 M-10-72 Q-6-65 5-77', glint, 1.55);
      path('M4-68 Q16-67 23-73 Q18-65 4-68Z', p.bead);
    }
    jewel(-19, -58, 3.6, p.shade, p.bead, glint);
    star(-2, -91, 4.7, glint);
    star(-39, -60, 4, glint);
    star(22, -78, 2.7, glint);
    oval(-4, -71, 1.5, 1.5, p.trim);
  }

  function face(p, blink = false) {
    const [hi, base, mid, low] = p.hair;
    path('M-25-49 Q-18-68 5-64 Q30-65 31-43 Q31-25 10-23 Q-17-22-25-49Z',
      grad(0, -59, 0, -25, '#a05258', '#ffba8d', '#ffe5b5', '#ffcd9e'), '#582236', 3.1);
    // Rosy cheeks and a tiny smile below the large, light-catching eyes.
    oval(-8, -33, 6, 2.8, '#f78b72af');
    oval(26, -34, 3.2, 2.4, '#f78b72af');
    if (blink) {
      line('M-5-42 Q0-37 6-41 M18-42 Q22-39 26-43', '#481938', 2.7);
    } else {
      for (let i = 0; i < 2; i++) {
        const x = i ? 22 : 1, y = i ? -42 : -41;
        const w = i ? 4 : 5.3;
        oval(x, y, w + 1.4, 6.8, '#fff8e2');
        oval(x, y, w, 6.7, '#32182e');
        oval(x + 0.6, y + 1, w - 1.3, 5.3, grad(x, y - 2, x, y + 6, '#31122a', p.eye, p.lit));
        oval(x + 0.6, y - 0.6, 1.65, 3, '#25162a');
        oval(x - 0.8, y - 2.4, 1.85, 1.9, '#fff8e9');
        oval(x + 1.2, y + 3, 1.2, 1.15, p.orb);
      }
      path('M-9-50 Q-6-47-3-48 Q4-51 7-45 Q1-48-5-44 L-9-46-6-46Z M17-47 Q23-51 28-50 L26-46 24-47 Q21-48 17-46Z','#34152f');
      line('M-4-46 L-8-47 M25-47 L28-48', ink,1.8);
    }
    if (p.hot) {
      path('M8-32 Q13-30 17-33 Q15-25 8-32Z', '#a5353c','#772135',1.1);
      line('M11-31 L15-31', '#ffecd7', 1.2);
    } else line('M10-31 Q13-29 15-32', '#973f40', 1.6);
    path('M-26-55 Q-32-48-25-36 Q-23-31-25-24 Q-18-26-16-32 Q-16-24-8-22 Q-13-29-10-40 Q-3-50 2-51 L7-56 Q5-45 10-42 Q10-50 19-56 Q23-51 31-49 Q35-54 31-61 Q3-69-26-55Z',
      grad(-27, -53, -2, -31, hi, base, mid, low), '#441a36', 2.4);
    line('M-19-51 Q-26-43-19-37 M-11-47 Q-8-53-4-53', hi, 2.4);
    if (p.hot) {
      path('M-25-46 Q-38-29-23-27 Q-14-24-18-19 Q-16-24-24-24 Q-39-25-25-46Z',
        base,'#822038',1.45);
      line('M-26-43 Q-31-35-28-31', hi, 1.6);
    } else {
      for(let i=0;i<4;i++) {
        const x=-17-i*2, y=-51+i*4.9;
        oval(x,y,5.1,3.1, i%2?base:mid, low,1.55, i%2 ? -.58:.58);
        oval(x-1,y-.7,2.8,1, hi,null,0,i%2 ? -.58:.58);
      }
      path('M-21-32 Q-28-40-29-34 Q-25-30-21-32 M-19-33 Q-18-42-14-40 Q-13-35-19-33',glint, '#89673b',1);
      path('M-16-29 Q-9-23-22-18 Q-19-28-24-29Z',base,low,1.45);
    }
    line('M-16-34 L-16-21',p.trim,1.7);
    jewel(-16, -26, 5.4, p.deep, p.hot?'#f22324':'#208feb', p.orb, p.trim);
  }

  function hair(p) {
    const [hi, base, mid, low] = p.hair;
    const brush = grad(-39, -60, 8, -9, hi, base, mid, low);
    if (p.hot) {
      path('M-28-61 Q-33-50-36-36 Q-41-28-48-32 Q-47-23-37-22 Q-42-10-54-13 Q-44-3-30-11 L-39-4 Q-20-5-13-14 Q3-7 24-17 Q31-12 35-19 Q31-20 31-25 Q40-25 42-34 Q32-32 33-48 L26-65Z',
        brush, ink, 3.8);
      line('M-35-42 Q-35-28-44-30 M-30-31 Q-29-20-36-17 M34-40 Q33-30 39-32 M-49-12 Q-43-9-36-14', base, 2.7);
      path('M-30-43 Q-28-27-37-26 Q-24-24-26-36Z', low);
    } else {
      path('M-30-62 Q-30-36-48-22 L-41-24 Q-42-12-58-8 Q-42-1-33-11 Q-35-5-41 0 Q-19-2-9-20 L12-17 Q36-12 40-24 Q30-27 33-37 Q34-52 28-60Z',
        brush, ink, 3.5);
      line('M-33-46 Q-31-24-45-22 M-34-26 Q-39-11-51-9 M-21-23 Q-24-11-34-6', hi, 2.5);
      line('M-31-18 Q-34-10-42-9 M-22-38 Q-20-22-31-15', low, 2.2);
    }
  }

  function cloak(p) {
    path('M-15-31 Q-24-26-34-6 L-46 2 Q-29 10-13 8 Q5 14 18 6 Q21-6 14-17 L5-30Z',
      grad(-33, -26, -9, 10, p.top, p.mid, p.shade, p.deep), ink, 4);
    path('M-12-27 Q-28-13-32 1 L-20-4 Q-24 2-25 6 L-9 3Z', p.shade);
    path('M-16-26 Q-29-17-35-5 L-31-7 Q-31-10-16-26Z', p.top);
    line('M-43 2 Q-28 8-13 6 Q7 12 16 6', p.trim, 2.5);
    line('M-31 3 L-22-1 -18 1 -15-3 -11-2 -6-8',glint,1.3);
    star(-32, -1, 5.5, p.lining);
  }

  function robe(p) {
    path('M-12-29 Q-18-24-16-15 Q-17-7-24 3 Q-5 12 19 5 L20 1 Q15-6 15-18 L16-25 Q7-32-12-29Z',
      grad(-12, -20, 17, 5, p.mid, p.shade, p.deep), ink, 3.6);
    path('M-8-23 L-4 5 L12 4 L17-25Z', grad(-7, -19, 14, 2, '#62404e', '#2b192c', p.deep));
    path('M2-24 L7 2 L16 1 L11-25Z', grad(4, -22, 11, 1, p.lining, p.top, p.shade));
    line('M-10-16 L-15 4 M-4-5 L-5 6', p.top, 1.7);
    line('M-21 2 Q-4 10 18 4 M1-22 L5 4 M13-21 L17 4', p.trim, 2.2);
    line('M-14-11 L15-12', '#37162c', 6);
    jewel(6, -11, 3.9, '#881e46', p.lining, glint, p.trim);
    // Rear hand and bell sleeve.
    path('M-17-24 Q-27-21-27-9 L-17-4 L-10-18Z', grad(-27, -17, -15, -12, p.top, p.mid, p.shade), ink, 2.5);
    oval(-24, -6, 4.6, 5, '#ffca93', '#542235', 2);
    line('M-27-10 L-17-6', glint, 2.6);
    path('M-26-17 Q-22-32-11-33 L15-32 L22-24 L9-16 L-4-15 Q-18-12-26-17Z',
      grad(-16, -29, -8, -11, p.top, p.mid, p.shade), ink, 2.5);
    line('M-25-19 Q-17-26-10-23 L7-21 L17-24 M-23-15 Q-9-15 5-20', p.trim, 2.1);
    jewel(8, -20, 5.8, p.deep, p.bead, p.orb, p.trim);
    star(-15, -20, 4.6, glint);
  }

  function staff(p) {
    // Pivot at the sorceress's shoulder, the shaft crosses her front hand.
    path('M1-7 Q7-6 17-2 L19 12 L2 9 Q-2 6 1-7Z', grad(3, -5, 1, 9, p.top, p.mid, p.shade), ink, 3);
    line('M15-2 L14 11', p.trim, 3);
    line('M14 32 L36-39', ink, 8);
    line('M14 32 L36-39', '#633438', 5);
    line('M17 25 L36-37', '#dc944b', 2.6);
    line('M16 29 L14 33 M25-2 L27-9 M29-17 L32-23', glint, 3);
    oval(22, 4, 6.3, 5.3, '#ffd197', '#522438', 2.3, -0.4);
    line('M19 1 L24 0', '#fff1b0', 2.2);
    if (p.hot) {
      path('M32-27 Q18-34 23-53 Q30-42 36-40 Q48-41 54-48 Q54-32 39-27 L34-21Z',
        grad(24, -49, 49, -27, glint, gold, '#a44525', gold), ink, 3);
      line('M23-48 Q24-41 31-35 M51-42 L43-35', glint, 2.1);
      jewel(36, -29, 6, '#a91552', '#ff6421', glint);
    } else {
      path('M32-23 L19-45 L27-56 L26-42 L35-36 L46-37 L54-49 L55-36 L39-28Z',
        grad(21, -46, 53, -36, glint, '#d59446', glint), ink, 3.1);
      line('M26-40 L34-32 47-35', '#fff5b7', 2);
      jewel(35, -29, 5.8, p.deep, p.lining, '#fffafc');
    }
  }

  // The same crystal/guard paths supply the equipment close-ups and the
  // animated rig. Each state has its own silhouette, including loose facets.
  const worn = (level) => level >= 2 ? 2 : level >= 1 ? 1 : 0;
  const wearKey = (key, level) => level ? key + level : key;

  function fracture(d, width = 3.9) {
    line(d, '#301625', width + 1.1);
    line(d, '#ff992b', width * .59);
    line(d, '#fffac8', width * .31);
  }

  function crystal(p, wear) {
    if (p.hot) {
      const contour = wear === 2
        ? 'M-13 1 L-10-6 -5-3 -1-10 5-4 3 1 12-2 10 8 0 14 -10 9Z'
        : wear === 1
          ? 'M-13 3 Q-15-4-9-11 L-7-6 Q-2-10-1-23 L6-15 4-10 10-11 12-4 15-7 Q16 9 0 14Z'
          : 'M-13 3 Q-15-4-9-11 L-7-6 Q-2-10-1-23 Q14-15 11-5 L15-8 Q17 9 0 14Z';
      path(contour, grad(-1,-17,0,12,...(wear === 2
        ? ['#f4752e','#b9251b','#63152c','#310e28']
        : ['#dc1f20','#ff611e','#ffd030'])), '#6c2327', 3.2);
      path(contour,null,wear===2?'#ff9752':'#ffe184',1.5);
      if (wear===2) {
        path('M-11 2 L-6-3 -3 2 3-1 -2 11Z', '#ec4630');
        path('M-1-10 L3-4 -3 0Z M4 2 L10 0 6 6Z','#ffac4d');
        fracture('M-4-2 L1 3 -3 6 1 11',2.8);
        path('M-12-11 L-7-20 -5-12 -9-9Z M5-13 L10-18 12-10 8-8Z M14 2 L19-2 18 5Z',
          grad(0,-18,0,3,'#ffd179','#f33e12','#88322a'),'#7a302d',1.5);
        line('M-11-12 L-7-19 M6-13 L10-17 M15 2 L18-1', glint,1.3);
      } else {
        path('M-9 0 L-1-13 9-1 6 7 0 12-7 8Z', '#ff8522', '#ffc842',1.2);
        path('M0-13 L9-1 2 0 -9 0Z', '#fff7a1');
        path('M0-10 L6-3 2 0 -2-1Z', '#ffdd6a');
        path('M-9 0 L1 1 0 12Z', '#ffcf45');
        path('M0 12 L3 0 9-1 6 7Z', '#fff6c2');
        if (wear===1) {
          fracture('M4-11 L-3-5 3 0 -5 5 -3 11 M3 0 L11 3',3.6);
          path('M12-16 L17-12 12-11Z', '#ffbb43','#87282a',1.4);
        } else {
          star(0, 1, 8.2, '#ffffe1');
          line('M-10-4 L-11 2 -7 6 M0-20 L5-12', glint,1.65);
        }
      }
    } else {
      const contour = wear === 2
        ? 'M-12-3 L-4-6 0-1 5-4 9 0 8 6 0 15 -8 7Z'
        : wear === 1
          ? 'M0-17 L10-6 6-3 12 0 9 6 0 16 -9 6 -13-2Z'
          : 'M0-17 L13-2 9 6 0 16 -9 6 -13-2Z';
      path(contour, grad(-4,-15,6,12,...(wear===2
        ? ['#31d7ff','#0563aa','#1a2457','#13122c'] : ['#cefeff','#28daff','#2863dc','#194ea9'])),ink,3.6);
      path(contour,null,wear===2?'#4baff1':'#a6fcff',1.7);
      if(wear===2){
        path('M-11-2 L-3 2 -1 13 -8 6Z M2 2 L8 1 4 7Z','#248dd5');
        path('M-9-3 L-4-5 0-1Z','#b2ffff');
        fracture('M-4-4 L1 1 -2 6 2 11',2.9);
        path('M-5-21 L4-15 -2-9 -6-13Z M8-10 L15-11 13-3Z M-17-6 L-12-12 -10-8Z',
          grad(0,-19,0,-3,'#ceffff','#32caff','#153490'),ink,1.5);
        line('M-5-20 L2-15 M9-10 L14-10 M-16-7 L-13-11','#aafaff',1.3);
      }else{
        path('M0-15 L-1 1-11-2Z M0-15 L7-6 1 1Z','#e0ffff');
        path('M-1 1 L-8 5 0 14Z M4 0 L10 1 7 6 0 14Z','#21dfff');
        line('M0-15 L-5-3 0 13 M-10-2 L-2 2 6-1','#bdfdff',1.4);
        if (wear===1) {
          fracture('M1-13 L-4-5 4-2 -3 4 0 12 M3-1 L9 3',3.6);
          path('M10-13 L15-9 13-6Z','#6befff','#123577',1.3);
        }else{
          star(0,-1,16,'#eaffff',1);
          line('M-3-9 L-1-22 M3 9 L2 16','#c6ffff',1.8);
          star(0,-1,10,'#ffffff');
        }
      }
    }
  }

  function mageArt(p) {
    return {
      cape: part(-51, -39, 76, 56, () => cloak(p)),
      hair: part(-63, -71, 112, 77, () => hair(p)),
      body: part(-34, -39, 61, 53, () => robe(p)),
      face: part(-34, -71, 75, 58, () => face(p)),
      blink: part(-34, -71, 75, 58, () => face(p, true)),
      hat: part(-60, -115, 118, 73, () => hat(p)),
      chain: part(-9,-5,18,34,() => {
        line('M0 0 L0 13',p.trim,1.65);
        oval(0,6,1.8,1.8,glint);
        jewel(0,15,6,p.deep,p.hot?'#f52525':'#299eff',p.orb,p.trim);
        star(0,22,3.4,glint);
      }),
      ribbon: part(-46, -14, 53, 26, () => {
        path('M3-4 Q-11-12-18-4 Q-30 6-41-4 L-37 3-43 4 Q-32 14-18 4 Q-9-3 3 2Z',
          grad(-30, -5, -23, 7, p.hot ? '#ff5534' : '#2becec', p.hot ? p.mid : '#128db1', p.shade), ink, 2);
        line('M-38 0 Q-31 5-26 2 M-18-3 Q-10-10-3-5', p.hot ? '#ffae5e' : '#88fff7', 1.7);
      }),
      foot: part(-8, -3, 24, 22, () => {
        path('M-6-1 L5 0 L6 6 Q13 7 12 13 Q5 17-6 14Z',
          grad(-4, -1, 5, 13, '#9c5352', '#773545', '#35172a'), ink, 2.7);
        line('M-5 5 L5 5', p.trim, 2.5);
        line('M7 9 L9 10', p.top, 2.2);
      }),
      hand: part(-5, -61, 66, 102, () => staff(p)),
      aura: part(-46, -46, 92, 92, () => light(0, 0, 45, p.spell), 1),
      core: part(-23,-29,48,53,() => crystal(p,0)),
      core1: part(-23,-29,48,53,() => crystal(p,1)),
      core2: part(-23,-29,48,53,() => crystal(p,2))
    };
  }

  function drawMage(c, art, actor, time, seed, move, cast, hit) {
    const run = time * 14 + seed, step = sin(run) * move;
    const breath = sin(time * 3.6 + seed);
    const bob = breath * 1.55 - Math.abs(step) * 5 + cast * 1.7;
    const lean = 0.085 * move - cast * 0.025 - hit * 0.18;
    const wind = 0.065 * sin(time * 5.8 + seed) + 0.34 * move;
    c.save();
    c.translate(-hit * 3, bob);
    c.rotate(lean);
    c.translate(0, -23);
    c.rotate(wind);
    blit(c, art.cape, 0, 23, hit);
    c.rotate(-wind);
    c.translate(0, 23);
    c.save();
    c.translate(0, -52);
    c.rotate(0.062 * cos(time * 5.7 + seed) + move * 0.23);
    blit(c, art.hair, 0, 52, hit);
    c.restore();
    c.restore();
    pose(c, art.foot, 9 + step * 9, 5 - Math.max(0, cos(run)) * move * 6, -step * 0.35, 1, 1, hit);
    pose(c, art.foot, -9 - step * 9, 5 - Math.max(0, -cos(run)) * move * 6, step * 0.35, 1, 1, hit);
    c.save();
    c.translate(-hit * 3, bob);
    c.rotate(lean);
    blit(c, art.body, 0, 0, hit);
    c.save();
    c.translate(0, -43 - 0.45 * breath);
    c.rotate(step * 0.04 - cast * 0.04);
    const blinking = hit > 0.33 || (time + seed * 0.57 + 1.7) % (actor.kind === 'fire' ? 3.65 : 4.38) < 0.116;
    blit(c, blinking ? art.blink : art.face, 0, 43, hit);
    c.rotate(0.02 * breath + 0.042 * step);
    pose(c, art.ribbon, -27, -37, -0.11 + 0.17 * sin(time * 6 + seed) + 0.22 * move,
      0.75 + move * 0.28, 1, hit);
    blit(c, art.hat, 0, 38.5 - breath * 0.6, hit);
    const thread = 0.21 * sin(time * 4.4 + seed) + move * 0.29 - 0.17 * cast;
    pose(c,art.chain,-47,-21,thread,1,1,hit);
    pose(c,art.chain,-32,-19,thread+.12*sin(time*5.4+.6),.78,.78,hit);
    const shimmer = Math.max(0,sin(time*2.65 + seed))**6 * .67;
    if (shimmer>.03) pose(c,cache.shared.spark,-24,-39,time*.61,shimmer,shimmer);
    c.restore();
    c.translate(12 + cast * 3, -17 - cast * 4 + 1.5 * breath);
    c.rotate(0.055 * breath + 0.063 * step + cast * 0.46);
    blit(c, art.hand, 0, 0, hit);
    c.translate(39, -46 - sin(time * 5.2) * 1.25);
    const pulse = 1 + sin(time * 11) * 0.06 + cast * 0.42;
    c.scale(pulse, pulse);
    const wear = worn(actor.wear);
    c.save();
    c.globalAlpha *= wear === 2 ? .17 : wear === 1 ? .63 : 1;
    blit(c, art.aura);
    c.restore();
    pose(c, art[wearKey('core', wear)], 0, 0, actor.kind === 'fire' ? sin(time * 12) * 0.13 : -0.25 + sin(time * 3.2) * 0.27,
      1, 1 + 0.07 * sin(time * 17));
    for (let i = 0; i < 3 - wear; i++) {
      const f = (time * 0.93 + i * 0.333) % 1;
      const s = 0.55 * sin(f * Math.PI);
      pose(c, cache.shared.spark, 17 * sin(i * 8.7 + time * 3.2), 6 - f * 43, 0, s, s);
    }
    c.restore();
  }

  // The two sword heroines have separate hair and eye silhouettes. Faces
  // are cached open and blinking for the same fine lines in either pose.
  function knightFace(blink, autumn) {
    path('M-25-7 Q-20-28 10-24 Q32-21 32 1 L30 12 Q27 23 13 26 Q2 28-13 18 L-24 8Z',
      grad(0, -16, 3, 25, ...(autumn ? ['#9a4536', '#da7c53', '#ffca8a', '#e89667']
        : ['#c07b70', '#ffce93', '#fff0ca', '#ffc899'])), '#6a3845', 2.5);
    path('M-14 1 Q-26-6-25 5 Q-22 15-13 13Z', autumn ? '#ec9f69' : '#ffcc98', '#7d4340', 2);
    line('M-22 3 Q-16 3-19 9', '#a85e4e', 1.6);
    oval(-6, 15, 6, 2.7, autumn ? '#e9655086' : '#fa7f7894');
    oval(27, 14, 3.6, 2.6, '#ff826b78');
    if (blink) {
      line('M-6 5 Q1 11 8 6 M20 6 Q25 9 30 4', '#4a2330', 2.65);
      line('M-3 7 L-8 7 M28 6 L31 6', ink, 1.8);
    } else {
      for (let i = 0; i < 2; i++) {
        const x = i ? 24.5 : 2, y = (i ? 5.7 : 6.3) + (autumn ? 0.45 : 0);
        const w = i ? 4.55 : 5.8;
        oval(x, y, w + 1.3, 7.1, '#fff5dc');
        oval(x, y, w, autumn ? 6.25 : 7.15, '#2c142b');
        oval(x + 0.5, y + 1, w - 1.1, autumn ? 5.3 : 6, grad(x, y - 3, x, y + 6,
          ...(autumn ? ['#542628', '#dc571e', '#ffbc26', '#fff293'] : ['#442128', '#d17f1f', '#ffc643', '#fff9a8'])));
        oval(x + 0.6, y - 0.8, 1.8, 3.4, '#422029');
        oval(x - 1.25, y - 2.4, 2.05, 2.05, '#fffefe');
        oval(x + 1.3, y + 3.1, 1.25, 1, '#fff6b0');
      }
      path(autumn
        ? 'M-10-4 Q-5 0 0-1 L10 2 9 5 Q1-2-6 5Z M19 3 Q28-3 32-2 L29 4 Q25 0 20 5Z'
        : 'M-10-4 Q-6-1-1-1 Q6-3 9 4 Q2-1-5 4Z M19 2 Q23-3 28-2 L32-4 29 3 Q23-1 19 4Z', '#3b1c32');
      line('M-5 2 L-8 0 M28 1 L31-1', '#3b1730', 1.75);
      line(autumn ? 'M-6-7 L8-3 M21-4 L28-8' : 'M-5-6 Q2-8 8-5 M21-6 L27-8',
        autumn ? '#7e342f' : '#b77538', 1.8);
    }
    path(autumn ? 'M10 17 Q15 18 19 15 Q16 21 10 17Z' : 'M10 17 Q14 18 17 17 Q14 21 10 17Z', '#973742');
    line('M12 20 L15 20', '#ffdfbe', 1.2);
  }

  function sunlightFace(blink) {
    path('M-35-18 C-36-51 27-49 34-16 Q41-6 35 6 Q32 17 40 24 Q32 28 28 19 L27 28 16 30-15 28-29 35 Q-43 32-36 13 Q-44 1-35-18Z',
      grad(-24, -34, 3, 33, '#fffde1', '#ffe39b', '#c58441', '#86503f'), ink, 3.4);
    knightFace(blink, false);
    // Long, side-swept fringe, with the front locks curling around the armor.
    path('M-29 16 Q-46-9-31-29 Q-21-40 2-42 Q27-43 35-23 Q42-13 36-2 Q30-17 20-17 Q23-12 18-3 Q16-11 12-15 Q12-6 4-1 Q6-9 3-12 Q-5-5-11-5 Q-15 3-10 16 Q-7 32-17 36 Q-14 26-20 22 Q-31 18-29 7Z',
      grad(-8, -43, 7, 28, '#fffada', '#ffdf79', '#fff5bc', '#eab05a', '#b97440'), ink, 3.1);
    path('M-30-13 Q-22-27-9-30 L-14-25-4-29-9-22 7-29-5-17-6-21Z M12-34 Q23-33 31-19 L20-23 21-20Z',
      '#fffdf1');
    path('M-29-19 Q-26-31 1-39 Q-5-35-8-31 Q-23-30-29-19Z M-27 10 Q-19 21-21 1 L-12-5 Q-16 3-14 12 L-13 19Z',
      '#d39445');
    line('M-28-27 Q-15-39 5-39 M16-36 Q29-29 32-20 M-25 2 Q-22 17-16 19 M22-10 Q31 1 31 17',
      '#fffae2', 2.4);
    line('M-14-10 Q3-16 7-31 M15-32 Q23-27 25-20', '#c98536', 1.7);
    path('M1-40 Q15-51 24-39 Q19-42 12-39 L15-36Z', '#fff1ae', '#8f5738', 1.6);
    for (let j = 0; j < 4; j++) {
      const x = -26 + j*5.1, y = -22 - 2.7*j;
      oval(x,y,5.3,3.4,j%2?'#ffde7a':'#fff5ae','#b36a2e',1.4,j%2?-.75:.3);
    }
    // The sun clasp reads as a wing with a sapphire at native resolution.
    path('M-34-5 Q-49-11-48-31 L-37-21-39-36 Q-26-27-25-16 L-20-26-18-9Z',
      grad(-39,-27,-24,-6,'#fffbee','#ffe887','#dc9234'), '#793e32', 2.3);
    path('M-44-24 L-32-15-36-28-27-15-29-10Z', '#fffef2');
    path('M-41-21 L-31-16-33-24-27-15-31-12Z','#b7dffc');
    line('M-25-9 Q-7-25 3-23 L16-26 Q27-22 34-12', '#ad7137', 4);
    line('M-25-10 Q-7-26 3-24 L16-27 Q27-23 34-13', '#fff1a1', 2.1);
    jewel(11, -23, 5.9, '#296de2', '#47c8ff', '#d4f9ff', glint);
    jewel(-27, -8, 9.2, '#192e95', '#338dff', '#b4fbff', glint);
    line('M-27 2 L-24 12', gold, 2.4);
    jewel(-24, 13, 5.7, '#153784', '#68c5ff', '#f8f8eb');
    star(-34, -12, 6, '#fffecd');
    star(10, -29, 4.7, '#ffffef');
    path('M30-17 Q43-6 31 10 Q41 16 32 28 Q30 21 26 18 Q37 12 29 3Z',
      grad(28,-19,32,26,'#ffe293','#fffce4','#df9858'),'#84412d',1.7);
    line('M32 11 L32 24',gold,1.9);
    jewel(32,24,5.5,'#142695','#249dff','#c4fcff',glint);
  }

  function sunlightLocks() {
    // Curved highlights move with the individual wisps instead of the head.
    path('M-7-6 Q-27 1-31 18 Q-36 38-66 36 Q-58 46-40 43 Q-53 56-79 52 Q-68 70-37 68 Q-43 78-57 76 Q-40 92-14 71 Q-7 74-9 82 Q8 70 13 49 L33 28 24-5Z',
      grad(-29, -4,-13,75,'#ffeec4','#ffedab','#ffca62','#b86c3c','#794039'), ink, 3.2);
    path('M-64 38 Q-41 45-26 22 Q-30 40-44 41Z M-69 57 Q-48 64-24 41 Q-35 61-53 62Z M-42 79 Q-14 76-11 60 Q-16 75-30 78Z',
      '#fff6b1');
    path('M-36 64 Q-15 53-17 34 Q-9 56-36 64Z M-22 68 Q5 55-2 18 Q14 46-22 68Z', '#e2a052');
    line('M-8-1 Q-23 1-28 23 Q-34 49-62 53 M0 7 Q-9 26-13 42 Q-16 52-25 56',
      '#fff4b6',2.3);
    line('M-27 46 Q-47 66-74 55 M-5 51 Q-23 75-46 65 M-14 9 Q-20 17-21 26', '#bd6c3c',1.9);
  }

  function sunlightCape() {
    path('M7-6 Q-14-10-27 7 Q-45 27-80 21 Q-74 29-64 32 L-78 39 Q-60 51-38 48 Q-19 48-5 39 L9 43 17 26Z',
      grad(-63, 3, -39, 52, '#5bb8ff', '#3265ea', '#1d3faf', '#172766', '#101636'), ink, 3.8);
    path('M-73 26 Q-40 29-26 10 Q-14-4-6 2 Q-27 32-59 31Z', '#4da7ff');
    path('M-56 40 Q-29 31-9 5 L-17 28 Q-12 22-6 20 Q-8 33-25 43 L-19 32 Q-31 39-56 40Z', '#172465');
    path('M-46 40 Q-27 29-20 21 Q-25 31-32 38Z', '#4279dc');
    line('M-75 24 Q-60 35-39 26 M-74 39 Q-44 52-23 42 Q-10 34 4 38', gold, 2.9);
    line('M-68 26 L-57 29 M-61 43 L-49 45 M-32 44 L-23 40', glint, 1.6);
    path('M-62 37 Q-43 36-29 27 L-36 35-51 39-47 36Z', '#8ebfff');
    star(-46, 34, 6, '#fff0a1');
  }

  function sunlightBody() {
    // Ivory breastplate, silver tassets, gilded collar and a solar brooch.
    path('M-16-38 Q0-46 18-40 L24-33 17-12 23 4 9 9-7 7-22 9-25 0-18-14-26-29Z',
      grad(-12, -39, 3, 8, '#96c8ff', '#304990', '#161d4b', '#0a122d'), ink, 3.7);
    path('M-14-15 L-23-2-25 7-12 4-6-9Z M14-12 L22-3 23 5 14 4 9-9Z',
      grad(-7, -12, -3, 7, '#fdfbff', '#a8cbec', '#6884b7'), '#20304e', 2.1);
    line('M-21-5 L-13-6 M-23 1 L-14 0 M16-4 L22-3', '#eafaff', 2.2);
    path('M-18-33 L5-30 22-35 17-19 5-13-10-17Z',
      grad(-11, -32, 8, -12, '#fffcdb', '#e3f8ff', '#90adda', '#425e9b'), '#193258', 2.6);
    path('M-9-27 L5-25 14-29 11-20 6-17Z', '#fff8dd');
    line('M-10-20 L5-15 16-20', '#9d5a30', 3.5);
    line('M-11-21 L5-16 16-21', gold, 2);
    line('M-14-11 L16-12', '#543644', 6.5);
    line('M-14-13 L16-14', gold, 2);
    path('M-6-10 L12-11 13 6 4 14-6 7Z', grad(-5, -7, 6, 12, '#4a8cff', '#1b44b3', '#10266d'), gold, 2);
    star(4, 2, 6.2, glint);
    jewel(4, -11, 4.7, '#244492', '#61d5ff', '#dffcff', glint);
    path('M-32-41 Q-14-49 18-44 L26-36 12-29 5-25-11-29 Q-26-28-32-41Z',
      grad(-8, -46, -4, -25, '#6fbaff', '#305ccb', '#172a78'), '#121935', 3);
    line('M-28-37 Q-11-33 5-28 L20-34', gold, 2.4);
    // Layered shoulder armor with little engraved rays on the upper plate.
    path('M-11-34 Q-25-44-34-29 L-36-20-28-18-13-23Z',
      grad(-28, -37, -21, -19, '#fffeda', '#d2e7ff', '#7c94c7', '#3a4d8b'), '#191535', 2.7);
    line('M-33-29 Q-21-34-15-29 M-34-21 L-28-20-15-25', gold, 2.4);
    line('M-28-31 L-21-32', '#fffff8', 1.8);
    star(-23, -27, 5.6, '#fff6c4');
    pen.save();
    pen.translate(4, -29);
    for (let i = 0; i < 8; i++) {
      path('M-2-4 L0-10 2-4Z', glint, '#96552d', 0.9);
      pen.rotate(Math.PI / 4);
    }
    oval(0, 0, 6, 6, '#a15b36', glint, 1.8);
    oval(0, 0, 4.1, 4.1, glow(-1, -1, 6, '#fffde1', '#ffcc44', '#e5911c'));
    pen.restore();
  }

  function sunGuard(wear) {
    const edge = grad(16,-10,12,13,...(wear===2 ? ['#ffcd65','#bc6838','#59324a'] : [glint,'#f6bb42','#a85f24']));
    function halfWing(broken) {
      if(broken) {
        path('M4 4 Q11 5 17 0 L14 6 20 4 15 11 13 10 11 14 4 9Z',edge, '#6c3e37',2.4);
        line('M8 4 L15 2 14 6 18 5', '#ffdf76',1.75);
        path('M22 4 L23-3 30-9 27 0Z M20 9 L25 8 23 13Z',
          edge, '#762b29',1.65);
        line('M24-3 L29-8 M20 9 L24 9',glint,1.5);
      }else{
        path('M4 4 Q16 7 29-10 L25 0 29-1 Q27 6 18 9 L22 11 Q14 17 4 9Z',
          edge, '#6c3e37',2.4);
        line('M8 4 Q18 4 27-7 M14 7 L23 4', '#fff9b6',2.3);
        if(wear===1)fracture('M17 2 L13 6 18 8 16 12',2.3);
      }
    }
    halfWing(wear===2);
    flip(() => halfWing(false));
    if(wear===2){
      path('M-10-6 L-2-12 -3-4 3-7 3-3 11-4 8 5 0 11 -8 8 -11 3Z',
        grad(0,-10,0,11,'#ffcc74','#b85c27','#643747'), '#522634',2.6);
      path('M-6-5 L-2-8 -3-3 6-1 3 6 -4 7 -8 2Z','#532031', '#ffd274',1.6);
      fracture('M-7-6 L0 0 -4 2 2 8',3.3);
      path('M3-11 L10-8 6-6Z M0-18 L5-14 2-14Z', '#eda948','#693146',1.6);
    }else{
      oval(0,0,11.8,11.8,grad(0,-10,0,10,'#fff6ae','#e6a837','#bb6428'),'#723329',2.1);
      oval(0,0,8.1,8.1,glow(0,0,8,'#fff4a0','#ffae17','#c45e18'),'#fff0a6',1.7);
      star(0,0,13,'#ffef89',.92);
      if(wear===1)fracture('M4-11 L-3-3 3 1 -6 7 -6 11 M2 0 L9 5',3.45);
      else star(0,0,6,'#ffffff',1.1);
    }
  }

  function sunlightSword(wear = 0) {
    // Radial guard at x=15. The light edge and the reflected blue edge
    // are separate, so the whole blade remains visible on bright terrain.
    path('M19-9 L30-13 100-10 125 0 100 10 30 13 19 9Z',
      grad(10, -10, 10, 11, '#ffef8a', '#fffdf5', '#fffde3', '#ffc02c'), '#1680de', 5);
    line('M21-10 L100-9 125 0 100 9 21 10', '#77faff', 3.1);
    path('M24-9 L100-8 124 0 100 8 24 9 33 0Z',
      grad(32, -10, 112, 6, '#df9627', '#ffc82f', '#ffed79', '#ffb12c'));
    path('M34-4 L101-4 122 0 101 4 37 4 28 0Z', '#fffef2');
    path('M40 7 L59 3 86 6 103 3 99 7Z', '#ffdf4b');
    line('M38-6 L58-7 M76 8 L101 7 119 1', '#fffdee', 2.2);
    path('M23-8 L39-6 50 0 39 6 23 8Z', grad(23, -8, 36, 8, '#fff8c2', '#f3b739', '#cd7229'));
    path('M26 0 L36-4 45 0 36 4Z', '#1c79d5', glint, 1.6);
    line('M31 0 L40 0', '#e1ffff', 1.9);
    // Winged disk hilt.
    line('M-18 0 L20 0', ink, 10.5);
    line('M-18 0 L17 0', '#714138', 6);
    line('M-12 0 L11 0', '#193366', 4.3);
    line('M-11-2 L-9 2 M4-2 L6 2', gold, 2.1);
    jewel(-18, 0, 6.4, '#31458e', '#43bffa', '#fff5d8', gold);
    pen.save();
    pen.translate(15, 0);
    pen.rotate(Math.PI / 2);
    sunGuard(wear);
    pen.restore();
    oval(0, 0, 7.8, 8.2, grad(0, -8, 0, 8, '#f8fff6', '#a5c7eb', '#516da5'), '#272143', 2.2);
    line('M-4-3 L3-4 M-4 0 L3-1', '#f7faf6', 1.9);
  }

  function sunlightArt() {
    return {
      cape: part(-86, -15, 110, 73, sunlightCape),
      pennant: part(-99, -19, 112, 58, () => {
        path('M7-6 Q-24-14-44-1 Q-68 13-87-1 L-81 11-95 13 Q-74 31-46 22 Q-30 13-13 22 L6 34Z',
          grad(-35, -7, -38, 27, '#69b9ff', '#2852c0', '#122367', '#111232'), ink, 3.4);
        path('M-65 9 Q-50 9-35-1 L-27 1 Q-48 17-65 9Z', '#5590e6');
        line('M-91 14 Q-71 27-49 19 M-28 16 Q-17 15-10 20', '#f7bd4f', 2.5);
        line('M-67 20 L-58 20 M-83 6 L-81 10', '#fffacc', 1.6);
      }),
      boot: part(-12, -7, 31, 33, () => {
        path('M-9-3 L7-4 7 8 14 13 14 18 2 21-9 18-7 8Z',
          grad(-7, -5, 0, 19, '#7faccd', '#324377', '#142047', '#0e1429'), ink, 2.9);
        path('M-7 5 L-6 14 1 12 8 15 12 13 5 8 5 1Z',
          grad(-4, 3, 0, 16, '#eaf9ff', '#8da8d2', '#4566a9'));
        line('M-8 3 L1 5 7 2 M4 17 L11 16', '#edbc64', 2.5);
      }),
      body: part(-41, -53, 74, 75, sunlightBody),
      hair: part(-85, -12, 124, 103, sunlightLocks),
      braid: part(-13, -7, 33, 64, () => {
        for(let j=4;j>=0;j--){
          const s=1-.058*j;
          pen.save();
          pen.translate(j%2?3:-1,5+j*7.1);pen.scale(s,s);
          oval(0,0,10,6.2,grad(-7,-4,8,4,'#fffcca','#ffc962','#d98742'),'#783f32',1.85,j%2?-.63:.63);
          pen.restore();
        }
        line('M0 37 L4 46',glint,1.5);
        jewel(4,46,6,'#2d309c','#368dff','#96ffff',gold);
      }),
      face: part(-55, -55, 104, 97, () => sunlightFace(false)),
      blink: part(-55, -55, 104, 97, () => sunlightFace(true)),
      arm: part(-10, -13, 42, 26, () => {
        path('M-6-3 Q-5-10 9-9 L19-5 28-8 28 7 15 8 6 6 Q-6 8-6-3Z',
          grad(7, -9, 4, 9, '#fff9d6', '#a9cdf4', '#4b5f9e', '#172248'), ink, 2.9);
        line('M8-7 L7 5 M20-4 L17 6', '#d49c43', 2.8);
        line('M-2-6 L7-7 M12-4 L17-3', '#fffcda', 2.2);
      }),
      sword: part(-28,-37,160,74,sunlightSword),
      sword1: part(-28,-37,160,74,() => sunlightSword(1)),
      sword2: part(-28,-37,160,74,() => sunlightSword(2)),
      halo: part(-8, -43, 172, 86, () => {
        pen.translate(78, 0);
        pen.scale(2.02, 1);
        light(0, 0, 42, '#139fff');
        light(0, 0, 29, '#00dfff');
      }, 1),
      glint: part(-19, -19, 38, 38, () => {
        light(0, 0, 18, '#ffbf30');
        star(0, 0, 13, '#ffffc6');
      }, 1),
      corona: part(-65, -65, 130, 130, () => {
        oval(0, 0, 48, 48, null, '#ffb93240', 7);
        oval(0, 0, 48, 48, null, '#ffda73', 2);
        oval(0, 0, 52, 52, null, '#ffd24996', 1.3);
        for (let i = 0; i < 12; i++) {
          pen.rotate(Math.PI / 6);
          star(0, -48, i % 3 === 0 ? 13 : 6, '#fff7bc');
        }
      }),
      wing: part(-7, -72, 101, 111, () => {
        path('M-3-4 Q6-28 34-30 Q71-38 87-65 Q87-44 72-29 L86-37 Q85-16 66-6 L79-8 Q71 5 54 9 L60 14 Q44 23 31 18 Q21 32 5 29Z',
          grad(42, -62, 43, 28, '#fffedd', '#fff0b4', '#c7ecff', '#6697ea', '#1d4bb1'), '#285488', 3.6);
        path('M22-14 Q69-32 84-59 Q64-36 30-28Z M35-7 Q63-15 82-32 Q61-8 35-7Z M25 4 Q49 5 72-5 Q48 11 25 4Z',
          '#fff9e5');
        path('M25-16 Q70-29 82-48 Q64-23 37-11Z M39-4 Q70-11 80-27 Q66-4 39-4Z M30 12 Q43 8 51 13 L38 15Z',
          '#75b5fa');
        path('M-2 2 Q8-26 33-29 L61-39 47-24 54-24 42-13 47-12 33-3 37 3 Q20 3 11 20Z',
          grad(28, -34, 18, 9, '#fffbd0', '#ffcd4a', '#d17a26', '#995536'), '#a2622d', 2.3);
        line('M9 5 Q24-22 47-27 M21 1 L36-9 M31-27 Q66-33 85-60 M45-15 Q71-22 84-34 M40 2 Q61 1 74-6', '#fffcd2', 2.7);
        jewel(22, -10, 9, '#223c99', '#369cff', '#ecfcff', glint);
        star(67, -31, 7, '#fffbe9');
      })
    };
  }

  function drawSunlight(c, art, actor, time, seed, move, cast, hit) {
    const run = time * 13.8 + seed;
    const step = sin(run) * move;
    const breath = sin(time * 3.68 + seed);
    const dash = actor.dash > 0 || actor.cutting > 0;
    const echo = dash && actor.life > 0;
    const wear = worn(actor.wear);
    const radiant = !echo && actor.lightTime > 0
      ? Math.min(1, actor.lightTime / 0.28, Math.max(0, (2.36 - actor.lightTime) / 0.18))
      : 0;
    // Combat stores angles in world coordinates. The actor's local canvas
    // is mirrored when she faces left, so invert x rather than adding pi.
    const combo = actor.combo || 0;
    const thrust = combo === 2;
    const moveFace = actor.face < 0 ? -1 : 1;
    const world = Number.isFinite(actor.swingAngle) ? actor.swingAngle : moveFace < 0 ? Math.PI : 0;
    // Finish the strike before turning, even if the player is backpedaling.
    let facing = moveFace;
    if (dash && !actor.cutting && Math.abs(actor.dx) > 0.05) facing = Math.sign(actor.dx);
    else if (cast > 0.1 || actor.cutting) facing = cos(world) < 0 ? -1 : 1;
    if (facing !== moveFace) c.scale(-1, 1);
    const target = Math.atan2(sin(world), facing * cos(world));
    const sweep = Math.min(1, (1 - cast) / 0.6);
    const arc = (-1.07 + 2.14 * sweep * sweep * (3 - 2 * sweep)) * (combo === 1 ? -1 : 1) * facing;
    const attack = Math.min(1, cast / 0.4);
    const follow = attack * attack * (3 - 2 * attack);
    const force = cast > 0 ? sin(sweep * Math.PI) : 0;
    const idle = -0.88 + 0.035 * breath + 0.08 * step;
    const strike = target + (thrust ? -0.11 * cos(sweep * Math.PI) : arc);
    let angle = idle + follow * (strike - idle);
    if (dash) {
      angle = actor.cutting > 0 ? target : Math.atan2(actor.dy || 0, (actor.dx ?? facing) * facing);
    }
    const depth = dash ? 1 : force;
    const lean = 0.1 * move + 0.115 * depth + (dash ? 0.18 : 0) - 0.16 * hit;
    const bob = breath * 1.65 - Math.abs(step) * 5 + 3.9 * depth + (dash ? 2.8 : 0);
    const lunge = depth * (thrust || dash ? 7 : 3.5) * cos(angle) - hit * 3;
    const ripple = sin(time * 5.9 + seed) * 0.075;
    const wind = 0.22 * move + 0.13 * force + (dash ? 0.25 : 0);
    const flaring = 1 + 0.18 * force + (dash ? 0.26 : 0);
    const handX = 38 + follow * (-5 + 10 * cos(angle) + 6 * Math.max(0, -sin(angle))) + depth * 8 * cos(angle);
    const handY = -20 + 1.4 * breath + follow * (16 * sin(angle) - 4) + depth * 6 * sin(angle);
    const behind = cos(angle) < -0.06 && sin(angle) < 0.12;

    if (echo) c.globalAlpha *= 0.57;
    if (radiant) c.translate(0, -radiant * (5 + breath * 2));
    c.save();
    c.translate(lunge, bob);
    c.rotate(lean);
    pose(c, art.pennant, -7, -33, -0.22 + wind + ripple, 0.77 + wind, 1, hit);
    pose(c, art.cape, -11, -34, -0.1 + wind - ripple, 0.86 + 0.82 * wind, 1, hit);
    c.restore();
    const stride = dash ? 10 : step * 9;
    pose(c, art.boot, -10 - stride, 1 - Math.max(0, cos(run) * move * 6) - (dash ? 5 : 0), stride * 0.036, 1, 1, hit);
    pose(c, art.boot, 9 + stride, 1 - Math.max(0, -cos(run) * move * 6), -stride * 0.036, 1, 1, hit);

    c.save();
    c.translate(lunge, bob);
    c.rotate(lean);
    if (radiant) {
      const beat = sin(time * 6.6);
      const lift = beat * 0.15 + (1 - radiant) * 0.58;
      const size = radiant * (1.12 + beat * 0.04);
      c.save();
      c.globalAlpha *= radiant;
      pose(c, art.wing, -12, -38, -lift, -size, size);
      pose(c, art.wing, 12, -38, lift, size, size);
      c.restore();
    }
    if (!echo) {
      c.save();
      c.globalAlpha *= Math.min(1, 0.26 + 0.12 * breath + 0.32 * follow + 0.3 * depth + 0.57 * radiant);
      pose(c, art.corona, 0, -64, time * 0.32, 1, 1);
      c.restore();
    }
    pose(c, art.hair, -6, -72 - breath, 0.07 + wind * 0.78 - 0.65 * ripple + 0.035 * step,
      0.98 + 0.57 * wind, .81 + 0.035 * sin(time * 4.2), hit);
    if (behind) drawBlade();
    pose(c, art.arm, -23, -25, 1.81 + step * 0.42 + wind, 0.66, 1, hit);
    blit(c, art.body, 0, 0, hit);
    pose(c,art.braid,21,-53,-.17+.23*wind+.08*sin(time*4.9),1,.88,hit);
    const blink = hit > 0.3 || (time + seed * 0.37 + 1.27) % 4.15 < 0.112;
    pose(c, blink ? art.blink : art.face, 0, -63 - breath * 0.65,
      0.02 * step - 0.19 * lean + sin(target) * follow * 0.114, 1, 1, hit);
    if (!behind) drawBlade();
    c.restore();

    function drawBlade() {
      const ax = handX - 14, ay = handY + 31;
      pose(c, art.arm, 14, -31, Math.atan2(ay, ax), Math.max(0.46, Math.hypot(ax, ay) / 27), 1, hit);
      c.save();
      c.translate(handX, handY);
      c.rotate(angle - lean);
      if (!echo) {
        c.save();
        c.globalAlpha *= (0.79 + 0.1 * sin(time * 10) + 0.1 * depth) * (1 - .34*wear);
        pose(c, art.halo, 0, 0, 0, flaring, 0.88 + 0.38 * depth);
        c.restore();
      }
      pose(c, art[wearKey('sword', wear)], 0, 0, 0, flaring, 1 + 0.18 * depth, hit * 0.3);
      if (!echo) {
        const pulse = 0.65 + 0.16 * sin(time * 6) + 0.25 * follow;
        if (!wear) pose(c, art.glint, 15 * flaring, 0, time * 0.7, pulse, pulse);
        for (let i = 0; i < 3 - wear; i++) {
          const f = (time * 0.79 + i / 3) % 1;
          const s = (0.6 + 0.35 * force) * sin(Math.PI * f);
          pose(c, cache.shared.spark, (32 + f * 97) * flaring, (i === 1 ? 1 : -1) * (10 + 4 * sin(f * 4.1)),
            time * 0.25, s, s);
        }
      }
      c.restore();
    }
  }

  // 听岚. The copper plait, scarf tails and coat have independent inertia.
  // The gold-leaf clasp stays visible when her blade passes behind her.
  function mapleLeaf(x, y, size, angle, bright, low) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(angle);
    pen.scale(size / 12, size / 12);
    path('M0 -14 L3 -7 5 -9 4 -3 11 -7 9 -3 14 -2 9 2 11 4 3 5 4 8 0 7 -4 8 -3 5 -11 4 -9 2 -14 -2 -9 -3 -11 -7 -4 -3 -5 -9 -3 -7Z',
      grad(-2,-11,3,6,bright,low), '#713234', 1.7);
    line('M0 -10 L0 11 M-8 -3 L0 4 8 -3', '#fff2b5',1.3);
    pen.restore();
  }

  function breezeFace(blink) {
    path('M-37-16 Q-31-45-1-45 Q34-46 36-11 Q34 8 43 16 L37 16 40 27 Q29 27 26 21 L20 29 -23 30 -38 26 -34 19 Q-43 23-48 18 Q-38 12-37-16Z',
      grad(-19,-39,3,26,'#f68844','#ba492b','#73302e','#491b28'), ink,3.4);
    knightFace(blink, true);
    // Swept copper bob, separated from the high-flying plait at its root.
    path('M-19 19 Q-28 31-43 25 Q-34 21-35 14 Q-43 21-53 13 Q-40 12-43-6 Q-46-25-30-33 L-34-39 Q-27-36-19-41 Q-6-48 6-44 Q3-50-6-51 Q6-57 15-43 Q26-41 32-33 Q39-25 45-8 Q39-10 34-15 Q38-4 34 1 Q32-8 24-9 L19-15 Q17-10 21-6 Q16-6 12-12 Q9-5-4-3 Q3-10 0-17 Q-4-10-11-8 Q-14-1-10 11 Q-6 22-9 29 Q-20 25-20 13Z',
      grad(-9,-45,2,24,'#ffc161','#f6803d','#b8452c','#712733','#441529'),ink,3);
    path('M-37-8 Q-40-30-13-38 Q-21-32-21-25 L-13-32 -18-18 -16-21 -26-3 -25-12Z M4-39 Q23-38 34-18 Q12-36 6-28 L-2-24Z',
      '#ffaf59');
    path('M-36-18 Q-30-34-19-35 L-23-31 -17-32 -29-26 -26-26Z M-9-32 Q-4-39 3-38 L-4-34 1-35 -11-27Z M17-35 Q30-30 32-22 L25-28 26-24Z',
      '#ffe09d');
    line('M-41-11 Q-40-24-32-28 M-15-41 Q-3-47 6-41 M18-40 Q32-33 40-14',
      '#ffbd7a',2.25);
    line('M-19 13 Q-19 19-16 22 M30 7 Q34 13 37 17 M-39-9 Q-44 8-35 11', '#e7632a',2.3);
    line('M-11-35 Q-9-22-16-14 M5-32 Q11-20 2-10 M13-27 Q23-28 30-17',
      '#a83727',1.9);
    // Green silk wrap and gold maple pick.
    path('M-39-20 Q-30-28-21-35 Q-17-40-11-43 Q-18-36-22-24 Q-28-15-38-12Z',
      grad(-14,-39,-32,-17,'#c1ffdc','#19d59f','#096751'),'#432130',2);
    line('M-35-17 L-51-30 M-35-15 L-54-13',gold,2.6);
    oval(-51,-30,3.4,3.4,glint,'#893a25',1.5);
    oval(-54,-13,3.5,3.5,'#94ffce','#124442',1.4);
    mapleLeaf(-30,-13,11.2,-.51,glint,'#e1751f');
    jewel(-28,-8,6.2,'#134a5c','#21dfab','#f1ffe9');
    line('M-30-1 Q-30 12-24 13','#ffbd65',2.1);
    jewel(-24,15,5,'#a8242e','#ff7743','#ffeeaf');
    oval(-26,22,1.6,1.6,glint);
    star(-25,-16,4,glint);
    path('M-7 11 L-11 12 -8 14Z M-3 15 L-6 17 -3 17Z','#bb3826');
  }

  function breezeCoat() {
    path('M0-5 L15 14 19 36 Q5 43-4 47 L-17 44 Q-33 55-61 49 L-53 40 Q-69 46-84 36 Q-58 34-46 18 Q-30-6 0-5Z',
      grad(-55,10,-37,49,'#7aeee1','#16a292','#00635e','#093844','#091c2d'),ink,3.4);
    path('M-7 2 Q-22 13-25 22 C-35 36-52 39-68 37 Q-52 34-40 16 Q-27 1-7 2Z',
      grad(-45,9,-37,35,'#fffbcd','#fffef2','#b1ebcb','#57aca3'));
    path('M-6 6 Q-20 12-22 30 Q-31 44-51 46 Q-34 50-14 37 Q-7 26-6 6Z', '#17aba2');
    path('M-25 34 Q-22 27-21 19 Q-25 37-41 38Z', '#91f4bc');
    line('M-76 37 L-60 39 Q-33 39-27 21 M-55 47 Q-25 48-13 35 L-7 30', gold, 2.2);
    line('M-58 34 Q-49 31-43 23 M-70 38 L-59 38 M-45 47 L-37 46',glint,1.8);
    mapleLeaf(-37,31,6,.3,'#fffed6','#fed05e');
  }

  function breezeBody() {
    path('M-19-37 Q3-47 19-38 L23-32 14-15 24 6 12 8 3 5 -6 10 -26 6 -22-5 -16-13 -25-26Z',
      grad(1,-36,-6,12,'#165454','#0b1e2f','#070f21','#281b32'),ink,3.7);
    path('M18-34 L21-29 16-21 -9-11 -10-17Z',grad(14,-31,-4,-11,'#f9fff2','#c0f1df','#55ada5'));
    path('M-16-37 L-5-35 Q2-23 12-22 L9-17 L-16-12 -24-28Z',
      grad(-19,-35,-5,-14,'#fffadb','#95f6da','#108576','#105150'),ink,2.1);
    path('M-21-37 L-14-36 -6-27 9-19 0-18 -13-23Z', '#fffddc');
    line('M-5-24 L6-19 M16-30 L10-27 M-18-16 L5-14',gold,1.9);
    path('M-17-13 Q-31-2-38 4 L-25 10 Q-16 8-7-6 L-5-16Z M14-15 Q18-1 28 3 L25 10 Q13 9 8-7Z',
      grad(-17,-10,0,9,'#fff5b8','#fffde6','#8cd6c0'),ink,2.6);
    path('M-20-16 L18-17 16-9 -20-7Z',
      grad(0,-16,0,-7,'#f79c2e','#a23620','#4f2023'),'#261324',2.5);
    line('M-20-14 L15-15 M-14-9 L9-11',glint,1.9);
    path('M-7-10 L5-11 17 7 11 9 6 15 -4 11Z',
      grad(-5,-8,11,11,'#76e6bd','#0a9583','#024b47'),gold,1.7);
    line('M-1-1 L5 5 8 2','#caffdf',1.9);
    jewel(4,-12,5.2,'#173e42','#31d7ab','#d4ffde');
    // Silk scarf knot at the near shoulder.
    path('M-33-31 Q-23-43 1-39 L22-42 25-32 15-25 5-23 -16-26 -24-22Z',
      grad(-16,-44,-11,-22,'#ffb85c','#ff5c20','#d82e20','#7e162c'),ink,3.2);
    line('M-26-33 Q-17-34 1-29 L21-37 M-17-29 L-8-27','#ff9e44',2.1);
    mapleLeaf(-19,-29,8.4,-.3,'#ffefad','#fd8b2a');
    jewel(-19,-28,4.4,'#941b25','#fa5324','#ffce5a');
  }

  function jadeGuard(wear) {
    const shade = grad(-8,-17,7,18,glint,'#e99e27','#874121');
    function leaf(chipped) {
      if (chipped) {
        path('M-6-3 Q-8-8-4-13 L0-9 4-11 4-8 10-10 7-5 2 0Z', shade,'#432030',2.6);
        path('M1-15 L4-22 7-19 6-15Z M9-16 L17-21 14-15 9-12Z',
          '#158767', '#ffba4f',1.6);
        line('M-4-13 L0-10 5-12 M9-9 L7-6',glint,1.65);
      }else{
        path('M-5-4 Q-6-14 6-23 L5-17 18-23 Q18-12 10-8 L14-6 Q5-2 2 0Z',
          shade,'#462130',2.5);
        path('M-3-5 Q-5-11 3-17 L1-10 15-20 Q11-9 4-8Z',
          grad(5,-19,9,-6,'#c8fff4','#31d8a7','#075a4c'));
        line('M0-6 Q4-10 15-19 M-3-11 L5-21',glint,1.55);
        if (wear===1) fracture('M5-17 L1-11 7-9 3-6',2.4);
      }
    }
    leaf(wear===2);
    pen.save();
    pen.rotate(Math.PI);leaf(false);
    pen.restore();
    if (wear===2) {
      path('M-8-7 L-4-4 -1-9 2-3 8-5 8 4 0 11 -7 6Z', '#975234', ink,2.4);
      path('M-7-5 L-3 0 0-4 5 1 -1 7 -6 3Z','#124346','#ffc152',1.7);
      fracture('M-6-4 L1 3 -3 6 2 9',3.1);
    } else {
      oval(0,0,9,12,shade,'#633228',2.7);
      jewel(0,0,9.5,'#0a4447','#13ce9f','#dffff8','#ffdf80');
      if (wear===1) fracture('M-3-9 L3-3 -3 1 2 5 -2 10 M-2 1 L-8 2',3.4);
      else star(1,-2,5.2,'#f9ffed');
    }
  }

  function breezeBlade(wear = 0) {
    // A long, narrow crescent of mint light, with a dark underside for
    // contrast against both grass and a saturated spell ring.
    path('M15-4 C54-1 94-2 132-13 Q126-4 111 2 Q68 10 14 7Z',
      grad(66,-7,66,8,'#e9fff8','#fbfff7','#70ffe6','#169589'),'#0e2631',3.7);
    path('M18-1 Q73 2 127-10 L114-4 69 5 23 4Z','#e4fbee');
    line('M15-4 Q86 0 130-13','#f9fff9',2.1);
    line('M47 6 Q104 3 125-6','#6effdd',2);
    line('M-23 0 L18 0',ink,10.8);
    line('M-23 0 L18 0','#147474',6.5);
    line('M-19-2 L-14 2 M-13-2 L-8 2 M5-2 L10 2',gold,2.2);
    pen.save();
    pen.translate(18,0);
    jadeGuard(wear);
    pen.restore();
    jewel(-22,0,5,'#d93414','#f97829',glint);
    oval(0,0,8,7.7,grad(0,-7,0,8,'#7aa49a','#202c34','#101228'),ink,2.4);
    line('M-4-4 L3-4 M-6-1 L1 0','#e5da9f',1.9);
  }

  function breezeArt() {
    return {
      body: part(-46,-50,82,72,breezeBody),
      coat: part(-90,-14,118,76,breezeCoat),
      boot: part(-14,-11,35,38, () => {
        path('M-10-7 L8-7 6 6 16 13 16 20 3 22 -8 20 -8 6Z',
          grad(0,-8,0,19,'#f6efd0','#467565','#162f32','#1e1b2b'),ink,2.9);
        path('M-10-7 L7-8 8-1 -7 2Z','#136d5c','#202629',1.9);
        line('M-8 2 L6 0 M-7 6 L3 14 11 13 M1 9 L-6 14', gold, 2);
        line('M-2 19 L13 17','#ffdf90',1.8);
      }),
      face: part(-63,-62,117,103,() => breezeFace(false)),
      blink: part(-63,-62,117,103,() => breezeFace(true)),
      sleeve: part(-13,-18,51,42, () => {
        path('M-8-6 Q-4-15 8-11 L30-12 31 6 17 17 5 13 -6 5Z',
          grad(16,-14,18,16,'#fffdd7','#fffde8','#cfebcb','#40817b'), ink, 3.4);
        path('M17-10 L26-11 28 6 20 13 17 8Z','#176554');
        line('M24-11 L28 5 18 14 M13-8 L16 10',gold,1.9);
        mapleLeaf(7,-1,6.4,-.56,glint,'#e77918');
      }),
      highLock: part(-74,-38,85,81,() => {
        path('M5-6 Q-19-37-37-30 L-32-25 Q-60-24-61-3 L-68-7 Q-71 12-55 20 L-59 32 Q-42 29-35 8 Q-24-11-1 13Z',
          grad(-24,-32,-40,25,'#ffb45e','#be482c','#792230','#3f1229'),ink,3.2);
        path('M-16-10 Q-54-29-64 6 Q-63-17-49-20 Q-32-27-16-10Z','#ff9852');
        line('M-6 4 Q-30-21-48 2 L-54 12 M-23-18 L-32-21','#f69f46',2.3);
        line('M-43-19 Q-57-15-61-4 M-35-28 Q-21-26-13-14',glint,2.2);
        path('M-13-11 L-6-18 6 3 -5 12Z','#e93227','#782138',2);
        line('M-7-13 L1 5',glint,2.3);
      }),
      plait: part(-18,-5,37,29,() => {
        path('M-7-2 Q10-6 13 7 Q11 13 1 20 Q-12 12-12 6 Q-10 0-7-2Z',
          grad(-7,0,7,20,'#f69a50','#c14725','#6f1e2a'),ink,2.4);
        path('M-7 0 Q-11 8 3 14 Q-9 11-7 0Z','#ffd280');
        line('M-8 4 L4 13 M8 2 L-2 8','#76252f',2);
        line('M-9 2 L-3 5 M6 3 L1 7','#ffbc6c',2.3);
      }),
      tassel: part(-17,-7,37,43,() => {
        path('M-8 2 L7 0 7 8 Q14 17 10 30 L6 26 0 32 Q-11 24-8 2Z',
          grad(-4,2,5,25,'#ffc142','#ec461c','#841a26'),ink,2.7);
        line('M-7 4 L6 3 M-7 8 L7 7',glint,2.5);
        line('M-3 14 L-1 24','#ffcb6c',1.7);
      }),
      ribbon: part(-116,-32,131,65,() => {
        path('M10-7 Q-9-18-39-5 C-85 21-80-7-111 5 L-103 9 -111 18 Q-101 17-92 20 Q-68 28-45 16 C-15-2-12 12 9 8Z',
          grad(-69,-13,-67,23,'#ffb736','#ff6030','#ed351d','#b91626','#741127'),ink,2.9);
        path('M-103 7 C-72 9-75 24-42 1 Q-19-13-12-9 C-44-7-52 28-87 13Z','#ff9551');
        line('M-108 16 Q-100 14-84 20 M-28 7 Q-10-1 0 7',gold,2.1);
        mapleLeaf(-65,11,6.1,-.96,glint,'#e79820');
      }),
      sword: part(-33,-30,175,60,breezeBlade),
      sword1: part(-33,-30,175,60,() => breezeBlade(1)),
      sword2: part(-33,-30,175,60,() => breezeBlade(2)),
      edgeGlow: part(-29,-30,186,60,() => {
        pen.translate(64,0);pen.scale(3.05,1);
        light(0,0,29,'#23ffc1');
      },1),
      leaf: part(-13,-13,27,26,() => mapleLeaf(0,0,8,-.42,glint,'#e7351b')),
      breeze: part(-83,-55,166,110,() => {
        pen.scale(1,.58);
        line('M-72 8 Q-65-75 54-32 Q-57-62-72 8 M-49 36 Q39 64 75-13 Q37 73-49 36', '#68ffd380', 5);
        line('M-70-10 Q-32-74 40-40 M22 41 Q50 37 67 16', '#eeffce', 2.4);
      })
    };
  }

  function drawBreeze(c,art,actor,time,seed,move,cast,hit) {
    const phase = time*15.7 + seed, step = sin(phase)*move;
    const dash = actor.dash > 0 || actor.cutting > 0;
    const echo = actor.life > 0 && dash;
    const wear = worn(actor.wear);
    const ult = !echo && actor.windTime > 0;
    const intensity = ult ? Math.min(1,actor.windTime*6) : 0;
    const breath = sin(time*3.91 + seed);
    let face = actor.face < 0 ? -1 : 1;
    const world = Number.isFinite(actor.swingAngle) ? actor.swingAngle : face < 0 ? Math.PI : 0;
    const forward = dash && Math.abs(actor.dx) > .05 ? Math.sign(actor.dx)
      : cast > .1 || ult ? (cos(world)<0 ? -1 : 1) : face;
    if (forward!==face) c.scale(-1,1);
    face = forward;
    const aim = Math.atan2(sin(world),face*cos(world));
    const combo = actor.combo || 0;
    const swing = Math.min(1,(1-cast)/.65);
    const ease = swing*swing*(3-2*swing);
    const press = Math.min(1,cast/.38);
    const hitBeat = cast>0 ? sin(swing*Math.PI) : 0;
    const thrust = !combo;
    const strike = aim + face*(thrust ? -.11*cos(Math.PI*swing)
      : combo===1 ? 1.24-2.48*ease : Math.PI*(2*ease-1));
    const relaxed = -.44 + breath*.045 + step*.065;
    let angle = relaxed + (strike-relaxed)*press*press*(3-2*press);
    if (dash) angle = Math.atan2(actor.dy || 0,(actor.dx ?? face)*face) - .035;
    if (ult) angle = aim + face*1.72*sin(time*23.5);
    const force = dash ? 1 : ult ? .95 : hitBeat;
    const runner = 0.58*move + .43*force;
    const lift = (23 + 6*sin(time*14))*intensity;
    const lean = .15*move + .17*force + (dash?.19:0) - hit*.17;
    const lunge = force*(thrust?12:6)*cos(angle) - hit*5;
    const rise = 1.45*breath - Math.abs(step)*5 + force*2.8 - lift;
    const handX = 32 + 11*press*cos(angle) + 13*force*cos(angle) + (dash ? 5 : 0);
    const handY = -17 + breath + (13*press+12*force)*sin(angle);
    const behind = cos(angle)<-.07 && sin(angle)<.33;
    const sway = sin(time*6.2 + seed);
    if (echo) c.globalAlpha *= .57;
    c.save();
    c.translate(lunge, rise);
    c.rotate(lean);
    // Two opposing scarf folds lag the shoulder and tip in different phases.
    pose(c, art.ribbon, -16,-34, .025+.18*runner-.10*sin(time*6.2+.7), .88+.27*runner, -.7, hit);
    pose(c, art.coat, -8,-34, -.08+.21*runner-.06*sway, .89+.25*runner, 1, hit);
    pose(c, art.ribbon, -18,-33, -.03+.13*runner+.12*sway, .79+.23*runner, .71, hit);
    c.restore();
    const stride = dash ? 13 : ult ? 8 : step*10.5;
    pose(c,art.boot,-11-stride,-lift-Math.max(0,cos(phase)*move*7)-(dash?6:0),stride*.045+.11*intensity,1,1,hit);
    pose(c,art.boot,9+stride,-lift-Math.max(0,-cos(phase)*move*7),-stride*.03,1,1,hit);
    c.save();
    c.translate(lunge,rise); c.rotate(lean);
    // The tapered braid is anchored to the swept-back hair. Damping the
    // first joint lets the distal curls carry the follow-through.
    c.save();
    c.translate(-22,-91);
    const crest = .16 + .23*runner + .083*sin(time*6.3);
    c.rotate(crest);
    pose(c,art.highLock,0,0,0,.83,1,hit);
    c.translate(-40,4);
    c.rotate(.04+.42*runner);
    for(let j=0;j<5;j++){
      const v = 1-j*.095;
      c.rotate(.13*sin(time*5.5-j*.55) + (j<2?.13:-.21) + runner*.049);
      pose(c,art.plait,0,0,0,v,v,hit);
      c.translate(0,13.1*v);
    }
    pose(c,art.tassel,0,1,.24*sin(time*7),.78,.76,hit);
    c.restore();
    if (behind) blade();
    pose(c,art.sleeve,-16,-28,2.19 + step*.36 + runner*.46,.8,1,hit);
    blit(c,art.body,0,0,hit);
    const blink=hit>.4 || (time+seed*.54+.9)%3.7 < .105;
    pose(c,blink ? art.blink : art.face, 0, -63-.81*breath,
      -.24*lean + .13*press*sin(aim) + .023*step, 1,1,hit);
    if (!behind) blade();
    c.restore();
    if (ult && !echo) {
      c.save();
      c.globalAlpha *= .86*intensity;
      pose(c,art.breeze,0,-lift-18,.09*sin(phase),1.13,1.12);
      pose(c,art.breeze,-7,-lift-97,-.17,1.09,-.85);
      for(let i=0;i<5;i++){
        const a = time*7+TAU*i/5;
        const size = .57+.31*sin(a);
        pose(c,art.leaf,76*cos(a),-lift-43+42*sin(a),a*2,size,size);
      }
      c.restore();
    }

    function blade() {
      const dx = handX - 9, dy = handY + 29;
      pose(c,art.sleeve,9,-29,Math.atan2(dy,dx),Math.max(.37,Math.hypot(dx,dy)/27),.92,hit);
      c.save();c.translate(handX,handY); c.rotate(angle-lean);
      const stretch=1+.13*force+(dash?.11:0);
      if(!echo){
        c.save();
        c.globalAlpha*=(.47+.24*force+.16*press)*(1-.35*wear);
        pose(c,art.edgeGlow,0,0,0,stretch,1+force*.38);
        c.restore();
      }
      pose(c,art[wearKey('sword', wear)],0,0,0,stretch,1+.16*force,hit*.18);
      if(!echo && wear!==2){
        const t = (time*.77 + seed*.31)%1;
        const size = .15 + .65*sin(Math.PI*t) + .31*force;
        pose(c,cache.shared.spark, (34+92*t)*stretch, -3-7*t*t, -.2, size,size);
        if (dash || cast>.42) pose(c,art.leaf, 22+7*sin(phase), -22-7*sway, time*8,.59,.59);
      }
      c.restore();
    }
  }

  // Hostiles use the same hot pink core color, so even the tiny wisps
  // remain legible when the party's embers and ice-blue magic overlap.
  function impArt() {
    return {
      body: part(-39, -62, 78, 73, () => {
        // Broken bark, a sprouting pair of thorns, and a luminous grin.
        path('M-13-20 Q-5-28 12-20 L21-6 Q19 5 7 5 L-11 4 Q-22-2-13-20Z',
          grad(-11, -13, 13, 1, '#8c4a9c', '#331647', ink), ink, 3);
        pair(() => {
          path('M12-45 Q17-54 16-57 Q23-57 24-46 L30-49 Q28-39 19-36Z',
            grad(20, -57, 22, -38, '#f896be', '#da4170', '#6a1853'), ink, 2.8);
          line('M17-56 Q23-51 20-43', '#ffb398', 1.8);
          path('M13-21 Q24-19 21-10 L25-13 Q30-5 23 1 L17-1 13-7Z',
            grad(14, -21, 25, -1, '#a960ba', '#673472', '#23142f'), ink, 2.6);
          path('M19-2 L17 5 22 2 24 6 27-2Z', '#e58eb3', ink, 1.7);
        });
        path('M-25-36 Q-18-48-6-45 L-12-53 Q-3-54 4-47 L11-52 L12-45 Q22-44 23-34 Q31-33 34-37 Q32-22 21-21 Q17-10 3-9 Q-19-10-23-22 Q-34-23-35-38 Q-29-32-25-36Z',
          grad(-13, -51, 3, -8, '#c883c8', '#8f4fa5', '#5c2665', '#261539'), ink, 3.2);
        path('M-30-32 L-22-30 L-24-25Z M24-31 L31-33 25-26Z', '#ff6693');
        line('M-24-36 Q-16-47-6-44 M-7-51 L1-46 M16-43 L22-37', '#fba2ce', 2.5);
        path('M-16-38 Q-6-35 0-35 Q17-40 22-32 L20-24 Q17-13 5-13 Q-9-12-16-24Z',
          grad(0, -37, -2, -12, '#241432', '#1a0d25', '#3c183d'));
        path('M-18-39 L0-30 8-31 21-38 15-40 5-37 0-40-6-36Z', '#9c579f');
        light(4, -25, 20, '#cf105f');
        path('M-14-34 Q-6-32 2-26 Q-11-18-14-34Z M8-26 L19-34 Q20-21 8-26Z', '#ff2670');
        path('M-11-31 L0-26 Q-9-22-11-31Z M10-26 L18-31 Q18-23 10-26Z', '#ffded9');
        line('M-2-18 Q5-14 12-19', '#f883a0', 2.1);
        path('M-3-19 L2-17-1-13Z M9-17 L13-19 12-14Z', '#ffe7c9');
        path('M-11-8 L1-6 9-9 4-3-3-2Z', '#af4779');
        jewel(0, -4, 3.6, '#a50960', '#ef3883', '#ffc8a0', '#9c4884');
      }),
      foot: part(-8, -3, 19, 16, () => {
        path('M-6-1 L6-1 L6 4 L9 8 Q1 12-5 9Z', '#492656', ink, 2.6);
        line('M3 4 L7 7', '#ae68a7', 1.7);
      })
    };
  }

  function drawImp(c, art, actor, time, seed, move, cast, hit) {
    const run = time * 15.1 + seed, step = move * sin(run);
    const bob = -Math.abs(step) * 6 + sin(4.1 * time + seed);
    blit(c, art.foot, -7 - step * 6, 5 - Math.max(0, cos(run) * move * 5), hit);
    blit(c, art.foot, 7 + step * 6, 5 - Math.max(0, -cos(run) * move * 5), hit);
    pose(c, art.body, 3 * cast, bob + hit * 2, step * 0.069 + move * 0.095 - hit * 0.16,
      1 + (1 - Math.abs(step)) * 0.04, 1 - 0.09 * hit + 0.05 * Math.abs(step), hit);
  }

  function batArt() {
    return {
      wing: part(-3, -30, 52, 54, () => {
        path('M0-2 Q10-27 28-26 L27-19 Q42-13 46 9 Q35 2 29 13 Q21 7 16 20 Q11 10 0 13Z',
          grad(28, -19, 20, 18, '#d6479b', '#802686', '#361750'), ink, 3);
        path('M8-6 Q14-19 26-23 L23-19 Q37-14 43 4 Q30-10 21-13 L10-4Z',
          grad(19, -23, 29, -3, '#e0a5ef', '#8064bd', '#422663'));
        path('M14 13 Q13-2 21-14 Q11-9 8 7Z M29 9 Q26-8 21-14 Q21-1 25 6Z', '#37163f');
        line('M4-4 Q14-23 27-25 M28-18 Q37-14 44 1', '#faa3e7', 2.4);
        line('M14 7 L18-5 M29 3 L25-7 M37-1 L30-8', '#f454a0', 1.9);
      }),
      body: part(-25, -53, 54, 65, () => {
        path('M-13-22 Q-19-15-11-5 L-13 2 L-6-1 1 9 6 0 13 3 12-5 Q18-15 11-22Z',
          grad(-3, -18, 0, 6, '#9564ac', '#452067', '#1d112d'), ink, 3);
        path('M-17-29 Q-24-36-19-50 L-6-38 Q0-40 7-37 L21-48 Q25-38 19-29 Q24-10 1-8 Q-20-10-17-29Z',
          grad(-4, -48, 3, -9, '#b56bd3', '#543685', '#211839'), ink, 3.4);
        path('M-16-44 L-9-35-15-30Z M18-43 L10-35 16-31Z', '#f15d97');
        path('M-15-30 Q-9-30-5-25 Q6-28 8-25 L18-30 Q19-12 2-13 Q-12-11-15-30Z', '#1a1030');
        line('M-18-47 L-7-37 M12-38 L20-46 M-5-36 L-1-32 5-36', '#efbaff', 2.1);
        light(3, -23, 15, '#f31776');
        oval(3, -22, 10, 9, '#f52d83', '#291131', 1.8);
        oval(4, -22, 7.5, 6.9, '#ffc6bd');
        oval(5, -22, 2.9, 6.5, '#91145d');
        oval(2, -25, 2.6, 2.6, '#fff8eb');
        path('M-6-13 L0-12-4-6Z M6-12 L12-13 11-6Z', '#ffe5d2');
      })
    };
  }

  function drawBat(c, art, actor, time, seed, move, cast, hit) {
    const flap = time * 17 + seed;
    const wing = sin(flap);
    c.save();
    c.translate(0, -5 + 2.8 * sin(time * 6 + seed) - 1.9 * cos(flap));
    c.rotate(0.08 * cos(time * 5 + seed) + 0.15 * move - 0.18 * hit);
    pose(c, art.wing, -11, -18, -wing * 0.72, -1, 1 - 0.31 * wing, hit);
    pose(c, art.wing, 11, -18, wing * 0.72, 1, 1 - 0.31 * wing, hit);
    blit(c, art.body, 0, 0, hit);
    c.restore();
  }

  function wispArt() {
    return {
      tail: part(-25, -50, 48, 64, () => {
        path('M-20-8 Q-22-18-12-24 L-14-36 Q-9-33-6-28 Q3-34-2-47 Q11-41 8-26 Q15-27 15-34 Q21-23 14-15 L12-6Z',
          grad(0, -45, 0, -5, '#ffc6d6', '#fa4a9b', '#b02287', '#460f55'), '#4f164c', 2.8);
        line('M-2-45 Q8-37 3-30 M-14-33 L-9-26 M16-30 L14-23', '#ffe6ca', 1.7);
      }),
      body: part(-31, -47, 63, 65, () => {
        light(0, -16, 30, '#f4299f');
        path('M-19-13 Q-20-27-6-31 Q6-28 11-35 L12-29 Q28-19 17-6 Q9 2 2 0 Q-3 7-13 7 L-10 0 Q-18-2-23 3 L-19-7Z',
          grad(-2, -32, 1, 7, '#ffe1e4', '#ff77ab', '#a3136c'), '#521148', 2.5);
        path('M-13-23 Q0-19 9-27 Q18-21 17-14 Q17-6 7-4 Q-9-2-14-12Z',
          grad(0, -24, 0, -4, '#3b154f', '#721957', '#421041'));
        light(1, -14, 16, '#ed0c56');
        oval(5, -15, 4, 6, '#fff3bc', '#ff4a80', 2.7);
        oval(-6, -13, 2.8, 4.7, '#fff1c0', '#ff4a80', 2);
        line('M-17-18 L-16-12', '#ffc7db', 2.6);
      })
    };
  }

  function drawWisp(c, art, actor, time, seed, move, cast, hit) {
    const sway = time * 8 + seed;
    const pulse = 1 + sin(sway * 1.36) * 0.04 + cast * 0.18;
    c.save();
    c.translate(0, -3.5 + sin(sway) * 3);
    c.scale(pulse, pulse - hit * 0.12);
    pose(c, art.tail, 0, -9, -0.28 * move + 0.21 * cos(sway), 1, 1 + 0.08 * sin(2 * sway), hit);
    pose(c, art.body, 0, 0, 0.10 * sin(sway), 1, 1, hit);
    c.restore();
  }

  function archerArt() {
    return {
      body: part(-45, -80, 76, 91, () => {
        // Layered leaf cloak and a long, crooked hood over a bone mask.
        path('M-12-28 Q-30-20-41-3 L-29-4-32 3-20 4-15 8-5 5 3 8 22 5 Q13-13 18-22Z',
          grad(-24, -26, -15, 6, '#39908a', '#214a67', '#322346', '#1e1336'), ink, 3.6);
        path('M-29-7 Q-15-22-9-21 L-23 2 L-20-6Z M-16 5 Q-10-17-2-18 L-3 1Z', '#693e7f');
        line('M-36-6 Q-25-13-27-15 M-17-7 L-19 1 M-5 0 L4 5 M12-1 L18 2', '#b97fb8', 2);
        path('M-12-16 L8-20 L14-8 L-5-3 L-11 0Z', '#4d264f', ink, 2);
        line('M-13-15 L2-8 14-13', '#b67c83', 2.6);
        // Quiver fletching.
        for (let i = 0; i < 2; i++) {
          pen.save();
          pen.translate(-12 + i * 8, -14);
          pen.rotate(-0.63 + i * 0.2);
          line('M0 0 L0-33', '#28162a', 4);
          path('M0-24 L-5-29-4-40 0-36 4-40 5-29Z', '#d74b8b', ink, 2);
          line('M-3-38 L-3-30', '#ffbabb', 1.6);
          pen.restore();
        }
        path('M-19-49 Q-24-67-39-62 Q-30-76-16-71 Q-18-76-23-77 Q-4-78 8-64 Q19-60 24-46 L27-32 Q27-21 11-17 Q-9-12-26-24 Q-32-29-26-44Z',
          grad(-22, -72, 8, -19, '#6dbbb7', '#30787f', '#22495d', '#1b1744'), ink, 3.7);
        line('M-34-66 Q-23-74-13-68 M-11-72 L7-63 15-55 M-23-44 L-26-35', '#82dbcf', 2.6);
        path('M-16-58 Q-15-64 3-61 L-18-65Z M-24-31 Q-16-46 3-54 L-16-55Z', '#523660');
        path('M-19-31 Q-19-47 8-55 Q27-51 24-33 Q22-20 4-19 Q-13-20-19-31Z', '#150d28', '#ac79ad', 2.3);
        path('M-13-43 Q-4-41 7-49 Q13-43 20-44 L17-32 L12-29 7-21 1-29-9-32Z',
          grad(0, -49, -3, -23, '#fff1c1', '#dad0d8', '#997fad'), '#3b1a38', 2);
        path('M-11-41 L4-34 Q-7-28-11-41Z M10-35 L20-42 Q18-31 10-35Z', '#321239');
        light(3, -35, 15, '#c20c5f');
        line('M-7-38 L1-35 M13-36 L17-39', '#ff4f93', 3.6);
        line('M-6-37 L0-35 M13-36 L17-39', '#ffdbc9', 1.7);
        jewel(7, -54, 8.4, '#971853', '#ff3480', '#ffe1ed', '#d9a6aa');
        path('M-24-26 Q-10-16 13-20 L0-12-11-13-15-10-28-20Z',
          grad(-20, -24, -3, -12, '#d77dae', '#9d326d', '#5b2957'), ink, 2);
        line('M-21-22 Q-9-16 2-17', '#ffa1b5', 2.2);
      }),
      boot: part(-8, -3, 23, 21, () => {
        path('M-6-1 L5-1 L6 7 Q13 7 12 13 Q5 16-6 14Z', '#54335d', ink, 2.6);
        line('M-5 4 L6 4 M6 11 L9 12', '#ae7494', 2);
      }),
      bow: part(-14, -35, 50, 69, () => {
        path('M-11-3 Q-3-7 14-2 L16 4 L-4 8Z', grad(-2, -4, 0, 6, '#548d8f', '#412043'), ink, 2.5);
        line('M4-28 L-3-2 6 28', '#ff81be', 1.7);
        path('M3-32 Q10-24 21-24 L20-20 Q37-7 27 9 L24 19 19 17 Q16 24 4 30 Q13 18 12 10 L16 12 Q22 4 18-6 Q14-14 7-16Z',
          grad(4, -27, 20, 24, '#fcadba', '#b975a4', '#664075', '#99527c', '#ff9ebe'), ink, 3);
        line('M8-26 Q17-20 20-18 M26-12 Q29-1 24 4 M18 15 L12 22', '#ffb9bc', 2.5);
        jewel(26, -1, 7, '#9c0d55', '#ff3484', '#fff1ce', '#ffc4b2');
        oval(16, 1, 6.5, 5, '#936083', '#311334', 2.2);
      }),
      arrow: part(-17, -14, 72, 27, () => {
        line('M-11 0 L43 0', '#5d103f', 5);
        line('M-11 0 L40 0', '#ff4a88', 3.2);
        line('M-9-1 L39-1', '#ffd2c8', 1.4);
        path('M31-9 L51 0 31 9 36 0Z', '#ff5481', '#fff2bf', 1.7);
      }),
      glow: part(-27, -27, 54, 54, () => light(0, 0, 26, '#ff1666'))
    };
  }

  function drawArcher(c, art, actor, time, seed, move, cast, hit) {
    const run = time * 10.8 + seed, step = move * sin(run);
    const bob = sin(time * 3 + seed) * 1.6 - Math.abs(step) * 5;
    blit(c, art.boot, -7 - 7 * step, 4 - Math.max(0, cos(run) * move * 6), hit);
    blit(c, art.boot, 6 + 7 * step, 4 - Math.max(0, -cos(run) * move * 6), hit);
    c.save();
    c.translate(0, bob);
    c.rotate(move * 0.08 - hit * 0.12);
    pose(c, art.body, 0, 0, 0.036 * step - 0.08 * cast, 1, 1 - 0.09 * hit, hit);
    c.translate(14 + 5 * cast, -14 + 2 * step - 4 * cast);
    c.rotate(-0.03 - 0.23 * move + 0.055 * sin(time * 2.7 + seed));
    blit(c, art.bow, 0, 0, hit);
    if (cast > 0.01) {
      c.globalAlpha *= Math.min(1, cast * 4);
      blit(c, art.arrow, -8 * cast);
      pose(c, art.glow, 41 - 8 * cast, 0, 0, cast, cast);
    }
    c.restore();
  }

  function bruteArt() {
    return {
      // A lumbering bark-and-stone sentinel with fractured crystal arms.
      foot: part(-18, -6, 40, 37, () => {
        path('M-13-2 L11-1 L12 8 L18 14 L16 24 L-12 25 L-15 16 L-11 10Z',
          grad(-11, 1, 0, 26, '#3f2b56', '#6e485c', '#452442', '#271832'), ink, 3.4);
        path('M-12 14 L-2 7 12 10 17 16 9 17 5 14-2 18Z', '#995f6f');
        line('M-1 23 L0 17 M8 23 L9 17', '#2d1532', 3);
        line('M-9 14 L-3 9 M7 13 L12 13', '#e89384', 2.4);
      }),
      body: part(-51, -97, 106, 115, () => {
        path('M-29-50 L-16-76 L15-77 L31-64 L39-40 L32-13 L17 7 L-15 7 L-35-17 L-42-37Z',
          grad(-14, -72, 12, 8, '#768592', '#5d4e67', '#49263d', '#201831'), ink, 4);
        path('M-22-29 L-3-21 L12-24 L30-41 L24-20 L13-8 L-12-10 L-26-20Z',
          grad(-18, -25, 16, -12, '#c57571', '#603b59', '#b96278'), ink, 2.4);
        path('M-19-13 L2-6 L15-8 L23-14 L16-3 L-6 1 L-19-3Z', '#7b465b', ink, 2);
        line('M-17-11 L-9-8 M17-8 L20-10 M-25-25 L-16-20', '#f79a87', 2);
        jewel(3, -14, 9, '#861443', '#ed2b63', '#ffe9bf', '#d6797a');
        // Curled roots that crown the mask.
        pair(() => {
          path('M14-58 Q17-77 30-82 L29-93 Q41-87 39-78 L48-82 Q48-70 35-64 L31-53Z',
            grad(31, -92, 33, -57, '#ffcd9f', '#cd7c75', '#81435d', '#43203b'), ink, 3.6);
          line('M30-91 L35-83 Q37-74 29-67 M43-76 L45-79', '#f8b684', 2.5);
        });
        // Chunky, asymmetric ivory face plate.
        path('M-24-61 L-19-75 L3-81 L22-77 L32-63 L31-47 L23-40 L20-29 L9-24 L-6-27 L-10-34 L-21-40 L-27-50Z',
          grad(-9, -76, 8, -28, '#fff0bd', '#c3b0a1', '#a17686', '#71415e'), ink, 4);
        path('M-20-71 L-2-72 L10-61 L19-71 L28-61 L20-60 L11-53 L-1-54 L-9-61 L-21-61Z', '#b39791');
        path('M-21-58 L-5-54 L7-49 L14-51 L29-60 L25-46 L14-41 L10-45 L3-42 L-10-43Z',
          grad(1, -57, 2, -40, '#321332', '#140d24'), '#3f1e36', 2);
        light(6, -48, 22, '#d1155a');
        path('M-16-55 L5-48 Q-7-40-16-55Z M12-48 L27-56 Q22-43 12-48Z', '#ff195f');
        line('M-10-51 L1-48 M16-48 L23-52', '#fff2c7', 3.1);
        path('M10-44 L6-38 L10-35 L13-39Z M-6-35 L-1-30 L0-35 5-30 8-32 11-30 16-35 15-28 1-27Z', '#42233e');
        line('M-17-72 L-6-75 M-23-61 L-12-58 M15-55 L26-62 M-18-42 L-12-39', '#fff2c7', 2.9);
        // Tufts of blue moss cupping a single red thorn.
        path('M-27-65 Q-24-80-15-78 Q-19-87-7-84 L-3-89 L6-85 Q17-87 18-81 Q27-83 29-69 Q22-74 16-69 Q12-75 5-72 Q0-69-6-73 Q-13-69-17-72Z',
          grad(0, -88, 1, -68, '#7bbf9a', '#3b8579', '#2a3b52'), ink, 2.5);
        line('M-18-76 L-10-81-5-78 M12-81 L19-77', '#a9d7a0', 2.7);
        jewel(6, -75, 13, '#5b1e5b', '#c43381', '#ff8e99', '#753248');
        line('M5-86 L-1-77', '#ffd7bc', 2.3);
      }),
      arm: part(-24, -53, 66, 122, () => {
        // Heavy layered bark fist, articulated at its shoulder.
        path('M-12-9 L17-17 L28 21 L29 42 L18 49 L-8 35 L-12 14Z',
          grad(0, -14, 4, 37, '#744258', '#512847', '#221936'), ink, 3.6);
        path('M-15-13 L-9-31 L1-24 L8-47 L20-29 L32-32 L33-12 L39-5 L31 5 L22 9 L11 14 L-12 6Z',
          grad(17, -40, 0, 13, '#ff94a4', '#d23b6f', '#9c3473', '#492556'), ink, 3.5);
        path('M8-44 L8-23 16-14 20-27Z M31-31 L20-24 27-16Z M-10-28 L-9-17 1-22Z', '#ff688a');
        path('M-15-13 L-10-19 L0-17 L7-25 L22-19 L30-22 L35-8 L30 2 L17 8 L5 6 L-4 11 L-14 2Z',
          grad(-10, -15, 20, 10, '#7f7287', '#675273', '#432e58', '#271c3a'), ink, 2.7);
        line('M-11-15 L0-14 8-21 15-17 M23-16 L30-19 32-13', '#c79ca1', 2.7);
        line('M0 6 L7-3 5-12 M9-4 L17-3 20-11', '#fc3b74', 2.6);
        path('M-12 28 L-6 16 L11 21 L16 13 L31 19 L34 33 L27 53 L19 61 L9 59 L4 62 L-10 57 L-18 42Z',
          grad(-6, 21, 7, 62, '#9d5d69', '#734265', '#3f2447', '#241b36'), ink, 3.7);
        path('M-13 29 L-5 19 7 24 13 19 26 22 30 32 21 28 17 36 9 31 3 36-6 29Z', '#b97177');
        path('M-6 55 L-3 43 4 38 2 51 6 60Z M11 57 L13 44 23 38 17 53 19 60Z', '#2e1836');
        line('M-10 28 L-5 21 4 25 M14 19 L26 23 M-13 40 L-7 37 M11 40 L17 37', '#faab8a', 2.8);
        line('M-11 33 L-1 38 5 29 12 33 21 25', '#ff4578', 2.5);
      })
    };
  }

  function drawBrute(c, art, actor, time, seed, move, cast, hit) {
    const run = time * 7.4 + seed;
    const step = sin(run) * move;
    const bob = -Math.abs(step) * 7 + 1.8 * sin(time * 2.8 + seed) + cast * 3;
    blit(c, art.foot, -13 - step * 11, 4 - Math.max(0, cos(run) * move * 8), hit);
    blit(c, art.foot, 12 + step * 11, 4 - Math.max(0, -cos(run) * move * 8), hit);
    c.save();
    c.translate(0, bob);
    c.rotate(step * 0.05 - hit * 0.08);
    pose(c, art.arm, 26, -40, -0.12 + step * 0.2 - 0.73 * cast, 0.93, 0.96, hit);
    pose(c, art.body, 0, 0, 0.03 * move, 1 + 0.04 * cast, 1 - 0.07 * hit, hit);
    pose(c, art.arm, -33, -36, 0.07 - step * 0.21 - 0.86 * cast, -0.93, 1, hit);
    c.restore();
  }

  function antler(rage) {
    // The stag wears an eclipsed crown. The interior of each branch is
    // ivory bone. The branching facets catch the moon's purple light.
    const bone = rage
      ? grad(83, -138, 94, -14, '#ffe99f', '#ff8c61', '#ff366a', '#cb1e5d', '#6b164d')
      : grad(83, -138, 94, -14, '#fff6d6', '#eea8f2', '#c96ad2', '#824aa7', '#4b2f72');
    if (rage) {
      // Red crystal growths change the silhouette before the second phase.
      path('M28-18 L45-91 L52-71 L48-44 L81-74 L87-114 L94-74 L77-42 L64-20Z',
        grad(62, -104, 65, -20, '#ffd2b3', '#ff315a', '#781848'), ink, 3.5);
      path('M45-85 L45-42 L34-29Z M86-104 L87-65 L78-51Z', '#ff9e7e');
      line('M37-54 L45-85 M80-72 L87-107', '#fff4bc', 2.7);
      light(126, -89, 60, '#fa1a49');
    }
    path('M15-17 Q43-43 61-51 Q51-71 62-88 Q59-68 77-61 Q105-66 116-84 Q91-91 97-117 Q100-100 120-98 Q127-117 115-143 Q141-130 137-99 Q151-102 159-120 Q161-90 136-78 Q132-65 114-50 Q145-48 162-69 Q155-34 103-32 Q65-28 29-1Z', bone, ink, 5);
    path('M23-11 Q65-48 85-48 L119-59 L101-40 Q128-43 151-54 Q136-38 101-37 Q55-27 29-4Z',
      rage ? '#a3174a' : grad(46, -36, 119, -53, '#5c2d88', '#a74da7', '#cc83d6'));
    path('M80-56 Q129-73 126-118 Q142-73 80-56Z', '#ffdbcc');
    path('M118-140 Q138-121 129-98 Q135-123 118-140Z M62-82 Q62-60 79-56 Q64-55 62-82Z', '#fff4d9');
    line('M21-18 Q49-42 68-50 M83-64 Q102-68 112-83 M119-139 Q132-124 133-110 M137-93 Q151-96 157-111 M119-49 Q147-48 157-61', '#ffe8e2', 3.7);
    line('M42-19 Q70-37 90-39 M119-62 L126-71 M105-90 L99-103', rage ? '#ffc470' : '#7f3a91', 2.9);
    path('M83-57 Q93-51 97-38 L84-34 Q82-46 75-52Z',
      grad(75, -53, 94, -37, '#fff0a7', '#df9954', '#7a3946'), '#522036', 2.9);
    line('M78-52 Q86-46 87-36', glint, 3);
    jewel(126, -79, 10, '#9a1954', '#ff557f', '#ffe3bd', '#ffcc88');
    star(125, -85, 6, '#fff7d6');
    star(148, -49, 5.5, '#fff7eb');
  }

  function stagHead(rage = false) {
    pair(() => {
      path('M24 7 Q45-12 88-13 Q81 11 62 18 Q47 23 31 21Z',
        grad(55, -11, 48, 22, '#dda4fc', '#8351ba', '#49285f'), ink, 4.3);
      path('M34 12 Q56-5 80-8 Q61 13 49 13 L54 7Z', '#461943');
      path('M53 6 L73-5 61 5Z', '#f064a2');
      line('M36 2 Q61-9 84-10', '#ffceea', 3);
    });
    path('M-26-14 L-34-43 L-12-34 L5-54 L18-34 L39-41 L37-18 Q55-3 44 26 L33 36 L28 54 L8 61 L-6 51 L-9 41 L-30 35 Q-47 19-45-2Z',
      grad(-12, -47, 24, 63, '#a67fe6', '#633f99', '#391e64', '#17132e'), ink, 5);
    path('M-31-41 L-21-24-12-27-8-12-26-19Z M5-49 L10-31-2-24Z M34-37 L27-18 13-17 20-29Z', '#e0b1ef');
    // Pale, fractured skull, split along the forehead jewel.
    path('M-31-18 L-12-17 L2-28 L25-24 L34-13 L43 0 L36 14 L37 27 L29 35 L26 52 L15 59 L4 57 L-4 50 L-8 34 L-25 31 L-30 18 L-38 7Z',
      grad(-9, -22, 6, 57, '#fffada', '#f6dace', '#d0add0', '#9769a5', '#b07fa7'), '#301943', 3.4);
    path('M-33-12 L-14-10-23 1-33 4Z M20-17 L33-10 40 0 32-2Z M-21 21 L-6 25 0 39-6 32-19 29Z M26 26 L35 22 29 33Z', '#ae80ac');
    path('M8 10 L13 6 L23 33 L16 45 L9 45 L2 34Z', '#f7cac2');
    path('M14 15 L23 35 L17 42 L12 32Z', '#cc99b4');
    line('M-33 0 L-28-13-14-14 M22-18 L33-11 38-2 M8 21 L6 33 11 40', '#fff7dd', 3.8);
    // Mask-shaped eye sockets have a luminous center and a hot outer rim.
    path('M-33 1 L-21 4 L3 16 L-2 26 L-16 25 L-27 17Z M18 17 L40 0 L35 19 L25 26 L20 25Z',
      grad(0, 3, 0, 26, '#21122c', '#411342', '#521641'), '#36152f', 2.2);
    light(-13, 14, 24, '#c91392');
    light(28, 13, 19, '#cb1190');
    path('M-28 7 L1 18 Q-21 27-28 7Z M19 18 L38 5 Q33 27 19 18Z', '#ff297d');
    line('M-21 13 L-3 18 M23 18 L33 11', '#fff4bf', 4.4);
    star(-17, 15, 6, '#fff4dd');
    star(29, 14, 4.6, '#fff4dd');
    path('M3 46 L11 43 L25 45 L21 53 L14 55 L5 52Z', '#3b1e3a', ink, 1.5);
    line('M7 47 L11 48 M17 47 L21 47', '#e29ec3', 2);
    // Floating crown set into the forehead.
    path('M-27-18 L-11-13 6-34 24-12 40-19 29-5 16 0 7 15-5 1-15-1Z',
      grad(-10, -20, 17, 7, '#fff6ca', '#d29453', '#843a5b'), '#5b2a48', 2.9);
    path('M-21-15 L-10-7 6-28 21-7 29-10 20-3 6 9-7-2Z', '#4b2452');
    line('M-19-12 L-11-8 5-30 M26-10 L34-15', '#ffdf9a', 2.8);
    jewel(6, -11, 17, '#78207f', '#fc47ac', '#ffcbde', '#ffc975');
    light(6, -11, 25, '#ea219f');
    star(6, -13, 11, '#fff8c4');
    if (rage) {
      // Molten fissures radiate from the crown into the mask.
      line('M-31-37 L-18-14-7-16 3-8 M35-35 L29-15 18-17 9-10 M6 1 L4 11 11 17', '#781339', 5);
      line('M-31-37 L-18-14-7-16 3-8 M35-35 L29-15 18-17 9-10 M6 1 L4 11 11 17', '#ff3655', 2.5);
      light(6, -10, 30, '#ff3e25');
      star(6, -12, 17, '#fffcc4');
      light(-13, 15, 23, '#ff1745');
      light(27, 15, 22, '#ff1745');
      line('M-35 5 L-15 15-3 18 M22 18 L31 14 44 2', '#ffcc62', 4.3);
      star(-15, 15, 7.3, '#fff7b0');
      star(29, 15, 7.3, '#fff7b0');
    }
  }

  function stagBody(rage = false) {
    path('M-91-37 Q-94-62-73-77 Q-58-91-24-91 Q-20-111 1-119 L16-146 L30-132 L43-139 L53-112 Q62-92 66-67 Q75-39 60-13 L37 6 L13 2 L-7-5 Q-48 3-62-10 Q-83-14-91-37Z',
      grad(-48, -103, 4, -1, '#9d76d3', '#614184', '#342752', '#161332'), ink, 6);
    path('M-89-38 Q-72-68-50-62 L-58-51 Q-82-40-63-21 Q-83-22-89-38Z', '#794986');
    path('M-78-69 Q-70-83-44-86 L-31-80 L-52-77 L-65-71Z', '#cea2ec');
    line('M-89-40 Q-90-62-72-74 M-63-81 Q-52-86-34-87', '#f4bdef', 3.3);
    line('M-62-65 L-48-70-42-64 M-73-55 L-60-60 M-76-44 L-71-46', '#c077cd', 3.5);
    // The ruff is a set of layered moonlit feathers.
    const mane = rage
      ? grad(-16, -103, 23, 3, '#ffa28c', '#d73467', '#8f1e58', '#3f113e')
      : grad(-16, -103, 23, 3, '#b679df', '#6947a2', '#433071', '#241437');
    path('M-12-115 Q-40-105-36-85 Q-37-78-51-70 L-39-68 Q-40-52-56-49 Q-54-43-43-42 L-48-26 L-29-32 Q-25-16-7-11 L5-20 L23 9 L43-11 L56-6 L63-23 L76-25 Q69-35 70-45 L81-46 Q64-53 70-75 Q59-82 62-100 L38-113Z',
      mane, ink, 5);
    path('M-18-102 Q-35-91-32-81 L-41-73 L-28-73 Q-31-64-45-52 L-30-55 L-39-39 Q-3-51-4-86Z',
      rage ? grad(-15, -102, -33, -37, '#ffcf9f', '#fd6474', '#ea3761') : grad(-15, -102, -33, -37, '#e59bef', '#9565bd', '#8641a4'));
    path('M54-94 L61-74 L58-69 Q60-53 72-50 L56-49 L62-34 L45-39 L40-66Z', rage ? '#ff2c54' : '#8952b4');
    path('M-20-74 Q-28-46-38-36 L-22-41-24-34 L-15-27-4-25-5-34 20-11-8-65Z', rage ? '#b61b44' : '#5b3a81');
    path('M-6-48 L8-43 24-19 39-39 54-49 52-33 34-19 25 0 16-14-3-22Z',
      grad(-2, -48, 24, -6, '#fcb0cf', '#a557ad', '#c778c8'));
    line('M-35-90 L-29-100 M-28-72 L-44-71 M-48-51 L-34-53 M-32-39 L-22-47 M68-51 L62-57', '#ffc3e7', 3);
    path('M-24-55 Q-18-43 9-37 L24-24 L41-36 Q59-40 65-56 L61-34 Q51-26 39-25 L25-10 L8-24 Q-13-27-21-38Z',
      grad(-18, -47, 45, -25, '#ffd79c', '#97517a', '#ffe496', '#9b536b'), ink, 3.8);
    line('M-20-49 Q-9-36 4-37 M43-33 L53-37 61-46 M12-24 L24-14 34-23', '#ffe0a0', 3.1);
    jewel(24, -25, 13, '#62216f', '#fd4a98', '#ffecdf', '#ffc46b');
    if (rage) {
      light(24, -25, 36, '#fa1747');
      star(24, -25, 12, '#fff29d');
      line('M-84-39 L-70-51-75-59-53-69 M-70-52 L-57-56-60-37-47-27', '#fd2b5f', 5.2);
      line('M-80-44 L-70-51-73-59 M-69-52 L-57-56-60-42', '#ffb763', 2.1);
    }
  }

  function stagLeg(rear) {
    const hide = grad(-10, 4, 8, 84, '#775193', '#462d69', '#2c1f51', '#170f2c');
    if (rear) {
      path('M-21-12 Q-33 5-13 29 L-19 46 L-10 54 L-9 73 L-14 84 L9 85 L2 73 L7 46 L1 37 L14 17 L17-3Z',
        hide, ink, 4.5);
      path('M-20-5 Q-22 13-7 24 L-14 45 L-3 38 L1 28 L-6 6Z', '#9d64b0');
      line('M-19 1 Q-22 10-13 18 M-12 42 L-6 33', '#d795d9', 2.9);
    } else {
      path('M-16-15 Q-24 2-9 30 L-13 39 L-7 51 L-6 70 L-13 81 L9 85 L6 73 L8 52 L15 43 L12 33 L21-3Z',
        hide, ink, 4.5);
      path('M-15 2 L0 23 L-7 37 L-1 45 L-5 53 L-11 39 L-6 29Z', '#af6abe');
      line('M-13 12 L-7 22 M-10 37 L-4 30 M10 25 L15 6', '#eba4c7', 2.9);
    }
    path('M-12 74 L7 72 L11 80 L19 87 L4 88 L-15 86Z', grad(-3, 73, 6, 89, '#875580', '#231631', '#160f26'), ink, 3.2);
    line('M-7 75 L6 74 M9 81 L14 85', '#dd80c0', 2.7);
    path('M-11 55 L-2 60 L9 55 L6 67 L-1 71 L-10 66Z', grad(-6, 56, 6, 68, '#ffdda7', '#d29159', '#853c5f'), ink, 2.7);
    line('M-8 59 L-2 63 6 59', '#ffebc0', 2.4);
  }

  function stagArt() {
    return {
      tail: part(-86, -68, 94, 97, () => {
        path('M-1-10 Q-17-44-41-38 L-37-27 Q-64-30-68-54 Q-78-35-65-16 L-79-20 Q-76 4-43 9 L-52 21 Q-15 20 1 8Z',
          grad(-56, -44, -39, 20, '#ffe2fa', '#d361c3', '#8141a3', '#41295f'), ink, 4.3);
        path('M-63-32 Q-51-17-34-21 Q-19-22-9-11 L-27-13 Q-38-7-54-13Z', '#ff9dda');
        line('M-75-14 L-62-4-44 0 M-65-45 L-60-37 M-35-34 L-22-30', '#ffd8da', 3);
        star(-28, -8, 7, '#ffe7cb');
      }),
      rear: part(-32, -21, 58, 116, () => stagLeg(true)),
      fore: part(-25, -21, 53, 116, () => stagLeg(false)),
      body: part(-98, -155, 187, 175, stagBody),
      antlers: part(-170, -151, 340, 158, () => pair(() => antler(false))),
      redAntlers: part(-191, -155, 382, 162, () => pair(() => antler(true))),
      redHead: part(-96, -61, 192, 132, () => stagHead(true)),
      redBody: part(-98, -155, 187, 175, () => stagBody(true)),
      pendant: part(-13, -4, 26, 51, () => {
        line('M0 0 L0 29', '#4b2150', 5);
        line('M0 0 L0 29', '#fac477', 2);
        oval(0, 12, 3, 3, '#ffe199');
        jewel(0, 32, 11, '#9c1c68', '#e945ba', '#fff1bf', '#ffbf71');
      }),
      head: part(-96, -61, 192, 132, stagHead),
      moon: part(-49, -53, 98, 106, () => {
        light(0, 0, 48, '#9826ec');
        oval(0, 0, 25, 25, '#3e1856', '#dc7fca', 2.9);
        path('M-19-17 Q-19 2 1 5 Q21 4 22-15 Q32 5 16 18 Q-4 31-20 13 Q-29-3-19-17Z',
          grad(-16, -15, 11, 20, '#ffeba8', '#ffac7a', '#ff5f91', '#ffcf8d'), '#fff2cc', 2.6);
        star(0, -10, 12, '#ffd2bb');
        line('M0 30 L0 39 M-30 0 L-38 0 M30 0 L38 0 M0-30 L0-38', '#ffce75', 2.7);
        pair(() => {
          line('M22-22 L27-27 M22 22 L27 27', '#ffc8ae', 2.2);
        });
      }),
      eclipse: part(-70, -70, 140, 140, () => {
        light(0, 0, 68, '#ff174f');
        for (let i = 0; i < 12; i++) {
          pen.rotate(Math.PI / 6);
          path(i % 2 ? 'M-6-26 L0-50 5-27Z' : 'M-5-26 L0-42 5-27Z', '#ff324c', '#ffac72', 2);
        }
        oval(0, 0, 33, 33, '#ce1345', '#ffcf82', 2);
        oval(0, 0, 28, 28, glow(0, -6, 36, '#120d27', '#270e34', '#921a49'), '#ffeab4', 3.3);
        path('M-22 0 Q0-24 22 0 Q0 20-22 0Z', '#f83453');
        oval(0, -1, 8.5, 9.8, '#2a123a', '#ffb270', 2);
        star(0, -1, 13, '#fff1a2', 0.47);
      }),
      aura: part(-65, -65, 130, 130, () => light(0, 0, 64, '#eb1e99'), 1)
    };
  }

  function drawStag(c, art, actor, time, seed, move, cast, hit) {
    const rage = actor.enraged;
    const run = time * (rage ? 9.4 : 7.8) + seed;
    const step = sin(run) * move;
    const breath = sin(time * 2.64 + seed);
    const bob = breath * 3.1 - Math.abs(step) * 9 + cast * 4;
    pose(c, art.tail, -77, -53 + bob, 0.15 * sin(time * 4.26 + seed) + 0.22 * cast, 1, 1, hit);
    const lift = cos(run) * move;
    c.save();
    c.globalAlpha *= 0.8;
    pose(c, art.rear, -42, -37 - Math.max(0, lift * 17), -step * 0.29 - 0.07, 0.90, 1, hit);
    pose(c, art.fore, 50, -35 - Math.max(0, -lift * 17), step * 0.31 - 0.11, 0.95, 1, hit);
    c.restore();
    pose(c, art.rear, -66, -26 - Math.max(0, -lift * 19), step * 0.32 + 0.1, 1, 1, hit);
    pose(c, art.fore, 4, -24 - Math.max(0, lift * 19) - cast * 14, -step * 0.31 + 0.02 - cast * 0.37, 1, 1, hit);
    c.save();
    c.translate(0, bob);
    pose(c, rage ? art.redBody : art.body, 0, 0, step * 0.025, 1, 1 - hit * 0.035, hit);
    c.translate(24 - hit * 4 + cast * 6, -101 + 3.1 * breath + 13 * cast);
    c.rotate(step * 0.047 + 0.03 * cos(time * 1.8 + seed) + cast * 0.10);
    const pulse = 1 + 0.05 * sin(time * 3.4) + 0.21 * cast;
    pose(c, rage ? art.eclipse : art.moon, 0, (rage ? -103 : -88) + 3.1 * cos(time * 3 + seed), 0, pulse, pulse);
    blit(c, rage ? art.redAntlers : art.antlers, 0, 0, hit);
    const sway = 0.14 * sin(time * 4.3 + seed) + 0.17 * move;
    pose(c, art.pendant, -91, -36, sway, 1, 1, hit);
    pose(c, art.pendant, 91, -36, sway, 1, 1, hit);
    blit(c, rage ? art.redHead : art.head, 0, 0, hit);
    if (cast > 0.01) {
      c.save();
      c.globalAlpha *= cast;
      pose(c, art.aura, 6, -11, 0, pulse, pulse);
      pose(c, cache.shared.spark, 6, -11, time * 2, cast * 5, cast * 5);
      c.restore();
    }
    for (let i = 0; i < 7; i++) {
      const f = (time * 0.65 + i / 7) % 1;
      const s = 0.73 * sin(f * Math.PI);
      pose(c, cache.shared.spark, (i % 2 ? -1 : 1) * (48 + i * 13), -27 - f * 98, f * 1.1, s, s);
    }
    c.restore();
  }

  const rigs = {
    fire:   [16, 1.20, 1.12, -128, () => mageArt(fire), drawMage],
    storm:  [16, 1.20, 1.12, -128, () => mageArt(storm), drawMage],
    light:  [16, 1.28, 1.16, -128, sunlightArt, drawSunlight],
    wind:   [16, 1.28, 1.16, -128, breezeArt, drawBreeze],
    imp:    [12, 0.92, 0.87, -72, impArt, drawImp],
    bat:    [12, 0.74, 0.57, -73, batArt, drawBat],
    wisp:   [10, 0.60, 0.54, -65, wispArt, drawWisp],
    archer: [15, 1.05, 0.94, -90, archerArt, drawArcher],
    brute:  [22, 1.88, 1.50, -108, bruteArt, drawBrute],
    boss:   [48, 3.92, 2.35, -260, stagArt, drawStag]
  };

  function warm(kind) {
    if (!cache.shared) cache.shared = sharedArt();
    if (!kind) {
      Object.keys(rigs).forEach(warm);
    } else if (!cache[kind] && Object.hasOwn(rigs, kind)) {
      cache[kind] = rigs[kind][4]();
      halfSize(cache[kind]);
    }
  }

  function draw(c, actor, time = 0) {
    const kind = actor.kind;
    if (!Object.hasOwn(rigs, kind)) return;
    const rig = rigs[kind];
    if (!cache[kind]) warm(kind);
    const seed = (actor.seed || 0) % 300;
    const move = actor.move || 0;
    const cast = actor.cast || 0;
    const hit = actor.hit || 0;
    const r = actor.r || rig[0];
    const scale = r / (2 * rig[0]);
    c.save();
    c.translate(actor.x, actor.y);
    c.scale(actor.face < 0 ? -scale : scale, scale);
    const matrix = c.getTransform();
    const pixelScale = Math.hypot(matrix.a, matrix.b);
    let art = cache[kind];
    if (pixelScale < 0.64) art = halfSize(art);
    if (pixelScale < 0.32) art = halfSize(art);
    const shade = cache.shared.shadow;
    const w = shade.w * rig[1], h = shade.h * rig[2];
    c.drawImage(shade.bitmap, -w / 2, rig[0] * 1.3 - h / 2, w, h);
    rig[5](c, art, actor, time, seed, move, cast, hit);
    if (actor.elite) {
      blit(c, cache.shared.elite, 0, rig[3] + 1.7 * sin(time * 4 + seed));
    }
    c.restore();
  }

  // Optional inspect view. Its larger texture uses exactly the material
  // contours drawn on each hero. x,y are the center of the requested box.
  const samples = Object.create(null);
  const equipment = {
    fire: [45, (w) => {pen.translate(0,3);crystal(fire,w);}],
    storm: [45, (w) => {pen.translate(0,2);crystal(storm,w);}],
    light: [66, sunGuard],
    wind: [52, jadeGuard],
  };
  function gear(c, kind, wear, x, y, size) {
    if (!Object.hasOwn(equipment, kind) || !(size > 0)) return false;
    const w = worn(wear), key = kind + w;
    const [width, render] = equipment[kind];
    const sample = samples[key] ||= part(-width/2,-width/2,width,width,() => render(w),3);
    c.drawImage(sample.bitmap,x-size/2,y-size/2,size,size);
    return true;
  }

  window.Actors = Object.freeze({draw, warm, gear});
})();

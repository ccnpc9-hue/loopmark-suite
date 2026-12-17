// Capture the actual single-file game with scripted inputs, sampling at a stable frame rate.
const { open, url } = require('../tests/browser.cjs');
const fs = require('node:fs'),
  path = require('node:path');
const dir = path.resolve(process.argv[2] || 'tests/capture');
const fps = 30,
  step = 1000 / fps;
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const { browser, page, errors } = await open(1280, 720, true);
  const six = process.argv.includes('--six');
  const showcase = process.argv.includes('--showcase') || six;
  try {
    await page.addInitScript(() => {
      let now = 0,
        cb;
      performance.now = () => now;
      window.requestAnimationFrame = (f) => {
        cb = f;
        return 1;
      };
      const starts = new WeakMap();
      window.advance = (ms = 1000 / 30) => {
        now += ms;
        cb(now);
        for (const a of document.getAnimations()) {
          if (!starts.has(a)) {
            a.pause();
            starts.set(a, now);
          }
          a.currentTime = now - starts.get(a);
        }
      };
      window.key = (code, down = true) =>
        document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
      window.tap = (k) => {
        key(k);
        key(k, false);
      };
      localStorage.setItem('starfall.twins.v1', JSON.stringify({ bloom: 'on', shake: true, numbers: true }));
    });
    await page.goto(url('星烬双生.html'));
    await page.evaluate(() => {
      const Base = Shrine.Run;
      Shrine.Run = class extends Base {
        constructor(hero, mode, seed, seal) {
          super(hero, mode, 103, seal);
          window.g = this;
        }
      };
      window.skip = false;
      window.tickNo = 0;
      window.logs = [];
      const emit = (action, ...args) => {
        if (!skip) logs.push([tickNo, action, ...args]);
      };
      window.Score = {
        play: (...args) => emit('play', ...args),
        scene: (v) => emit('scene', v),
        unlock() {},
        volume() {},
      };
      const render = Effects.prototype.render;
      Effects.prototype.render = function (...args) {
        if (!skip) render.apply(this, args);
      };
      window.drive = (() => {
        let nextE = 1.06,
          nextQ = 2.35,
          nextDash = 3.42;
        const pressed = new Set();
        return () => {
          if (!g || g.state !== 'play') return;
          const p = g.p,
            t = g.time;
          const target = g.shrine || { x: 960 + 305 * Math.cos(t * 0.66), y: 545 + 205 * Math.sin(t * 0.66) };
          const x = target.x - p.x,
            y = target.y - p.y;
          const input =
            t >= 3.4 && t < 3.68
              ? { KeyW: false, KeyS: false, KeyD: true, KeyA: false }
              : { KeyW: y < -13, KeyS: y > 13, KeyD: x > 13, KeyA: x < -13 };
          for (const [k, v] of Object.entries(input)) {
            if (v && !pressed.has(k)) {
              key(k);
              pressed.add(k);
            }
            if (!v && pressed.has(k)) {
              key(k, false);
              pressed.delete(k);
            }
          }
          if (t >= nextE) {
            tap('KeyE');
            nextE = t + 0.49;
          }
          if (t >= nextQ) {
            tap('KeyQ');
            nextQ = t + 2.04;
          }
          if (t >= nextDash && !g.shrine) {
            tap('Space');
            nextDash = t + 13.5;
          }
          if (p.energy >= 100) tap('KeyR');
        };
      })();
      window.take = () => {
        const order = [
          'crown',
          'orbit',
          'multi',
          'fire',
          'storm',
          'haste',
          'thorn',
          'switch',
          'sun',
          'crit',
          'field',
          'meteor',
          'frost',
          'heal',
          'magnet',
        ];
        const i = g.options.indexOf(order.find((k) => g.options.includes(k)));
        tap('Digit' + (Math.max(0, i) + 1));
      };
      window.seek = (target) => {
        skip = true;
        for (let i = 0; i < 5000 && g.state !== 'win' && g.state !== 'loss' && g.time < target; i++) {
          if (g.state === 'choice') {
            advance(330);
            take();
          }
          drive();
          advance(66.667);
        }
        skip = false;
        Score.scene(g.phase === 3 ? 'boss' : 'battle');
        if (g.phase === 3) Score.play('roar');
        return { time: g.time, hp: g.p.hp, state: g.state, lv: g.p.lv };
      };
      window.playParty = (i) => {
        tickNo = i;
        const action = (name, key) =>
          document.querySelector('[data-do="' + name + '"]' + (key ? '[data-id="' + key + '"]' : '')).click();
        const scenes = [
          ['wind', 106],
          ['specter', 290],
          ['summoner', 486],
          ['fire', 679],
          ['storm', 826],
          ['light', 971],
        ];
        if (i === 0) Score.scene('menu');
        if (i === 46) tap('Enter');
        if (i === 74) action('hero', 'specter');
        if (i === 91) action('hero', 'wind');
        for (const [k, start] of scenes) {
          const n = i - start;
          if (n === 0) {
            if (i !== 106) {
              action('select');
              action('hero', k);
            }
            action('practice');
          }
          if (n <= 0 || n >= 190 || !window.g || g.p.kind !== k) continue;
          if (k === 'wind') {
            if (n === 19 || n === 34 || n === 52) tap('KeyE');
            if (n === 27) tap('KeyZ');
            if (n === 75 || (n === 93 && g.p.energy === 100)) tap('KeyR');
            if (n === 165) tap('KeyE');
          } else if (k === 'specter') {
            if (n === 21 || n === 75) tap('KeyE');
            if (n === 88) tap('KeyR');
            if (n === 178) tap('KeyE');
          } else if (k === 'summoner') {
            if (n === 14 || n === 55) tap('KeyE');
            if (n === 79) tap('KeyR');
            if (n === 136) key('KeyD');
            if (n === 159) key('KeyD', false);
          } else {
            if (n === 16) tap('KeyE');
            if (n === 38) tap('KeyR');
            if (n === 98 && k === 'fire') action('try', 'dragon');
            if (n === 102 && k === 'storm') action('try', 'thunder');
          }
        }
        if (i === 1132) action('equipment');
        if (i === 1160) action('previewWear', '1');
        if (i === 1183) action('previewWear', '2');
        advance();
        return window.g
          ? [
              g.time,
              g.p.kind,
              g.party.finishes,
              g.p.energy,
              g.p.wear,
              !document.querySelector('#ultimate').hidden,
            ]
          : [];
      };
      window.playLight = (frame) => {
        tickNo = frame;
        if (frame === 0) Score.scene('menu');
        if (frame === 47) tap('Enter');
        if (frame === 100) document.querySelector('[data-do=practice]').click();
        if (window.g) {
          const direct = (x, y) => {
            const surface = document.querySelector('#world');
            surface.dispatchEvent(
              new PointerEvent('pointerdown', {
                bubbles: true,
                button: 0,
                clientX: x,
                clientY: y,
                pointerType: 'mouse',
              }),
            );
          };
          const releases = [125, 223, 301, 361, 475, 539, 742, 816];
          if (releases.includes(frame))
            document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
          const aims = {
            119: [971, 354],
            217: [1025, 302],
            295: [438, 441],
            355: [999, 375],
            469: [557, 342],
            533: [379, 367],
            735: [855, 315],
            810: [286, 308],
          };
          if (aims[frame]) direct(...aims[frame]);
          const click = {
            120: 'dragon',
            296: 'blizzard',
            356: 'prism',
            417: 'lotus',
            470: 'scythe',
            534: 'abyss',
            577: 'thunder',
            639: 'serpent',
          };
          if (click[frame]) document.querySelector('[data-do=try][data-id=' + click[frame] + ']').click();
          if ([155, 171, 190, 688, 704, 737, 758].includes(frame)) tap('KeyE');
          if ([218, 811].includes(frame)) tap('KeyR');
          if (frame === 729 || frame === 750) tap('KeyQ');
          if (frame === 790) tap('Digit3');
          if (frame === 754) tap('KeyX');
          if ([125, 259, 370, 476, 636, 711, 789].includes(frame)) {
            const x = g.p.x - 960,
              y = g.p.y - 518;
            key(x > 36 ? 'KeyA' : 'KeyD');
            if (Math.abs(y) > 70) key(y > 0 ? 'KeyW' : 'KeyS');
          }
          if ([146, 285, 389, 506, 667, 721, 807].includes(frame))
            for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) key(k, false);
        }
        advance();
        return window.g
          ? [g.time, g.p.kind, g.magic.casts, g.magic.slashes, g.magic.forms.map((f) => f.id)]
          : [];
      };
      window.step = (frame) => {
        tickNo = frame;
        if (frame === 0) Score.scene('menu');
        if (frame === 55) tap('Enter');
        if (frame === 80) tap('ArrowRight');
        if (frame === 115) tap('Enter');
        if (window.g) {
          if (g.state === 'choice') {
            if (!window.lastCard) window.lastCard = frame;
            if (frame - lastCard >= (window.showed ? 10 : 44)) {
              take();
              window.showed = true;
              lastCard = 0;
            }
          }
          drive();
        }
        advance();
        return window.g ? [g.time, g.state, g.p.hp, g.boss?.hp, g.crossings] : [];
      };
    });
    const cdp = await page.context().newCDPSession(page);
    let end = six ? 1224 : process.argv.includes('--opening') ? 355 : 900;
    const cutins = new Set();
    for (let i = 0; i < end; i++) {
      if (!showcase && (i === 355 || i === 515 || i === 655)) {
        const to = { 355: 40.01, 515: 85.01, 655: 135.42 }[i];
        console.log(
          'cut',
          i,
          await page.evaluate(
            ([to, i]) => {
              window.tickNo = i;
              window.lastCard = 0;
              return seek(to);
            },
            [to, i],
          ),
        );
      }
      const state = await page.evaluate(
        ([i, showcase, six]) => (six ? playParty(i) : showcase ? playLight(i) : step(i)),
        [i, showcase, six],
      );
      if (i % 60 === 0) console.log(i, state);
      if (six && state[5]) cutins.add(state[1]);
      if (state[1] === 'win' || state[1] === 'loss') end = Math.min(end, i + 46);
      if (errors.length) throw Error(errors[0]);
      const image = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 94,
        fromSurface: true,
        optimizeForSpeed: true,
      });
      fs.writeFileSync(
        path.join(dir, String(i).padStart(4, '0') + '.jpg'),
        Buffer.from(image.data, 'base64'),
      );
    }
    if (six) console.log('Cut-ins recorded', Array.from(cutins));
    const log = await page.evaluate(() => logs);
    const mix = await browser.newPage();
    await mix.evaluate(
      ({ duration }) => {
        const ctx = new OfflineAudioContext(2, Math.ceil(duration * 48000), 48000);
        let now = 0,
          schedule;
        window.AudioContext = function () {
          return new Proxy(ctx, {
            get(t, k) {
              if (k === 'currentTime') return now;
              if (k === 'state') return 'running';
              const v = t[k];
              return typeof v === 'function' ? v.bind(t) : v;
            },
          });
        };
        window.setInterval = (f) => {
          schedule = f;
          return 1;
        };
        window.setTimeout = () => 1;
        window.clearInterval = () => {};
        window.advance = (t) => {
          now = t;
          schedule?.();
        };
        window.finish = () => ctx.startRendering();
      },
      { duration: end / fps },
    );
    await mix.addScriptTag({ path: 'audio.js' });
    const audio = await mix.evaluate(
      async ({ log, fps, end }) => {
        Score.volume(0.63, 0.66);
        Score.unlock();
        let j = 0;
        for (let f = 0; f < end; f++) {
          advance(f / fps);
          while (j < log.length && log[j][0] <= f) {
            const [, action, ...args] = log[j++];
            Score[action](...args);
          }
        }
        const data = await finish(),
          l = data.getChannelData(0),
          r = data.getChannelData(1),
          stereo = new Int16Array(2 * l.length);
        for (let i = 0; i < l.length; i++) {
          stereo[i * 2] = l[i] * 32767;
          stereo[i * 2 + 1] = r[i] * 32767;
        }
        const bytes = new Uint8Array(stereo.buffer);
        let s = '';
        for (let i = 0; i < bytes.length; i += 16384)
          s += String.fromCharCode(...bytes.subarray(i, i + 16384));
        return btoa(s);
      },
      { log, fps, end },
    );
    fs.writeFileSync(path.join(dir, 'mix.pcm'), Buffer.from(audio, 'base64'));
    console.log(end, 'frames,', log.length, 'audio events');
  } finally {
    await browser.close();
  }
})();

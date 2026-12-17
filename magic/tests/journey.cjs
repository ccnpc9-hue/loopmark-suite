// Full journey on the offline build: no API inside the game is added for the test.
// Freeze the browser's animation clock and feed the same public keys a player would.
const { open, url } = require('./browser.cjs');
const assert = require('node:assert/strict');
(async () => {
  const { browser, page, snap, errors } = await open(1280, 720, true);
  try {
    await page.addInitScript(() => {
      let cb,
        now = 0;
      window.requestAnimationFrame = (f) => {
        cb = f;
        return 1;
      };
      window.advance = (ms) => {
        now += ms;
        cb(now);
      };
      performance.now = () => now;
      window.key = (code, down = true) =>
        document.body.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
      window.tap = (k) => {
        key(k);
        key(k, false);
      };
    });
    await page.goto(url(process.argv[2] || '星烬双生.html'));
    await page.evaluate(() => {
      const Base = Shrine.Run;
      Shrine.Run = class extends Base {
        constructor(hero, mode) {
          super(hero, mode, 103);
          window.current = this;
        }
      };
      window.keyset = new Set();
      window.nextE = 1.2;
      window.nextQ = 2.55;
      window.shown = new Set();
      window.loop = (stop, still = false) => {
        for (let n = 0; n < 90; n++) {
          const g = current,
            p = g.p;
          if (g.state === 'choice') {
            if (!shown.has(g.relic ? 'relic' : 'choice')) {
              shown.add(g.relic ? 'relic' : 'choice');
              return g.relic ? 'relic' : 'choice';
            }
            advance(350);
            if (g.rerolls === 2 && !g.relic) {
              document.querySelector('[data-do=reroll]').click();
              advance(350);
            }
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
            if (g.state === 'choice') throw Error('Could not select upgrade');
          } else if (g.state !== 'play') {
            for (let j = 0; j < 18; j++) advance(70);
            return g.state;
          }
          if (g.time >= stop) return 'time';
          if (!still) {
            const target = g.shrine || {
              x: 960 + 305 * Math.cos(g.time * 0.66),
              y: 545 + 205 * Math.sin(g.time * 0.66),
            };
            const x = target.x - p.x,
              y = target.y - p.y;
            const inputs = { KeyW: y < -12, KeyS: y > 12, KeyD: x > 12, KeyA: x < -12 };
            for (const [k, v] of Object.entries(inputs)) {
              if (v && !keyset.has(k)) {
                key(k, true);
                keyset.add(k);
              }
              if (!v && keyset.has(k)) {
                key(k, false);
                keyset.delete(k);
              }
            }
            if (g.time >= nextE) {
              tap('KeyE');
              nextE = g.time + 0.55;
            }
            if (g.time >= nextQ) {
              tap('KeyQ');
              nextQ = g.time + 2;
            }
            if (p.cd.seal === 0) tap('KeyX');
            if (p.energy >= 100) tap('KeyR');
          }
          advance(67);
        }
        return 'continue';
      };
    });
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.timer', { state: 'attached' });
    const state = () =>
      page.evaluate(() => ({
        t: current.time,
        hp: current.p.hp,
        k: current.kills,
        l: current.p.lv,
        combos: current.combos,
        spells: current.talents,
        b: current.boss?.hp,
        mode: current.state,
      }));
    async function until(t, still = false) {
      for (let i = 0; i < 75; i++) {
        const status = await page.evaluate(([t, s]) => loop(t, s), [t, still]);
        if (status === 'continue') continue;
        if (status === 'choice' || status === 'relic') {
          await page.waitForTimeout(580);
          await snap(status);
          continue;
        }
        return status;
      }
      throw Error('timeout');
    }
    for (const [t, name] of [
      [2.2, 'early'],
      [10.5, 'runes'],
      [29.5, 'altar'],
      [54.3, 'second'],
      [96.3, 'horde'],
      [137.5, 'stag'],
      [142, 'rage'],
      [260, 'win'],
    ]) {
      const result = await until(t);
      console.log(name, result, await state());
      if (result === 'time') {
        await snap(name);
        continue;
      }
      assert.equal(result, 'win');
      await page.waitForTimeout(450);
      await snap('win');
      assert.equal(await page.locator('.result.won').count(), 1);
      break;
    }
    await page.locator('[data-do=again]').evaluate((b) => b.click());
    await page.waitForTimeout(80);
    assert.equal((await state()).t, 0);
    assert.equal(await until(190, true), 'loss');
    await page.waitForTimeout(450);
    await snap('loss');
    assert.equal(await page.locator('.result.lost').count(), 1);
    await page.locator('[data-do=menu]').evaluate((b) => b.click());
    assert.equal(await page.locator('#title').count(), 1);
    assert.deepEqual(errors, []);
    console.log('WIN + LOSS + restart + main menu OK');
  } finally {
    await browser.close();
  }
})();

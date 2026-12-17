const { open, url } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const { page, browser, errors, snap } = await open(1280, 720, true);
  try {
    await page.addInitScript(() => {
      let now = 0,
        run;
      window.requestAnimationFrame = (cb) => {
        run = cb;
        return 1;
      };
      performance.now = () => now;
      window.advance = (n) => {
        while (n-- > 0) {
          now += 1000 / 30;
          run(now);
        }
      };
      window.press = (code) => {
        for (const type of ['keydown', 'keyup'])
          document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
      };
      window.action = (id, key) =>
        document.querySelector('[data-do="' + id + '"]' + (key ? '[data-id="' + key + '"]' : '')).click();
    });
    await page.goto(url('星烬双生.html'));
    await page.evaluate(() => {
      const Base = Shrine.Run;
      Shrine.Run = class extends Base {
        constructor(hero, mode, seed, seal) {
          super(hero, mode, 117, seal);
          window.g = this;
        }
      };
      const render = Effects.prototype.render;
      Effects.prototype.render = function (...a) {
        if (!window.jump) render.apply(this, a);
      };
    });
    const step = async (n, key) =>
      page.evaluate(
        ([n, key]) => {
          if (key) press(key);
          window.jump = true;
          advance(n - 1);
          window.jump = false;
          advance(1);
        },
        [n, key],
      );
    const shot = async (n, d = 50) => {
      await page.waitForTimeout(d);
      await snap(n);
    };
    const click = async (a, k) => page.evaluate(([a, k]) => action(a, k), [a, k]);
    await shot('v3-title', 1350);
    await click('select');
    await shot('v3-select', 650);
    assert.equal(await page.locator('.hero').count(), 6);
    for (const [i, k] of ['wind', 'specter', 'summoner', 'fire', 'storm', 'light'].entries()) {
      await click('hero', k);
      await click('practice');
      await page.waitForFunction(
        (hero) => window.g?.p.kind === hero && !!document.querySelector('.partyStrip'),
        k,
        { polling: 60, timeout: 6000 },
      );
      await step(23);
      await shot(k + '-normal');
      await step(7, 'KeyE');
      if (k === 'wind') await step(6, 'KeyZ');
      await shot(k + '-skill');
      if (k === 'summoner') {
        await step(42);
        await step(12, 'KeyE');
        await step(35);
        await step(5, 'KeyE');
      }
      await step(10);
      assert.equal(await page.evaluate(() => g.p.kind), k);
      await step(1, 'KeyR');
      const seen = await page.evaluate(() => {
        for (let i = 0; i < 36 && document.querySelector('#ultimate').hidden; i++) advance(1);
        return !document.querySelector('#ultimate').hidden;
      });
      assert(seen, 'ult: ' + k);
      await step(14);
      await shot(k + '-cut');
      const time = await page.evaluate(() => g.time);
      await step(4);
      assert.equal(await page.evaluate(() => g.time), time);
      await step(22);
      await step(k === 'light' ? 22 : k === 'specter' ? 18 : 12);
      await shot(k + '-ultimate');
      await step(2, 'KeyB');
      assert.equal(await page.evaluate(() => g.p.wear), 1);
      await step(2, 'KeyB');
      assert.equal(await page.evaluate(() => g.p.wear), 2);
      await click('equipment');
      await shot(k + '-gear', 580);
      await click('previewWear', '1');
      assert.equal(await page.evaluate(() => g.p.wear), 1);
      await click('close');
      await click('select');
      console.log('ok', k);
    }
    await click('hero', 'summoner');
    await click('practice');
    await step(25);
    assert.equal(await page.evaluate(() => g.p.wear), 0);
    await step(1, 'KeyR');
    assert(await page.locator('#ultimate').isVisible());
    await page.keyboard.press('Space');
    assert(await page.locator('#ultimate').isHidden());
    await step(26);
    await click('switchTo', 'specter');
    await step(2);
    assert.equal(await page.evaluate(() => g.p.kind), 'specter');
    assert.equal(await page.evaluate(() => g.party.pets.length), 4);
    await click('select');
    await click('menu');
    await click('settings');
    await click('toggle', 'cutins');
    await click('close');
    await click('select');
    await click('hero', 'specter');
    await click('practice');
    await step(16);
    await step(1, 'KeyR');
    assert(await page.locator('#ultimate').isHidden());
    assert(await page.evaluate(() => g.p.shadeTime > 0));
    await click('pause');
    await click('guide');
    await click('tab', 'party');
    await shot('party-notes', 700);
    await click('close');
    await click('resume');
    await step(15);
    assert(await page.evaluate(() => g.p.shadeTime < 1.3));
    assert.deepEqual(errors, []);
    console.log('PASS 6 heroes / cut-ins / wear states');
  } finally {
    await browser.close();
  }
})();

const { open, url } = require('./browser.cjs');
const assert = require('node:assert/strict');
(async () => {
  const { browser, page, snap, errors } = await open(1280, 720, true);
  try {
    await page.addInitScript(() => {
      let now = 0,
        frame;
      window.requestAnimationFrame = (f) => {
        frame = f;
        return 1;
      };
      performance.now = () => now;
      window.advance = (n = 1) => {
        for (let i = 0; i < n; i++) {
          now += 1000 / 30;
          frame(now);
        }
      };
      localStorage.setItem('starfall.twins.v1', JSON.stringify({ bloom: 'on', muted: true }));
    });
    await page.goto(url('星烬双生.html'));
    await page.evaluate(() => {
      const Base = Shrine.Run;
      Shrine.Run = class extends Base {
        constructor(hero, mode, seed, seal) {
          super(hero, mode, 872, seal);
          window.g = this;
        }
      };
      window.use = (name, id) =>
        document.querySelector('[data-do=' + name + ']' + (id ? '[data-id=' + id + ']' : '')).click();
    });
    await page.waitForTimeout(1150);
    await snap('title-v2');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(950);
    await snap('party');
    const tick = (n) => page.evaluate((n) => advance(n), n);
    for (const [id, n] of Object.entries({
      dragon: 25,
      blizzard: 31,
      prism: 16,
      lotus: 36,
      scythe: 19,
      abyss: 51,
      thunder: 26,
      serpent: 31,
    })) {
      await page.evaluate((id) => {
        use('hero', 'light');
        use('pickSeal', id);
        use('start');
      }, id);
      await tick(19);
      await page.keyboard.press('x');
      await tick(n);
      await page.waitForTimeout(65);
      await snap('seal-' + id);
      const state = await page.evaluate(() => [
        g.p.kind,
        g.magic.selected,
        g.magic.casts,
        g.p.cd.seal,
        document.querySelector('#bloom').hidden,
      ]);
      assert.equal(state[0], 'light');
      assert.equal(state[1], id);
      assert.equal(state[2], 1);
      assert(state[3] > 0);
      assert(!state[4]);
      await page.evaluate(() => {
        use('pause');
        use('leave');
        use('menu');
        use('select');
      });
    }
    await page.evaluate(() => use('practice'));
    await tick(23);
    assert(await page.evaluate(() => g.practice));
    await page.evaluate(() => use('try', 'scythe'));
    await tick(5);
    assert.equal(await page.evaluate(() => g.magic.selected), 'scythe');
    await page.keyboard.press('e');
    await tick(4);
    await snap('dash-1');
    await tick(8);
    await page.keyboard.press('e');
    await tick(5);
    await snap('dash-2');
    await page.keyboard.press('r');
    await tick(38);
    await tick(24);
    await snap('lightfall');
    await tick(21);
    await snap('lightbeam');
    await tick(45);
    await page.keyboard.press('c');
    await tick(1);
    assert.equal(await page.evaluate(() => g.p.kind), 'storm');
    await tick(43);
    await page.keyboard.press('3');
    await tick(1);
    assert.equal(await page.evaluate(() => g.p.kind), 'light');
    await page.evaluate(() => use('select'));
    assert.equal(await page.locator('.portraits .hero').count(), 6);
    assert.deepEqual(errors, []);
    console.log('All spells / offline WebGL / hero switching OK');
  } finally {
    await browser.close();
  }
})();

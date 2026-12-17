const { open, url } = require('./browser.cjs');
const assert = require('node:assert/strict');
(async () => {
  const { browser, page, snap, errors } = await open(1280, 720, true);
  const click = async (a) =>
    page
      .locator('[data-do="' + a + '"]:visible')
      .first()
      .click({ timeout: 3500 });
  const key = (k) => page.keyboard.press(k),
    delay = (t) => page.waitForTimeout(t);
  const shot = async (n, t = 340) => {
    await delay(t);
    await snap(n);
  };
  try {
    await page.goto(url(process.argv[2] || '星烬双生.html'));
    await shot('title', 1340);
    await click('guide');
    await shot('guide');
    await page.locator('[data-id="magic"]').click();
    await shot('magic');
    await page.locator('[data-id="skills"]').click();
    await shot('skills');
    await key('Escape');
    await click('settings');
    await shot('settings');
    await click('close');
    await click('select');
    await shot('select', 570);
    await page.locator('[data-id="storm"]').click();
    await shot('stormSelect');
    await click('start');
    await shot('play', 740);
    await key('e');
    await shot('storm', 360);
    await key('q');
    await key('e');
    await shot('combo', 1010);
    await key('Escape');
    await shot('paused');
    if (await page.locator('[data-do="resume"]').count()) {
      await click('settings');
      await click('close');
      await click('resume');
    }
    await page.keyboard.down('d');
    await delay(890);
    await key('Space');
    await delay(470);
    await page.keyboard.up('d');
    await shot('moving');
    for (let i = 0; i < 16; i++) {
      if (await page.locator('[data-do="take"]').count()) {
        await shot('choice', 580);
        await click('reroll');
        await delay(450);
        await key('1');
        break;
      }
      await delay(470);
    }
    await shot('post', 850);
    await key('Escape');
    await delay(380);
    console.log((await page.locator('body').innerText()).slice(-800));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();

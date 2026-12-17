const { open, url } = require('./browser.cjs');
const assert = require('node:assert/strict');
(async () => {
  const { browser, page, errors } = await open(1440, 960);
  const requests = [];
  try {
    const file = url('星烬双生.html');
    page.on('request', (r) => {
      if (!r.url().startsWith('data:')) requests.push(r.url());
    });
    const click = (id) =>
      page
        .locator('[data-do=' + id + ']:visible')
        .first()
        .click({ timeout: 4000 });
    await page.goto(file);
    await click('mute');
    await click('settings');
    await page.locator('[data-set=music]').fill('22');
    await page.locator('[data-id=numbers]').click();
    await page.locator('[data-id=off]').click();
    await click('close');
    await page.reload();
    await click('settings');
    assert.equal(await page.locator('[data-set=music]').inputValue(), '22');
    assert.equal(await page.locator('[data-id=numbers]').getAttribute('aria-checked'), 'false');
    assert.equal(await page.locator('[data-id=off]').getAttribute('aria-pressed'), 'true');
    await click('close');
    await page.keyboard.press('f');
    await page.waitForTimeout(180);
    assert(await page.evaluate(() => !!document.fullscreenElement));
    await page.keyboard.press('f');
    await click('select');
    await page.locator('[data-id=hard]').click();
    await page.locator('[data-do=hero][data-id=fire]').click();
    await click('start');
    await page.waitForSelector('#hud .skill');
    await page.mouse.click(870, 415, { button: 'right' });
    await page.waitForFunction(() => document.querySelector('.cast .slot b').textContent !== '', null, {
      timeout: 4000,
    });
    assert.notEqual(await page.locator('.cast .slot b').textContent(), '');
    await page.keyboard.press('q');
    await page.waitForFunction(() => document.querySelector('.heroName').textContent.includes('维拉'), null, {
      timeout: 4000,
    });
    assert((await page.locator('.heroName').textContent()).includes('维拉'));
    await page.keyboard.press('p');
    await page.waitForTimeout(350);
    assert((await page.locator('.pause .note').textContent()).includes('蚀月'));
    await click('guide');
    await click('close');
    await click('leave');
    await click('menu');
    assert.equal(await page.locator('#title').count(), 1);
    assert(
      requests.every((r) => r === file),
      requests.join('\n'),
    );
    const phone = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 846, height: 390 },
    });
    phone.on('pageerror', (e) => errors.push(String(e)));
    await phone.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k === 'webgl2' ? null : get.call(this, k, ...args);
      };
    });
    await phone.goto(file);
    await phone.locator('[data-do=select]').tap();
    await phone.locator('[data-id=storm]').tap();
    await phone.locator('[data-do=start]').tap();
    await phone.waitForSelector('.heroName');
    await phone.locator('.skill.cast').tap();
    await phone.waitForTimeout(220);
    assert.notEqual(await phone.locator('.cast .slot b').textContent(), '');
    const session = await phone.context().newCDPSession(phone);
    const touch = (type, x) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 250, id: 1 }] : [] });
    await touch('touchStart', 220);
    await touch('touchMove', 285);
    await phone.waitForTimeout(230);
    assert(await phone.locator('#joystick').isVisible());
    await touch('touchEnd');
    await phone.waitForTimeout(120);
    assert(!(await phone.locator('#joystick').isVisible()));
    assert(await phone.locator('#bloom').isHidden());
    assert.deepEqual(errors, []);
    console.log(
      'PASS: settings, fullscreen, right click, Q, hard mode, pause + guide, quit, offline-only file, mobile tap/drag, WebGL fallback',
    );
  } finally {
    await browser.close();
  }
})();

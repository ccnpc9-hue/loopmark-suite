// Assemble unmodified browser screenshots into review sheets for art and UI checks.
const { open, url } = require('./browser.cjs');
const path = require('node:path');
const fs = require('node:fs');
const assets = path.resolve(__dirname, '..', 'assets');
const ids = ['fire', 'storm', 'light', 'wind', 'specter', 'summoner'];
(async () => {
  const { page, browser } = await open(1600, 1350);
  try {
    await page.goto(url('tests/preview.html'));
    for (const [suffix, file] of [
      ['cut', '六人奥义图鉴'],
      ['ultimate', '六人战斗实机'],
      ['gear', '装备战损图鉴'],
    ]) {
      await page.setContent(
        '<style>body{margin:0;background:#080e1f;display:grid;grid-template-columns:1fr 1fr}img{display:block;width:800px;height:450px}</style>' +
          ids.map((id) => '<img src="screens/' + id + '-' + suffix + '.jpg" alt="' + id + '">').join(''),
      );
      await page.evaluate(() => Promise.all(Array.from(document.images).map((i) => i.decode())));
      await page.screenshot({ path: path.join(assets, file + '.jpg'), quality: 95 });
    }
    for (const [screen, name] of [
      ['v3-select', '六人出战'],
      ['specter-cut', '冥月葬歌'],
    ]) {
      fs.copyFileSync(path.join(__dirname, 'screens', screen + '.jpg'), path.join(assets, name + '.jpg'));
    }
  } finally {
    await browser.close();
  }
})();

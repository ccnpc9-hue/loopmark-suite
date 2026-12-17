const { open, url } = require('./browser.cjs');
(async () => {
  const { page, browser, snap } = await open(1280, 1440);
  try {
    await page.goto(url('tests/preview.html'));
    await page.setContent(
      '<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;background:#030712">' +
        ['dragon', 'serpent', 'lotus', 'blizzard', 'abyss', 'thunder', 'prism', 'scythe']
          .map(
            (id) => '<img style="display:block;width:640px;height:360px" src="screens/seal-' + id + '.jpg">',
          )
          .join('') +
        '</body>',
    );
    await snap('gallery');
  } finally {
    await browser.close();
  }
})();

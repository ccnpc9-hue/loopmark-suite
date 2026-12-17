// Decode the six-hero release trailer from disk, including the two mage effects after the portraits.
const assert = require('node:assert/strict');
const { open, url } = require('./browser.cjs');
const filename = process.argv[2] || '星烬双生-六人奥义.mp4';
const samples = {
  wind: 201,
  specter: 397,
  summoner: 584,
  fire: 736,
  wings: 774,
  storm: 883,
  crown: 923,
  light: 1028,
  gear: 1205,
};
(async () => {
  const { browser, page, snap, errors } = await open(1280, 720);
  try {
    await page.goto(url('tests/preview.html'));
    await page.setContent(
      '<style>body{margin:0;background:black}video{display:block;width:100%}</style><video muted playsinline></video>',
    );
    await page.evaluate((src) => {
      document.querySelector('video').src = src;
    }, url(filename));
    const wait = async (time) =>
      page.waitForFunction(
        (t) => {
          const v = document.querySelector('video');
          return !!v.error || (!v.seeking && v.readyState >= 2 && v.currentTime >= t);
        },
        time,
        { timeout: 15000 },
      );
    await wait(0);
    const getStatus = () =>
      page.evaluate(() => {
        const v = document.querySelector('video');
        return {
          width: v.videoWidth,
          height: v.videoHeight,
          duration: v.duration,
          error: v.error?.message,
          audio: v.webkitAudioDecodedByteCount,
          video: v.webkitDecodedFrameCount,
        };
      });
    const meta = await getStatus();
    assert(!meta.error, meta.error);
    assert.equal(meta.width, 1280);
    assert.equal(meta.height, 720);
    assert(Math.abs(meta.duration - 40.8) < 0.1);
    await page.evaluate(() => document.querySelector('video').play());
    await wait(0.35);
    await page.evaluate(() => document.querySelector('video').pause());
    const playing = await getStatus();
    assert(playing.audio > 0 && playing.video > 0, JSON.stringify(playing));
    for (const [scene, frame] of Object.entries(samples)) {
      await page.evaluate((t) => {
        document.querySelector('video').currentTime = t;
      }, frame / 30);
      await wait(frame / 30 - 0.01);
      const status = await getStatus();
      assert(!status.error, status.error);
      await snap('trailer-' + scene);
    }
    assert.deepEqual(errors, []);
    console.log('PASS: offline trailer playback, audio, nine seeks', await getStatus());
  } finally {
    await browser.close();
  }
})();

const { open, url } = require('./browser.cjs');
const assert = require('node:assert/strict');
(async () => {
  const { browser, page, snap, errors } = await open(1280, 720, true);
  try {
    await page.goto(url('tests/preview.html'));
    await page.setContent(
      '<style>*{margin:0}canvas{position:absolute;inset:0}</style><canvas id="base"></canvas><canvas hidden id="gpu"></canvas><canvas id="nums" width="1280" height="720"></canvas>',
    );
    for (const script of [
      'actors',
      'arcana',
      'party',
      'combat',
      'bloom',
      'spectacle',
      'spirit-actors',
      'party-effects',
      'effects',
    ])
      await page.addScriptTag({ path: script + '.js' });
    console.log(
      await page.evaluate(
        async (src) => {
          window.bg = new Image();
          bg.src = src;
          await bg.decode();
          window.fx = new Effects(base, gpu, bg);
          window.g = new Shrine.Run('storm', 'normal', 87);
          window.settings = { bloom: 'off', numbers: true, shake: true, flash: true };
          window.sim = (frames, actions = {}) => {
            for (let i = 0; i < frames; i++) {
              if (g.state === 'choice') g.take(g.options[0]);
              g.tick(1 / 60, i ? {} : actions);
              for (const e of g.events) fx.handle(e, settings);
              g.events.length = 0;
              fx.update(1 / 60, g, settings);
            }
            fx.render(g, settings);
            fx.drawText(nums);
          };
          for (let i = 0; i < 35; i++)
            g.spawn(['imp', 'bat', 'brute', 'wisp', 'archer'][i % 5], false, {
              x: 550 + Math.random() * 825,
              y: 252 + Math.random() * 465,
            });
          sim(50);
          return { webgl: fx.gpu.ok, software: fx.gpu.software };
        },
        'data:image/png;base64,' + require('node:fs').readFileSync('assets/arena.png', 'base64'),
      ),
    );
    await snap('action');
    await page.evaluate(() => sim(24, { cast: true, target: { x: 1130, y: 474 } }));
    await snap('vortex');
    await page.evaluate(() => sim(44, { swap: true, cast: true }));
    await snap('sun');
    await page.evaluate(() => {
      settings.bloom = 'on';
      sim(1);
    });
    await snap('webgl');
    console.log(await page.evaluate(() => [fx.active, fx.gpu.gl?.getError(), g.combos]));
    console.log(
      await page.evaluate(() => {
        sim(27, { dash: true, x: 1, y: 0 });
        return { crossed: g.crossings, phoenix: g.shots.some((s) => s.bird) };
      }),
    );
    await snap('phoenix');
    await page.evaluate(() => sim(29));
    await snap('wings');
    // Low-cost rendering with flashes disabled. The charging enemy crosses the entire aura.
    for (const hero of ['fire', 'storm']) {
      const result = await page.evaluate((kind) => {
        fx.reset();
        fx.low = true;
        Object.assign(settings, { bloom: 'off', flash: false, shake: false });
        window.g = new Shrine.Run(kind, 'normal', 333);
        g.enemies = [];
        g.nextSpawn = 50;
        g.charge(100);
        sim(28, { ult: true });
        const e = g.spawn('brute', false, { x: g.p.x - 154, y: g.p.y - 44 });
        Object.assign(e, { appear: 0, prep: 0.47, angle: 0.23 });
        fx.render(g, settings);
        return { caster: g.p.duet.caster, webgl: fx.active, prep: e.prep };
      }, hero);
      assert.equal(result.caster, hero);
      assert(!result.webgl && result.prep > 0);
      await snap(hero + '-reduced');
      await page.evaluate(() => sim(95, { swap: true }));
      assert(await page.evaluate(() => g.p.ult > 0 && g.p.kind !== g.p.duet.caster));
    }
    console.log('PASS: fire and storm silhouettes, reduced effects, switching mid-duet');
    if (errors.length) throw Error(errors.join());
  } finally {
    await browser.close();
  }
})();

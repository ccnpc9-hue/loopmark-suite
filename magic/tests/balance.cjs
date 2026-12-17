const { Run } = require('../combat.js');
function trial(seed, mode, style, kind) {
  const g = new Run(kind, mode, seed, Object.keys(require('../combat.js').spells)[seed % 8]);
  let peak = 0,
    hits = 0,
    last = 0;
  for (let i = 0; i < 60 * 240; i++) {
    if (g.state === 'choice') {
      g.take(g.options[Math.floor(g.rand() * g.options.length)]);
      continue;
    }
    if (g.state !== 'play') break;
    let x = 0,
      y = 0;
    const p = g.p,
      t = g.time,
      a = t * 0.66;
    if (style !== 'idle') {
      const target =
        ['relic', 'light', 'wind', 'specter', 'summoner'].includes(style) && g.shrine
          ? g.shrine
          : { x: 960 + 305 * Math.cos(a), y: 545 + 205 * Math.sin(a) };
      x = target.x - p.x;
      y = target.y - p.y;
      if (Math.hypot(x, y) < 4) x = y = 0;
    }
    const smart = style !== 'walk' && style !== 'idle';
    const input = {
      x,
      y,
      cast: smart && i % 37 === 0,
      seal: smart && i % 43 === 0,
      swap: smart && ['cast', 'relic'].includes(style) && i % 120 === 0,
      wall: style === 'wind' && i % 72 === 0,
      ult: smart && i % 83 === 0,
    };
    g.tick(1 / 60, input);
    for (const ev of g.events) if (ev.type === 'hurt') hits++;
    peak = Math.max(peak, g.enemies.length);
    g.events.length = 0;
    if (!Number.isFinite(g.p.x + g.damage + g.p.hp)) throw Error('bad state');
    last = g.time;
  }
  return [g.state, Math.floor(last), g.kills, g.p.lv, g.combos, g.p.hp, hits, peak, g.boss?.hp || 0];
}
const rows = [];
for (const mode of ['normal', 'hard'])
  for (const style of ['idle', 'walk', 'cast', 'relic', 'light', 'wind', 'specter', 'summoner']) {
    const samples = Array.from({ length: 6 }, (_, i) =>
      trial(
        100 + i,
        mode,
        style,
        ['light', 'wind', 'specter', 'summoner'].includes(style) ? style : i % 2 ? 'fire' : 'storm',
      ),
    );
    const [time, kills, lv, combo, hp, hits, peak, bossHP] = samples[0]
      .slice(1)
      .map((_, i) => Math.round(samples.reduce((s, a) => s + a[i + 1], 0) / samples.length));
    rows.push({
      mode,
      style,
      wins: samples.filter((a) => a[0] === 'win').length,
      time,
      kills,
      lv,
      combo,
      hp,
      hits,
      peak,
      bossHP,
    });
  }
console.table(rows);

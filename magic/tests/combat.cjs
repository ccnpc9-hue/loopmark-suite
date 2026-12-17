const assert = require('node:assert/strict');
const { Run, upgrades, bounds } = require('../combat.js');
const tick = (g, n, input = {}) => {
  for (let i = 0; i < n; i++) g.tick(1 / 60, i ? {} : input);
};
function empty(kind = 'fire') {
  const g = new Run(kind, 'normal', 1001);
  g.enemies = [];
  g.events = [];
  g.nextElite = g.nextSpawn = g.nextShrine = 999;
  return g;
}
// Fuse in either order without incurring a shared spell cooldown.
for (const kind of ['storm', 'fire']) {
  const g = empty(kind);
  tick(g, 4, { cast: true });
  tick(g, 36, { swap: true, cast: true });
  assert.equal(g.combos, 1);
  assert.equal(g.areas[0].kind, 'sun');
  assert(g.p.cd.fire > 0 && g.p.cd.storm > 0);
  const count = g.areas.length;
  tick(g, 1, { cast: true });
  assert.equal(g.areas.length, count);
  tick(g, 8, { dash: true, x: 1, y: 0 });
  assert.equal(g.crossings, 1);
  assert(g.shots.some((s) => s.bird));
  assert(g.p.inv > 0);
  g.hurt(7, g.p);
  assert.equal(g.p.hp, 100);
  tick(g, 180);
  assert.equal(g.areas.length, 0);
  assert.equal(g.shots.length, 0);
}
// Switching during the duet should keep the opening element and the original timeline.
for (const kind of ['fire', 'storm']) {
  const g = empty(kind);
  g.charge(100);
  tick(g, 1, { ult: true });
  assert.equal(g.events.find((e) => e.type === 'ult').kind, kind);
  const { start } = g.p.duet;
  tick(g, 3, { swap: true });
  assert.notEqual(g.p.kind, kind);
  assert.deepEqual(g.p.duet, { caster: kind, start });
  assert(g.p.ult > 5);
}
// Every main circle can be crossed only once, with different elemental outcomes.
for (const kind of ['storm', 'fire', 'sun']) {
  const g = empty();
  g.ground(kind, g.p, 5, 140);
  if (kind === 'fire') tick(g, 36); // Fire is airborne for its first 0.56 s.
  const e = g.spawn('brute', false, { x: g.p.x + 250, y: g.p.y });
  e.appear = 0;
  e.hp = e.max = 10000;
  tick(g, 1, { dash: true, x: 1, y: 0 });
  assert.equal(
    g.shots.some((s) => s.bird),
    kind !== 'storm',
  );
  assert.equal(
    g.events.some((e) => e.type === 'arc'),
    kind !== 'fire',
  );
  tick(g, 143);
  tick(g, 8, { dash: true, x: -1, y: 0 });
  assert.equal(g.crossings, 1);
}
{
  const g = empty();
  const e = g.spawn('brute', false, { x: 900, y: 550 });
  e.appear = 0;
  g.hit(e, 9, 'fire');
  assert(e.burn > 0);
  g.hit(e, 9, 'storm');
  assert.equal(g.reactions, 1);
  assert(!e.burn && !e.zap);
  g.charge(100);
  tick(g, 1, { ult: true });
  assert(g.p.ult > 5);
  assert.equal(g.p.energy, 0);
}
{
  const g = empty();
  g.shrine = { ...g.p, t: 20, charge: 0 };
  tick(g, 145);
  assert.equal(g.state, 'choice');
  assert(g.relic);
  assert.equal(g.options.length, 3);
  const t = g.time;
  tick(g, 120);
  assert.equal(g.time, t);
  g.reroll();
  assert.equal(g.rerolls, 2);
  g.take('phoenix');
  g.p.inv = 0;
  g.hurt(180, g.p);
  assert.equal(g.p.hp, 60);
  g.p.inv = 0;
  g.hurt(180, g.p);
  assert.equal(g.state, 'loss');
}
{
  const g = empty();
  g.choose();
  const prev = g.options.slice();
  g.reroll();
  assert(g.options.every((k) => !prev.includes(k)));
  g.take('crown');
  assert.equal(g.state, 'choice');
  g.take(g.options[0]);
  assert.equal(g.state, 'play');
  for (const [id, card] of Object.entries(upgrades)) {
    while (g.rank(id) < card[2]) {
      g.state = 'choice';
      g.options = [id];
      g.take(id);
    }
  }
  assert.equal(g.orbs.length, 3);
  assert(g.orbs.every((o) => o.kind));
  tick(g, 100, { dash: true, x: 1 });
  assert(g.p.x <= bounds.right);
  g.charge(100);
  tick(g, 5, { ult: true });
  assert(g.p.ult > 8);
  assert.equal(g.p.shield, 40);
}
{
  const g = empty();
  g.time = 134.99;
  g.phase = 2;
  tick(g, 85);
  const b = g.boss;
  assert(g.isBoss);
  g.hit(b, 99999);
  assert.equal(b.veil, 3);
  const old = b.hp;
  g.hit(b, 99999);
  assert.equal(b.hp, old);
  const gems = g.enemies.filter((e) => e.kind === 'crystal');
  assert.equal(gems.length, 3);
  for (const e of gems) {
    assert(e.x >= bounds.left && e.x <= bounds.right && e.y >= bounds.top && e.y <= bounds.bottom);
    e.appear = 0;
    g.hit(e, 99999);
  }
  assert(b.enraged);
  assert.equal(b.veil, 0);
  g.hit(b, 99999);
  assert.equal(g.state, 'win');
}
console.log(
  'PASS: double-cast, three dash reactions, i-frames, status reactions, ultimate, shrine, revival, upgrades, boss ward and win',
);

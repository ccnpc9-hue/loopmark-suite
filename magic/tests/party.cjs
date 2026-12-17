const { Run, mages } = require('../combat.js');
const assert = require('node:assert/strict');
const tick = (g, n, action = {}) => {
  for (let i = 0; i < n; i++) g.tick(1 / 60, i ? {} : action);
};
function arena(kind) {
  const g = new Run(kind, 'normal', 917, 'thunder');
  g.nextSpawn = g.nextElite = g.nextShrine = 10000;
  g.enemies = [];
  g.events = [];
  g.p.auto = 999;
  return g;
}
function dummy(g, x = 132, y = 0) {
  const e = g.spawn('brute', false, { x: g.p.x + x, y: g.p.y + y });
  e.speed = e.appear = e.damage = 0;
  e.clock = 999;
  e.hp = e.max = 1e6;
  return e;
}
assert.equal(Object.keys(mages).length, 6);
for (const hero of Object.keys(mages)) {
  const g = arena(hero),
    p = g.p;
  p.shield = 11;
  g.hurt(19, p);
  assert.equal(g.wear[hero].lost, 8);
  assert.equal(p.wear, 0);
  p.inv = 0;
  g.hurt(17, p);
  assert.equal(p.wear, 1);
  assert.equal(p.hp, 75);
  p.inv = 0;
  g.hurt(35, p);
  assert.equal(p.wear, 2);
  const h = hero === 'fire' ? 'storm' : 'fire';
  tick(g, 83, { hero: h });
  assert.equal(p.wear, 0);
  tick(g, 1, { hero });
  assert.equal(p.wear, 2);
  g.heal(100);
  assert.equal(g.p.wear, 2);
  assert.equal(p.hp, 100);
  const next = arena(hero);
  assert.equal(next.p.wear, 0);
  assert.equal(next.p.max, p.max);
  const lab = new Run(hero, 'practice');
  lab.cycleWear();
  assert.equal(lab.p.wear, 1);
  lab.cycleWear();
  assert.equal(lab.p.wear, 2);
  lab.cycleWear();
  assert.equal(lab.p.wear, 0);
}
{
  const g = arena('wind'),
    p = g.p,
    first = dummy(g, 134),
    second = dummy(g, 355);
  tick(g, 1, { cast: true });
  p.auto = 999;
  tick(g, 20);
  assert.equal(g.party.dashes, 1);
  assert(first.steppedUntil > g.time);
  tick(g, 1, { cast: true });
  p.auto = 999;
  tick(g, 20);
  assert.equal(g.party.dashes, 2);
  assert(second.steppedUntil > g.time);
  assert.equal(g.party.wind, 2);
  assert.equal(g.party.slip, null);
  g.p.auto = 0;
  tick(g, 17);
  assert(g.party.launched > 0);
  assert(g.party.marked);
  g.charge(100);
  tick(g, 1, { ult: true });
  assert.equal(g.party.finishes, 1);
  assert(p.windTime > 0 && p.energy === 0);
  tick(g, 95);
  assert.equal(p.windTime, 0);
  assert(g.damage > 490);
}
{
  const g = arena('wind'),
    p = g.p;
  dummy(g, 142);
  g.charge(100);
  tick(g, 34, { ult: true });
  assert.equal(g.party.finishes, 1, 'uncharged ultimate first launches a tornado');
  assert(g.p.inv > 0);
}
{
  const g = arena('wind'),
    p = g.p;
  const from = { x: p.x + 180, y: p.y };
  g.projectile(from, Math.PI, 'curse', 15, 250, { enemy: true });
  tick(g, 60, { wall: true, aim: from });
  assert.equal(g.party.blocked, 1);
  assert.equal(p.hp, 100);
  assert.equal(g.shots.length, 0);
  tick(g, 144);
  assert(!g.party.ward);
  g.projectile(from, Math.PI, 'curse', 15, 250, { enemy: true });
  tick(g, 60);
  assert.equal(p.hp, 85);
}
{
  const g = arena('specter'),
    p = g.p,
    e = dummy(g);
  tick(g, 8, { cast: true });
  assert(g.party.ghost);
  tick(g, 1, { cast: true });
  assert(g.party.ghost, 'cannot double tap before seal');
  p.hp = 70;
  g.party.souls = 6;
  tick(g, 33);
  tick(g, 2, { cast: true });
  assert.equal(g.party.ghost, null);
  assert.equal(g.party.detonations, 1);
  assert.equal(p.hp, 76);
  assert.equal(g.party.souls, 0);
  const d = g.damage;
  g.charge(100);
  tick(g, 112, { ult: true });
  assert(g.damage - d > 450);
  assert(g.party.finishes === 1);
}
{
  const g = arena('summoner');
  const e = dummy(g);
  assert.deepEqual(
    g.party.pets.map((p) => p.kind),
    ['fox'],
  );
  tick(g, 265, { cast: true });
  tick(g, 22, { cast: true });
  assert.equal(g.party.pets.length, 3);
  tick(g, 1, { hero: 'wind' });
  const dmg = g.damage;
  tick(g, 90);
  assert(g.damage > dmg);
  assert.equal(g.party.pets.length, 3);
  tick(g, 1, { hero: 'summoner' });
  g.charge(100);
  tick(g, 10, { ult: true });
  assert.deepEqual(
    g.party.pets.map((p) => p.kind),
    ['fox', 'bird', 'bell', 'king'],
  );
  tick(g, 490);
  assert.equal(g.party.pets.length, 3);
  tick(g, 1300, { hero: 'light' });
  assert.equal(g.party.pets.length, 0);
}
console.log(
  'PASS: six independent cosmetic gear states, blocked damage, reset, wind dash/mark/wall/ultimate, ghost recast/soul healing, persistent companions + forest king',
);

const assert = require('node:assert/strict');
const { Run, spells } = require('../combat.js');
function setup(kind = 'light', id = 'prism') {
  const g = new Run(kind, 'normal', 828, id);
  g.enemies = [];
  g.events = [];
  g.nextSpawn = g.nextElite = g.nextShrine = 1e4;
  g.p.auto = 999;
  return g;
}
function dummy(g, x, y = 0) {
  const e = g.spawn('brute', false, { x: g.p.x + x, y: g.p.y + y });
  e.appear = e.speed = e.damage = 0;
  e.clock = 999;
  e.hp = e.max = 100000;
  return e;
}
function play(g, n, input = {}) {
  for (let i = 0; i < n; i++) g.tick(1 / 60, i === 0 ? input : {});
}
assert.equal(Object.keys(spells).length, 8);
for (const id in spells) {
  const g = setup('fire', id);
  for (let i = -2; i <= 2; i++) dummy(g, 110, i * 85);
  const near = dummy(g, 80);
  g.p.hp = 60;
  if (id === 'abyss') g.projectile(near, 0, 'curse', 5, 1, { enemy: true });
  play(g, 1, { seal: true });
  const form = g.magic.forms[0];
  assert.equal(form.id, id);
  play(g, 6, { seal: true });
  assert.equal(g.magic.casts, 1);
  play(g, 218);
  assert(g.damage > 0, id + ' should deal damage');
  assert.equal(g.magic.forms.length, 0, id + ' should expire');
  if (id === 'lotus') assert.equal(g.p.hp, 69);
  if (id === 'abyss') assert.equal(form.absorbed, 1);
  if (id === 'blizzard') assert.equal(form.drops.length, 7);
  if (id === 'thunder') assert.equal(form.drops.length, 6);
  if (id === 'scythe') assert(form.blades.every((b) => b.back));
  play(g, 660);
  assert.equal(g.p.cd.seal, 0);
}
{
  const g = setup();
  for (const lv of [3, 6, 9]) {
    g.p.lv = lv;
    g.choose();
    assert(g.learnSeal && g.options.length === 3 && g.options.every((k) => spells[k] && k !== 'prism'));
    g.take(g.options[0]);
  }
  assert.equal(new Set(g.magic.extra.map((x) => x.id)).size, 3);
  dummy(g, 122);
  play(g, 130);
  assert.equal(g.magic.triggers, 3);
}
{
  const g = setup();
  for (const x of [173, 380, 590]) dummy(g, x);
  g.projectile(g.p, 0, 'curse', 9, 1, { enemy: true });
  play(g, 18, { cast: true });
  assert.equal(g.magic.chain, 1);
  assert.equal(g.magic.parries, 1);
  assert.equal(g.p.hp, 100);
  play(g, 17, { cast: true });
  assert.equal(g.magic.chain, 2);
  play(g, 13, { cast: true });
  assert.equal(g.magic.chain, 0);
  assert(g.p.cd.light > 3);
  assert(g.p.x > 1530 && g.p.x < 1750);
  assert(g.damage > 0);
}
{
  const g = setup();
  const e = dummy(g, 170);
  g.p.auto = 0;
  play(g, 67);
  assert(g.magic.slashes >= 3);
  assert(g.events.some((v) => v.type === 'slash' && v.combo === 2));
  g.p.auto = 999;
  g.charge(100);
  play(g, 1, { ult: true, aim: e });
  g.p.xp = g.p.need;
  play(g, 80);
  assert.equal(g.state, 'play');
  assert(g.events.some((v) => v.type === 'beam'));
  play(g, 80);
  assert.equal(g.state, 'choice');
  assert(g.damage > 800);
}
{
  const g = new Run('light', 'practice', 901, 'thunder');
  g.hurt(1000, g.p);
  assert.equal(g.p.hp, 100);
  play(g, 1, { ult: true });
  play(g, 160);
  assert.equal(g.p.energy, 100);
  g.time = 150;
  play(g, 241);
  assert(!g.isBoss && g.state === 'play' && g.p.lv === 1);
}
console.log('PASS: all 8 seals in normal mode, cooldowns, unlocks, light combos, parry, ultimate, practice');

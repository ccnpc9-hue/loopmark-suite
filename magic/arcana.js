// Combat for the light blade and the eight spell seals. All timings are in simulation seconds.
(function (out) {
  'use strict';
  const { sin, cos, hypot, min, max, PI, atan2, abs } = Math,
    TAU = PI * 2;
  const angle = (a, b) => atan2(b.y - a.y, b.x - a.x);
  const dist = (a, b) => hypot(b.x - a.x, b.y - a.y);
  const at = (p, a, len) => ({ x: p.x + cos(a) * len, y: p.y + sin(a) * len });
  const pos = (p) => ({ x: p.x, y: p.y });
  function onLine(v, a, b, width) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const k = min(1, max(0, ((v.x - a.x) * dx + (v.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return hypot(v.x - a.x - k * dx, v.y - a.y - k * dy) < width + (v.r || 0);
  }
  function seal(name, desc, color, tone, cd) {
    return { name, desc, color, tone, cd };
  }
  const spells = {
    dragon: seal('赤龙焚天', '火龙穿过敌群，点燃沿途目标，在尽头引发爆炸。', '#ff9956', 'fire', 8),
    blizzard: seal('冰冠葬雪', '七枚冰矛依次坠落，冻结敌群。最后的霜环粉碎冰晶。', '#95eaff', 'frost', 8),
    prism: seal('虹棱折光', '棱镜分离出七色射线，扇形扫射并汇聚成一道白炽光束。', '#faafff', 'prism', 8.5),
    lotus: seal('绯莲圣境', '绯莲绽放，三次脉冲伤敌。留在花心，每次恢复 3 点生命。', '#ffb1cd', 'lotus', 11),
    scythe: seal(
      '月轮回旋',
      '投出三把月刃，贯穿敌群后循着你的新位置折返，再次切割。',
      '#adaaff',
      'moon',
      6.5,
    ),
    abyss: seal(
      '星渊坍缩',
      '张开紫色星渊，吸入敌人与弹幕。每吞噬一枚弹幕，坍缩威力提高。',
      '#d494ff',
      'shade',
      10,
    ),
    thunder: seal('天罚雷庭', '逐一锁定六个目标，降下金雷。感电敌人受到额外伤害。', '#ffe68f', 'gold', 8),
    serpent: seal('沧海游龙', '召唤水龙绕身护卫三圈，冲破弹幕，推开靠近你的敌人。', '#69ffec', 'tide', 9.5),
  };
  const extras = {
    light: ['辉耀剑印', '第三击追加两道分岔剑气。光剑斩击与突进对燃烧或感电目标造成额外伤害。', 1, '光剑'],
    flashstep: ['踏光追击', '光速突进额外增加一段，最后一段引发圣光爆炸。', 1, '光剑'],
    judgement: ['千光圣裁', '圣裁贯穿光束扩大 40%，结束时爆发一圈光辉剑雨。', 1, '光剑'],
  };
  class Arsenal {
    constructor(game, selected) {
      this.game = game;
      this.forms = [];
      this.extra = [];
      this.casts = 0;
      this.slashes = 0;
      this.parries = 0;
      this.selected = Object.hasOwn(spells, selected) ? selected : 'dragon';
      this.triggers = 0;
      this.count = 0;
      this.chain = 0;
      this.window = 0;
      this.lastMage = 'fire';
      this.lastGuest = 'light';
      Object.assign(game.p, { swingAngle: 0, combo: 0, cutting: 0, lightTime: 0 });
      game.p.cd.light = 0;
      game.p.cd.seal = 0;
    }
    nextHero(alt = false) {
      const k = this.game.p.kind;
      if (k !== 'fire' && k !== 'storm')
        return !alt ? this.lastMage : this.lastMage === 'fire' ? 'storm' : 'fire';
      return alt ? this.lastGuest : k === 'fire' ? 'storm' : 'fire';
    }
    learn(id) {
      if (this.extra.some((x) => x.id === id) || id === this.selected || !Object.hasOwn(spells, id)) return;
      this.extra.push({ id, cd: 0.65 + this.extra.length * 0.5 });
    }
    create(id, start, span, extra = {}) {
      const form = { id, ...pos(start), age: 0, span, life: span, tick: 0, index: 0, ...extra };
      this.forms.push(form);
      return form;
    }
    cd(id = this.selected) {
      if (this.game.practice) return 1.15;
      return spells[id].cd * (1 - 0.08 * this.game.rank('haste'));
    }
    target(aim, r = 510) {
      const g = this.game,
        p = g.p;
      const aimed = aim && g.nearest(aim, 145);
      if (aimed && dist(aimed, p) < r) return aimed;
      return g.nearest(p, r);
    }
    focus(aim, range) {
      // Prefer visible groups over enemies hiding under the action bar.
      const g = this.game,
        p = g.p;
      if (aim) {
        const enemy = g.nearest(aim, 82);
        if (enemy && dist(p, enemy) < range) return enemy;
        const d = dist(p, aim);
        if (d > 12) return at(p, angle(p, aim), min(range, d));
      }
      let choice = null,
        best = -Infinity;
      const cy = min(360, max(0, p.y - 367));
      for (const e of g.enemies) {
        const d = dist(p, e);
        if (e.hp <= 0 || e.veil || e.appear > 0.18 || d > range) continue;
        const screenY = e.y - cy;
        let score = -d * 0.41 - abs(e.y - p.y) * 0.53;
        if (screenY < 116 || screenY > 556) score -= 235;
        if (e.kind === 'boss' || e.kind === 'crystal') score += 440;
        for (const m of g.enemies)
          if (m !== e && m.hp > 0 && abs(m.x - e.x) < 120 && abs(m.y - e.y) < 120) score += 37;
        if (score > best) {
          choice = e;
          best = score;
        }
      }
      return choice;
    }
    area(start, r, fn) {
      for (const e of this.game.enemies)
        if (e.hp > 0 && !e.veil && e.appear <= 0.18 && dist(start, e) < r + e.r) fn(e);
    }
    sweep(a, b, width, fn) {
      for (const e of this.game.enemies)
        if (e.hp > 0 && !e.veil && e.appear <= 0.18 && onLine(e, a, b, width)) fn(e);
    }
    spark(p, kind, r = 45, heavy = false) {
      this.game.send('radiate', p, { kind, r, heavy });
    }
    slash(aim) {
      const g = this.game,
        p = g.p,
        third = this.count % 3 === 2;
      const target = this.target(aim, third ? 445 : 236);
      if (!target) {
        p.auto = 0.05;
        return;
      }
      const a = angle(p, target);
      p.face = cos(a) < 0 ? -1 : 1;
      p.swingAngle = a;
      p.cast = 1;
      p.combo = this.count++ % 3;
      p.auto = (third ? 0.53 : 0.36) / (1 + 0.22 * g.rank('haste') + 0.013 * p.lv);
      const origin = pos(p);
      this.slashes++;
      g.charge(0.47);
      g.send('slash', p, { a, combo: p.combo, r: third ? 151 : 132 });
      g.sound(third ? 'radiance' : 'light', p, third ? 0.83 : 0.7);
      if (third) {
        const n = g.rank('light') + g.rank('multi');
        for (let i = -n; i <= n; i++) {
          this.create('crescent', p, 0.56, {
            a: a + i * 0.265,
            source: origin,
            speed: 860,
            hits: new Set(),
            scale: i ? 0.62 : 1,
          });
        }
        // The third stroke catches enemy orbs and converts them to charge.
        this.deflect(origin, at(origin, a, 161), 88);
      } else {
        const end = at(p, a, 240);
        this.area(p, 243, (e) => {
          const d = dist(e, p);
          if (d <= 55 || (d < 140 + e.r && cos(angle(p, e) - a) > 0.06) || onLine(e, origin, end, 31)) {
            this.swordHit(e, d <= 141 ? 45 : 32, origin, 83);
          }
        });
      }
    }
    swordHit(e, n, source, push) {
      const g = this.game;
      const marked = !!(e.burn > 0 || e.zap > 0);
      g.hit(e, n * (marked && g.rank('light') ? 1.5 : 1), 'light', push, source);
      if (marked && g.rank('light')) this.spark(e, 'gold', 32);
    }
    deflect(start, end, r) {
      const g = this.game;
      let n = 0;
      for (const s of g.shots)
        if (s.enemy && s.life > 0 && onLine(s, start, end, r)) {
          s.life = 0;
          this.spark(s, 'light', 33);
          n++;
        }
      if (n) {
        g.sound('parry', start);
        g.charge(min(n * 3, 12));
        this.parries += n;
      }
    }
    step(target) {
      const g = this.game,
        p = g.p;
      if (p.cutting > 0) return;
      if (!this.chain) this.struck = new Set();
      const dir =
        target || g.nearest(p, 342, this.struck) || g.nearest(p, 342) || at(p, atan2(p.dy, p.dx), 235);
      const a = angle(p, dir),
        len = max(138, min(283, dist(p, dir) + (target ? 0 : 40)));
      const end = at(p, a, len);
      end.x = max(124, min(end.x, 1796));
      end.y = max(156, min(end.y, 940));
      const from = pos(p),
        index = this.chain,
        finisher = index >= 2 + g.rank('flashstep');
      const strike = this.create('flashstep', p, 0.48, { from, end, a, index });
      p.dx = cos(a);
      p.dy = sin(a);
      p.face = p.dx < 0 ? -1 : 1;
      p.swingAngle = a;
      p.combo = index % 2;
      p.cast = 1;
      p.dash = 0.15;
      p.cutting = 0.15;
      p.inv = max(p.inv, 0.38);
      p.attuned = false;
      p.auto = 0.18;
      this.path = strike;
      let hits = 0;
      this.sweep(from, end, 54, (e) => {
        hits++;
        this.struck.add(e);
        this.swordHit(e, finisher ? 123 : 73, from, 51);
      });
      this.deflect(from, end, 64);
      g.sound('step', from);
      g.send('step', from, { a, end, index });
      g.charge(min(6, 2 * hits));
      this.chain++;
      this.window = 1.55;
      if (hits && !finisher) {
        p.cd.light = 0.24;
      } else {
        this.chain = this.window = 0;
        p.cd.light = g.cooldown('light');
        if (finisher) {
          this.spark(end, 'light', 135, true);
          g.blast(end, 122, 67, 'light', 143);
          if (g.rank('flashstep')) {
            this.spark(end, 'gold', 215, true);
            g.blast(end, 215, 95, 'light', 160);
          }
        }
      }
    }
    judge(aim) {
      const g = this.game,
        p = g.p,
        e = this.focus(aim, 530) || at(p, atan2(p.dy, p.dx), 200);
      p.energy = 0;
      p.lightTime = 2.35;
      p.inv = 2.38;
      p.cast = 1;
      p.swingAngle = angle(p, e);
      p.face = p.x > e.x ? -1 : 1;
      const a = angle(p, e),
        origin = at(p, a, -54);
      this.create('judgement', origin, 2.35, {
        a,
        end: at(origin, a, 864),
        to: pos(e),
        r: g.rank('judgement') ? 121 : 87,
      });
      g.send('judgement', p);
      g.sound('judgement', p);
      this.deflect(p, e, 145);
      if (g.rank('moon')) g.freeze(p, 510);
    }
    cast(id, aim, automatic = false) {
      const g = this.game,
        p = g.p,
        enemy = this.focus(aim, 490);
      const a = enemy ? angle(p, enemy) : aim ? angle(p, aim) : atan2(p.dy, p.dx);
      let to = enemy ? pos(enemy) : at(p, a, 185);
      if (dist(to, p) < 72 && ['prism', 'dragon'].includes(id)) to = at(p, a, 104);
      const power = automatic ? 0.68 : 1;
      if (!automatic) {
        p.cd.seal = this.cd();
        this.casts++;
      } else this.triggers++;
      g.sound(id, p, automatic ? 0.64 : 1);
      g.send('seal', p, { kind: spells[id].tone, id, automatic });
      const span = {
        dragon: 1.38,
        blizzard: 1.86,
        prism: 1.67,
        lotus: 3.1,
        scythe: 1.65,
        abyss: 2.52,
        thunder: 1.95,
        serpent: 3.35,
      }[id];
      const f = this.create(id, p, span, {
        source: pos(p),
        to,
        a,
        power,
        seen: new Set(),
        trail: [],
        r: 141,
        absorbed: 0,
      });
      if (id === 'lotus' || id === 'serpent') f.to = pos(p);
      if (id === 'dragon') {
        f.len = min(570, max(315, dist(p, to) + 105));
        f.trail = [pos(p)];
      }
      if (id === 'scythe')
        f.blades = [-1, 0, 1].map((i) => ({
          i,
          ...pos(p),
          turn: at(p, a + i * 0.4, 394),
          trail: [],
          hits: new Set(),
        }));
      if (id === 'serpent') f.trail = [at(p, a, 119)];
      if (id === 'prism') f.gem = at(p, a, 48);
      if (id === 'thunder' || id === 'blizzard') f.drops = [];
      if (id === 'abyss') f.r = 164;
      return f;
    }
    update(dt, input) {
      const g = this.game,
        p = g.p;
      p.lightTime = max(0, p.lightTime - dt);
      if (this.window > 0 && (this.window -= dt) <= 0) {
        this.chain = 0;
        p.cd.light = g.cooldown('light') * 0.68;
      }
      if (input.seal && p.cd.seal <= 0) this.cast(this.selected, input.aim);
      for (const a of this.extra) {
        a.cd -= dt;
        if (a.cd <= 0 && g.nearest(p, 460)) {
          this.cast(a.id, null, true);
          a.cd = this.cd(a.id) * 1.38;
        }
      }
      for (const f of this.forms) {
        f.life -= dt;
        f.age += dt;
        f.tick -= dt;
        if (f.id === 'flashstep') {
          const u = min(1, f.age / 0.15),
            v = 1 - (1 - u) ** 2;
          if (f === this.path && p.cutting > 0) {
            p.x = f.from.x + (f.end.x - f.from.x) * v;
            p.y = f.from.y + (f.end.y - f.from.y) * v;
            p.cutting = max(0, p.cutting - dt);
          }
        } else this.advance(f, dt);
      }
      this.forms = this.forms.filter((f) => f.life > 0);
    }
    advance(f, dt) {
      const g = this.game,
        p = g.p,
        u = min(1, f.age / f.span),
        a = f.a,
        dmg = f.power || 1;
      if (f.id === 'crescent') {
        const prev = pos(f);
        Object.assign(f, at(f.source, a, f.speed * f.age));
        this.sweep(prev, f, 45 * f.scale, (e) => {
          if (!f.hits.has(e.id)) {
            f.hits.add(e.id);
            this.swordHit(e, f.scale * 68, f.source, 126);
            this.spark(e, 'light', 33);
          }
        });
      } else if (f.id === 'judgement') {
        if (f.age >= 0.68 && !f.impact) {
          f.impact = true;
          this.spark(f.to, 'gold', 187, true);
          g.blast(f.to, 184, 190, 'light', 88);
          g.sound('slam', f.to, 0.68);
        }
        if (f.age >= 1.05 && f.age <= 2.24 && f.tick <= 0) {
          f.tick = 0.099;
          if (!f.index++) g.send('beam', f);
          this.sweep(f, f.end, f.r, (e) => g.hit(e, g.rank('moon') ? 153 : 102, 'light', 13, f));
          this.deflect(f, f.end, f.r + 18);
        }
        if (f.life <= 0 && g.rank('judgement')) {
          for (let j = 0; j < 12; j++)
            this.create('crescent', p, 0.54, {
              a: (j * TAU) / 12,
              source: pos(p),
              speed: 740,
              hits: new Set(),
              scale: 0.82,
            });
        }
      } else if (f.id === 'dragon' || f.id === 'serpent') {
        const fire = f.id === 'dragon',
          prev = f.trail.at(-1);
        const v = min(1, u * 1.18);
        const head = fire
          ? at(at(f.source, a, v * f.len), a + PI / 2, 42 * sin(v * TAU) * sin(v * PI))
          : at(p, a + u * TAU * 3, 112 + 34 * sin(u * TAU));
        f.trail.push(head);
        if (f.trail.length > (fire ? 33 : 42)) f.trail.shift();
        if (fire && u < 0.86) {
          this.sweep(prev, head, 63, (e) => {
            if (!f.seen.has(e.id)) {
              f.seen.add(e.id);
              g.hit(e, 103 * dmg, 'fire', 69, prev);
            }
          });
        } else if (fire && !f.impact) {
          f.impact = true;
          this.spark(head, 'fire', 158, true);
          g.blast(head, 151, 115 * dmg, 'fire', 217);
          g.sound('blast', head);
        } else if (!fire) {
          this.deflect(prev, head, 38);
          if (f.tick <= 0) {
            f.tick = 0.12;
            this.area(head, 64, (e) => g.hit(e, 39 * dmg, 'tide', 144, p));
          }
        }
      } else if (f.id === 'prism') {
        const r = max(0, 1 - u * 1.42);
        f.rays = Array.from({ length: 7 }, (_, i) =>
          at(f.gem, a + r * ((i - 3) * 0.278 + 0.3 * sin(u * TAU)), 640),
        );
        if (f.tick <= 0 && u > 0.09 && u < 0.96) {
          f.tick = 0.134;
          for (const e of g.enemies) {
            if (f.rays.some((v) => onLine(e, f.gem, v, r > 0 ? 14 : 45)) || dist(e, f.source) < 64)
              g.hit(e, (r > 0 ? 32 : 58) * dmg, 'prism', 22, f.gem);
          }
        }
      } else if (f.id === 'lotus') {
        if (f.age > 0.35 + f.index * 1.02 && f.index < 3) {
          f.index++;
          this.spark(f.to, 'lotus', 171);
          g.blast(f.to, 171, 42 * dmg, 'lotus', 115);
          if (dist(p, f.to) <= 171) g.heal(3);
        }
      } else if (f.id === 'abyss') {
        if (u < 0.85) {
          this.area(f.to, 215, (e) => {
            if (e.kind === 'boss' || e.kind === 'crystal' || e.ram > 0) return;
            const factor = min(1, dt * (e.elite ? 1.6 : 3.7));
            e.x += (f.to.x - e.x) * factor;
            e.y += (f.to.y - e.y) * factor;
          });
          for (const s of g.shots)
            if (s.enemy && s.life > 0 && dist(s, f.to) < 180) {
              f.absorbed++;
              s.life = 0;
              this.spark(s, 'shade', 31);
            }
          if (f.tick <= 0) {
            f.tick = 0.3;
            g.blast(f.to, 126, 14 * dmg, 'shade');
          }
        } else if (!f.impact) {
          f.impact = true;
          this.spark(f.to, 'shade', 216, true);
          g.blast(f.to, 212, (132 + min(f.absorbed, 12) * 13) * dmg, 'shade', 342);
          g.sound('blast', f.to);
        }
      } else if (f.id === 'scythe') {
        for (const b of f.blades) {
          const prev = pos(b),
            v = u < 0.5 ? sin(PI * u) : 1 - cos(PI * (u - 0.5)),
            o = u < 0.5 ? f.source : p;
          if (u >= 0.5 && !b.back) {
            b.back = true;
            b.hits.clear();
          }
          const end = at(b.turn, a + PI / 2, sin(PI * u * 2) * 65 * b.i);
          b.x = o.x + (end.x - o.x) * v;
          b.y = o.y + (end.y - o.y) * v;
          b.trail.push(pos(b));
          if (b.trail.length > 10) b.trail.shift();
          this.sweep(prev, b, 31, (e) => {
            if (!b.hits.has(e.id)) {
              b.hits.add(e.id);
              g.hit(e, 41 * dmg, 'moon', 47, prev);
            }
          });
        }
      } else if (f.id === 'thunder' || f.id === 'blizzard') {
        const ice = f.id === 'blizzard';
        if (f.tick <= 0 && f.index < (ice ? 7 : 6)) {
          const i = f.index++;
          f.tick = ice ? 0.157 : 0.228;
          const target = ice
            ? i
              ? at(f.to, (i * TAU) / 6, 103)
              : f.to
            : g.nearest(p, 510, f.seen) || g.nearest(p, 520) || f.to;
          f.seen.add(target);
          f.drops.push({ ...pos(target), age: 0, index: i });
        }
        for (const d of f.drops) {
          d.age += dt;
          if (d.age < 0.29 || d.hit) continue;
          d.hit = true;
          this.spark(d, ice ? 'frost' : 'gold', ice ? 65 : 77);
          this.area(d, ice ? 85 : 76, (e) => {
            const n = ice ? 37 : e.zap > 0 ? 93 : 64;
            if (ice && e.kind !== 'boss' && e.kind !== 'crystal') e.freeze = max(e.freeze, 1.35);
            g.hit(e, n * dmg, ice ? 'frost' : 'storm', 38, d);
          });
        }
        if (ice && u > 0.81 && !f.impact) {
          f.impact = true;
          this.spark(f.to, 'frost', 172, true);
          g.blast(f.to, 169, 77 * dmg, 'frost', 185);
        }
      }
    }
  }
  Object.assign(out, { Arsenal, spells, extras });
})(typeof module === 'object' && module.exports ? module.exports : (window.Arcana = {}));

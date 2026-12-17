// Hero mechanics in world space. A single simulation owns marks, autonomous companions and projectile interception.
(function (out) {
  'use strict';
  const { PI, atan2, sin, cos, hypot, min, max, abs } = Math,
    TAU = PI * 2;
  const point = (v) => ({ x: v.x, y: v.y }),
    offset = (p, a, d) => ({ x: p.x + d * cos(a), y: p.y + d * sin(a) }),
    angle = (a, b) => atan2(b.y - a.y, b.x - a.x),
    distance = (a, b) => hypot(a.x - b.x, a.y - b.y),
    valid = (e) => e && e.hp > 0 && !e.veil && e.appear <= 0.18;
  const info = {
    wind: {
      name: '听岚',
      title: '疾风剑客',
      base: '折风三式',
      spell: '踏叶穿行',
      icon: 'slipstream',
      ult: '万叶归空',
      finisher: 'skybreak',
      color: '#8df4da',
      desc: '两次命中蓄满风势，第三击卷起敌人。穿敌换位，立起风墙，追斩浮空目标。',
    },
    specter: {
      name: '绯夜',
      title: '鬼剑士',
      base: '绯影斩',
      spell: '百鬼缚阵',
      icon: 'haunt',
      ult: '冥月葬歌',
      finisher: 'requiem',
      color: '#ff88ad',
      desc: '挥出鬼刃，布阵收集魂火。再次施法引爆鬼阵，唤出冥月与巨刃。',
    },
    summoner: {
      name: '铃叶',
      title: '契灵召唤师',
      base: '星铃弹',
      spell: '群灵契约',
      icon: 'pact',
      ult: '森王降临',
      finisher: 'menagerie',
      color: '#b8f99e',
      desc: '与月狐、焰羽、森铃缔结契约，号令契灵集火。森王在场时全队加速。',
    },
  };
  const talents = {
    wind: ['枫刃回旋', '龙卷风更宽，穿敌时额外释放环形剑气。', 1, '疾风'],
    windwall: ['借风还击', '风墙吸收弹幕后，向最近敌人反弹一枚风刃。', 1, '疾风'],
    skybreak: ['九霄叶雨', '空中追斩结束时放出六道小型旋风。', 1, '疾风'],
    specter: ['魂刃回响', '绯影斩命中后，在目标背后追加一道逆向斩击。', 1, '鬼剑'],
    haunt: ['鬼域扩张', '鬼阵半径扩大 30%，引爆鬼阵时每点魂火恢复 2 点生命。', 1, '鬼剑'],
    requiem: ['蚀魂血月', '冥月落刃后留下一座自动引爆的鬼阵。', 1, '鬼剑'],
    summoner: ['星铃齐鸣', '星铃弹额外攻击 2 个敌人，契灵攻击提高 20%。', 1, '召唤'],
    pact: ['灵契长明', '契灵停留时间增加 8 秒，集火时为你补充 8 点护盾。', 1, '召唤'],
    menagerie: ['森王祝祷', '森王在场时，每次践踏恢复 3 点生命，持续时间增加 3 秒。', 1, '召唤'],
  };
  const species = ['fox', 'bird', 'bell'];
  class Party {
    constructor(g, bounds) {
      this.g = g;
      this.b = bounds;
      this.m = g.magic;
      this.forms = [];
      this.pets = [];
      this.ghost = null;
      this.ward = null;
      this.wind = 0;
      this.flow = 0;
      this.lastPos = point(g.p);
      this.stacksUntil = 0;
      this.souls = 0;
      this.link = null;
      this.slip = null;
      this.front = null;
      this.focus = null;
      this.followTime = 0;
      this.surge = 0;
      this.elapsedUlt = 0;
      this.duration = 1;
      this.ultKind = null;
      this.blocked = 0;
      this.dashes = 0;
      this.launched = 0;
      this.detonations = 0;
      this.summoned = 0;
      this.finishes = 0;
      Object.assign(g.p, { windTime: 0, shadeTime: 0, forestTime: 0 });
      Object.assign(g.p.cd, { wind: 0, specter: 0, summoner: 0, wall: 0 });
      if (g.p.kind === 'summoner') this.bond('fox');
    }
    get active() {
      return this.elapsedUlt > 0;
    }
    get locked() {
      return !!this.slip || this.g.p.windTime > 0;
    }
    get newHero() {
      return Object.hasOwn(info, this.g.p.kind);
    }
    inside(p, d = 0) {
      p.x = max(this.b.left + d, min(this.b.right - d, p.x));
      p.y = max(this.b.top + d, min(this.b.bottom - d, p.y));
      return p;
    }
    cooldown(k) {
      const sec = { wind: 0.32, wall: 7.5, specter: 7.4, summoner: 4.3 }[k];
      if (!sec) return null;
      return (this.g.practice ? min(sec, 1.3) : sec) * (1 - 0.12 * this.g.rank('haste'));
    }
    form(id, at, span, extra) {
      const f = { id, ...point(at), life: span, span, age: 0, tick: 0, phase: 0, ...extra };
      this.forms.push(f);
      return f;
    }
    pop(at, kind, r, heavy = false) {
      this.m.spark(at, kind, r, heavy);
    }
    entered(kind) {
      if (kind === 'summoner' && !this.pets.some((a) => a.kind === 'fox')) this.bond('fox');
      if (kind !== 'wind') this.followTime = 0;
    }
    get marked() {
      return this.link && this.link.until > this.g.time && distance(this.link, this.g.p) < 735
        ? this.link
        : null;
    }
    lift(e, time = 1.22) {
      if (!valid(e)) return;
      const g = this.g;
      if (!['boss', 'crystal'].includes(e.kind)) {
        e.airUntil = max(e.airUntil || 0, g.time + time);
        e.airStart = g.time;
        e.ram = 0;
        e.prep = 0;
        e.pushX = e.pushY = 0;
        e.move = 0;
      }
      e.galeMark = g.time + 1.65;
      const old = this.marked;
      if (!old || !valid(old.target) || e.kind === 'boss' || distance(e, g.p) < distance(old, g.p))
        this.link = { ...point(e), target: e, until: e.galeMark };
      this.launched++;
    }
    cyclone(origin, a, mini = false) {
      const g = this.g;
      this.form('cyclone', origin, mini ? 0.64 : 1.03, {
        a,
        origin: point(origin),
        hits: new Set(),
        mini,
        r: (mini ? 32 : 58) * (1 + 0.34 * g.rank('wind') + 0.14 * g.rank('multi')),
      });
      if (!mini) {
        g.sound('cyclone', origin);
        g.send('cyclone', origin);
        this.wind = 0;
      }
    }
    block(aim) {
      const g = this.g,
        p = g.p;
      if (p.kind !== 'wind' || p.cd.wall || this.locked) return;
      const shot = g.shots
        .filter((s) => s.enemy && s.life > 0 && distance(s, p) < 410)
        .sort((a, b) => distance(a, p) - distance(b, p))[0];
      const to = aim || shot || g.nearest(p, 450) || offset(p, atan2(p.dy, p.dx), 200),
        a = angle(p, to);
      if (this.ward) this.ward.life = 0;
      const at = offset(p, a, shot ? min(90, max(18, distance(p, shot) - 16)) : 80);
      this.ward = this.form('wall', at, 3.15, { a, len: 161 });
      p.cd.wall = g.cooldown('wall');
      g.sound('windwall');
      g.send('windwall', at);
    }
    intercept(s, prev) {
      const f = this.ward;
      if (!f || f.life <= 0) return false;
      const g = this.g,
        c = cos(f.a),
        d = sin(f.a);
      const z = (s.x - f.x) * c + (s.y - f.y) * d,
        z0 = (prev.x - f.x) * c + (prev.y - f.y) * d;
      if (min(abs(z0), abs(z)) > 10 + s.r && z * z0 > 0) return false;
      const k = z0 === z ? 0 : max(0, min(1, z0 / (z0 - z)));
      const x = prev.x + (s.x - prev.x) * k,
        y = prev.y + (s.y - prev.y) * k;
      if (abs((x - f.x) * d - (y - f.y) * c) > f.len + s.r) return false;
      s.life = 0;
      this.blocked++;
      g.charge(2.3);
      this.pop({ x, y }, 'wind', 43);
      g.sound('deflect', s, 0.68);
      if (g.rank('windwall')) {
        const e = g.nearest(s, 530);
        if (e) {
          this.ray(s, e, 'wind');
          g.hit(e, 69, 'wind', 85, s);
        }
      }
      return true;
    }
    ray(from, to, kind) {
      this.form('thread', from, 0.29, { to: point(to), kind });
    }
    slash(origin, a, kind, r, style = 0, life = 0.28) {
      this.form('cut', origin, life, { a, kind, r, style });
    }
    gainWind() {
      this.wind = min(2, this.wind + 1);
      this.stacksUntil = this.g.time + 5.3;
      if (this.wind === 2) this.g.sound('windready', this.g.p, 0.46);
    }
    dash(aim) {
      const g = this.g,
        p = g.p;
      if (p.cutting || this.locked) return;
      const allowed = new Set(g.enemies.filter((e) => e.steppedUntil > g.time));
      const near = aim && g.nearest(aim, 117, allowed);
      const target = near && distance(p, near) < 284 ? near : g.nearest(p, 285, allowed);
      if (!target) {
        p.cd.wind = 0.14;
        g.send('noTarget', p);
        return;
      }
      target.steppedUntil = g.time + 2.15;
      const a = angle(p, target),
        from = point(p),
        end = this.inside(offset(target, a, 69));
      const withGale = this.wind === 2;
      this.slip = this.form('slip', p, 0.36, { from, end, a, empowered: withGale });
      p.face = cos(a) < 0 ? -1 : 1;
      p.dx = cos(a);
      p.dy = sin(a);
      p.swingAngle = a;
      p.cast = 1;
      p.combo = withGale ? 2 : 1;
      p.dash = 0.16;
      p.inv = max(p.inv, 0.27);
      p.auto = 0.18;
      p.attuned = false;
      p.cd.wind = g.cooldown('wind');
      this.dashes++;
      g.send('slipstream', p, { end });
      g.sound('slipstream', p);
      this.m.sweep(from, end, 35, (e) => g.hit(e, 58, 'wind', 21, from));
      g.charge(2.1);
      if (withGale) this.wind = 0;
      else this.gainWind();
    }
    auto(aim) {
      const g = this.g,
        p = g.p,
        k = p.kind;
      if (!this.newHero) return false;
      const reach = k === 'wind' ? (this.wind === 2 ? 502 : 227) : k === 'specter' ? 343 : 483;
      const e = this.m.target(aim, reach);
      if (!e || this.locked) {
        p.auto = 0.046;
        return true;
      }
      const a = angle(p, e);
      p.cast = 1;
      p.swingAngle = a;
      p.face = e.x < p.x ? -1 : 1;
      p.auto = { wind: 0.383, specter: 0.54, summoner: 0.6 }[k] / (1 + 0.22 * g.rank('haste') + 0.013 * p.lv);
      if (k === 'wind') {
        p.combo = this.wind;
        if (this.wind === 2) this.cyclone(p, a);
        else {
          const sweep = this.wind === 1;
          this.slash(p, a, 'wind', sweep ? 154 : 222, sweep ? 1 : 0);
          this.m.area(p, 230, (m) => {
            const d = distance(m, p);
            if (m === e || d < 44 || cos(angle(p, m) - a) > (sweep && d < 168 ? 0.04 : 0.939))
              g.hit(m, (sweep ? 48 : 42) * (m.galeMark > g.time ? 1.6 : 1), 'wind', 45, p);
          });
          this.gainWind();
          g.sound('wind', p, 0.72);
        }
        g.charge(0.73);
      } else if (k === 'specter') {
        p.combo = (p.combo + 1) % 2;
        this.slash(p, a, 'specter', 146, p.combo ? 1 : 2);
        const end = offset(p, a, 361);
        this.form('shadeWave', p, 0.36, { a, end });
        this.m.sweep(p, end, 44 + g.rank('multi') * 14, (m) => this.brand(m, 59, p));
        if (g.rank('specter')) this.form('echo', e, 0.22, { a: a + PI });
        g.sound('specter', p, 0.71);
      } else {
        const seen = new Set();
        let target = e;
        for (let i = 0; target && i < 1 + g.rank('multi') + 2 * g.rank('summoner'); i++) {
          seen.add(target);
          this.ray(offset(p, a, 22), target, 'summoner');
          g.hit(target, i ? 19 : 31, 'summoner', 39, p);
          target = g.nearest(p, 475, seen);
        }
        g.sound('summoner', p, 0.71);
      }
      return true;
    }
    brand(e, n, from) {
      if (!valid(e)) return;
      const g = this.g;
      e.hex = (e.hex || 0) + 1;
      e.hexUntil = g.time + 4;
      if (e.hex >= 3) {
        e.hex = 0;
        this.pop(e, 'specter', 62);
        g.blast(e, 67, 47, 'specter', 55);
        this.souls = min(6, this.souls + 1);
        g.charge(1.1);
      }
      if (e.hp > 0) g.hit(e, n, 'specter', 31, from);
      if (e.hp <= 0) this.souls = min(6, this.souls + 1);
    }
    summonCircle(to, lesser = false) {
      const g = this.g;
      const f = this.form('haunt', to, lesser ? 2.8 : 4.7, { r: g.rank('haunt') ? 189 : 145, lesser });
      if (!lesser) this.ghost = f;
      g.sound('haunt', to, lesser ? 0.43 : 0.82);
      return f;
    }
    detonate(f) {
      if (!f || f.broken) return;
      const g = this.g,
        n = f.lesser ? 0 : this.souls;
      f.broken = true;
      f.life = 0;
      if (this.ghost === f) this.ghost = null;
      if (!f.lesser) {
        this.souls = 0;
        this.detonations++;
        if (n === 6) g.heal(6);
        if (g.rank('haunt')) g.heal(n * 2);
      }
      const r = f.r + 27;
      this.form('rift', f, 0.69, { r, kind: 'specter' });
      this.pop(f, 'specter', r, true);
      g.sound('blast', f, 0.78);
      this.m.area(f, r, (e) => {
        g.hit(e, 85 + n * 24 + (e.hex || 0) * 25, 'specter', 176, f);
        e.hex = 0;
      });
      g.charge(3 + n);
    }
    bond(kind) {
      const g = this.g;
      const pet = {
        kind,
        ...point(g.p),
        face: 1,
        clock: 0.13,
        life: kind === 'king' ? this.duration : 20 + 8 * g.rank('pact'),
        phase: this.summoned++ * 2.16,
        cast: 0,
        trail: [],
      };
      this.pets.push(pet);
      return pet;
    }
    command(aim) {
      const g = this.g,
        p = g.p,
        e = this.m.target(aim, 579);
      if (this.ultKind === 'menagerie' && this.active && this.pets.some((v) => v.kind === 'king'))
        this.surge = 1.4;
      const next = species.find((k) => !this.pets.some((a) => a.kind === k));
      if (next) this.bond(next);
      for (const pet of this.pets) {
        if (pet.kind !== 'king') pet.life = 20 + 8 * g.rank('pact');
        pet.clock = 0.03;
        pet.volley = true;
      }
      if (g.rank('pact')) p.shield = min(max(20 * g.rank('shield'), 16), p.shield + 8);
      this.focus = e;
      this.focusUntil = g.time + 3.9;
      this.surge = 1.45;
      this.pop(p, 'summoner', 92);
      g.sound('pact');
      this.form('bloom', p, 0.85, { r: 103, kind: 'summoner' });
      g.send('pact', p, { species: next });
    }
    ability(aim) {
      const g = this.g,
        p = g.p;
      if (p.kind === 'wind') return this.dash(aim);
      if (p.kind === 'specter' && this.ghost) {
        if (this.ghost.age >= 0.56) this.detonate(this.ghost);
        return;
      }
      p.cast = 1;
      p.cd[p.kind] = g.cooldown(p.kind);
      if (p.kind === 'specter') {
        const dest = aim || this.m.focus(null, 452) || offset(p, p.face < 0 ? PI : 0, 137);
        this.summonCircle(
          this.inside(distance(dest, p) > 457 ? offset(p, angle(p, dest), 457) : point(dest)),
        );
      } else this.command(aim);
      g.send('partyCast', p);
    }
    beginUltimate(id, time) {
      const g = this.g,
        p = g.p;
      this.elapsedUlt = this.duration = time;
      this.ultKind = id;
      this.finishes++;
      p.energy = 0;
      p.inv = max(p.inv, 1.3);
      if (g.rank('moon')) g.freeze(p, 533);
      g.send(id, p);
      g.sound(id);
    }
    ultimate(aim) {
      const g = this.g,
        p = g.p;
      if (p.kind === 'wind') {
        if (this.followTime > 0 || this.slip) return;
        if (!this.marked) {
          const target = this.m.target(aim, 527);
          if (!target) {
            g.send('noTarget', p);
            return;
          }
          this.followTime = 1.13;
          this.cyclone(p, angle(p, target));
          return;
        }
        this.finishWind();
      } else if (p.kind === 'specter') {
        const dest = this.ghost || this.m.focus(aim, 484) || p;
        const n = this.souls;
        this.beginUltimate('requiem', 1.66);
        p.shadeTime = this.duration;
        this.form('requiem', dest, 1.66, { r: 231, n });
        if (this.ghost) this.detonate(this.ghost);
        else if (n === 6) g.heal(6);
        this.souls = 0;
      } else {
        this.beginUltimate('menagerie', 7 + 3 * g.rank('menagerie') + 2 * g.rank('moon'));
        p.forestTime = this.duration;
        for (const k of species) if (!this.pets.some((pet) => pet.kind === k)) this.bond(k);
        for (const pet of this.pets) pet.life = max(pet.life, 20);
        this.bond('king');
        this.form('bloom', p, 1.3, { r: 227, kind: 'summoner' });
        this.pop(p, 'summoner', 214, true);
        g.blast(p, 214, 109, 'summoner', 155);
      }
    }
    finishWind() {
      const g = this.g,
        p = g.p,
        m = this.marked;
      if (!m) return;
      const dest = valid(m.target) ? m.target : m;
      this.beginUltimate('skybreak', 1.28);
      this.followTime = 0;
      this.link = null;
      this.wind = 0;
      p.windTime = this.duration;
      p.dash = 0;
      p.cast = 1;
      p.auto = 1.22;
      const end = this.inside(offset(dest, angle(p, dest), 34));
      this.form('slip', p, 0.37, { from: point(p), end, a: angle(p, dest), empowered: true });
      p.x = end.x;
      p.y = end.y;
      this.form('skybreak', dest, 1.28, { r: 184 });
      this.m.area(dest, 172, (e) => {
        if (e.kind !== 'boss' && e.kind !== 'crystal') {
          e.airStart = g.time;
          e.airUntil = g.time + 1.1;
          e.prep = e.ram = 0;
        }
      });
    }

    stepPets(dt) {
      const g = this.g,
        p = g.p;
      this.surge = max(0, this.surge - dt);
      if (this.focusUntil <= g.time || !valid(this.focus)) this.focus = null;
      const king = this.pets.some((a) => a.kind === 'king' && a.life > 0);
      for (const a of this.pets) {
        if (!(a.kind === 'fox' && p.kind === 'summoner')) a.life -= dt;
        if (a.life <= 0) continue;
        const spirit = a.kind === 'king',
          fox = a.kind === 'fox',
          bell = a.kind === 'bell';
        const haste = king ? 1.46 : 1,
          rate = haste * (this.surge > 0 ? 1.55 : 1);
        a.cast = max(0, a.cast - dt * 3.3);
        a.clock -= dt * rate;
        const enemy =
          (this.focus && distance(p, this.focus) < 649 && this.focus) || g.nearest(p, spirit ? 562 : 475);
        const seek = enemy && (fox || spirit);
        const ring = a.phase + g.time * (spirit ? 0.66 : 1.46);
        const home = seek
          ? offset(enemy, angle(enemy, p), spirit ? 59 : 25)
          : offset(p, ring, spirit ? 92 : 61);
        const d = distance(a, home),
          v = dt * min(815, (spirit ? 445 : fox ? 538 : 343) * haste + d * 0.76);
        if (distance(a, p) > 810) Object.assign(a, offset(p, ring, 70));
        else if (d > 0.1) {
          const f = min(1, v / d);
          a.x += (home.x - a.x) * f;
          a.y += (home.y - a.y) * f;
        }
        this.inside(a);
        if (enemy) a.face = enemy.x < a.x ? -1 : 1;
        else if (abs(home.x - a.x) > 5) a.face = home.x < a.x ? -1 : 1;
        a.trail.push(point(a));
        if (a.trail.length > 8) a.trail.shift();
        if (!enemy || a.clock > 0 || (seek && distance(a, enemy) > (spirit ? 128 : 72))) continue;
        const power =
          (1 + 0.2 * g.rank('summoner')) * (a.volley ? 1.44 : 1) * (p.kind === 'summoner' || king ? 1 : 0.68);
        a.volley = false;
        a.cast = 1;
        if (spirit) {
          a.clock = 1.35;
          this.form('bloom', a, 0.59, { r: 153, kind: 'summoner' });
          this.pop(a, 'summoner', 157);
          g.blast(a, 151, 87 * power, 'summoner', 58);
          if (g.rank('menagerie')) g.heal(3);
          g.sound('pact', a, 0.42);
        } else if (fox) {
          a.clock = 0.7;
          const dir = angle(a, enemy);
          this.slash(a, dir, 'tide', 71, 1, 0.22);
          this.m.area(a, 73, (e) => {
            if (e.kind !== 'boss' && e.kind !== 'crystal') e.freeze = max(e.freeze, 0.21);
            g.hit(e, 31 * power, 'frost', 32, a);
          });
        } else if (bell) {
          a.clock = 1.52;
          let e = enemy;
          const seen = new Set();
          let start = a;
          for (let i = 0; i < 3 && e; i++) {
            this.ray(start, e, 'summoner');
            seen.add(e);
            g.hit(e, 31 * power, 'summoner', 21, start);
            start = e;
            e = g.nearest(start, 169, seen);
          }
          if (a.nextHeal == null || a.nextHeal < g.time) {
            a.nextHeal = g.time + 5;
            g.heal(2);
          }
        } else {
          a.clock = 1.14;
          this.ray(a, enemy, 'fire');
          this.pop(enemy, 'fire', 61);
          g.blast(enemy, 71, 42 * power, 'fire', 45);
        }
        g.charge(0.44);
      }
      this.pets = this.pets.filter((v) => v.life > 0);
    }
    advance(f, dt) {
      const g = this.g,
        p = g.p;
      if (f.id === 'slip' && f === this.slip) {
        const k = min(1, f.age / 0.155),
          u = 1 - (1 - k) ** 2;
        p.x = f.from.x + (f.end.x - f.from.x) * u;
        p.y = f.from.y + (f.end.y - f.from.y) * u;
        if (k === 1) {
          this.slip = null;
          if (f.empowered || g.rank('wind')) {
            this.slash(f.end, 0, 'wind', 144, 3, 0.44);
            this.m.area(f.end, 139, (e) => {
              if (f.empowered) this.lift(e);
              g.hit(e, f.empowered ? 71 : 39, 'wind', 45, f.end);
            });
            if (f.empowered) this.cyclone(f.end, f.a);
          }
        }
      } else if (f.id === 'cyclone') {
        const prev = point(f);
        Object.assign(f, offset(f.origin, f.a, 547 * f.age));
        this.m.sweep(prev, f, f.r, (e) => {
          if (f.hits.has(e.id)) return;
          f.hits.add(e.id);
          this.lift(e, f.mini ? 0.56 : 1.18);
          g.hit(e, f.mini ? 35 : e.kind === 'boss' ? 132 : 72, 'wind', 25, f.origin);
          this.pop(e, 'wind', 31);
          g.charge(1.15);
        });
      } else if (f.id === 'skybreak') {
        if (f.age < 1.04 && f.tick <= 0) {
          f.tick = 0.125;
          const a = f.phase++ * 2.399;
          this.slash(offset(f, a, 104), a + PI, 'wind', 252, 0, 0.2);
          g.blast(f, f.r, 45 * (1 + 0.35 * g.rank('moon')), 'wind');
        }
        if (f.age >= 1.05 && !f.struck) {
          f.struck = true;
          this.pop(f, 'wind', 216, true);
          g.blast(f, 215, 256, 'wind', 275);
          this.form('rift', f, 0.7, { r: 222, kind: 'wind' });
          if (g.rank('skybreak')) for (let j = 0; j < 6; j++) this.cyclone(f, (j * TAU) / 6, true);
        }
      } else if (f.id === 'echo' && f.life <= 0) {
        this.slash(f, f.a, 'specter', 89, 2);
        g.blast(f, 81, 26, 'specter');
      } else if (f.id === 'haunt') {
        if (f.tick <= 0) {
          f.tick = 0.52;
          const target = g.nearest(f, f.r + 19);
          if (target) this.slash(target, g.time * 4, 'specter', 73, 1);
          this.m.area(f, f.r, (e) => {
            if (e.kind !== 'boss' && e.kind !== 'crystal') e.root = max(e.root, 0.38);
            this.brand(e, 17, f);
          });
        }
        if (f.life <= 0) this.detonate(f);
      } else if (f.id === 'requiem') {
        if (f.age < 0.93 && f.tick <= 0) {
          f.tick = 0.138;
          const a = f.phase++ * 2.4;
          this.slash(offset(f, a, 147), a + PI, 'specter', 326, 0, 0.23);
          this.m.area(f, f.r, (e) => {
            if (e.kind !== 'boss' && e.kind !== 'crystal') {
              e.x += (f.x - e.x) * 0.19;
              e.y += (f.y - e.y) * 0.19;
              e.root = 0.38;
            }
            g.hit(e, 41, 'specter');
          });
        }
        if (f.age >= 0.96 && !f.struck) {
          f.struck = true;
          this.pop(f, 'specter', 253, true);
          this.form('rift', f, 0.74, { r: 245, kind: 'specter' });
          g.blast(f, 243, (275 + f.n * 49) * (1 + 0.45 * g.rank('moon')), 'specter', 249);
          if (g.rank('requiem')) this.summonCircle(f, true);
        }
      } else if (f.id === 'wall' && f.life <= 0 && this.ward === f) this.ward = null;
    }
    update(dt) {
      const g = this.g,
        p = g.p;
      this.elapsedUlt = max(0, this.elapsedUlt - dt);
      for (const key of ['windTime', 'shadeTime', 'forestTime']) p[key] = max(0, p[key] - dt);
      if (this.stacksUntil < g.time) this.wind = 0;
      if (p.kind === 'wind') {
        this.flow = min(1, this.flow + min(distance(p, this.lastPos), 32) / 1920);
        if (this.flow === 1 && p.shield < 12) {
          p.shield = 12;
          this.flow = 0;
          g.send('shield', p);
        }
      }
      this.lastPos = point(p);
      if (this.link && this.link.until < g.time) this.link = null;
      for (const e of g.enemies) if (e.hex && e.hexUntil < g.time) e.hex = 0;
      this.stepPets(dt);
      const n = this.forms.length;
      for (let i = 0; i < n; i++) {
        const f = this.forms[i];
        if (f.life <= 0) continue;
        f.age += dt;
        f.life -= dt;
        f.tick -= dt;
        this.advance(f, dt);
      }
      this.forms = this.forms.filter((f) => f.life > 0);
      if (this.followTime > 0) {
        this.followTime -= dt;
        if (this.marked && p.kind === 'wind' && !this.slip) this.finishWind();
      }
    }
  }
  Object.assign(out, { Party, info, talents });
})(typeof module === 'object' && module.exports ? module.exports : (window.PartyKit = {}));

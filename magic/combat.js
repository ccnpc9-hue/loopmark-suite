// Starfall • fixed-step, renderer-independent combat. Coordinates are in shrine space.
(function (out) {
  'use strict';
  const TAU = Math.PI * 2,
    { sin, cos, atan2, hypot, min, max, abs, floor } = Math;
  const clamp = (v, a, b) => max(a, min(b, v)),
    sq = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const angle = (a, b) => atan2(b.y - a.y, b.x - a.x);
  const offset = (p, a, d) => ({ x: p.x + cos(a) * d, y: p.y + sin(a) * d });
  const bounds = { left: 124, right: 1796, top: 156, bottom: 940 };
  function inside(p, inset = 0) {
    p.x = clamp(p.x, bounds.left + inset, bounds.right - inset);
    p.y = clamp(p.y, bounds.top + inset, bounds.bottom - inset);
    return p;
  }
  const waves = ['幽林初醒', '长夜行军', '绯月狂潮', '蚀月鹿王'];
  const phases = [0, 40, 85, 135];
  const { Arsenal, spells, extras } =
    typeof module === 'object' && module.exports ? require('./arcana.js') : window.Arcana;
  const { Party, info, talents } =
    typeof module === 'object' && module.exports ? require('./party.js') : window.PartyKit;
  const mages = {
    fire: {
      name: '伊格尼斯',
      title: '余烬术士',
      spell: '天火陨星',
      base: '熔岩火球',
      icon: 'meteor',
      color: '#ffb868',
      other: 'storm',
      desc: '投出爆裂火球，点燃成群的敌人。召唤陨星，在地面留下燃烧法阵。',
    },
    storm: {
      name: '维拉',
      title: '星磁法师',
      spell: '磁力奇点',
      base: '连锁闪电',
      icon: 'field',
      color: '#78e6ff',
      other: 'fire',
      desc: '召唤闪电，在敌人之间跳跃。制造磁力旋涡，将周围的敌人拖向中心。',
    },
    light: {
      name: '曜白',
      title: '圣辉剑士',
      spell: '逐光连斩',
      base: '流光剑舞',
      icon: 'flashstep',
      color: '#ffe49a',
      desc: '两次弧斩后斩出贯穿剑气。突进命中可连续追击，斩落沿途弹幕。',
    },
  };
  Object.assign(mages, info);
  // Upgrade descriptions are also the source for the field guide.
  const upgrades = {
    multi: ['流星分岔', '强化普攻的数量或覆盖范围。适用于全部六位角色。', 2, '双生'],
    orbit: ['星轨守卫', '增加 1 颗环身星体，交替附加燃烧与感电。', 3, '召唤'],
    fire: ['余烬花开', '火球命中后分裂出 3 颗追踪火种。', 1, '余烬'],
    storm: ['回响电弧', '雷击末端追加一次折返电弧，对目标造成双倍伤害。', 1, '星磁'],
    meteor: ['陨星群落', '陨星落地时，在周围追加 3 颗小陨星。', 1, '余烬'],
    field: ['潮汐坍缩', '奇点和日核牵引范围扩大 35%，伤害提高 40%。', 1, '星磁'],
    frost: ['霜华踏雪', '每次闪避在原地绽放冰晶，冻结周围敌人 2 秒。', 1, '冰霜'],
    thorn: ['荆棘之森', '每隔 5 秒，在敌群中绽放荆棘并定身。每级增加一簇。', 2, '自然'],
    haste: ['时间涟漪', '普攻速度提高 22%，角色技能冷却缩短 12%，秘法冷却缩短 8%。', 3, '双生'],
    crit: ['破晓之锋', '暴击率提高 15 个百分点。暴击伤害为普通伤害的 2 倍。', 3, '双生'],
    dash: ['逐风之羽', '移速提高 12%，闪避冷却缩短 25%。', 2, '身法'],
    shield: ['月光庇护', '立即获得 20 点护盾。每隔 12 秒补满护盾。', 2, '守护'],
    magnet: ['群星牵引', '拾取范围扩大 80%，获取经验提高 25%。立即收集所有星晶。', 1, '成长'],
    heal: ['赤心之契', '最大生命提高 25 点，立即恢复 45 点生命。', 3, '守护'],
    switch: ['两仪回旋', '换下火雷法师时留下 2 秒法阵，其他角色迸发八道剑气。', 1, '双生'],
    nova: ['炎雷共振', '燃烧与感电碰撞时，爆炸范围扩大 40%，伤害提高 50%。', 2, '共鸣'],
    sun: ['恒星余晖', '日核坍缩时分裂出 8 颗追踪星火，并回复 6 点生命。', 1, '共鸣'],
    phoenix: ['不死鸟之心', '受到致命伤时复生一次，恢复 60% 生命并焚烧周围敌人。', 1, '传说'],
    crown: ['晨星王冠', '所有伤害提高 30%，终极技能的充能速度提高 30%。', 1, '传说'],
    moon: ['月蚀之瞳', '终极技能冻结周围敌人，并延长召唤时间或强化终结伤害。', 1, '传说'],
  };
  Object.assign(upgrades, extras, talents);
  for (const [id, spell] of Object.entries(spells)) upgrades[id] = [spell.name, spell.desc, 1, '秘法'];
  const stats = {
    // radius, hp, speed, contact damage, experience
    imp: [12, 26, 69, 7, 1],
    bat: [12, 18, 126, 6, 1],
    archer: [15, 45, 62, 8, 2],
    brute: [22, 145, 58, 13, 3],
    wisp: [10, 24, 96, 6, 1],
    boss: [48, 11200, 69, 17, 0],
    crystal: [22, 265, 0, 0, 0],
  };
  const names = {
    imp: '棘角妖',
    bat: '夜翼蝠',
    archer: '咒术师',
    brute: '岩甲兽',
    wisp: '暗灵',
    boss: '蚀月鹿王',
    crystal: '蚀月晶',
  };
  const relics = ['phoenix', 'crown', 'moon'];
  class Run {
    constructor(hero = 'fire', mode = 'normal', seed = Date.now(), seal = 'dragon') {
      this.seed = seed >>> 0;
      this.mode = mode;
      this.practice = mode === 'practice';
      this.start = hero;
      this.time = 0;
      this.phase = 0;
      this.state = 'play';
      this.id = 0;
      this.p = {
        kind: hero,
        x: 960,
        y: 515,
        r: 16,
        face: 1,
        cast: 0,
        move: 0,
        hit: 0,
        seed: 0,
        hp: 100,
        max: 100,
        shield: 0,
        cd: { fire: 0, storm: 0, dash: 0, switch: 0 },
        inv: 0,
        dx: 1,
        dy: 0,
        dash: 0,
        auto: 0.35,
        energy: 0,
        ult: 0,
        duet: null,
        lv: 1,
        xp: 0,
        need: 6,
      };
      this.magic = new Arsenal(this, seal);
      if (this.practice) this.p.energy = 100;
      this.learnSeal = false;
      this.enemies = [];
      this.shots = [];
      this.areas = [];
      this.items = [];
      this.events = [];
      this.orbs = [];
      this.talents = {};
      this.wear = Object.fromEntries(Object.keys(mages).map((k) => [k, { lost: 0, stage: 0 }]));
      this.p.wear = 0;
      this.party = new Party(this, bounds);
      this.kills = 0;
      this.damage = 0;
      this.combos = 0;
      this.reactions = 0;
      this.collected = 0;
      this.rerolls = 2;
      this.options = [];
      this.nextSpawn = 1.15;
      this.nextElite = 25;
      this.nextShrine = 29;
      this.thorn = 0;
      this.ward = 0;
      this.crossings = 0;
      this.hearts = 0;
      this.gather = 0;
      this.ultShot = 0;
      this.hard = mode === 'hard';
      this.boss = null;
      this.shrine = null;
      this.revived = false;
      this.lastCombo = -20;
      this.lastHurt = -20;
      for (let i = 0; i < 8; i++)
        this.spawn('imp', false, inside(offset(this.p, (i * TAU) / 8 + 0.12, 255 + this.rand() * 105)));
      this.send('wave', this.p, { phase: 0 });
    }
    rand() {
      this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
      return this.seed / 4294967296;
    }
    pick(arr) {
      return arr[floor(this.rand() * arr.length)];
    }
    send(type, at, props) {
      this.events.push({ type, x: at.x, y: at.y, ...props });
    }
    sound(id, at = this.p, power = 1) {
      this.send('sound', at, { id, power });
    }
    rank(k) {
      return this.talents[k] || 0;
    }
    cooldown(id) {
      const special = this.party.cooldown(id);
      if (special !== null) return special;
      if (this.practice && id !== 'seal') return id === 'switch' ? 0.24 : id === 'dash' ? 0.6 : 1.3;
      if (id === 'light') return 4.2 * (1 - 0.12 * this.rank('haste'));
      if (id === 'seal') return this.magic.cd();
      return id === 'dash'
        ? 2.25 * (1 - 0.25 * this.rank('dash'))
        : id === 'switch'
          ? 1.3
          : 8 * (1 - 0.12 * this.rank('haste'));
    }
    get ultDuration() {
      return 6 + 3 * this.rank('moon');
    }
    get radius() {
      return 110 * (1 + 0.35 * this.rank('field'));
    }
    get orbCount() {
      return this.rank('orbit');
    }
    get isBoss() {
      return Boolean(this.boss && this.boss.hp > 0);
    }
    get crit() {
      return 0.08 + 0.15 * this.rank('crit');
    }
    get target() {
      return this.nearest(this.p, 490);
    }
    nearest(pos, range, omit = null) {
      let best = null,
        d = range * range;
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.veil || e.appear > 0.18 || omit?.has(e)) continue;
        const s = sq(pos, e);
        if (s < d) {
          best = e;
          d = s;
        }
      }
      return best;
    }
    spawn(kind, elite = false, pos) {
      const p = this.p;
      if (!pos) {
        for (let n = 0; n < 14; n++) {
          pos = inside(offset(p, this.rand() * TAU, 440 + this.rand() * 235), 2);
          if (sq(pos, p) > 340 ** 2 && !this.enemies.some((e) => sq(pos, e) < 30 ** 2)) break;
        }
        if (sq(pos, p) < 230 ** 2) pos = inside(offset(p, angle(p, { x: 960, y: 540 }), 430));
      }
      const [r, hp, speed, damage, xp] = stats[kind],
        isBoss = kind === 'boss';
      const life =
        hp * (isBoss ? 1 : 1 + min(this.time, 150) * 0.006) * (elite ? 3 : 1) * (this.hard ? 1.63 : 1);
      const e = {
        kind,
        ...pos,
        id: ++this.id,
        r: r * (elite ? 1.28 : 1),
        hp: life,
        max: life,
        face: 1,
        move: 0,
        cast: 0,
        hit: 0,
        speed: speed * (0.9 + 0.2 * this.rand()) * (elite ? 1.13 : 1) * (this.hard ? 1.23 : 1),
        damage,
        xp: xp * (elite ? 3 : 1),
        seed: this.rand() * 100,
        elite,
        appear: isBoss ? 1.35 : 0.54,
        clock: 1.6 + this.rand() * 1.5,
        pushX: 0,
        pushY: 0,
        burn: 0,
        zap: 0,
        freeze: 0,
        root: 0,
        tick: 0,
        ram: 0,
        prep: 0,
        cycle: 0,
      };
      this.enemies.push(e);
      return e;
    }
    advanceWave() {
      const t = this.time;
      if (this.practice) {
        if (t >= this.nextSpawn) {
          this.nextSpawn = t + 0.46;
          for (let i = 0; i < 4 && this.enemies.length < 48; i++) {
            const e = this.spawn(
              this.pick(['imp', 'imp', 'bat', 'wisp', 'archer', 'brute']),
              false,
              inside(offset(this.p, this.rand() * TAU, 245 + this.rand() * 173)),
            );
            e.hp = e.max = Math.round(e.max * 1.3);
            e.speed *= 0.78;
          }
        }
        if (this.p.lightTime <= 0 && this.p.ult <= 0 && !this.party.active) this.p.energy = 100;
        return;
      }
      if (t >= phases[this.phase + 1]) {
        this.phase++;
        if (this.phase === 3) {
          const pos = inside(offset(this.p, angle(this.p, { x: 960, y: 510 }), 302), 70);
          this.boss = this.spawn('boss', false, pos);
          this.boss.clock = 0.64;
          this.send('portal', pos, { r: 100 });
          this.sound('roar');
          this.gather = 2;
          this.heal(18);
          this.shrine = null;
        } else {
          this.gather = 1.5;
          this.sound('confirm');
          for (let i = 0; i < 13; i++)
            this.spawn(this.phase === 1 ? 'bat' : 'wisp', false, inside(offset(this.p, (i * TAU) / 13, 400)));
        }
        this.send('wave', this.p, { phase: this.phase });
      }
      if (t >= this.nextSpawn) {
        this.nextSpawn = t + (this.phase === 3 ? 3.5 : max(0.34, 0.95 - t * 0.0047)) * (this.hard ? 0.84 : 1);
        const count =
          this.phase === 3
            ? 3
            : 2 +
              Number(this.rand() < 0.38) +
              Number(t > 76) +
              Number(this.magic.extra.length > 0) +
              Number(this.magic.extra.length > 1 && t > 67);
        const pool =
          this.phase === 3
            ? ['imp', 'wisp', 'bat']
            : t < 8
              ? ['imp']
              : t < 18
                ? ['imp', 'imp', 'bat']
                : t < 40
                  ? ['imp', 'imp', 'bat', 'imp', 'archer']
                  : t < 85
                    ? ['imp', 'bat', 'archer', 'brute', 'imp', 'imp', 'bat']
                    : ['wisp', 'archer', 'imp', 'wisp', 'bat', 'imp', 'brute', 'bat', 'imp'];
        for (let i = 0; i < count && this.enemies.length < 125; i++) this.spawn(this.pick(pool));
      }
      if (t >= this.nextElite && this.phase < 3) {
        this.nextElite += 26;
        this.spawn(this.phase === 1 ? 'archer' : 'brute', true);
      }
      if (t >= this.nextShrine && this.phase < 3) {
        this.nextShrine += 65;
        const pos = inside(
          offset(this.p, angle(this.p, { x: 960, y: 510 }) + (this.rand() - 0.5) * 1.6, 290),
          95,
        );
        this.shrine = { ...pos, t: 26, charge: 0 };
        this.send('shrine', pos);
        this.sound('shrine');
      }
    }
    choose(relic = false, reroll = false) {
      this.state = 'choice';
      this.relic = relic;
      this.learnSeal =
        !relic && [3, 6, 9].includes(this.p.lv) && this.magic.extra.length < [3, 6, 9].indexOf(this.p.lv) + 1;
      const u = Object.keys(upgrades).filter((k) => {
        if (this.learnSeal) return !!spells[k] && k !== this.magic.selected && !this.rank(k);
        if (spells[k]) return false;
        return this.rank(k) < upgrades[k][2] && relics.includes(k) === relic;
      });
      if (!u.length) {
        this.heal(40);
        this.state = 'play';
        return;
      }
      const fresh = u.filter((k) => !reroll || !this.options.includes(k));
      const list = fresh.length >= 3 ? fresh : u;
      this.options = [];
      while (this.options.length < 3 && list.length) {
        let id = this.pick(list);
        if (!this.options.length && !relic) {
          const attack = list.filter((k) =>
            ['multi', 'haste', 'orbit', 'crit', 'thorn', this.p.kind].includes(k),
          );
          if (attack.length) id = this.pick(attack);
        }
        this.options.push(id);
        list.splice(list.indexOf(id), 1);
      }
      this.send('choice', this.p);
      this.sound(reroll ? 'click' : 'level');
    }
    reroll() {
      if (this.state === 'choice' && !this.relic && this.rerolls > 0) {
        this.rerolls--;
        this.choose(false, true);
      }
    }
    take(id) {
      if (this.state !== 'choice' || !this.options.includes(id)) return;
      this.talents[id] = this.rank(id) + 1;
      this.options = [];
      const p = this.p;
      if (spells[id]) this.magic.learn(id);
      this.learnSeal = false;
      if (id === 'heal') {
        p.max += 25;
        this.heal(45);
      }
      if (id === 'magnet') this.gather = 2;
      if (id === 'shield') {
        p.shield = 20 * this.rank(id);
        this.ward = 12;
      }
      if (id === 'orbit') this.orbs.push({ x: p.x, y: p.y, cd: 0, kind: p.kind });
      if (id === 'thorn') this.thorn = 0.2;
      this.state = 'play';
      p.inv = max(p.inv, 0.55);
      this.sound('confirm');
      this.send('up', p, { icon: id });
    }
    heal(n) {
      const p = this.p,
        amt = min(p.max - p.hp, n);
      if (amt > 0) {
        p.hp += amt;
        this.send('number', p, { label: '+' + amt, kind: 'heal' });
        this.sound('heal');
      }
    }
    charge(v) {
      if (this.p.ult > 0 || this.p.lightTime > 0 || this.party.active) return;
      const old = this.p.energy;
      this.p.energy = min(100, old + v * (1 + 0.3 * this.rank('crown')));
      if (old < 100 && this.p.energy === 100) {
        this.send('charged', this.p);
        this.sound('charged');
      }
    }
    setWear(stage) {
      const p = this.p,
        item = this.wear[p.kind];
      if (stage !== item.stage) {
        item.stage = stage;
        p.wear = stage;
        this.send('wear', p, { stage, kind: p.kind });
        this.sound(stage === 0 ? 'heal' : 'deflect', p, 0.65);
      }
    }
    cycleWear() {
      if (this.practice && this.state === 'play') this.setWear((this.p.wear + 1) % 3);
    }
    hurt(n, at) {
      const p = this.p;
      if (this.practice || p.inv > 0 || this.state !== 'play') return;
      n = Math.round(n * (this.hard ? 1.35 : 1));
      p.inv = 0.77;
      p.hit = 0.3;
      this.lastHurt = this.time;
      const block = min(n, p.shield);
      p.shield -= block;
      const hpLost = min(p.hp, n - block);
      p.hp -= hpLost;
      const item = this.wear[p.kind];
      item.lost += hpLost;
      this.setWear(item.lost >= 60 ? 2 : item.lost >= 25 ? 1 : 0);
      this.send('hurt', p, { n, block, from: angle(p, at) });
      this.sound('hurt');
      if (p.hp <= 0) {
        if (this.rank('phoenix') && !this.revived) {
          this.revived = true;
          this.heal(Math.round(p.max * 0.6));
          p.inv = 2.8;
          this.blast(p, 265, 220, 'fire', 360);
          this.send('revive', p);
          this.sound('revive');
        } else this.finish(false);
      }
    }
    finish(win) {
      this.state = win ? 'win' : 'loss';
      this.send('end', this.p, { win });
      this.sound(win ? 'victory' : 'defeat');
    }
    hit(e, n, kind = '', knock = 0, source = this.p, dot = false) {
      if (!e || e.hp <= 0 || e.veil || e.appear > 0.18) return;
      const crit = !dot && this.rand() < this.crit;
      n = Math.round(n * (crit ? 2 : 1) * (1 + 0.3 * this.rank('crown')) * (1 + 0.038 * (this.p.lv - 1)));
      // When the lunar ward appears, switch targets immediately, even within the same chain.
      const eclipse = e.kind === 'boss' && !e.enraged && e.hp - n <= e.max * 0.52;
      if (eclipse) n = Math.ceil(e.hp - e.max * 0.52);
      this.damage += min(Math.ceil(e.hp), n);
      e.hp -= n;
      e.hit = dot ? 0.045 : 0.115;
      if (knock) {
        const a = angle(source, e),
          force = knock * (e.kind === 'boss' ? 0.05 : e.elite ? 0.38 : 1);
        e.pushX += cos(a) * force;
        e.pushY += sin(a) * force;
      }
      if (!dot || e.hp <= 0 || e.kind === 'boss')
        this.send('number', e, { label: n, kind, crit, r: e.r, id: e.id });
      if (!dot) this.send('hit', e, { kind, crit });
      if (eclipse) {
        this.eclipse(e);
        return;
      }
      if (e.hp <= 0) {
        this.kills++;
        this.charge(0.7);
        this.send('die', e, { r: e.r, kind: e.kind, elite: e.elite });
        this.sound('kill', e, 0.44);
        if (e.kind === 'boss') {
          if (this.state === 'play') this.finish(true);
          return;
        }
        if (e.kind === 'crystal') {
          this.sound('frost', e);
          this.send('blast', e, { kind: 'shade', r: 77 });
          this.charge(9);
          if (--this.boss.veil === 0) {
            const b = this.boss;
            b.enraged = true;
            b.clock = 0.77;
            b.cycle = 1;
            this.send('rage', b);
            this.sound('roar', b);
            for (const id of Object.keys(this.p.cd)) this.p.cd[id] = 0;
          }
          return;
        }
        if (this.practice) return;
        this.items.push({ x: e.x, y: e.y, value: e.xp, v: 0, age: 0, id: e.id });
        if (e.elite || (this.kills % (this.hard ? 135 : 84) === 0 && this.hearts < 4)) {
          this.items.push({ x: e.x + 14, y: e.y, heal: true, v: 0, age: 0, id: e.id + 0.5 });
          this.hearts++;
        }
        return;
      }
      if (dot || !['fire', 'storm'].includes(kind)) return;
      const react = kind === 'fire' ? e.zap > 0 : e.burn > 0;
      if (react) {
        e.burn = e.zap = 0;
        this.reactions++;
        this.charge(1.3);
        const rank = this.rank('nova');
        const radius = 72 * (1 + 0.4 * rank);
        this.send('reaction', e, { r: radius });
        this.sound('chain', e, 0.6);
        this.blast(e, radius, 35 * (1 + 0.5 * rank), 'sun', 80);
      } else if (kind === 'fire') {
        e.burn = 3;
        e.tick = min(0.55, e.tick || 0.55);
      } else e.zap = 3.5;
    }
    blast(pos, r, damage, kind = '', push = 0, dot = false) {
      for (const e of this.enemies)
        if (e.hp > 0 && sq(pos, e) < (r + e.r) ** 2) this.hit(e, damage, kind, push, pos, dot);
    }
    projectile(start, a, kind = 'fire', dmg = 26, speed = 550, extra = {}) {
      this.shots.push({ x: start.x, y: start.y, kind, a, dmg, speed, life: 1.3, r: 9, age: 0, ...extra });
    }
    chain(start, first, count, dmg, kind = 'storm') {
      let e = first;
      const points = [{ ...start }],
        seen = new Set();
      for (let i = 0; i < count && e; i++) {
        points.push({ x: e.x, y: e.y });
        seen.add(e);
        this.hit(e, dmg * (i === 0 ? 1 : 0.78), kind, 55, start);
        if (i < count - 1) e = this.nearest(e, 175, seen);
      }
      if (this.rank('storm') && kind === 'storm') {
        const last = points[points.length - 1],
          back = this.nearest(last, 240);
        if (back) {
          points.push({ x: back.x, y: back.y });
          this.hit(back, dmg * 2, kind);
        }
      }
      this.send('arc', start, { points, kind });
      this.sound('bolt', start, 0.78);
    }
    shoot(aim) {
      const p = this.p;
      if (this.party.auto(aim)) return;
      if (p.kind === 'light') {
        this.magic.slash(aim);
        return;
      }
      let e = this.target;
      if (!e) return;
      if (aim) {
        const preferred = this.nearest(aim, 150);
        if (preferred && sq(preferred, p) < 510 ** 2) e = preferred;
      }
      p.face = e.x < p.x ? -1 : 1;
      p.cast = 1;
      p.auto = (p.kind === 'fire' ? 0.49 : 0.55) / (1 + 0.22 * this.rank('haste') + 0.013 * p.lv);
      const start = { x: p.x + p.face * 23, y: p.y - 21 };
      if (p.kind === 'storm') {
        this.chain(start, e, 3 + this.rank('multi') * 2, 29);
      } else {
        const a = angle(start, e);
        this.projectile(start, a, 'fire', 36, 595, { target: e });
        const omitted = new Set([e]);
        for (let i = 0; i < this.rank('multi'); i++) {
          const next = this.nearest(p, 490, omitted) || e;
          omitted.add(next);
          this.projectile(start, angle(start, next) + (i ? -0.32 : 0.32), 'fire', 26, 535, { target: next });
        }
        this.sound('fire', p, 0.82);
      }
    }

    stepPlayer(dt, input) {
      const p = this.p;
      for (const k in p.cd) p.cd[k] = max(0, p.cd[k] - dt);
      for (const k of ['auto', 'inv', 'hit', 'dash', 'ult']) p[k] = max(0, p[k] - dt);
      p.cast = max(0, p.cast - dt * 4.4);
      const l = hypot(input.x, input.y) || 0;
      p.move = min(1, l);
      if (l && p.dash === 0) {
        p.dx = input.x / l;
        p.dy = input.y / l;
        if (abs(input.x) > 0.05 && p.cast < 0.6) p.face = Math.sign(input.x);
      }
      if (input.dash && p.cd.dash === 0 && !p.cutting && !this.party.locked) {
        p.cd.dash = this.cooldown('dash');
        p.dash = 0.155;
        p.inv = 0.36;
        p.attuned = false;
        if (!l && input.aim) {
          const a = angle(p, input.aim);
          p.dx = cos(a);
          p.dy = sin(a);
        }
        this.sound('dash');
        this.send('dash', p, { kind: p.kind, dx: p.dx, dy: p.dy });
        if (this.rank('frost')) this.freeze(p, 135);
      }
      const v =
        p.cutting || this.party.locked
          ? 0
          : p.dash > 0
            ? 1010
            : (p.kind === 'wind' ? 234 : p.kind === 'light' || p.kind === 'specter' ? 222 : 202) *
              (1 + 0.12 * this.rank('dash')) *
              p.move;
      p.x += p.dx * dt * v;
      p.y += p.dy * dt * v;
      inside(p);
      const swapTo = input.hero || (input.swap || input.blade ? this.magic.nextHero(!!input.blade) : null);
      if (
        Object.hasOwn(mages, swapTo) &&
        swapTo !== p.kind &&
        !p.cd.switch &&
        !p.cutting &&
        !this.party.locked
      ) {
        const prev = p.kind;
        if (mages[prev].other) this.magic.lastMage = prev;
        else this.magic.lastGuest = prev;
        if (this.rank('switch')) {
          if (mages[prev].other) this.ground(prev, p, 2, 84, true);
          else
            for (let i = 0; i < 8; i++)
              this.magic.create('crescent', p, 0.45, {
                source: { x: p.x, y: p.y },
                a: (i * TAU) / 8,
                speed: 735,
                hits: new Set(),
                scale: 0.68,
              });
        }
        p.kind = swapTo;
        p.wear = this.wear[swapTo].stage;
        p.cast = 0;
        this.party.entered(swapTo);
        p.cd.switch = this.cooldown('switch');
        p.auto = 0;
        p.inv = max(p.inv, 0.28);
        this.send('swap', p, { kind: p.kind });
        this.sound('switch');
        this.blast(p, 103, 18, p.kind, 195);
      }
      if (input.wall) this.party.block(input.aim);
      if (input.cast && !this.party.locked && (!p.cd[p.kind] || (p.kind === 'specter' && this.party.ghost))) {
        if (p.kind === 'light') this.magic.step(input.target || input.aim);
        else if (this.party.newHero) this.party.ability(input.target || input.aim);
        else this.cast(input.target);
      }
      if (input.ult && p.energy >= 100 && this.party.newHero) this.party.ultimate(input.aim);
      else if (input.ult && p.energy >= 100 && p.kind === 'light') this.magic.judge(input.aim);
      else if (input.ult && p.energy >= 100) {
        p.ult = this.ultDuration;
        p.duet = { caster: p.kind, start: this.time };
        p.energy = 0;
        p.inv = max(p.inv, 1.25);
        this.ultShot = 0;
        if (this.rank('moon')) this.freeze(p, 570);
        this.send('ult', p, { kind: p.kind });
        this.sound('ult');
        this.blast(p, 260, 95, 'sun', 200);
      }
      this.magic.update(dt, input);
      this.party.update(dt);
      if (!p.auto && !p.cutting) this.shoot(input.aim);
      if (p.ult > 0) {
        this.ultShot -= dt;
        if (this.ultShot <= 0) {
          this.ultShot = 0.26;
          const a = this.time * 3.6;
          for (let i = 0; i < 2; i++) {
            const origin = offset(p, a + i * Math.PI, 77),
              e = this.nearest(origin, 480);
            if (!e) continue;
            if (i) this.chain(origin, e, 4, 27);
            else this.projectile(origin, angle(origin, e), 'fire', 45, 590, { target: e });
          }
        }
      }
      for (let i = 0; i < this.orbs.length; i++) {
        const o = this.orbs[i],
          pos = offset(p, this.time * 2.7 + (i * TAU) / this.orbCount, 81);
        Object.assign(o, pos);
        o.kind = (floor((this.time * 2.7) / TAU) + i) % 2 ? 'storm' : 'fire';
        o.cd -= dt;
        if (o.cd <= 0) {
          this.blast(o, 21, 22, o.kind, 85);
          o.cd = 0.16;
        }
      }
      this.ward -= dt;
      if (this.rank('shield') && this.ward <= 0) {
        this.ward = 12;
        p.shield = 20 * this.rank('shield');
        this.send('shield', p);
      }
      this.thorn -= dt;
      if (this.rank('thorn') && this.thorn <= 0) {
        this.thorn = 5;
        const seen = new Set();
        for (let i = 0; i < this.rank('thorn'); i++) {
          const e = this.nearest(p, 455, seen);
          if (!e) break;
          this.send('thorn', e, { r: 99 });
          this.sound('thorn', e, 0.56);
          for (const near of this.enemies)
            if (sq(e, near) < 110 ** 2) {
              seen.add(near);
              if (near.kind !== 'boss') near.root = 1.85;
            }
          this.blast(e, 99, 76, 'thorn');
        }
      }
    }
    freeze(p, r) {
      this.send('freeze', p, { r });
      this.sound('frost', p, 0.7);
      for (const e of this.enemies) if (sq(p, e) < r * r && e.kind !== 'boss') e.freeze = 2;
      this.blast(p, r, 43, 'frost');
    }
    cast(target) {
      const p = this.p,
        kind = p.kind;
      const other = this.areas.find(
        (a) =>
          a.life > 0 && a.team === 'ally' && a.kind === mages[kind].other && !a.minor && sq(a, p) < 480 ** 2,
      );
      let dest = target || other || this.nearest(p, 392) || offset(p, p.face === 1 ? 0 : Math.PI, 130);
      if (sq(dest, p) > 440 ** 2) dest = offset(p, angle(p, dest), 440);
      dest = inside({ x: dest.x, y: dest.y });
      p.face = dest.x < p.x ? -1 : 1;
      p.cast = 1;
      p.cd[kind] = this.cooldown(kind);
      this.ground(kind, dest, 4.5, kind === 'fire' ? 100 : this.radius);
      this.send('cast', p, { kind, to: dest });
      this.sound(kind === 'fire' ? 'meteor' : 'field', dest);
    }
    ground(kind, pos, life, r, minor = false) {
      this.areas.push({
        x: pos.x,
        y: pos.y,
        r,
        kind,
        minor,
        life,
        span: life,
        delay: kind === 'fire' && !minor ? 0.56 : 0,
        age: 0,
        tick: 0,
        team: 'ally',
      });
    }
    combine(a, b) {
      a.life = b.life = 0;
      const pos = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      this.ground('sun', pos, 2.85, this.radius * 1.36);
      this.lastCombo = this.time;
      this.combos++;
      this.charge(12);
      this.send('combo', pos, { r: this.radius * 1.36 });
      this.sound('combo', pos);
    }
    cross(a) {
      const p = this.p;
      if (p.dash <= 0 || p.attuned || a.used || a.minor || sq(a, p) > a.r * a.r) return;
      p.attuned = a.used = true;
      this.crossings++;
      this.charge(4);
      const kind = a.kind,
        dir = atan2(p.dy, p.dx),
        sun = kind === 'sun';
      this.send('cross', p, { kind, r: 90 });
      this.sound(sun ? 'combo' : 'switch', p, 0.74);
      if (kind !== 'storm') {
        const spawn = offset(p, dir, 15);
        this.projectile(spawn, dir, kind, sun ? 155 : 88, 548, {
          bird: true,
          r: 54,
          life: 1.16,
          pierced: new Set(),
        });
      }
      if (kind !== 'fire') {
        const selected = new Set();
        const origin = { x: p.x, y: p.y - 12 };
        for (let i = 0; i < (sun ? 7 : 5); i++) {
          const target = this.nearest(p, 377, selected);
          if (!target) break;
          selected.add(target);
          this.send('arc', origin, { kind: 'storm', points: [origin, { x: target.x, y: target.y }] });
          this.hit(target, sun ? 88 : 57, 'storm', 75, origin);
        }
        this.sound('bolt', p);
      }
    }
    updateAreas(dt) {
      for (const a of this.areas) {
        if (a.life <= 0) continue;
        a.age += dt;
        a.tick -= dt;
        if (a.delay > 0) {
          a.delay -= dt;
          if (a.delay > 0) continue;
          if (a.team === 'ally') {
            this.send('blast', a, { r: a.r, kind: a.kind, heavy: !a.minor });
            this.sound('blast', a, a.minor ? 0.5 : 1);
            this.blast(a, a.r, a.minor ? 62 : 102, 'fire', 115);
            if (!a.minor && this.rank('meteor')) {
              for (let i = 0; i < 3; i++) {
                const pos = inside(offset(a, (i * TAU) / 3 + this.time, 99));
                this.ground('fire', pos, 1.15, 61, true);
                this.areas.at(-1).delay = 0.18 + 0.12 * i;
              }
            }
          }
        }
        a.life -= dt;
        if (a.team === 'enemy') {
          if (!a.used) {
            a.used = true;
            this.send('slam', a, { r: a.r });
            this.sound('slam', a, 0.87);
            if (sq(a, this.p) < (a.r + 6) ** 2) this.hurt(a.damage, a);
          }
          continue;
        }
        this.cross(a);
        const sun = a.kind === 'sun',
          mag = a.kind === 'storm';
        if (!sun) {
          const b = this.areas.find(
            (b) =>
              b !== a &&
              b.team === 'ally' &&
              b.life > 0 &&
              b.delay <= 0 &&
              b.kind === mages[a.kind].other &&
              !(a.minor && b.minor) &&
              sq(a, b) < ((a.r + b.r) * 0.79) ** 2,
          );
          if (b) {
            this.combine(a, b);
            continue;
          }
        }
        if (mag || sun) {
          for (const e of this.enemies) {
            if (e.hp <= 0 || e.kind === 'boss' || e.kind === 'crystal' || e.ram > 0 || e.appear > 0.18)
              continue;
            const d = hypot(a.x - e.x, a.y - e.y);
            if (d > a.r * 1.5 || d < 9) continue;
            const step = min(((sun ? 465 : 315) * (e.elite ? 0.66 : 1) * dt) / d, 1);
            e.x += (a.x - e.x) * step;
            e.y += (a.y - e.y) * step;
          }
        }
        if (a.tick <= 0) {
          a.tick = sun ? 0.25 : 0.42;
          this.blast(
            a,
            a.r,
            (sun ? 26 : mag ? 14 : 18) *
              (a.minor ? 0.6 : 1) *
              (mag || sun ? 1 + 0.4 * this.rank('field') : 1),
            a.kind,
          );
          if (sun) {
            const e = this.nearest(a, a.r * 1.75);
            if (e) {
              this.send('arc', a, {
                kind: 'sun',
                points: [
                  { x: a.x, y: a.y },
                  { x: e.x, y: e.y },
                ],
              });
              this.hit(e, 24, 'sun');
            }
          }
        }
        if (a.life <= 0 && sun) {
          const r = a.r * 1.42;
          this.send('blast', a, { r, kind: 'sun', heavy: true });
          this.sound('blast', a);
          this.blast(a, r, 180, 'sun', 300);
          if (this.rank('sun')) {
            this.heal(6);
            for (let i = 0; i < 8; i++)
              this.projectile(a, (i * TAU) / 8, 'sun', 43, 390, { seed: true, life: 1.75, r: 7 });
          }
        }
      }
      this.areas = this.areas.filter((a) => a.life > 0);
    }
    stepShots(dt) {
      // Process only shots that existed at the beginning of this step.
      const length = this.shots.length;
      for (let i = 0; i < length; i++) {
        const s = this.shots[i];
        s.life -= dt;
        s.age += dt;
        if (s.life <= 0) continue;
        if (s.seed && s.age > 0.14 && !s.target) s.target = this.nearest(s, 360);
        if (s.target?.hp > 0 && !s.target.veil) {
          const d = angle(s, s.target) - s.a,
            da = atan2(sin(d), cos(d));
          s.a += clamp(da, -dt * 12, dt * 12);
        } else s.target = null;
        const prev = s.enemy && this.party.ward ? { x: s.x, y: s.y } : null;
        s.x += cos(s.a) * dt * s.speed;
        s.y += sin(s.a) * dt * s.speed;
        if (s.x < 0 || s.x > 1920 || s.y < 0 || s.y > 1080) {
          s.life = 0;
          continue;
        }
        if (s.enemy) {
          if (prev && this.party.intercept(s, prev)) continue;
          if (sq(s, this.p) < (s.r + 10) ** 2) {
            s.life = 0;
            this.hurt(s.dmg, s);
          }
          continue;
        }
        for (const e of this.enemies) {
          if (e.hp <= 0 || e.veil || e.appear > 0.18 || sq(s, e) > (e.r + s.r) ** 2) continue;
          if (s.bird) {
            if (!s.pierced.has(e.id)) {
              s.pierced.add(e.id);
              this.hit(e, s.dmg, s.kind, 155, s);
              this.send('blast', e, { kind: s.kind, r: 32 });
            }
            continue;
          }
          s.life = 0;
          const r = s.seed ? 26 : 51;
          this.hit(e, s.dmg, s.kind, 100, s);
          for (const other of this.enemies) {
            if (other !== e && other.hp > 0 && sq(other, s) < (r + other.r) ** 2)
              this.hit(other, s.dmg * 0.66, s.kind, 82, s);
          }
          this.send('blast', s, { kind: s.kind, r });
          if (!s.seed) {
            this.sound('blast', s, 0.36);
            if (this.rank('fire'))
              for (let j = 0; j < 3; j++)
                this.projectile(s, s.a + (TAU * j) / 3, 'fire', 15, 350, { seed: true, life: 0.88, r: 5 });
          }
          break;
        }
      }
      this.shots = this.shots.filter((s) => s.life > 0);
    }
    zone(pos, r, delay, damage) {
      this.areas.push({
        x: pos.x,
        y: pos.y,
        kind: 'warning',
        team: 'enemy',
        span: delay,
        life: 0.15,
        delay,
        age: 0,
        r,
        damage,
      });
    }
    volley(e, number, speed, spread = TAU, base = angle(e, this.p)) {
      for (let i = 0; i < number; i++) {
        const a = base + (spread === TAU ? (i * TAU) / number : (i - (number - 1) / 2) * spread);
        this.projectile(e, a, 'curse', e.damage, speed, {
          r: e.kind === 'boss' ? 9 : 7,
          life: 3.4,
          enemy: true,
        });
      }
      this.sound('bolt', e, 0.4);
    }
    eclipse(b) {
      this.send('portal', b, { r: 92 });
      b.burn = b.zap = b.hit = b.prep = b.ram = b.pushX = b.pushY = 0;
      b.veil = 3;
      b.clock = 1.52;
      b.move = 0;
      // Recenter only as far as needed to fit the three breakable ward stones.
      inside(b, 273);
      for (let i = 0; i < 3; i++) {
        const gem = this.spawn('crystal', false, offset(b, (i * TAU) / 3 - Math.PI / 2, 258));
        gem.appear = 0.72;
      }
      this.sound('roar', b);
      this.send('ward', b);
    }
    bossAction(e) {
      const p = this.p,
        enraged = e.enraged;
      const step = e.cycle++ % 4;
      e.clock = enraged ? 2.12 : 2.78;
      e.cast = 1;
      if (step === 0) {
        for (let i = 0; i < (enraged ? 6 : 4); i++)
          this.zone(i ? inside(offset(p, i * 2.4, 105 + 17 * i)) : p, 79, 1.08 + i * 0.14, 17);
        this.sound('warning', e);
      } else if (step === 1) {
        e.prep = 0.92;
        e.angle = angle(e, p);
        e.ramTime = 0.53;
        this.sound('warning', e);
      } else if (step === 2) {
        this.zone(e, 171, 1.18, 20);
        this.sound('warning', e);
        this.volley(e, enraged ? 19 : 13, 144, TAU, this.time);
      } else {
        this.volley(e, enraged ? 11 : 7, 203, 0.195);
        for (let i = 0; i < (enraged ? 6 : 4); i++) this.spawn('wisp', false, inside(offset(e, i * 2.4, 82)));
      }
    }
    stepEnemies(dt) {
      const p = this.p;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        e.hit = max(0, e.hit - dt);
        e.cast = max(0, e.cast - dt * 1.9);
        if (e.appear > 0) {
          e.appear -= dt;
          continue;
        }
        if (e.zap > 0) e.zap -= dt;
        if (e.burn > 0) {
          e.burn -= dt;
          e.tick -= dt;
          if (e.tick <= 0) {
            e.tick = 0.54;
            this.hit(e, 5, 'fire', 0, p, true);
          }
          if (e.hp <= 0) continue;
        }
        if (e.kind === 'crystal') {
          e.pushX = e.pushY = e.freeze = e.root = 0;
          continue;
        }
        if (e.veil) {
          e.clock -= dt;
          if (e.clock <= 0) {
            this.volley(e, this.hard ? 16 : 12, 130, TAU, this.time);
            this.zone(p, 75, 1.15, 14);
            e.clock = 2.55;
            e.cast = 1;
            this.sound('warning', p, 0.6);
          }
          continue;
        }
        if (e.airUntil > this.time) continue;
        if (e.freeze > 0) {
          e.freeze -= dt;
          continue;
        }
        e.clock -= dt;
        e.root -= dt;
        const d = hypot(e.x - p.x, e.y - p.y),
          a = angle(e, p),
          boss = e.kind === 'boss';
        let dir = a,
          v = e.speed;
        if (boss) {
          // The second phase starts when the last ward stone breaks.
          if (e.clock <= 0) this.bossAction(e);
          if (d < 78) v *= 0.5;
        } else if (e.kind === 'bat') {
          dir += sin(this.time * 6 + e.seed) * 0.64;
        } else if (e.kind === 'wisp') {
          dir += 0.46 * cos(e.seed + this.time * 2);
          v *= 1 + 0.57 * sin(this.time * 4 + e.seed);
        } else if (e.kind === 'archer') {
          if (d < 244) v = d < 154 ? -v * 0.58 : 0;
          if (e.clock <= 0 && d < 470) {
            e.clock = e.elite ? 1.65 : 2.7 + this.rand() * 0.7;
            e.cast = 1;
            this.volley(e, e.elite ? 3 : 1, 161, 0.26);
          } else if (e.clock < 0.56) e.cast = 0.8;
        } else if (e.kind === 'brute' && e.clock <= 0 && d < 285) {
          e.clock = 4.5;
          e.prep = 0.78;
          e.angle = a;
          e.ramTime = 0.42;
          e.cast = 1;
          this.sound('warning', e, 0.47);
        }
        if (e.prep > 0) {
          v = 0;
          e.prep -= dt;
          dir = e.angle;
          if (e.prep <= 0) {
            e.ram = e.ramTime;
            this.sound('dash', e, 0.75);
          }
        } else if (e.ram > 0) {
          dir = e.angle;
          v = boss ? 820 : 610;
          e.ram -= dt;
          if (e.ram <= 0 && boss) {
            this.zone(e, 107, 0.53, 15);
            this.sound('warning', e, 0.55);
          }
        }
        if (e.root > 0) v = 0;
        e.face = cos(dir) < 0 ? -1 : 1;
        e.move = min(1, abs(v) / 60);
        e.x += dt * (cos(dir) * v + e.pushX);
        e.y += dt * (sin(dir) * v + e.pushY);
        e.pushX *= max(0, 1 - dt * 8);
        e.pushY *= max(0, 1 - dt * 8);
        inside(e, boss ? 24 : 0);
        if (sq(e, p) < (e.r + 10) ** 2) this.hurt(e.damage, e);
      }
      this.enemies = this.enemies.filter((e) => e.hp > 0);
      // A loose separation pass keeps swarms distinct without pinning actors in a vortex.
      for (let i = 0; i < this.enemies.length; i++) {
        const a = this.enemies[i];
        if (a.appear > 0) continue;
        for (let j = i + 1; j < this.enemies.length; j++) {
          const b = this.enemies[j],
            r = (a.r + b.r) * 0.88,
            dx = b.x - a.x,
            dy = b.y - a.y;
          if (abs(dx) > r || abs(dy) > r || b.appear > 0) continue;
          const d = Math.sqrt(dx * dx + dy * dy) || 0.1;
          if (d >= r) continue;
          const k = ((r - d) * min(0.47, dt * 13)) / d;
          if (a.kind !== 'boss' && a.kind !== 'crystal') {
            a.x -= dx * k;
            a.y -= dy * k;
          }
          if (b.kind !== 'boss' && b.kind !== 'crystal') {
            b.x += dx * k;
            b.y += dy * k;
          }
        }
      }
    }
    gatherItems(dt) {
      const p = this.p,
        range = 125 * (1 + 0.8 * this.rank('magnet'));
      this.gather -= dt;
      for (const s of this.items) {
        s.age += dt;
        const d = hypot(s.x - p.x, s.y - p.y);
        if (s.heal && p.hp === p.max) {
          s.v = 0;
          continue;
        }
        if (s.v || d < range || this.gather > 0 || s.age > 19) {
          s.v = min(1160, s.v + dt * 1750);
          if (d < 15 + s.v * dt) {
            s.dead = true;
            if (s.heal) {
              this.heal(this.hard ? 10 : 16);
              this.hearts--;
            } else {
              p.xp += s.value * (1 + 0.25 * this.rank('magnet'));
              this.collected += s.value;
              this.sound('gem', s, 0.45);
            }
          } else {
            s.x += ((p.x - s.x) / d) * dt * s.v;
            s.y += ((p.y - s.y) / d) * dt * s.v;
          }
        }
      }
      this.items = this.items.filter((s) => !s.dead);
      // Do not interrupt the light blade's cinematic strike or an active dash chain.
      if (
        p.lightTime > 0 ||
        p.cutting > 0 ||
        this.magic.window > 0 ||
        p.windTime > 0 ||
        p.shadeTime > 0 ||
        this.party.followTime > 0 ||
        p.ult > this.ultDuration - 0.34 ||
        this.party.elapsedUlt > this.party.duration - 0.34
      )
        return;
      if (this.shrine) {
        const a = this.shrine;
        a.t -= dt;
        if (sq(p, a) < 80 ** 2) a.charge += dt;
        if (a.charge >= 2.35) {
          this.shrine = null;
          this.choose(true);
          return;
        }
        if (a.t <= 0) this.shrine = null;
      }
      if (p.xp >= p.need) {
        p.xp -= p.need;
        p.lv++;
        p.need = Math.round(6 + (p.lv - 1) * 5.8 + (p.lv - 1) ** 2 * 0.77);
        this.heal(this.hard ? 1 : 3);
        this.choose();
      }
    }
    tick(dt, input = {}) {
      if (this.state !== 'play') return;
      this.time += dt;
      this.advanceWave();
      this.stepPlayer(dt, input);
      this.updateAreas(dt);
      this.stepShots(dt);
      if (this.state !== 'play') return;
      this.stepEnemies(dt);
      if (this.state === 'play') this.gatherItems(dt);
    }
  }
  Object.assign(out, { Run, upgrades, mages, phases, waves, names, bounds, spells });
})(typeof module === 'object' && module.exports ? module.exports : (window.Shrine = {}));

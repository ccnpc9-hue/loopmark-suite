(function game() {
  'use strict';
  const $ = (s) => document.querySelector(s),
    stage = $('#stage'),
    screen = $('#screen'),
    game = $('#game'),
    cover = $('#cover'),
    hud = $('#hud'),
    layer = $('#layer'),
    stick = $('#joystick');
  const { mages, waves, spells } = Shrine;
  const cap = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  const storageKey = 'starfall.twins.v1';
  const cutin = new CutIn();
  let config = {
    cutins: true,
    music: 0.6,
    sfx: 0.73,
    muted: false,
    shake: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    flash: true,
    numbers: true,
    bloom: 'auto',
    normal: 0,
    hard: 0,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey));
    if (raw && typeof raw === 'object') Object.assign(config, raw);
  } catch {}
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(config));
    } catch {}
  }
  function volume() {
    Score.volume(config.muted ? 0 : config.music, config.muted ? 0 : config.sfx);
  }
  volume();
  const img = new Image();
  img.src = window.ARENA_DATA;
  const loaded = img
    .decode()
    .then(() => true)
    .catch(() => false);
  let fx = null,
    run = null,
    hero = 'wind',
    seal = 'dragon',
    mode = 'normal',
    view = 'menu',
    overlay = '',
    parent = '',
    busy = false;
  let clock = 0,
    acc = 0,
    slow = 0,
    blocked = 0,
    scale = 1,
    joy = null,
    aim = null;
  let runEpoch = 0,
    finishAt = 0,
    lastHero = '',
    toastTimer = 0,
    slowFrames = 0;
  let input = {},
    keys = new Set(),
    refs = {},
    help = {};
  const controls = {
    KeyZ: 'wall',
    KeyQ: 'swap',
    KeyC: 'blade',
    KeyX: 'seal',
    KeyE: 'cast',
    Space: 'dash',
    KeyR: 'ult',
  };
  const live = () => view === 'play' && !overlay && run?.state === 'play';
  function resize() {
    scale = Math.min(innerWidth / 1280, innerHeight / 720);
    stage.style.setProperty('--scale', scale);
    const r = cap(scale * devicePixelRatio, 0.7, 1.5);
    const n = $('#numbers');
    n.width = Math.round(1280 * r);
    n.height = Math.round(720 * r);
    if (fx) fx.resize(fx.low ? Math.min(1, r) : r);
    if (run && fx && !game.hidden) render();
  }
  function renderer() {
    if (!fx) {
      fx = new Effects($('#world'), $('#bloom'), img);
      resize();
    }
    return fx;
  }
  function ambient() {
    const parts = [];
    for (let i = 0; i < 78; i++) {
      const x = Math.random() * 100,
        s = 0.95 + Math.random() * 2.25;
      parts.push(
        `<i style="left:${x}%;top:${Math.random() * 110}%;width:${s}px;height:${s}px;--c:${x > 77 ? '#6bebff' : '#ffae4e'};animation-duration:${5 + Math.random() * 8}s;animation-delay:-${Math.random() * 12}s"></i>`,
      );
    }
    $('#motes').innerHTML = parts.join('');
  }
  function flash(text) {
    const n = $('#notices');
    n.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (n.textContent = ''), 1800);
  }
  function banner(text, span = 2) {
    const el = refs.toast;
    if (!el) return;
    el.textContent = text;
    el.style.setProperty('--span', span + 's');
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }
  function clearInput(keepHeld = false) {
    if (!keepHeld) keys.clear();
    aim = null;
    input = {};
    joy = null;
    stick.hidden = true;
    acc = 0;
  }
  function updateTools() {
    const old = $('#tools');
    if (old) old.outerHTML = UI.tools(config.muted);
  }
  function toMenu(which = 'menu') {
    cutin.reset();
    game.inert = screen.inert = false;
    clearInput();
    runEpoch++;
    run = null;
    overlay = parent = '';
    view = which;
    layer.hidden = game.hidden = true;
    cover.hidden = false;
    screen.innerHTML = view === 'menu' ? UI.menu(config.muted) : UI.select(hero, mode, config.muted, seal);
    layer.innerHTML = hud.innerHTML = '';
    Score.scene('menu');
  }
  function scene() {
    if (!run) return 'menu';
    if (overlay === 'choice') return 'upgrade';
    if (overlay === 'result') return run.state;
    if (overlay) return 'pause';
    return run.phase === 3 ? 'boss' : 'battle';
  }
  function show(name, tab) {
    clearInput(name === 'choice' || overlay === 'choice');
    game.inert = screen.inert = Boolean(name);
    if (name === 'settings' || name === 'guide') {
      if (overlay !== name) parent = overlay;
      layer.innerHTML = name === 'settings' ? UI.settings(config, renderer().gpu) : UI.guide(tab);
    } else if (name === 'equipment') {
      if (overlay !== name) parent = overlay;
      layer.innerHTML = UI.equipment(run);
      layer
        .querySelectorAll('.gearStates canvas')
        .forEach((el, i) => SpiritActors.gear(el.getContext('2d'), run.p.kind, i, 132, 132, 246));
    } else if (name === 'choice') {
      layer.innerHTML = UI.choice(run);
      blocked = performance.now() + 210;
    } else if (name === 'pause') layer.innerHTML = UI.pause(run);
    else if (name === 'leave') layer.innerHTML = UI.leave();
    else if (name === 'result') layer.innerHTML = UI.result(run, config[mode]);
    else layer.innerHTML = '';
    overlay = name;
    layer.hidden = !name;
    Score.scene(scene());
    clock = performance.now();
  }
  function back() {
    if (overlay === 'choice') return;
    if (overlay === 'leave') show('pause');
    else if (overlay === 'result') toMenu();
    else if (overlay === 'pause') show('');
    else if (overlay) {
      show(parent);
      parent = '';
    } else if (live()) show('pause');
    else if (view === 'select') toMenu();
  }
  async function start(practice = false) {
    if (busy) return;
    busy = true;
    const epoch = ++runEpoch;
    await cutin.loaded;
    if (!(await loaded)) {
      busy = false;
      flash('战场资源加载失败，请重新打开游戏。');
      return;
    }
    if (epoch !== runEpoch) {
      busy = false;
      return;
    }
    clearInput();
    game.inert = screen.inert = false;
    cutin.reset();
    renderer().reset();
    Actors.warm();
    lastHero = '';
    run = new Shrine.Run(hero, practice ? 'practice' : mode, Date.now(), seal);
    view = 'play';
    parent = overlay = '';
    finishAt = slow = slowFrames = 0;
    help = { moved: false, cast: false, swap: false, ult: false, combo: false };
    screen.innerHTML = layer.innerHTML = '';
    layer.hidden = cover.hidden = true;
    game.hidden = false;
    hud.classList.toggle('training', practice);
    hud.innerHTML = UI.hud() + (practice ? UI.training(seal) : '');
    refs = {};
    for (const [id, path] of Object.entries({
      face: '.face',
      name: '.heroName',
      hp: '.hp i',
      hpText: '.hp span',
      xp: '.xp i',
      level: '.level',
      timer: '.timer strong',
      phase: '.timer div',
      kills: '.killed b',
      boss: '.bossBar',
      toast: '.toast',
      lesson: '.lesson',
      track: '.tracker',
      energy: '.energy',
      auto: '.automatic',
      state: '.stateLine',
      wear: '.gearCard',
      wearToggle: '.wearToggle',
    }))
      refs[id] = hud.querySelector(path);
    refs.party = Array.from(hud.querySelectorAll('.friend'));
    refs.wearToggle.hidden = !practice;
    for (const id of ['dash', 'wall', 'cast', 'seal', 'ult']) {
      const el = hud.querySelector('.skill.' + id);
      refs[id] = {
        el,
        art: el.querySelector('.art'),
        name: el.querySelector('em'),
        mask: el.querySelector('.cool'),
        num: el.querySelector('b'),
      };
    }
    icon(refs.wall, 'windwall');
    refs.wall.el.title = 'Z 立风墙，拦截飞来的弹幕';
    icon(refs.dash, 'dash');
    icon(refs.seal, seal);
    refs.seal.name.textContent = spells[seal].name;
    refs.seal.el.title = 'X ' + spells[seal].desc;
    refs.seal.el.setAttribute('aria-label', spells[seal].name);
    Score.scene('battle');
    resize();
    process();
    render();
    busy = false;
    clock = performance.now();
  }
  function text(el, s) {
    if (el.textContent !== String(s)) el.textContent = s;
  }
  function icon(el, k) {
    el.art.style.backgroundImage = 'url("' + Sigils.url(k) + '")';
  }
  function info() {
    const p = run.p,
      m = mages[p.kind],
      magic = run.magic,
      light = p.kind === 'light',
      otherId = magic.nextHero(),
      altId = magic.nextHero(true),
      r = refs;
    if (lastHero !== p.kind) {
      r.face.className = 'face ' + p.kind;
      r.name.innerHTML = m.name + '<small></small>';
      r.cast.name.textContent = m.spell;
      icon(r.cast, m.icon);
      r.wall.el.hidden = p.kind !== 'wind';
      for (const b of r.party) {
        b.setAttribute('aria-pressed', String(b.dataset.id === p.kind));
        text(b.lastElementChild, b.dataset.id === otherId ? 'Q' : b.dataset.id === altId ? 'C' : '');
      }
      r.cast.el.title = light
        ? 'E 锁定目标，右键指定方向。命中后再次施放，最多连续 ' + (run.rank('flashstep') + 3) + ' 次'
        : 'E 自动释放' + m.spell + '，右键可指定落点';
      r.cast.el.setAttribute('aria-label', m.spell);
      const [name, detail, iconId] = UI.ultimates[p.kind];
      icon(r.ult, iconId);
      r.ult.name.textContent = name;
      r.ult.el.title = 'R ' + name + '　·　' + detail;
      r.ult.el.setAttribute('aria-label', name);
      r.dash.el.title = '空格 朝移动方向闪避';
      lastHero = p.kind;
    }
    const party = run.party,
      special = party.newHero;
    const signature = p.kind + p.wear;
    if (r.wear.dataset.mark !== signature) {
      r.wear.dataset.mark = signature;
      r.wear.dataset.wear = p.wear;
      r.wear.title = UI.gearNames[p.kind] + ' · 点击查看三档战损';
      text(r.wear.lastElementChild, UI.wearStages[p.wear]);
      const ctx = r.wear.firstElementChild.getContext('2d');
      ctx.clearRect(0, 0, 116, 116);
      SpiritActors.gear(ctx, p.kind, p.wear, 58, 58, 112);
    }
    for (const b of r.party) {
      const id = b.dataset.id;
      const v = id === p.kind ? 0 : cap(p.cd.switch / run.cooldown('switch'));
      b.style.setProperty('--swapCd', Math.round(v * 100) + '%');
      b.classList.toggle('onCd', p.cd[id] > 0.02);
    }
    const state =
      p.kind === 'wind'
        ? party.marked
          ? '风印 · 可追斩'
          : '风势  ' + ('◆'.repeat(party.wind) + '◇'.repeat(2 - party.wind))
        : p.kind === 'specter'
          ? '魂火  ' + party.souls + ' / 6'
          : p.kind === 'summoner'
            ? '契灵  ' + party.pets.length
            : '';
    text(r.state, state + (p.kind === 'wind' ? '  ·  风盾 ' + Math.floor(party.flow * 100) + '%' : ''));
    r.state.style.color = m.color;
    text(r.name.lastElementChild, p.shield ? '护盾 ' + p.shield : '');
    r.hp.style.setProperty('--fill', p.hp / p.max);
    r.xp.style.setProperty('--fill', cap(p.xp / p.need));
    text(r.hpText, p.hp + ' / ' + p.max);
    text(r.level, run.practice ? '无限' : 'Lv. ' + p.lv);
    text(r.timer, UI.time(run.time));
    text(
      r.phase,
      run.phase === 3
        ? (run.boss.enraged ? '狂暴 · ' : '') + waves[3]
        : '第 ' + (run.phase + 1) + ' / 3 波 · ' + waves[run.phase],
    );
    text(r.kills, run.kills);
    r.boss.hidden = !run.isBoss;
    if (run.isBoss) {
      const f = cap(run.boss.hp / run.boss.max);
      r.boss.style.setProperty('--fill', f);
      text(
        r.boss.lastElementChild,
        run.boss.veil ? '摧毁蚀月晶　' + (3 - run.boss.veil) + ' / 3' : Math.ceil(f * 100) + '%',
      );
      r.boss.classList.toggle('warded', !!run.boss.veil);
    }
    const ultRemaining = p.ult || p.lightTime || party.elapsedUlt;
    for (const [id, cd] of [
      ['wall', 'wall'],
      ['seal', 'seal'],
      ['cast', p.kind],
      ['dash', 'dash'],
      ['ult', 'ult'],
    ]) {
      const u = r[id],
        special = id === 'ult',
        v = cd === 'specter' && party.ghost ? Math.max(0, 0.56 - party.ghost.age) : p.cd[cd] || 0;
      const left = cap(special ? (ultRemaining ? 0 : 1 - p.energy / 100) : v / run.cooldown(cd));
      u.mask.style.setProperty('--remain', (left * 100).toFixed(1) + '%');
      text(
        u.num,
        special
          ? ultRemaining
            ? Math.ceil(ultRemaining) + 's'
            : left > 0
              ? Math.floor(p.energy) + '%'
              : ''
          : v > 0.05
            ? v.toFixed(1)
            : '',
      );
    }

    r.ult.el.classList.toggle('ready', p.energy === 100);
    r.energy.classList.toggle('on', ultRemaining > 0);
    r.energy.style.setProperty(
      '--amount',
      (ultRemaining / (party.active ? party.duration : p.lightTime ? 2.35 : run.ultDuration)) * 100 + '%',
    );
    const recast = p.kind === 'specter' && party.ghost;
    r.cast.el.classList.toggle(
      'follow',
      Boolean((light && magic.chain > 0) || recast || (p.kind === 'wind' && party.wind === 2)),
    );
    text(
      r.cast.name,
      recast
        ? '引爆 · ' + Math.ceil(recast.life) + 's'
        : p.kind === 'summoner' && party.pets.length >= 3
          ? '契灵集火'
          : p.kind === 'wind' && party.wind === 2
            ? '旋风斩'
            : light && magic.chain
              ? '追击 · ' + (magic.chain + 1) + ' 段'
              : m.spell,
    );
    if (r.auto.childElementCount !== magic.extra.length) {
      r.auto.innerHTML = magic.extra
        .map(
          (a) => '<div title="' + spells[a.id].name + '"><img src="' + Sigils.url(a.id) + '"><i></i></div>',
        )
        .join('');
    }
    for (const [i, a] of magic.extra.entries()) {
      const v = cap(a.cd / (magic.cd(a.id) * 1.38));
      r.auto.children[i].style.setProperty('--remain', v * 100 + '%');
    }
    let tip = '';
    if (run.time < 5 && !help.moved) tip = 'WASD 或方向键移动　·　自动攻击附近敌人';
    else if (!help.cast && run.time < 16) tip = '按 E 释放' + m.spell + '　·　右键可指定落点';
    else if (magic.casts === 0 && run.time < 17) tip = '按 X 释放秘法　·　' + spells[magic.selected].name;
    else if (light && run.time < 22) tip = '逐光连斩命中后，再按 E 追加突进';
    else if (!light && !help.combo && run.time < 26) {
      const circle = run.areas.find((a) => a.team === 'ally' && a.kind !== 'sun');
      tip = circle
        ? circle.kind === p.kind
          ? '按 Q 切换法师，再按 E 引发日核共鸣'
          : '再按 E，让两个法阵重叠'
        : '试试 E → Q → E，创造日核';
    } else if (run.time > 14 && run.time < 21 && !help.dash) tip = '按空格闪避，穿过怪潮与红色弹幕';
    else if (p.energy === 100 && !help.ult)
      tip = light ? '天穹圣裁已就绪　·　按 R 降下圣剑' : '双生终曲已就绪　·　按 R 召唤双生幻影';
    if (matchMedia('(pointer:coarse)').matches && run.time < 26)
      tip = !help.moved
        ? '在左侧拖动移动，点击右下角图标施法'
        : light
          ? '点击逐光连斩，命中后可再次施放'
          : help.combo
            ? ''
            : '施法 → 切换法师 → 再施法，创造日核';
    if (
      run.time > 5 &&
      !run.crossings &&
      run.areas.some(
        (a) =>
          a.team === 'ally' &&
          !a.minor &&
          !a.used &&
          a.delay <= 0 &&
          a.life > 0.55 &&
          Math.hypot(a.x - p.x, a.y - p.y) < a.r + 155,
      )
    ) {
      tip = matchMedia('(pointer:coarse)').matches
        ? '向法阵内闪避，触发额外魔法'
        : '朝法阵按空格闪避，唤醒火鸟或电弧';
    }
    if (p.energy === 100 && !help.ult)
      tip =
        (light ? '天穹圣裁' : '双生终曲') +
        '已就绪　·　' +
        (matchMedia('(pointer:coarse)').matches ? '点击终极技能' : '按 R 施放');
    if (run.practice) {
      tip = run.time < 6 && !magic.casts ? '点击上方秘法立即施放　·　按 R 试用终极技能' : '';
      if (magic.casts) tip = '';
    }
    if (special && run.time < 26) {
      const touch = matchMedia('(pointer:coarse)').matches;
      const prefix = touch ? '点击技能图标' : '按 E';
      if (!help.moved && run.time < 4)
        tip = touch ? '在画面左侧拖动移动' : 'WASD 或方向键移动　·　靠近敌人自动攻击';
      else if (!help.cast && run.time < 13)
        tip =
          prefix +
          {
            wind: '穿过敌人　·　换目标可连续突进',
            specter: '展开鬼阵，再次施放可引爆',
            summoner: '召来契灵并集火',
          }[p.kind];
      else if (p.kind === 'wind' && !help.wall && run.time < 17)
        tip = touch ? '点击岚之障阻挡弹幕' : '按 Z 立起风墙，拦截飞来的弹幕';
      else if (run.time < 21 && !magic.casts)
        tip = touch ? '点击秘法图标施放' : '按 X 释放秘法　·　' + spells[magic.selected].name;
      else tip = '';
    }
    if (p.energy === 100 && !help.ult && !run.practice)
      tip =
        UI.ultimates[p.kind][0] +
        ' 已就绪　·　' +
        (matchMedia('(pointer:coarse)').matches ? '点击终极技能' : '按 R 施放');
    if (run.practice)
      tip = run.time < 4 && !magic.casts && !help.cast ? '点击上方秘法施放　·　R 大招　·　B 切换战损' : '';
    if (p.lightTime > 0 || party.active || p.cutting > 0 || magic.forms.some((f) => f.power === 1)) tip = '';
    if (p.y - fx.y > 525 && Math.abs(p.x - fx.x - 640) < 210) tip = '';
    text(r.lesson, tip);
    const target =
      run.shrine ||
      (run.boss?.veil
        ? run.enemies
            .filter((e) => e.kind === 'crystal')
            .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]
        : run.boss);
    r.track.hidden = true;
    if (target) {
      const dx = target.x - fx.x - 640,
        dy = target.y - fx.y - 360;
      if (Math.abs(dx) > 632 || Math.abs(dy) > 348) {
        const f = Math.min(594 / Math.abs(dx), 276 / Math.abs(dy));
        const style = r.track.style;
        style.left = 640 + dx * f + 'px';
        style.top = 360 + dy * f + 'px';
        style.setProperty('--a', Math.atan2(dy, dx) + 'rad');
        style.color = run.shrine ? '#ffd67a' : '#ff679a';
        r.track.hidden = false;
      }
    }
  }
  function process() {
    for (const e of run.events) {
      if (e.type === 'sound') {
        const args = [e.id, cap((e.x - run.p.x) / 585, -1, 1), e.power];
        if (cutin.active) cutin.sounds.push(args);
        else Score.play(...args);
        continue;
      }
      fx.handle(e, config);
      if (['skybreak', 'menagerie', 'requiem', 'ult', 'judgement'].includes(e.type)) {
        help.ult = true;
        if (config.cutins && run.state === 'play') cutin.start(run.p.kind, config.flash);
        if (!cutin.active) banner(UI.ultimates[run.p.kind][0] + '　✦　' + UI.ultimates[run.p.kind][1], 1.46);
        if (e.type === 'ult') slow = 0.28;
        continue;
      }
      switch (e.type) {
        case 'slipstream':
        case 'partyCast':
          help.cast = true;
          break;
        case 'windwall':
          help.wall = true;
          break;
        case 'noTarget':
          if (!help.noTarget || run.time - help.noTarget > 1.2) {
            banner('靠近一个未标记的敌人', 1.06);
            help.noTarget = run.time;
          }
          break;
        case 'wear':
          banner(UI.gearNames[e.kind] + '　·　' + UI.wearStages[e.stage], 1.22);
          break;

        case 'step':
        case 'cast':
          help.cast = true;
          break;
        case 'swap':
          help.swap = true;
          break;
        case 'dash':
          help.dash = true;
          break;
        case 'cross':
          banner(
            { fire: '穿阵　✦　焰羽横空', storm: '穿阵　✦　雷光迸发', sun: '穿阵　✦　雷火双翼' }[e.kind],
            1.3,
          );
          break;
        case 'wave':
          if (run.practice) break;
          if (e.phase === 3) Score.scene('boss');
          banner(
            ['月隐林地　·　守住三波怪潮', '第二波　·　长夜行军', '第三波　·　绯月狂潮', '蚀月鹿王　·　降临'][
              e.phase
            ],
            2.45,
          );
          break;
        case 'combo':
          help.combo = true;
          slow = 0.19;
          if (!run.boss?.veil) banner('日核共鸣　✦　炎雷交汇', 1.53);
          break;

        case 'shrine':
          banner('星坛显现　·　踏入金色光圈祈愿', 3);
          break;
        case 'ward':
          banner('击碎三枚蚀月晶　·　解除护盾', 3.2);
          break;
        case 'rage':
          banner('鹿王狂暴　·　双生法术已就绪');
          break;
        case 'revive':
          banner('不死鸟之心　·　浴火重生');
          break;
        case 'choice':
          show('choice');
          break;
        case 'end':
          finishAt = performance.now() + 1000;
          config[mode] = Math.max(config[mode] || 0, run.kills);
          save();
          clearInput();
          Score.scene(e.win ? 'win' : 'loss');
          break;
      }
    }
    run.events.length = 0;
  }
  function movement() {
    let x =
      Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    let y =
      Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
    if (joy) {
      x = joy.dx;
      y = joy.dy;
    }
    if (x || y) help.moved = true;
    const action = { ...input, x, y, aim: aim ? { x: aim.x + fx.x, y: aim.y + fx.y } : null };
    input = {};
    return action;
  }
  function render() {
    fx.render(run, config, aim && { x: aim.x + fx.x, y: aim.y + fx.y });
    fx.drawText($('#numbers'));
    info();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const real = Math.max(0, (now - clock) / 1000),
      dt = Math.min(0.075, real);
    clock = now;
    if (!run || overlay || document.hidden) return;
    if (cutin.active) {
      cutin.step(Math.min(0.12, real));
      acc = 0;
      return;
    }
    if (finishAt) {
      fx.update(dt * 0.48, run, config);
      render();
      if (now >= finishAt) {
        finishAt = 0;
        show('result');
      }
      return;
    }
    if (real > 0.035 && real < 0.5) slowFrames++;
    else slowFrames = Math.max(0, slowFrames - 0.35);
    if (!fx.low && slowFrames > 28 && config.bloom === 'auto') {
      fx.low = true;
      resize();
    }
    slow = Math.max(0, slow - dt);
    acc += dt * (slow > 0 ? 0.48 : 1);
    let steps = 0;
    while (acc >= 1 / 60 && live() && !cutin.active && steps++ < 5) {
      acc -= 1 / 60;
      run.tick(1 / 60, movement());
      process();
      fx.update(1 / 60, run, config);
    }
    if (steps || overlay) render();
  }
  function fullscreen() {
    const op = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.();
    if (op) op.catch(() => flash('请使用浏览器的全屏功能'));
    else flash('请使用浏览器的全屏功能');
  }
  function command(action, id) {
    if (!action || (action === 'pause' && !live())) return;
    if (action === 'switchTo') {
      if (live()) input.hero = id;
      return;
    }
    if (action === 'wear') {
      if (live()) {
        run.cycleWear();
        process();
        render();
      }
      return;
    }
    if (action === 'previewWear' && overlay === 'equipment' && run.practice) {
      run.setWear(Number(id));
      process();
      render();
      show('equipment');
      return;
    }
    if (['swap', 'blade', 'wall', 'seal', 'cast', 'dash', 'ult'].includes(action)) {
      if (live()) input[action] = true;
      return;
    }
    if (action === 'take' && performance.now() < blocked) return;
    if (action !== 'mute')
      Score.play(
        ['start', 'again', 'select'].includes(action)
          ? 'confirm'
          : ['menu', 'close', 'resume'].includes(action)
            ? 'back'
            : 'click',
      );
    switch (action) {
      case 'menu':
        toMenu();
        break;
      case 'select':
        toMenu('select');
        break;
      case 'pickSeal':
        seal = id;
        document
          .querySelectorAll('[data-do="pickSeal"]')
          .forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
        $('.sealInfo').innerHTML = UI.sealInfo(id);
        break;
      case 'hero':
      case 'mode':
        if (action === 'hero') {
          hero = id;
          $('.detailLine').innerHTML = UI.heroInfo(id);
        } else mode = id;
        document
          .querySelectorAll('[data-do="' + action + '"]')
          .forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
        break;
      case 'practice':
        start(true);
        break;
      case 'try':
        if (live() && run.practice && Object.hasOwn(spells, id)) {
          const magic = run.magic;
          if (magic.selected === id && run.p.cd.seal > 0.01) return;
          if (magic.selected !== id) {
            // Only keep a few manual effects alive in the sandbox under rapid tapping.
            if (magic.forms.filter((f) => f.power === 1).length >= 4) return;
            magic.selected = id;
            run.p.cd.seal = 0;
            icon(refs.seal, id);
            text(refs.seal.name, spells[id].name);
            refs.seal.el.title = spells[id].desc;
            refs.seal.el.setAttribute('aria-label', spells[id].name);
            document
              .querySelectorAll('[data-do=try]')
              .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
          }
          input.seal = true;
        }
        break;
      case 'again':
      case 'start':
        start();
        break;
      case 'settings':
      case 'equipment':
      case 'guide':
      case 'pause':
      case 'leave':
        show(action);
        break;
      case 'tab':
        show('guide', id);
        break;
      case 'close':
        back();
        break;
      case 'resume':
        show('');
        break;
      case 'mute':
        config.muted = !config.muted;
        volume();
        save();
        updateTools();
        if (!config.muted) Score.play('click');
        if (!$('#tools')) flash(config.muted ? '声音已关闭' : '声音已开启');
        break;
      case 'full':
        fullscreen();
        break;
      case 'toggle':
        config[id] = !config[id];
        save();
        $('[data-do="toggle"][data-id="' + id + '"]').setAttribute('aria-checked', String(config[id]));
        break;
      case 'bloom':
        config.bloom = id;
        save();
        show('settings');
        break;
      case 'reroll':
        if (overlay === 'choice') {
          run.reroll();
          process();
        }
        break;
      case 'take':
        if (overlay === 'choice' && run.options.includes(id)) {
          run.take(id);
          show('');
          process();
          render();
        }
        break;
    }
  }
  function pos(e) {
    const r = stage.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  }
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('pointerdown', (e) => {
    Score.unlock();
    if (!live() || !e.target.closest('#game') || e.target.closest('button')) return;
    const a = pos(e);
    if (cutin.active) {
      cutin.step(2);
      return;
    }
    if (e.pointerType === 'touch' && a.x < 700 && !joy) {
      joy = { ...a, id: e.pointerId, dx: 0, dy: 0 };
      stick.hidden = false;
      stick.style.left = a.x + 'px';
      stick.style.top = a.y + 'px';
      stick.firstElementChild.style.transform = '';
      return;
    }
    if (e.button === 2 || e.pointerType === 'touch') {
      input.cast = true;
      input.target = { x: a.x + fx.x, y: a.y + fx.y };
    } else if (e.button === 0) aim = a;
    else if (e.button === 1) input.dash = true;
  });
  document.addEventListener('pointermove', (e) => {
    if (!live()) return;
    if (joy?.id === e.pointerId) {
      const a = pos(e),
        dx = a.x - joy.x,
        dy = a.y - joy.y,
        d = Math.max(48, Math.hypot(dx, dy));
      joy.dx = dx / d;
      joy.dy = dy / d;
      stick.firstElementChild.style.transform = 'translate(' + joy.dx * 40 + 'px,' + joy.dy * 40 + 'px)';
    } else if (aim && e.pointerType !== 'touch') aim = pos(e);
  });
  function release(e) {
    if (joy?.id === e.pointerId) {
      joy = null;
      stick.hidden = true;
    }
    if (e.button === 0 || e.type === 'pointercancel') aim = null;
  }
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) {
      if (e.detail) b.blur();
      command(b.dataset.do, b.dataset.id);
    } else if (e.target === layer && ['settings', 'guide', 'equipment'].includes(overlay)) back();
  });
  document.addEventListener('pointerover', (e) => {
    const b = e.target.closest('button');
    if (b && !b.disabled && !live() && e.pointerType === 'mouse') Score.play('hover');
  });
  document.addEventListener('input', (e) => {
    const id = e.target.dataset.set;
    if (!id) return;
    config[id] = e.target.value / 100;
    config.muted = false;
    e.target.nextElementSibling.textContent = e.target.value;
    volume();
    save();
    updateTools();
  });
  document.addEventListener('change', (e) => {
    if (e.target.dataset.set === 'sfx') Score.play('confirm');
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    Score.unlock();
    const k = e.code;
    if (e.target.matches?.('input') && k !== 'Escape') return;
    if (e.target.matches?.('button') && ['Space', 'Enter'].includes(k) && !live()) return;
    if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(k)) e.preventDefault();
    if (e.repeat) {
      if (live() && /^(Key[WASD]|Arrow)/.test(k)) keys.add(k);
      return;
    }
    if (!overlay && cutin.active && ['Space', 'Enter'].includes(k)) {
      cutin.step(2);
      return;
    }
    if (k === 'Escape' || (k === 'KeyP' && view === 'play')) {
      back();
      return;
    }
    if (k === 'KeyF') {
      fullscreen();
      return;
    }
    if (k === 'KeyM') {
      command('mute');
      return;
    }
    if (overlay === 'choice') {
      const id = run.options[Number(k.slice(-1)) - 1];
      if (id && /^(Digit|Numpad)/.test(k)) command('take', id);
      return;
    }
    if (overlay) {
      if (k === 'Enter' && overlay === 'result') command('again');
      return;
    }
    if (view === 'menu' && k === 'Enter') command('select');
    else if (view === 'select') {
      if (k === 'Enter') command('start');
      const list = Object.keys(mages);
      if (k === 'ArrowRight' || k === 'ArrowLeft')
        command(
          'hero',
          list[(list.indexOf(hero) + (k === 'ArrowRight' ? 1 : list.length - 1)) % list.length],
        );
      if (/^(Digit|Numpad)[1-6]$/.test(k)) command('hero', list[Number(k.at(-1)) - 1]);
    } else if (live()) {
      if (/^(Digit|Numpad)[1-6]$/.test(k)) input.hero = Object.keys(mages)[Number(k.at(-1)) - 1];
      if (k === 'KeyB' && run.practice) command('wear');
      keys.add(k);
      if (controls[k]) command(controls[k]);
    }
  });
  document.addEventListener('keyup', (e) => keys.delete(e.code));
  function inactive() {
    clearInput();
    if (live()) show('pause');
  }
  window.addEventListener('blur', inactive);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) inactive();
    clock = performance.now();
  });
  document.addEventListener('fullscreenchange', () => {
    updateTools();
    resize();
  });
  window.addEventListener('resize', resize);
  resize();
  ambient();
  toMenu();
  requestAnimationFrame(frame);
  Sigils.preload();
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 40));
  idle(() => {
    Actors.warm();
    renderer();
  });
})();

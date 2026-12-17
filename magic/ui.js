(function ui() {
  'use strict';
  const { mages, upgrades, phases, waves, spells } = Shrine;
  const gearNames = {
    fire: '赤焰晶核',
    storm: '雷霆晶核',
    light: '日轮护手',
    wind: '翡翠护手',
    specter: '缚魂狐面',
    summoner: '契灵魔典',
  };
  const wearStages = ['完好', '受损', '破损'];
  const ultimates = {
    fire: ['炽羽终曲', '双生幻影 · 焰', 'sun'],
    storm: ['雷霆终曲', '双生幻影 · 雷', 'sun'],
    light: ['天穹圣裁', '圣剑降临', 'judgement'],
    wind: ['万叶归空', '疾风追斩', 'skybreak'],
    specter: ['冥月葬歌', '鬼域终斩', 'requiem'],
    summoner: ['森王降临', '万灵共鸣', 'menagerie'],
  };
  const symbols = {
    light: '<path d="M21 3l-2 7L9 19l-4-4L15 5ZM4 13l7 7M6 18l-3 3M4 3v6M1 6h6"/>',
    speaker: '<path d="M3 9h4l5-4v14l-5-4H3zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M4 15v5h5m6 0h5v-5"/>',
    exit: '<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
    settings:
      '<path d="M9.5 3 10 1.8h4L15 5l2.4 1.3L20 6l2 3.5-2.3 2v2L22 16l-2 3-3-.5-2.3 1.2L14 22h-4l-.7-2.5-2.5-1.3-2.9.6L2 15.5l2.3-2v-3L2 9l2-3.6 3 .7L9 5Z"/><circle cx="12" cy="12" r="3.5"/>',
    book: '<path d="M2 4q5-1 10 2 5-3 10-2v15q-5-1-10 2-5-3-10-2ZM12 6v15M5 8l4 1M5 12l4 1m6-4 4-1m-4 5 4-1"/>',
    pause: '<path stroke-width="3" d="M8 5v14M16 5v14"/>',
    back: '<path d="M21 12H3l7-7M3 12l7 7"/>',
    close: '<path d="M5 5l14 14M19 5 5 19"/>',
    refresh: '<path d="M21 10a9 9 0 0 0-16-4L3 9m0-6v6h6m-6 5a9 9 0 0 0 16 4l2-3m0 6v-6h-6"/>',
    skull:
      '<path d="M8 20v-3a8 8 0 1 1 8 0v3zM11 18v2m2-2v2"/><circle cx="9" cy="11" r="1.3"/><circle cx="15" cy="11" r="1.3"/>',
    fire: '<path d="M11 2c8 5 2 9 6 9 1 0 1-1 1-3 7 9-1 14-6 14S-1 16 6 8c-1 5 3 5 4 2s2-5 1-8Z"/><path d="M12 14q6 6 0 8-6-1 0-8Z"/>',
    storm: '<path d="M15 1 4 14h7l-2 9 11-13h-7Z"/>',
    check: '<path d="M4 12l6 6 10-12"/>',
    play: '<path d="M6 3v18l15-9Z" fill="currentColor" stroke="none"/>',
    crown: '<path d="m2 6 5 5 5-7 5 7 5-5-3 12H5ZM6 21h12"/>',
  };
  const icon = (name, size = 22) =>
    `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
  const circleButton = (action, glyph, title) =>
    `<button class="round" data-do="${action}" title="${title}" aria-label="${title}">${icon(glyph, 20)}</button>`;
  const time = (s) =>
    String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const star = `<svg class="diamond" width="22" height="28" viewBox="0 0 22 28" fill="currentColor" aria-hidden="true"><path d="M11 0Q12 12 22 14Q12 16 11 28Q10 16 0 14Q10 12 11 0"/></svg>`;
  const corners =
    '<i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>';
  const primary = (action, text) =>
    `<button data-do="${action}" class="primary"><span>${star}${text}${star}</span></button>`;
  const plain = (action, text) => `<button class="plain" data-do="${action}">${text}</button>`;
  const image = (key) => `<img draggable="false" alt="" src="${Sigils.url(key)}">`;
  const sep = '<span class="separator"></span>';
  const heading = (text, kicker) => `<div class="kicker">${kicker}</div><h2>${text}</h2>`;
  const close = (action = 'close') =>
    `<div class="close">${circleButton(action, 'close', '关闭 · Esc')}</div>`;
  const frame = (content, cls = '') => `<section class="panel ${cls}">${corners}${content}</section>`;
  const backBtn = `<button class="goBack" data-do="menu">${icon('back', 20)}返回</button>`;
  const crest = `<svg class="crest" viewBox="0 0 360 118" aria-hidden="true" fill="none" stroke="currentColor">
  <defs><linearGradient id="rays"><stop stop-color="#ac6d2d"/><stop offset=".5" stop-color="#fff5bd"/><stop offset="1" stop-color="#b4752d"/></linearGradient></defs>
  <g stroke="url(#rays)"><path d="M2 79Q95 85 147 72 M358 79Q265 85 213 72 M18 83Q117 93 154 79 M342 83Q243 93 206 79"/>
  <path d="M75 80Q140 80 152 37Q143 79 76 80M285 80Q220 80 208 37Q217 79 284 80" fill="url(#rays)"/></g>
  <g transform="translate(180 61)">
  <circle r="43" stroke-width=".75" stroke-dasharray="1 4.63"/>
  <circle r="35" stroke-width="1"/><circle r="39" stroke-width=".7" stroke-dasharray="38 23.26" transform="rotate(-29)"/>
  ${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${45 * i})" d="M0 -45L3 -36 0 -33 -3 -36Z" fill="#fed892"/>`).join('')}
  <path d="M-33 -18Q-48 28 0 33Q48 28 33 -18Q42 18 0 26Q-42 18 -33 -18" fill="#eaca84"/>
  <path d="M-19-20 0-10 18-21 8-1 18 16 0 8-18 16-9-1Z" fill="#c9974c"/>
  <path d="M0-57Q3-5 38-1Q3 1 0 43Q-4 1-38-1Q-4-5 0-57Z" fill="#fff2ba" stroke="#ffdc89"/>
  <path d="M0-18 7-1 0 14-7-1Z" fill="#b45322"/><path d="M0-9 3-1 0 6-3-1Z" fill="#fff9d2"/>
  <path d="M0 43V55M-55 20l4 4-4 4-4-4Zm110 0 4 4-4 4-4-4Z"/>
  </g></svg>`;
  function tools(muted) {
    return `<div id="tools">${circleButton('mute', muted ? 'mute' : 'speaker', muted ? '开启声音 · M' : '静音 · M')}${circleButton('full', document.fullscreenElement ? 'exit' : 'full', '切换全屏 · F')}</div>`;
  }
  function menu(muted) {
    return `<section id="title">
  ${crest}
  <h1>星烬双生</h1>
  <div class="subtitle">EMBER <em>&amp;</em> AETHER</div>
  <div class="menuButtons">${primary('select', '开始旅程')}
  <div class="links">${plain('guide', icon('book', 19) + '魔法手札')}${sep}${plain('settings', icon('settings', 19) + '游戏设置')}</div></div>
 </section>${tools(muted)}<div class="version">单机试玩版 <b>✦</b> 0.3.0</div>`;
  }
  function sealInfo(key) {
    const spell = spells[key];
    return `<b style="color:${spell.color}">${spell.name}</b><span>${spell.desc}</span><small>${spell.cd} 秒</small>`;
  }
  function heroInfo(id) {
    const m = mages[id],
      u = ultimates[id];
    return `<div class="heroOverview"><p>${m.desc}</p><div class="shortcuts">
     <span>${image(id)}<small>自动</small>${m.base}</span>
     <span>${image(m.icon)}<kbd>E</kbd>${m.spell}</span>
     ${id === 'wind' ? '<span>' + image('windwall') + '<kbd>Z</kbd>岚之障</span>' : ''}
     <span>${image(u[2])}<kbd>R</kbd>${u[0]}</span></div></div>`;
  }
  function select(hero, mode, muted, seal = 'dragon') {
    return `<div class="selection">${backBtn}${tools(muted)}
 ${heading('选择先发角色', 'CHOOSE YOUR HERO')}
 <section class="portraits">${Object.entries(mages)
   .map(
     ([id, m], i) => `
   <button data-do="hero" data-id="${id}" class="hero ${id}" aria-pressed="${id === hero}">
    <div class="heroArt"></div><div class="heroShade"></div>${corners}
    <kbd class="heroKey">${i + 1}</kbd><div class="chosen">${icon('check', 15)}</div>
    <div class="heroText"><div>${m.title}</div><strong>${m.name}</strong></div>
   </button>`,
   )
   .join('')}</section>
 <div class="detailLine">${heroInfo(hero)}</div>
 <div class="sealPicker"><div class="sealRow"><div class="pickTitle"><kbd>X</kbd> 初始秘法</div>
 ${Object.keys(spells)
   .map(
     (key) =>
       `<button class="sealPick" data-do="pickSeal" data-id="${key}" aria-label="${spells[key].name}" aria-pressed="${key === seal}" style="--tint:${spells[key].color}">${image(key)}</button>`,
   )
   .join('')}
 <div class="selTip"><kbd>1 — 6</kbd>　切换角色</div></div>
 <div class="sealInfo">${sealInfo(seal)}</div></div>
 <div class="launchRow">
 <div class="levels">${['normal', 'hard'].map((id, i) => `<button data-do="mode" data-id="${id}" aria-pressed="${id === mode}">${i ? '蚀月 · 困难' : '新月 · 普通'}</button>`).join('')}</div>
 <button class="smallBtn train" data-do="practice" title="无限生命，快速冷却，试用所有角色和秘法">秘法演练场</button>
 ${primary('start', '进入林地')}</div></div>`;
  }
  function settings(s, cap) {
    const range = (id, name) =>
      `<label class="setting">${name}<input type="range" min="0" max="100" value="${Math.round(s[id] * 100)}" data-set="${id}"><output>${Math.round(s[id] * 100)}</output></label>`;
    const toggle = (id, name) =>
      `<div class="setting">${name}<button class="toggle" aria-label="${name}" data-do="toggle" data-id="${id}" role="switch" aria-checked="${s[id]}"><i></i></button></div>`;
    return frame(
      `${close()}${heading('游戏设置', 'SETTINGS')}
 <div class="settingList">${range('music', '音乐音量')}${range('sfx', '音效音量')}${toggle('numbers', '伤害数字')}${toggle('shake', '镜头震动')}${toggle('flash', '强光效果')}${toggle('cutins', '大招立绘')}
 <div class="setting">魔法后处理<div class="seg">${['auto', 'on', 'off'].map((id, i) => `<button data-do="bloom" data-id="${id}" aria-pressed="${s.bloom === id}" ${!cap.ok && id === 'on' ? 'disabled' : ''}>${['自动', '开启', '关闭'][i]}</button>`).join('')}</div></div></div>
 <div class="note">${!cap.ok ? '此设备不支持 WebGL 2，已使用基础特效。' : s.bloom === 'auto' ? '自动模式会根据设备性能调整辉光和空间扭曲。' : s.bloom === 'on' ? '启用 WebGL 2 辉光、热浪和空间扭曲。' : '保留粒子、闪电与符文，关闭额外辉光和空间扭曲。'}</div>
 ${primary('close', '完成')}`,
      'prefs',
    );
  }
  function guide(tab = 'play') {
    const binds = [
      ['WASD / 方向键', '移动', '靠近晶体获得经验，升级时选择一份祝福。'],
      ['自动 / 左键', '普通攻击', '自动锁定近敌。按住鼠标左键可指定优先目标。'],
      ['E / 右键', '释放法术', 'E 自动选点，优先与已有法阵重叠。右键指定位置。'],
      ['1–6 / Q / C', '切换角色', '点击头像或按数字选人，Q 和 C 对应头像上标出的快捷切换。'],
      ['Z / B', '风墙与战损', '听岚用 Z 立风墙。演练场用 B 循环切换装备外观。'],
      ['X', '施放秘法', '释放开局选的秘法。3、6、9 级可学习自动施放的秘法。'],
      ['空格', '闪避', '穿过敌人和弹幕。闪避进入己方法阵可触发穿阵魔法。'],
      ['R', '终极技能', '能量满后释放当前角色的大招。立绘可在设置中关闭。'],
      ['Esc / P', '暂停', '查阅本局祝福、修改设置，或返回主菜单。'],
    ];
    const tips = [
      [
        'sun',
        '日核共鸣',
        '按 E 释放法术，按 Q 切换，再按 E。天火陨星与磁力奇点重叠，就会形成日核，牵引敌人后爆炸。',
      ],
      ['nova', '炎雷爆裂', '火球附加燃烧，闪电附加感电。对同一目标施加两种元素，消耗印记并引发范围爆炸。'],
      [
        'phoenix',
        '穿阵魔法',
        '向法阵内闪避。天火阵放出贯穿火鸟，奇点迸发电弧，日核同时触发两者。每座主法阵可触发一次。',
      ],
      ['crown', '星坛祈愿', '金色星坛出现后，在光圈中累计停留 2.35 秒，获得一份传说祝福。离开不会清零。'],
      [
        'moon',
        '蚀月降临',
        '坚持三波怪潮，02:15 鹿王现身。击碎三枚蚀月晶可解除护盾，并重置双生法术冷却。小心红色预警！',
      ],
    ];
    const panes = {
      play: `<div class="binds">${binds.map(([key, text, hint]) => `<div><kbd>${key}</kbd><b>${text}</b><span>${hint}</span></div>`).join('')}</div><div class="note">触屏可在画面左侧拖动摇杆，点击技能图标施法。　F 全屏　·　M 静音</div>`,
      party: `<div class="tips">${[
        [
          'wind',
          '听岚 · 疾风剑客',
          '移动积累风盾。两次命中后第三击放出龙卷风，E 穿敌，满风势可旋斩击飞。Z 立风墙挡弹。R 追斩风印目标，无印记时先放龙卷风。',
        ],
        [
          'specter',
          '绯夜 · 鬼剑士',
          '普通斩击和鬼阵叠加印记，三层引发爆裂。E 布阵，再按 E 提前引爆，满六点魂火时恢复 6 点生命。R 召唤冥月，在阵心连续斩击。',
        ],
        [
          'summoner',
          '铃叶 · 契灵召唤师',
          '携带月狐登场。E 召唤焰羽和森铃，已有契灵同时集火。月狐减速，焰羽点燃，森铃连击并治疗。R 召唤森王并加速全体契灵。',
        ],
        [
          'shield',
          '装备战损',
          '每人本局累计失去 25 / 60 点生命时，装备依次受损、破损。护盾格挡不计入，外观不影响属性。演练场按 B 或点装备可预览，新局重置。',
        ],
      ]
        .map(
          ([id, title, body]) =>
            `<article>${image(id)}<section><h4>${title}</h4><p>${body}</p></section></article>`,
        )
        .join('')}</div>`,
      blade: `<div class="tips">${[
        ['light', '流光剑舞', '前两击横扫身前，第三击斩出贯穿剑气并击碎近处弹幕。按住左键引导攻击。'],
        [
          'flashstep',
          '逐光连斩',
          'E 突进，或右键指定落点。命中后 1.55 秒内再次施放，最多连斩三段。每次突进都能击碎弹幕。',
        ],
        [
          'judgement',
          '天穹圣裁',
          '能量满后按 R 召唤巨剑，沿施放时的锁定方向发射贯穿光束。光束可以清除弹幕。',
        ],
        ['switch', '光剑穿阵', '先用法师布下法阵，再切换剑士，用逐光连斩穿过法阵，同样可以触发穿阵魔法。'],
        ['dragon', '秘法共用', '六位角色共享秘法和生命。按 X 释放初始秘法，拾取经验升级可再学三种自动秘法。'],
      ]
        .map(
          ([id, title, body]) =>
            `<article>${image(id)}<section><h4>${title}</h4><p>${body}</p></section></article>`,
        )
        .join('')}</div>`,
      magic: `<div class="tips">${tips.map(([id, title, body]) => `<article>${image(id)}<section><h4>${title}</h4><p>${body}</p></section></article>`).join('')}</div>`,
      skills:
        tab === 'skills'
          ? `<div class="skillBook">${Object.entries(upgrades)
              .map(
                ([id, [name, body, max, type]]) =>
                  `<article>${image(id)}<section><h4>${name} <small>${type} · 上限 ${max}</small></h4><p>${body}</p></section></article>`,
              )
              .join('')}</div>`
          : '',
    };
    return frame(
      `${close()}${heading('魔法手札', 'FIELD NOTES')}<div class="tabs">${['play', 'party', 'blade', 'magic', 'skills'].map((id, i) => `<button data-do="tab" data-id="${id}" aria-pressed="${id === tab}">${['操作指南', '新角色与战损', '光剑连招', '元素共鸣', '祝福与秘法'][i]}</button>`).join('')}</div>${panes[tab]}`,
      'guide',
    );
  }
  function choice(g) {
    return `<section class="choices ${g.relic ? 'legend' : ''}">
 ${heading(g.relic ? '星坛赐福' : g.learnSeal ? '习得秘法' : '星阶提升', g.relic ? 'LEGENDARY BLESSING' : 'LEVEL  ' + String(g.p.lv).padStart(2, '0'))}
 <p>${g.relic ? '选取一份传说祝福' : g.learnSeal ? '选择一种自动释放的秘法，保留原有技能' : '选择一份祝福，强化本次旅程'}</p>
 <div class="cards">${g.options
   .map((id, i) => {
     const [name, body, cap, type] = upgrades[id],
       rank = g.rank(id);
     return `<button class="card c-${id}" data-do="take" data-id="${id}" style="--delay:${i * 0.065}s">
   ${corners}<kbd>${i + 1}</kbd>
   <div class="cardPic">${image(id)}</div>
   <div class="school">${type}</div><h3>${name}</h3>
   <div class="pips">${Array.from({ length: cap }, (_, j) => `<i class="${j < rank ? 'before' : j === rank ? 'now' : ''}"></i>`).join('')}</div>
   <p>${body}</p><div class="cardFoot">${g.learnSeal ? '自动施放' : rank ? '等级 ' + rank + '  →  ' + (rank + 1) : '获得祝福'}</div>
  </button>`;
   })
   .join('')}</div>
 ${g.relic ? '' : `<button class="smallBtn" data-do="reroll" ${!g.rerolls ? 'disabled' : ''}>${icon('refresh', 17)} 重新抽取　${g.rerolls} / 2</button>`}
 </section>`;
  }
  function loot(g) {
    return `<div class="loot"><div title="主动秘法 · ${spells[g.magic.selected].name}">${image(g.magic.selected)}<b>X</b></div>${Object.entries(
      g.talents,
    )
      .map(
        ([k, v]) =>
          `<div title="${upgrades[k][0]}　${upgrades[k][1]}">${image(k)}${v > 1 ? `<b>${v}</b>` : ''}</div>`,
      )
      .join('')}</div>`;
  }
  function equipment(g) {
    return frame(
      `${close()}${heading(gearNames[g.p.kind], 'EQUIPMENT')}
    <p class="note">${mages[g.p.kind].name}　·　${g.practice ? '选择下方状态即可演练' : '累计失去 ' + g.wear[g.p.kind].lost + ' 点生命'}</p>
    <div class="gearStates">${wearStages.map((name, i) => `<button data-do="previewWear" data-id="${i}" aria-pressed="${g.p.wear === i}" ${g.practice ? '' : 'disabled'}><canvas width="264" height="264"></canvas><strong>${name}</strong><small>${['初始状态', '累计失去 25 点生命', '累计失去 60 点生命'][i]}</small></button>`).join('')}</div>
    <p class="note">每位角色单独记录战损。仅影响外观，新一局恢复完好。</p>
    ${primary('close', '返回')}`,
      'equipment',
    );
  }
  function pause(g) {
    return frame(
      `${close('resume')}${heading('旅程暂停', 'PAUSED')}<p class="note">月隐林地　·　${g.practice ? '秘法演练场' : g.hard ? '蚀月' : '新月'}　·　${time(g.time)}　·　等级 ${g.p.lv}</p>
 ${loot(g)}${plain('equipment', gearNames[g.p.kind] + ' · ' + wearStages[g.p.wear])}<br>${primary('resume', '继续战斗')}
 <div class="links">${plain('guide', '魔法手札')}${sep}${plain('settings', '游戏设置')}</div>
 ${g.practice ? plain('select', '退出演练') : plain('leave', '结束本局')}`,
      'pause',
    );
  }
  function leave() {
    return frame(
      `${heading('结束本局？', 'LEAVE RUN')}<p class="note">当前旅程的祝福和进度将会丢失。</p>${primary('resume', '继续战斗')}${plain('menu', '返回主菜单')}`,
      'leave',
    );
  }
  function result(g, best) {
    const win = g.state === 'win';
    return frame(
      `${heading(win ? '晨光再临' : '星火未熄', win ? 'VICTORY' : 'DEFEAT')}
 <p class="note">${win ? '鹿王的阴影消散了，晨光重新照进林地。' : '旅程在「' + waves[g.phase] + '」止步。带着新的魔法再试一次。'}</p>
 <section class="stats">${[
   ['存活时间', time(g.time)],
   ['击败敌人', g.kills],
   ['秘法施放', g.magic.casts + g.magic.triggers],
   ['总伤害', g.damage.toLocaleString('en-US')],
 ]
   .map(([k, v]) => `<div><strong>${v}</strong>${k}</div>`)
   .join('')}</section>
 <div class="runTag">等级 ${g.p.lv}　·　${g.hard ? '蚀月' : '新月'}　·　最高击败 ${best}</div>
 ${loot(g)}${primary('again', '再次挑战')}<div class="links">${plain('select', '更换角色')}${sep}${plain('menu', '主菜单')}</div>`,
      'result ' + (win ? 'won' : 'lost'),
    );
  }
  function training(id) {
    return `<div class="labPanel"><div class="labTitle">秘法演练　·　点击图标施放</div><div class="labBar">${Object.keys(
      spells,
    )
      .map(
        (key) =>
          `<button class="sealPick" data-do="try" data-id="${key}" aria-label="${spells[key].name}" title="${spells[key].name}　${spells[key].desc}" aria-pressed="${id === key}" style="--tint:${spells[key].color}">${image(key)}</button>`,
      )
      .join('')}</div></div>
    <button class="exitLab smallBtn" data-do="select">${icon('back', 16)} 退出演练</button>`;
  }
  function hud() {
    return `<div class="hudTop"></div><div class="heroHud"><div class="face"></div><div class="heroInfo">
 <div class="heroName"></div><div class="bar hp"><i></i><span></span></div><div class="bar xp"><i></i></div></div><div class="level"></div></div>
 <div class="timer"><strong></strong><div></div></div><div class="bossBar" hidden><div><i></i></div><span></span></div>
 <div class="hudRight"><div class="killed">${icon('skull')}<b></b></div>${circleButton('pause', 'pause', '暂停 · Esc')}</div>
 <div class="partyStrip">${Object.entries(mages)
   .map(
     ([id, m], i) =>
       `<button data-do="switchTo" data-id="${id}" class="friend ${id}" title="${i + 1} · ${m.name}" aria-label="切换到${m.name}"><span class="heroArt"></span><i></i><kbd>${i + 1}</kbd><b></b></button>`,
   )
   .join('')}</div>
 <div class="stateLine"></div>
 <div class="itemGear"><button data-do="equipment" class="gearCard"><canvas width="116" height="116"></canvas><span></span></button><button class="wearToggle" data-do="wear">B　战损</button></div>
 <div class="toast"></div><div class="lesson"></div><div class="automatic"></div>
 <div class="hotbar">${[
   ['dash', '空格', '闪避'],
   ['wall', 'Z', '岚之障'],
   ['cast', 'E', '施法'],
   ['seal', 'X', '秘法'],
   ['ult', 'R', '双生终曲'],
 ]
   .map(
     ([act, key, title]) =>
       `<button data-do="${act}" class="skill ${act}" aria-label="${title}"><div class="slot"><div class="art"></div><div class="cool"></div><b></b></div><kbd>${key}</kbd><em>${title}</em></button>`,
   )
   .join('')}</div>
 <div class="tracker" hidden>✦</div><div class="energy"></div>`;
  }
  window.UI = {
    menu,
    select,
    sealInfo,
    heroInfo,
    equipment,
    gearNames,
    wearStages,
    ultimates,
    training,
    settings,
    guide,
    choice,
    pause,
    result,
    leave,
    hud,
    time,
    tools,
    icon,
  };
})();

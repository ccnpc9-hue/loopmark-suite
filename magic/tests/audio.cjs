// Run with node tests/audio.cjs. Renders the actual synthesizer in Chromium with
// a virtual audio clock, without touching the computer's speakers or volume.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const visual = ['hover', 'click', 'confirm', 'back'];
const fighting = [
  'fire',
  'bolt',
  'chain',
  'blast',
  'meteor',
  'field',
  'combo',
  'dash',
  'switch',
  'hurt',
  'kill',
  'gem',
  'heal',
  'level',
  'roar',
  'warning',
  'slam',
];
const all = [
  ...visual,
  ...fighting,
  'frost',
  'thorn',
  'shrine',
  'charged',
  'ult',
  'revive',
  'victory',
  'defeat',
];
const spells = [
  'light',
  'radiance',
  'step',
  'parry',
  'judgement',
  'blizzard',
  'prism',
  'dragon',
  'abyss',
  'lotus',
  'thunder',
  'scythe',
  'serpent',
];
const heroes = [
  'wind',
  'slipstream',
  'cyclone',
  'windwall',
  'deflect',
  'windready',
  'skybreak',
  'specter',
  'haunt',
  'requiem',
  'summoner',
  'pact',
  'menagerie',
];
const outfile = process.env.EXPORT_AUDIO_PREVIEW;
// A stray extra rest is otherwise hard to hear until a long playthrough.
const score = fs.readFileSync(path.join(__dirname, '../audio.js'), 'utf8');
const implemented = [...score.matchAll(/case '([a-z]+)':/g)].map((match) => match[1]);
assert.deepEqual(implemented.sort(), [...all, ...spells, ...heroes].sort(), 'An effect is missing from the render test');
const rows = [...score.matchAll(/^    '([-#\dA-G \/b]+)',/gm)];
assert.equal(rows.length, 40);
for (const [, row] of rows) {
  const count = row.split(' ').reduce((n, token) => n + (Number(token.split('/')[1]) || 1), 0);
  assert.equal(count, 12, 'Bar has wrong meter: ' + row);
}

function wav(samples, sampleRate) {
  const header = Buffer.alloc(44);
  header.write('RIFF');
  header.writeUInt32LE(36 + samples.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length, 40);
  return Buffer.concat([header, samples]);
}

async function render(browser, name, duration, rate) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error));
  try {
    await page.evaluate(
      ({ duration, rate }) => {
        const offline = new OfflineAudioContext(2, duration * rate, rate);
        let now = 0,
          update;
        window.AudioContext = function () {
          return new Proxy(offline, {
            get(target, key) {
              if (key === 'currentTime') return now;
              if (key === 'state') return 'running';
              const v = target[key];
              return typeof v === 'function' ? v.bind(target) : v;
            },
          });
        };
        window.setInterval = (callback) => {
          update = callback;
          return 1;
        };
        window.clearInterval = () => {
          update = undefined;
        };
        // Retire old scene buses only after rendering. Their gains fade to zero
        // on the audio clock; a wall-time disconnect would truncate the score.
        window.setTimeout = () => 2;
        window.advance = (value) => {
          now = value;
          update?.();
        };
        window.render = () => offline.startRendering();
      },
      { duration, rate },
    );
    await page.addScriptTag({ path: path.resolve(__dirname, '../audio.js') });
    const result = await page.evaluate(
      async ({ name, duration, all, fighting, spells, heroes, exportAudio }) => {
        Score.play('hover');
        Score.volume(['fx', 'spells', 'heroes', 'combos'].includes(name) ? 0 : 0.65, 0.75);
        Score.scene(name);
        Score.unlock();
        if (name === 'stress') {
          Score.volume(1, 1);
          Score.scene('boss');
        }
        for (let step = 0; step < duration * 20; step++) {
          advance(step / 20);
          if (name === 'fx' && step % 30 === 0) Score.play(all[step / 30]);
          if (name === 'spells' && step % 60 === 0) Score.play(spells[step / 60]);
          if (name === 'heroes' && step % 60 === 0) Score.play(heroes[step / 60]);
          if (name === 'combos') {
            if (step < 40 && step % 8 === 0) Score.play('wind');
            if (step === 20) Score.play('windready');
            if (step === 40) Score.play('cyclone');
            if (step > 40 && step < 70 && step % 5 === 0) Score.play('slipstream');
            if (step === 73) Score.play('windwall');
            if (step > 75 && step < 95) Score.play('deflect');
            if (step === 103) Score.play('skybreak');
            if (step >= 144 && step < 200 && step % 11 === 0) Score.play('specter');
            if (step === 175) Score.play('haunt');
            if (step === 211) Score.play('requiem');
            if (step >= 258 && step < 311 && step % 12 === 0) Score.play('summoner');
            if (step === 271 || step === 299) Score.play('pact');
            if (step === 328) Score.play('menagerie');
          }
          if (name === 'mute') {
            if (step === 10) Score.volume(0, 0);
            if (step === 23) Score.play('combo');
            if (step === 40) {
              Score.volume(0.65, 0.75);
              Score.play('heal');
            }
          }
          if (name === 'stress') {
            for (const id of heroes) Score.play(id);
            for (const id of spells) Score.play(id);
            for (const id of fighting) Score.play(id);
            for (let i = 0; i < 200; i++) Score.play('kill');
          }
          if (name === 'mix') {
            const transitions = {
              0: 'menu',
              60: 'battle',
              200: 'upgrade',
              245: 'battle',
              300: 'pause',
              355: 'battle',
              380: 'boss',
              540: 'win',
              600: 'loss',
              660: 'silent',
            };
            if (transitions[step]) Score.scene(transitions[step]);
            if (step === 59) Score.play('confirm');
            if (step === 200) Score.play('level');
            if (step === 380) Score.play('roar');
            if (step === 540) Score.play('victory');
            if (step === 600) Score.play('defeat');
            if (step >= 60 && step < 540 && !(step >= 200 && step < 245) && !(step >= 300 && step < 355)) {
              if (step % 8 === 0) {
                const basic = step < 255 ? 'fire' : step < 380 ? 'bolt' : step % 24 ? 'light' : 'radiance';
                Score.play(basic, 0, basic === 'radiance' ? 0.83 : 0.7);
              }
              if (step % 11 === 0) Score.play('gem', Math.cos(step), 0.87);
              if (step % 15 === 0) Score.play('blast', Math.sin(step), 0.73);
              if (step % 23 === 0) Score.play('chain', 0.3);
              if (step % 59 === 0) Score.play('combo', -0.3);
              if (step % 100 === 0) Score.play('field');
              if (step % 89 === 0) Score.play('hurt');
              if (step === 400) Score.play('prism');
              if (step === 432) Score.play('parry');
              if (step === 470) Score.play('judgement');
              if (step === 484) Score.play('slam', 0.34, 0.68);
            }
          }
        }
        const audio = await window.render();
        const l = audio.getChannelData(0),
          r = audio.getChannelData(1);
        const bytes = exportAudio ? new Int16Array(2 * l.length) : null;
        let peak = 0,
          squares = 0,
          width = 0,
          block = 0,
          harsh = 0;
        const moments = [];
        for (let i = 0; i < l.length; i++) {
          const energy = (l[i] ** 2 + r[i] ** 2) * 0.5;
          squares += energy;
          block += energy;
          width += (l[i] - r[i]) ** 2 * 0.25;
          peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
          if (Math.abs(l[i]) > 0.82 || Math.abs(r[i]) > 0.82) harsh++;
          if ((i + 1) % (audio.sampleRate / 2) === 0) {
            moments.push(Math.max(-120, 10 * Math.log10((2 * block) / audio.sampleRate)));
            block = 0;
          }
          if (bytes) {
            bytes[2 * i] = Math.round(32767 * l[i]);
            bytes[2 * i + 1] = Math.round(32767 * r[i]);
          }
        }
        let preview;
        if (bytes) {
          const raw = new Uint8Array(bytes.buffer);
          let str = '';
          for (let i = 0; i < raw.length; i += 32768) {
            str += String.fromCharCode(...raw.subarray(i, i + 32768));
          }
          preview = btoa(str);
        }
        return {
          peak,
          rms: 10 * Math.log10(squares / l.length),
          stereo: (100 * width) / squares,
          hot: (100 * harsh) / l.length,
          moments,
          preview,
        };
      },
      { name, duration, all, fighting, spells, heroes, exportAudio: outfile === name },
    );
    assert.deepEqual(errors, []);
    const { peak, rms, hot, stereo, preview, moments } = result;
    console.log(name, { peak, rms, hot, stereo });
    if (preview)
      fs.writeFileSync(
        path.join(__dirname, 'audio-' + name + '.wav'),
        wav(Buffer.from(preview, 'base64'), rate),
      );
    if (process.env.AUDIO_METERS) console.log(moments.map((v) => Math.round(v)).join(' '));
    assert.ok(peak > 0.05 && peak < 0.93, name + ': no output or clipped signal');
    assert.ok(rms < -9 && rms > -39, name + ': check mix');
    assert.ok(hot < 0.1, name + ': frequent limiting');
    if (name === 'mix') assert.ok(moments.at(-1) < -75, 'silent did not fade out');
    if (name === 'mute') {
      assert.ok(moments[2] < -85 && moments[3] < -85, 'mute leaves an audible tail');
      assert.ok(moments[4] > -36, 'unmute failed');
    }
    if (name === 'fx') {
      all.forEach((id, index) => assert.ok(moments[3 * index] > -50, 'Missing effect ' + id));
    }
    if (name === 'heroes') {
      heroes.forEach((id, i) => assert.ok(moments[6 * i] > -50, 'Missing hero sound ' + id));
      const level = (id, n) => moments[6 * heroes.indexOf(id) + n];
      assert.ok(level('windready', 0) < level('wind', 0), 'Ready signal should sit below the main strike');
      assert.ok(level('skybreak', 2) > level('skybreak', 1), 'Missing final skybreak impact');
      assert.ok(level('requiem', 1) > -27 && level('requiem', 2) > -35, 'Missing ghost sword impact');
      assert.ok(level('menagerie', 3) > -42, 'Forest choir cuts off too soon');
      assert.ok(stereo > 2, 'Hero swings and phantoms should move across the stereo field');
    }
    if (name === 'spells') {
      spells.forEach((id, index) => assert.ok(moments[6 * index] > -43, 'Missing spell ' + id));
      const descent = spells.indexOf('judgement') * 6;
      assert.ok(moments[descent + 2] > moments[descent + 1], 'Missing beam impact');
      assert.ok(moments[descent + 3] > -29 && moments[descent + 4] > -32, 'Beam fades too early');
      assert.ok(moments[descent + 5] < -39, 'Beam outlasts its animation');
      assert.ok(stereo > 2, 'Spell movement should be audible in stereo');
      for (const [id, interval] of [
        ['blizzard', 3],
        ['thunder', 3],
        ['scythe', 2],
        ['prism', 2],
        ['abyss', 4],
        ['lotus', 4],
        ['serpent', 5],
      ]) {
        assert.ok(moments[spells.indexOf(id) * 6 + interval] > -47, 'Early cutoff for ' + id);
      }
    }
    if (['menu', 'battle', 'boss'].includes(name)) assert.ok(stereo > 1, name + ': expected stereo stage');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const [name, duration] of [
      ['menu', 30],
      ['battle', 21],
      ['boss', 18],
      ['fx', 45],
      ['spells', spells.length * 3 + 1],
      ['heroes', heroes.length * 3 + 1],
      ['combos', 19],
      ['mix', 37],
      ['stress', 4],
      ['mute', 4],
    ]) {
      if (outfile && outfile !== name) continue;
      await render(browser, name, duration, name === 'mix' ? 44100 : 48000);
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

// 星烬双生 · Original score and sound design. All instruments are synthesized locally.
(() => {
  'use strict';

  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const TAU = Math.PI * 2;
  const RATE = 24000;
  let ctx, musicMix, effectsMix, world, focusGain, musicFilter, duck, room;
  let samples, waves, preparedImpulse, track, timer, requested = 'menu';
  let musicLevel = 0.65, effectsLevel = 0.75;
  // Audio randomness never advances the combat RNG.
  let seed = 173603;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function gain(to, value = 1) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  }

  function pan(to, value) {
    if (!ctx.createStereoPanner || !value) return to;
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(value, -1, 1);
    p.connect(to);
    return p;
  }

  // Local movement is nested inside the caller's spatial pan, keeping a
  // spell's internal sweep anchored to its point of origin in the arena.
  function travel(to, t, len, from, toSide) {
    if (!ctx.createStereoPanner) return to;
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(from, t);
    p.pan.linearRampToValueAtTime(toSide, t + len);
    p.connect(to);
    return p;
  }

  function filter(to, type, freq, q = 0.7) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(to);
    return f;
  }

  function approach(param, value, seconds = 0.025) {
    const now = ctx.currentTime;
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
    else {
      const v = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(v, now);
    }
    param.setTargetAtTime(value, now, seconds);
  }

  function pcm(channels, length, rate) {
    if (ctx) return ctx.createBuffer(channels, length, rate);
    return new AudioBuffer({numberOfChannels: channels, length, sampleRate: rate});
  }

  // A small stereo stone hall. Use a fixed-energy impulse so the wet level
  // stays comparable on 44.1, 48 and 96 kHz output devices.
  function impulse(rate) {
    const ir = pcm(2, Math.floor(rate * 1.95), rate);
    for (let side = 0; side < 2; side++) {
      const data = ir.getChannelData(side);
      let tail = 1, energy = 0, smooth = 0;
      const decay = Math.exp(-3.27 / rate);
      for (let i = Math.round(rate * 0.034); i < data.length; i++) {
        smooth = smooth * 0.55 + (random() - 0.5);
        data[i] = smooth * tail;
        energy += data[i] ** 2;
        tail *= decay;
      }
      const normalization = 0.73 / Math.sqrt(energy);
      for (let i = 0; i < data.length; i++) data[i] *= normalization;
      for (const [ms, strength] of [[19, 0.29], [31, -0.25], [54, 0.19], [78, 0.14]]) {
        data[Math.round(rate * (ms + 4 * random()) / 1000)] += strength;
      }
    }
    return ir;
  }

  function hall() {
    const convolver = ctx.createConvolver();
    convolver.normalize = false;
    convolver.buffer = preparedImpulse?.sampleRate === ctx.sampleRate
      ? preparedImpulse : impulse(ctx.sampleRate);
    preparedImpulse = null;
    return convolver;
  }

  // Damped partials, evaluated once per instrument rather than once per note.
  // Each mode specifies [frequency ratio, amplitude, decay time constant].
  function resonator(fundamental, duration, attack, modes) {
    const sample = pcm(1, Math.round(duration * RATE), RATE);
    const data = sample.getChannelData(0);
    for (const [ratio, level, tau] of modes) {
      const angle = TAU * fundamental * ratio / RATE;
      const r = Math.exp(-1 / (RATE * tau));
      const a = 2 * Math.cos(angle) * r, b = r * r;
      let older = -Math.sin(angle) * level / r, old = 0;
      for (let i = 0; i < data.length; i++) {
        const y = a * old - b * older;
        data[i] += y;
        older = old;
        old = y;
      }
    }
    for (let i = 0; i < data.length; i++) {
      data[i] *= Math.min(1, i / (RATE * attack), (data.length - i) / 1200);
    }
    return sample;
  }

  // A bank of tiny aperiodic bursts. Lower grains sound like a burning wick,
  // higher ones like arcing electricity. Replaying one buffer avoids scheduling
  // dozens of sub-millisecond noise events from the rendering thread.
  function sparks(ionized) {
    const buffer = pcm(1, Math.round(RATE * 0.39), RATE);
    const data = buffer.getChannelData(0);
    for (let k = 0; k < 94; k++) {
      const delay = 0.33 * random() ** 1.9;
      const start = Math.round(RATE * delay);
      const length = 42 + Math.floor(random() * (ionized ? 240 : 460));
      const freq = (ionized ? 970 : 440) * (1 + random() * 2.4);
      const level = (0.065 + random() * 0.14) * (1 - 2.76 * delay);
      let colored = 0;
      for (let i = 0; i < length; i++) {
        const phase = i / length;
        colored = colored * 0.62 + (random() - 0.5);
        const ring = Math.sin(TAU * freq * (1 - phase * 0.27) * i / RATE);
        data[start + i] += level * (1 - phase) ** 3 * (colored + ring * (ionized ? 1.24 : 0.71));
      }
    }
    return buffer;
  }

  // A small cloud of rising, decaying bubbles for the crest of a wave.
  function spray() {
    const buffer = pcm(1, RATE, RATE), data = buffer.getChannelData(0);
    for (let j = 0; j < 123; j++) {
      const delay = 0.87 * random();
      const start = Math.floor(delay * RATE);
      const size = random();
      const length = Math.floor(RATE * (0.018 + size * 0.086));
      const frequency = 398 + 2530 * (1 - size) ** 2;
      const amount = (0.046 + random() * 0.123) * Math.sin(Math.PI * delay);
      for (let i = 0; i < length; i++) {
        const phase = i / length;
        const tone = Math.sin(TAU * frequency * (1 + 0.21 * phase) * i / RATE);
        data[start + i] += tone * amount * Math.min(1, i / 27) * (1 - phase) ** 3;
      }
    }
    return buffer;
  }

  function makeSamples() {
    // A pair of slightly detuned strings, with high partials dying off first.
    const harp = resonator(hz(62), 2.4, 0.003, [
      [1, 0.43, 0.34], [1.0041, 0.19, 0.47], [2.001, 0.32, 0.24],
      [3.007, 0.195, 0.17], [4.015, 0.11, 0.12], [5.02, 0.15, 0.097],
      [6.04, 0.085, 0.08], [7.07, 0.079, 0.065], [9.14, 0.052, 0.037],
      [12.24, 0.096, 0.019], [15.35, 0.072, 0.012],
    ]);
    const glass = resonator(hz(74), 2.8, 0.005, [
      [0.9985, 0.29, 0.45], [1.002, 0.31, 0.56], [2.014, 0.128, 0.25],
      [2.78, 0.153, 0.22], [4.17, 0.091, 0.14], [5.42, 0.063, 0.085],
    ]);
    const drum = resonator(76, 0.94, 0.002, [
      [1, 0.71, 0.14], [1.58, 0.31, 0.103], [2.13, 0.17, 0.069],
      [2.89, 0.18, 0.052], [4.24, 0.1, 0.03], [5.31, 0.1, 0.017],
    ]);
    // The paladin's attacks share this D–A halo and a brief, inharmonic glint.
    const halo = resonator(hz(74), 1.32, 0.0017, [
      [1, 0.28, 0.19], [1.005, 0.17, 0.135], [1.5, 0.16, 0.24],
      [2.008, 0.19, 0.096], [2.63, 0.11, 0.057], [3.07, 0.149, 0.044],
      [4.77, 0.135, 0.048], [5.81, 0.098, 0.022], [7.21, 0.083, 0.034],
    ]);
    const sheen = resonator(hz(74), 0.69, 0.0015, [
      [1, 0.121, 0.069], [1.994, 0.227, 0.132], [2.029, 0.162, 0.062],
      [2.689, 0.133, 0.142], [2.742, 0.136, 0.084], [3.007, 0.152, 0.086],
      [3.872, 0.113, 0.061], [4.14, 0.172, 0.084], [5.99, 0.121, 0.053],
      [6.04, 0.095, 0.046], [7.74, 0.075, 0.044], [9.1, 0.083, 0.046],
    ]);
    const noise = pcm(1, RATE * 3, RATE);
    const white = noise.getChannelData(0);
    for (let i = 0; i < white.length; i++) white[i] = 2 * random() - 1;
    const strike = drum.getChannelData(0);
    for (let i = 0; i < 2400; i++) strike[i] += white[i] * 0.12 * (1 - i / 2400) ** 6;
    samples = {harp, glass, drum, noise, halo, sheen, embers: sparks(false), arc: sparks(true), spray: spray()};
  }

  function makeWaves() {
    function wave(coeffs, phaseSpread = 0) {
      const real = new Float32Array(coeffs.length + 1), imag = new Float32Array(real.length);
      coeffs.forEach((amp, index) => {
        const phase = index === 0 ? 0 : random() * phaseSpread;
        real[index + 1] = Math.sin(phase) * amp;
        imag[index + 1] = Math.cos(phase) * amp;
      });
      return ctx.createPeriodicWave(real, imag);
    }
    waves = {
      air: wave([1, 0.27, 0.147, 0.058, 0.061, 0.016, 0.023], 3.3),
      reed: wave([1, 0.5, 0.47, 0.22, 0.113, 0.083, 0.086, 0.053, 0.049], 3.62),
      horn: wave([1, 0.89, 0.74, 0.45, 0.27, 0.18, 0.115, 0.077, 0.048, 0.02], 2.6),
      string: wave([1, 0.78, 0.58, 0.29, 0.33, 0.18, 0.24, 0.14, 0.11, 0.17,
        0.112, 0.084, 0.079, 0.064, 0.044, 0.057, 0.038, 0.028, 0.047, 0.022], TAU),
      bass: wave([1, 0.58, 0.22, 0.085, 0.06, 0.04]),
      choir: wave([0.73, 1, 0.83, 0.29, 0.12, 0.07, 0.035, 0.054, 0.09, 0.046], 2.2),
    };
  }

  function mix() {
    // Gentle bus compression, plus a transparent safety ceiling for big combos.
    const ceiling = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = i / 1024 - 1;
      curve[i] = Math.abs(x) < 0.7 ? x : Math.sign(x) *
        (0.7 + 0.23 * Math.tanh((Math.abs(x) - 0.7) / 0.23));
    }
    ceiling.curve = curve;
    ceiling.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;
    comp.connect(ceiling);
    focusGain = gain(filter(comp, 'highpass', 32), audible() ? 1 : 0);
    if (!samples) makeSamples();
    room = hall();
    room.connect(filter(focusGain, 'lowpass', 5100));
    musicMix = gain(focusGain, musicLevel);
    effectsMix = gain(focusGain, effectsLevel);
    world = gain(effectsMix);
    musicMix.connect(gain(room, 0.43));
    effectsMix.connect(gain(room, 0.17));
    duck = gain(musicMix);
    musicFilter = filter(duck, 'lowpass', 10000);
    makeWaves();
  }

  // Envelopes always reach zero before stop, including when trimming a sample.
  function envelope(to, t, duration, volume, attack) {
    const env = gain(to, 0);
    const a = Math.min(duration * 0.89, attack);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + a);
    env.gain.exponentialRampToValueAtTime(Math.max(0.000001, volume * 0.004), t + duration);
    env.gain.linearRampToValueAtTime(0, t + duration + 0.004);
    return env;
  }

  function sample(to, id, t, rate, volume, length, fall = 0.025) {
    const player = ctx.createBufferSource();
    player.buffer = samples[id];
    player.playbackRate.value = rate;
    if (id === 'drum') {
      player.playbackRate.setValueAtTime(rate * 1.17, t);
      player.playbackRate.exponentialRampToValueAtTime(rate, t + 0.035);
    }
    const env = gain(to, volume);
    const trim = length && length < player.buffer.duration / rate;
    if (trim) {
      env.gain.setValueAtTime(volume, t + Math.max(0, length - fall));
      env.gain.linearRampToValueAtTime(0, t + length);
    }
    player.connect(env);
    player.start(t);
    if (trim) player.stop(t + length + 0.005);
  }

  function oscillator(to, id, t, len, initial, final) {
    const o = ctx.createOscillator();
    if (waves[id]) o.setPeriodicWave(waves[id]);
    else o.type = id;
    o.frequency.setValueAtTime(initial, t);
    if (final && final !== initial) o.frequency.exponentialRampToValueAtTime(final, t + len);
    o.connect(to);
    o.start(t);
    o.stop(t + len + 0.012);
    return o;
  }

  function sweep(to, id, t, duration, level, f0, f1, attack = 0.004) {
    return oscillator(envelope(to, t, duration, level, attack), id, t, duration, f0, f1);
  }

  function rush(to, t, duration, level, f0, f1, q = 0.8, attack = 0.007) {
    const source = ctx.createBufferSource();
    source.buffer = samples.noise;
    const band = filter(envelope(to, t, duration, level, attack), 'bandpass', f0, q);
    band.frequency.setValueAtTime(f0, t);
    band.frequency.exponentialRampToValueAtTime(f1, t + duration);
    source.connect(band);
    source.start(t, random() * 0.96);
    source.stop(t + duration + 0.008);
  }

  function pluck(to, t, key, level, glass = false, length = 1.8) {
    const rate = 2 ** ((key - (glass ? 74 : 62)) / 12);
    sample(to, glass ? 'glass' : 'harp', t, rate, level, length, 0.13);
  }

  function sustain(to, id, t, len, note, level, attack, release, vibrato = 0) {
    const env = gain(to, 0);
    const a = Math.min(attack * (0.83 + random() * 0.32), len * 0.65);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + a);
    env.gain.linearRampToValueAtTime(level * (vibrato ? 0.63 : 0.85), t + len);
    env.gain.exponentialRampToValueAtTime(level * 0.003, t + len + release);
    env.gain.linearRampToValueAtTime(0, t + len + release + 0.008);
    const ensemble = id === 'string' || id === 'horn';
    const body = ensemble || vibrato ? filter(env, 'lowpass', 840, 0.54) : env;
    if (body !== env) {
      const brightness = (id === 'horn' ? 1880 : id === 'string' ? 2420 : 3350) * (1 + random() * 0.19);
      body.frequency.setValueAtTime(730, t);
      body.frequency.exponentialRampToValueAtTime(brightness, t + a * 0.84);
      body.frequency.exponentialRampToValueAtTime(brightness * 0.55, t + len + release * 0.5);
    }
    const voice = oscillator(body, id, t, len + release, hz(note));
    if (ensemble) {
      for (const side of [-1, 1]) {
        const detuned = oscillator(gain(body, 0.49), id,
          t + 0.004 + random() * 0.012, len + release, hz(note));
        detuned.detune.setValueAtTime(side * (6 + random() * 9), t);
        detuned.detune.linearRampToValueAtTime(side * (4 + random() * 3), t + len);
        oscillator(gain(detuned.detune, 2.5), 'sine', t, len + release, 4.2 + random() * 1.3);
      }
    }
    if (vibrato) {
      const depth = gain(voice.detune, 0);
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(vibrato * 1.54, t + Math.min(len, 0.29));
      oscillator(depth, 'sine', t, len + release, 4.27 + random() * 0.67, 5.4 + random() * 0.52);
      voice.detune.setValueAtTime(-17 - random() * 14, t);
      voice.detune.linearRampToValueAtTime(0, t + a);
      voice.detune.linearRampToValueAtTime(-7, t + len + release * 0.5);
      if (!ensemble) {
        const breath = hz(note) * 3.64;
        rush(to, t, Math.min(0.41, len + 0.074), level * 0.34, breath, breath * 0.77, 1.64, 0.036);
      }
    }
  }

  // ---- The two themes and variations, in compound quadruple time ----
  // Each row lasts twelve eighth notes. "-" marks a rest and /n a duration.
  const harmonies = {
    D: [38, 50, 57, 62, 65, 69, 74], // D minor
    B: [34, 46, 53, 58, 62, 65, 69], // B-flat major 7
    F: [41, 48, 57, 60, 65, 69, 72],
    C: [36, 48, 55, 60, 64, 67, 72],
    G: [31, 50, 55, 58, 62, 65, 67],
    A: [33, 45, 52, 57, 60, 64, 69], // A minor
    K: [33, 45, 52, 57, 61, 67, 69], // A dominant
    E: [39, 51, 58, 63, 67, 70, 74],
  };
  function section(harmony, lines) {
    return lines.map((line, index) => {
      const melody = [];
      let time = 0;
      for (const token of line.split(' ')) {
        const [key, count = '1'] = token.split('/');
        if (key !== '-') {
          const accidental = key[1] === 'b' ? -1 : key[1] === '#' ? 1 : 0;
          const note = (Number(key.slice(-1)) + 1) * 12
            + [9, 11, 0, 2, 4, 5, 7]['ABCDEFG'.indexOf(key[0])] + accidental;
          melody[time] = {note, len: +count};
        }
        time += +count;
      }
      return {chord: harmonies[harmony[index]], melody};
    });
  }
  const ember = section('DBFCGDBK', [
    '-/2 A4 D5/4 E5 F5/2 E5 D5',
    'A4/3 Bb4/2 A4 F4/3 -/2 D4',
    'F4/2 A4 C5/4 D5 C5/2 A4 G4',
    'E4/4 G4/2 C5/3 -/2 C5',
    'D5/3 Bb4/2 A4 G4/3 A4 Bb4 G4',
    'A4/5 F4 D4/4 E4 F4',
    'Bb4/2 C5 D5/3 F5/3 E5/2 D5',
    'C#5/3 E5/2 D5 A4/4 -/2',
  ]);
  const aether = section('GDBCGDBK', [
    'G4/3 D5/2 C5 Bb4/2 G4 A4/2 Bb4',
    'A4/6 -/2 A4 D5/2 E5',
    'F5/4 D5/2 Bb4/3 D5/3',
    'E5/2 D5 C5/3 G4/4 -/2',
    'G4/3 Bb4/3 D5/2 G5 F5/2 D5',
    'F5/4 E5/2 D5/3 A4/2 F4',
    'D4/2 F4 Bb4/3 A4/2 G4 F4/2 D4',
    'E4/4 F4 E4 C#4/3 A3/3',
  ]);
  const dawn = section('FCDABGCD', [
    'A4/5 G4 F4/3 C5/3',
    'G4/4 E4/2 C4/4 D4 E4',
    'F4/3 A4/2 C5 D5/5 C5',
    'A4/4 G4 E4 C4/3 -/3',
    '-/2 D4 F4/3 Bb4/3 C5/2 D5',
    'G5/3 F5/2 D5 Bb4/4 A4 G4',
    'C5/4 D5 E5 G4/3 C5/3',
    'D5/8 -/4',
  ]);
  const chase = section('DBFCDEGK', [
    'D4/2 A4 D5/2 C5 A4/2 F4 A4/2 C5',
    'D5/3 Bb4/2 A4 F4 D4 F4 Bb4/3',
    'A4/2 C5 F5/2 E5 F5/3 C5/2 A4',
    'G4/3 E4/2 G4 C5/4 -/2',
    'D5/2 A4 F4/2 A4 D5/2 E5 F5/3',
    'Eb5/2 Bb4 G4/2 Bb4 Eb5/2 F5 G5/3',
    'F5/2 D5 Bb4/2 D5 G4/2 Bb4 D5/3',
    'C#5/3 A4/3 E5/2 D5 C#5/2 A4',
  ]);
  const eclipse = section('DEBKDCGK', [
    'D4/3 - D4 D4 A4/4 G4 F4',
    'Eb4/5 G4 Bb4/4 G4 Eb4',
    'D4/2 F4 Bb4/3 D5/2 C5 Bb4/2 F4',
    'E4/3 A4/3 C#5/4 E5 C#5',
    'D5/3 D4/3 - A4 C5 D5/2 F5',
    'E5/5 C5 G4/2 C5 E5/3',
    'G5/3 F5/2 D5 Bb4/3 D5/3',
    'C#5/2 D5 E5/3 A4/2 G4 E4/2 C#4',
  ]);
  // Tempo is in dotted quarters. Instrument, density and register change every
  // eight bars. Both characters' motifs recur in the arena and boss encounter.
  const scores = {
    menu: [76, [
      [ember, 'air', 0], [aether, 'glass', 0], [dawn, 'reed', 0], [ember, 'harp', -1],
    ]],
    battle: [112, [
      [ember, 'reed', 2], [aether, 'air', 2], [chase, 'horn', 3], [dawn, 'glass', 1],
      [aether, 'reed', 2], [ember, 'horn', 3], [chase, 'air', 2], [dawn, 'reed', 3],
    ]],
    boss: [132, [
      [eclipse, 'horn', 4], [chase, 'reed', 3], [aether, 'horn', 4], [eclipse, 'reed', 4],
    ]],
    win: [84, [[dawn, 'air', 0], [ember, 'glass', 0]]],
    loss: [66, [[ember, 'harp', -1], [aether, 'air', -1]]],
  };
  const arpeggios = [
    [1, 0, 2, 4, 0, 3, 5, 0, 4, 3, 0, 2],
    [1, 2, 3, 4, 0, 5, 4, 0, 2, 3, 0, 0],
    [1, 2, 3, 5, 3, 4, 2, 3, 4, 5, 4, 2],
    [1, 0, 3, 4, 2, 3, 5, 4, 3, 2, 0, 4],
  ];

  function renderBeat(s, t) {
    const i = s.tick % 12, bar = Math.floor(s.tick / 12), row = bar % 8;
    const [part, voice, intensity] = s.program[Math.floor(bar / 8) % s.program.length];
    const {chord, melody} = part[row];
    const [left, midL, center, midR, right] = s.lanes;
    const beat = s.period, pulse = i % 3 === 0, strong = i % 6 === 0;
    const swell = Math.min(1, 0.86 + row * 0.024);
    const battle = intensity > 0, boss = intensity === 4;
    const accent = row === 7 && i >= 6;
    if (s.name === 'menu') {
      // Wind through the pines, with fire and electric wisps on opposite sides.
      if (strong) {
        const side = i ? left : right;
        rush(side, t + random() * 0.16, 1.93, 0.028, 370 + random() * 290,
          770 + random() * 420, 0.55, 0.55 + random() * 0.42);
      }
      if (i === 7 && row % 2 === 0) {
        sample(row % 4 ? left : right, row % 4 ? 'embers' : 'arc',
          t + random() * 0.23, 0.54 + random() * 0.3, 0.027);
      }
    }
    if (i === 0) {
      s.chord = chord;
      const len = beat * 11.6, attack = battle ? 0.105 : 0.34;
      const level = (intensity < 0 ? 0.03 : 0.043) * swell;
      sustain(left, 'string', t, len, chord[2] - 0.047, level, attack, 0.88);
      sustain(midR, 'string', t, len, chord[3] + 0.031, level * 0.87, attack * 1.2, 0.79);
      sustain(right, 'air', t, len, chord[4] - 0.02, level * 0.61, attack * 2, 0.92);
      if (intensity >= 2) sustain(midL, 'horn', t, len, chord[1] + 0.05, 0.034, 0.2, 0.45);
      if (!battle) sustain(center, 'bass', t, len, chord[0], 0.063, 0.17, 0.64);
      if (row % 4 === 0 && intensity >= 0) {
        pluck(midR, t, chord[6], 0.038, true);
        rush(right, t, beat * 6.5, 0.026, 4600, 1200, 0.6, 0.078);
      }
    }
    const note = melody[i];
    if (note) {
      const {note: key, len} = note;
      const duration = beat * (len - 0.11);
      const level = (len > 1 ? 1 : 0.74) * (battle ? 0.097 : 0.074) * swell;
      if (voice === 'glass' || voice === 'harp') {
        pluck(center, t, key, level * 1.2, voice === 'glass', duration + 0.36);
        if (len >= 3 && intensity >= 0) {
          sustain(midL, 'air', t, duration, key - 12, level * 0.46, 0.11, 0.3, 5);
        }
      } else {
        const low = voice === 'horn';
        sustain(center, voice, t, duration, low ? key - 12 : key,
          level * (low ? 1.18 : 1), battle ? 0.043 : 0.071, 0.26, 7);
        if (low || len >= 3) {
          pluck(midR, t + 0.014, key, level * (low ? 0.79 : 0.49), true, duration + 0.32);
        }
        if (len >= 3 && intensity >= 3) {
          sustain(midL, 'string', t + 0.018, duration, key + 0.054, 0.032, 0.08, 0.23);
        }
      }
    }
    const arp = arpeggios[(bar % 2) + (intensity >= 2 ? 2 : 0)][i];
    if (arp && (intensity >= 0 || pulse)) {
      const level = (strong ? 0.13 : pulse ? 0.101 : 0.078) * (intensity < 0 ? 0.6 : 1);
      pluck(i % 2 ? left : right, t + random() * 0.009,
        chord[arp], level * swell, false, beat * (battle ? 3.2 : 6));
    }
    if (battle) {
      if (pulse || (intensity > 2 && (i === 5 || i === 11))) {
        const length = strong ? 2.7 : 1.36;
        const root = !strong && i === 9 ? chord[2] - 12 : chord[0];
        sustain(center, 'bass', t, beat * length, root, strong ? 0.104 : 0.068, 0.016, 0.14);
      }
      if (strong || (intensity >= 2 && pulse) || (intensity >= 3 && i === 5) || accent) {
        const rate = (strong ? 0.91 : i === 9 ? 1.66 : 1.4) * (boss ? 0.85 : 1);
        const level = (strong ? 0.228 : pulse ? 0.144 : 0.098) * (intensity === 1 ? 0.7 : 1);
        sample(strong ? center : midL, 'drum', t, rate + random() * 0.047, level);
        if (!strong && pulse && intensity >= 2) {
          rush(midR, t, 0.217, 0.089, 3200, 1450, 0.47);
          sample(midR, 'drum', t + 0.018, 2.48, 0.075);
        }
        if (boss && strong) {
          sweep(center, 'sine', t, 0.42, 0.126, 93, 43);
          rush(midR, t, 0.353, 0.104, 820, 146, 0.77, 0.022);
        }
        if (intensity >= 3 && (i === 9 || accent)) {
          sample(right, 'drum', t + beat * 0.52, 1.45 + random() * 0.27, 0.086);
        }
      }
      if (pulse || i % 3 === 2 || boss) {
        rush(i < 6 ? right : left, t + 0.002, pulse ? 0.125 : 0.08,
          pulse ? 0.034 : 0.022, 5900, 3800, 0.95, 0.014);
      }
    }
  }

  function schedule() {
    if (!track || ctx.state !== 'running' || !musicLevel || document.hidden) return;
    const now = ctx.currentTime;
    // If the browser throttled timers, continue at the next musical subdivision.
    // Never dump a backlog of notes into one frame.
    if (track.next < now - 1.2) {
      track.tick = Math.ceil(track.tick / 12) * 12;
      track.next = now + 0.023;
    } else if (track.next < now - 0.034) {
      const skipped = Math.ceil((now - track.next) / track.period);
      track.tick += skipped;
      track.next += skipped * track.period;
    }
    while (track.next < now + 0.21) {
      renderBeat(track, track.next);
      track.next += track.period;
      track.tick++;
    }
  }

  function scene(name) {
    if (!Object.hasOwn(scores, name) && !['pause', 'upgrade', 'silent'].includes(name)) return;
    if (track && requested === name) return;
    requested = name;
    if (!ctx) return;
    const now = ctx.currentTime;
    const overlay = name === 'pause' || name === 'upgrade';
    // Keep the same meter and phrase while a card or pause overlay is open.
    const next = overlay ? track?.name || 'menu' : name;
    approach(musicFilter.frequency, overlay ? (name === 'upgrade' ? 1550 : 740) : 10000, 0.11);
    approach(world.gain, name === 'pause' ? 0 : name === 'upgrade' ? 0.18 : 1, 0.034);
    // A queued spell finale must not play across a result screen or a restart.
    if (!overlay && next !== 'battle' && next !== 'boss') {
      for (let i = active.length - 1; i >= 0; i--) {
        if (interfaceCues.has(active[i].id)) continue;
        const [effect] = active.splice(i, 1);
        approach(effect.bus.gain, 0, 0.031);
        delete played[effect.id];
      }
    }
    if (track?.name !== next) {
      if (track) {
        const old = track.bus;
        approach(old.gain, 0, 0.089);
        setTimeout(() => old.disconnect(), 1200);
        track = null;
      }
      if (next === 'silent') {
        clearInterval(timer);
        timer = null;
        return;
      }
      const [bpm, program] = scores[next];
      const bus = gain(musicFilter, 0);
      const lanes = [-0.57, -0.27, 0, 0.27, 0.57].map(value => pan(bus, value));
      const cadence = next === 'win' || next === 'loss';
      track = {name: next, program, lanes, bus, next: now + (cadence ? 1.24 : 0.027),
        tick: 0, period: 20 / bpm};
    }
    approach(track.bus.gain, name === 'pause' ? 0.27 : name === 'upgrade' ? 0.5 : 1, 0.11);
    if (timer == null) timer = setInterval(schedule, 50);
    schedule();
  }

  // ---- Spell and interface voices ----
  // Minimum interval, audible lifetime, mix priority. Hundreds of simultaneous
  // pickups or kills should still leave room for a dash and a boss telegraph.
  const cues = {
    hover: [0.069, 0.22, 0], click: [0.039, 0.22, 1],
    confirm: [0.13, 0.83, 2], back: [0.1, 0.35, 1],
    fire: [0.091, 0.37, 1], bolt: [0.083, 0.29, 1], chain: [0.102, 0.34, 1],
    blast: [0.105, 0.59, 1], meteor: [0.26, 0.73, 2], field: [0.38, 1.1, 2],
    combo: [0.45, 1.18, 3], dash: [0.13, 0.39, 2], switch: [0.24, 0.64, 2],
    hurt: [0.19, 0.37, 3], kill: [0.098, 0.16, 0], gem: [0.108, 0.26, 0],
    heal: [0.25, 0.69, 2], level: [0.5, 1.18, 3], roar: [0.74, 1.3, 3],
    warning: [0.21, 0.59, 3], slam: [0.24, 1.1, 2],
    frost: [0.31, 0.82, 2], thorn: [0.27, 0.49, 1], shrine: [0.67, 1.69, 2],
    charged: [0.41, 0.92, 3], ult: [0.81, 1.83, 4], revive: [1.3, 1.69, 4],
    light: [0.112, 0.34, 1], radiance: [0.31, 0.56, 1], step: [0.157, 0.48, 2],
    parry: [0.265, 0.78, 3], judgement: [1.7, 2.56, 4],
    wind: [0.11, 0.31, 1], slipstream: [0.128, 0.37, 2], cyclone: [0.35, 1.16, 2],
    windwall: [0.4, 1.39, 2], deflect: [0.137, 0.31, 1], windready: [0.34, 0.55, 2],
    skybreak: [1.17, 1.94, 4],
    specter: [0.145, 0.5, 1], haunt: [0.4, 1.63, 2], requiem: [1.28, 2.29, 4],
    summoner: [0.136, 0.43, 1], pact: [0.28, 1.14, 2], menagerie: [1.43, 2.43, 4],
    blizzard: [0.34, 1.94, 2], prism: [0.37, 1.74, 2], dragon: [0.66, 1.57, 3],
    abyss: [0.6, 2.74, 3], lotus: [0.5, 3.01, 2], thunder: [0.52, 1.98, 3],
    scythe: [0.325, 1.65, 2], serpent: [0.59, 3.4, 3],
    victory: [1.7, 2.3, 4], defeat: [1.7, 2.3, 4],
  };
  const interfaceCues = new Set(['hover', 'click', 'confirm', 'back', 'level', 'victory', 'defeat']);
  const played = Object.create(null);
  const active = [];
  let gemIndex = 0, lightIndex = 0;
  let windIndex = 0, chainIndex = 0, bookIndex = 0, spiritIndex = 0, petIndex = 0;

  // The edge crosses the stereo field before a short metallic ring at the far side.
  function windStroke(bus, at, side, rate, weight) {
    const edge = travel(bus, at, 0.111, side, -side);
    rush(edge, at, 0.211, 0.234 * weight, 612 * rate, 3860 * rate, 0.82, 0.049);
    rush(edge, at + 0.042, 0.195, 0.164 * weight, 3530 * rate, 330, 0.69);
    sweep(edge, 'sine', at, 0.156, 0.041 * weight, 310 * rate, 141 * rate, 0.048);
    sample(edge, 'sheen', at + 0.053, rate * 1.13, 0.074 * weight, 0.212, 0.091);
  }

  // Spectral vowels move in contrary motion behind the heavy attack.
  function phantoms(bus, t, duration, level) {
    for (const side of [-1, 1]) {
      const voice = travel(bus, t, duration * 0.77, 0.62 * side, -0.49 * side);
      const wail = sweep(voice, 'choir', t, duration, level, 214 + 68 * side,
        142 - 33 * side, duration * 0.35);
      oscillator(gain(wail.detune, 26), 'sine', t, duration, 3.2, 6.3);
      rush(voice, t, duration, level * 1.2, 580, 1900, 1.63, duration * 0.33);
    }
  }

  function musicDip(t, factor, length) {
    approach(duck.gain, factor, 0.028);
    duck.gain.setTargetAtTime(1, t + length, 0.21);
  }

  function sunbeam(to, t, span, level) {
    const ray = gain(to, level);
    // Low, slowly relaxing tremolo keeps the long beam alive without a buzz.
    oscillator(gain(ray.gain, 0.105 * level), 'sine', t, span, 13, 6);
    sustain(ray, 'bass', t, span, 50, 0.083, 0.021, 0.17);
    sustain(pan(ray, -0.26), 'choir', t, span, 62, 0.117, 0.037, 0.22);
    sustain(pan(ray, 0.26), 'choir', t, span, 69.04, 0.07, 0.055, 0.22);
    sustain(ray, 'air', t, span, 74.04, 0.057, 0.114, 0.19, 3);
    rush(ray, t, span + 0.13, 0.137, 530, 4190, 0.77, span * 0.51);
    sample(ray, 'sheen', t, 1, 0.214, span + 0.09, 0.11);
    sample(ray, 'arc', t + span * 0.2, 0.62, 0.136);
    for (const [i, key] of [74, 81, 86].entries()) {
      pluck(pan(ray, (i - 1) * 0.38), t + span * (0.15 + i * 0.28),
        key, 0.069, true, span * 0.32 + 0.105);
    }
  }

  function play(id, stereo = 0, power = 1) {
    if (!ctx || !effectsLevel || !(power > 0) || document.hidden || !Object.hasOwn(cues, id)) return;
    const [interval, lifetime, priority] = cues[id];
    const t = ctx.currentTime + 0.004;
    if (t - played[id] < interval) return;
    for (let i = active.length - 1; i >= 0; i--) {
      if (active[i].until <= t) active.splice(i, 1);
    }
    if (active.length >= 13) {
      let index = 0;
      for (let i = 1; i < active.length; i++) {
        if (active[i].priority < active[index].priority) index = i;
      }
      if (priority <= active[index].priority) return;
      const [old] = active.splice(index, 1);
      approach(old.bus.gain, 0, 0.007);
    }
    const crowd = Math.min(1, Math.sqrt((4 + priority) / (active.length + 1)));
    const channel = interfaceCues.has(id) ? effectsMix : world;
    const bus = gain(pan(channel, 0.76 * (stereo || 0)), crowd * clamp(power) ** 0.77);
    active.push({id, until: t + lifetime, priority, bus});
    const gap = t - (played[id] ?? -Infinity);
    played[id] = t;
    const pitch = 0.92 + 0.16 * random();
    function ripple(notes, step, level, time = t, duration = 0.61) {
      notes.forEach((key, i) => pluck(bus, time + i * step, key, level, true, duration));
    }
    function impact(scale, weight, start = t) {
      sample(bus, 'drum', start, scale * pitch, 0.22 * weight, 0.53);
      sweep(bus, 'bass', start, 0.39, 0.17 * weight, 145 * scale, 36 * scale);
      rush(bus, start, 0.47, 0.34 * weight, 1450 * pitch, 117, 0.57, 0.01);
      sample(bus, 'embers', start + 0.024, pitch * 0.71, 0.39 * weight);
    }
    switch (id) {
      case 'hover':
        pluck(bus, t, 81, 0.054, true, 0.205);
        break;
      case 'click':
        sample(bus, 'drum', t, 4.7, 0.125, 0.13);
        pluck(bus, t, 74, 0.097, false, 0.22);
        break;
      case 'confirm':
        ripple([62, 69, 76, 81], 0.06, 0.107);
        rush(bus, t, 0.34, 0.067, 310, 2900, 1.04, 0.109);
        break;
      case 'back':
        pluck(bus, t, 69, 0.095, false, 0.236);
        pluck(bus, t + 0.075, 62, 0.098, false, 0.26);
        break;
      case 'fire':
        rush(bus, t, 0.31, 0.243, 1480 * pitch, 230, 0.63, 0.036);
        sweep(bus, 'bass', t, 0.21, 0.083, 249 * pitch, 71);
        sample(bus, 'embers', t + 0.021, 1.18 * pitch, 0.286);
        rush(bus, t + 0.044, 0.28, 0.048, 4100, 1700, 1, 0.049);
        break;
      case 'bolt':
        sweep(bus, 'reed', t, 0.149, 0.061, 920 * pitch, 148, 0.008);
        rush(bus, t, 0.19, 0.162, 3100, 440, 1.18);
        pluck(bus, t + 0.029, 74, 0.057, true, 0.24);
        sample(bus, 'arc', t, 1.05 * pitch, 0.24);
        break;
      case 'wind': {
        if (gap > 0.84) windIndex = 0;
        const thrust = windIndex++ % 2 === 0;
        windStroke(bus, t, thrust ? 0.17 : -0.42, (thrust ? 1.08 : 0.82) * pitch, 1.33);
        if (thrust) sample(bus, 'drum', t + 0.047, 2.63, 0.089, 0.167);
        else sweep(bus, 'air', t + 0.023, 0.19, 0.052, 372 * pitch, 186, 0.035);
        break;
      }
      case 'slipstream': {
        // Rapid dashes outline a rising minor pentatonic phrase, resetting on a pause.
        chainIndex = gap > 0.79 ? 0 : Math.min(5, chainIndex + 1);
        const key = [62, 65, 67, 69, 72, 74][chainIndex];
        const side = chainIndex % 2 ? 0.47 : -0.47;
        const pass = travel(bus, t, 0.136, side, -side);
        rush(pass, t, 0.218, 0.257, 580, 4150 * pitch, 0.62, 0.068);
        rush(pass, t + 0.072, 0.235, 0.197, 2780, 252, 0.72);
        sweep(pass, 'sine', t, 0.173, 0.044, hz(key - 9), hz(key), 0.055);
        pluck(pass, t + 0.077, key, 0.092, false, 0.261);
        break;
      }
      case 'windready':
        sample(bus, 'sheen', t, 1.34, 0.056, 0.27);
        ripple([81, 86], 0.062, 0.045, t + 0.008, 0.421);
        break;
      case 'cyclone': {
        windIndex = 0;
        const swirl = travel(bus, t, 0.138, -0.58, 0.58);
        for (let i = 2; i <= 7; i++) {
          swirl.pan?.linearRampToValueAtTime(i % 2 ? 0.58 : -0.58, t + 0.138 * i);
        }
        for (let i = 0; i < 4; i++) {
          const at = t + i * 0.223;
          rush(swirl, at, 0.433, 0.211 - i * 0.021, 360 + i * 90, 2200, 0.58, 0.154);
          rush(swirl, at + 0.074, 0.398, 0.146 - i * 0.018, 1840, 232, 1.03, 0.102);
        }
        sweep(swirl, 'air', t, 1.025, 0.073, 164, 590, 0.378);
        sweep(bus, 'bass', t, 0.72, 0.116, 129, 63, 0.059);
        break;
      }
      case 'windwall':
        sample(bus, 'drum', t, 1.04, 0.176, 0.52);
        for (const side of [-1, 1]) {
          const wall = travel(bus, t, 0.255, 0, side * 0.68);
          rush(wall, t, 1.285, 0.162, 274, 3720, 0.64, 0.301);
          rush(wall, t + 0.192, 0.977, 0.088, 2630, 354, 1.76, 0.182);
          pluck(wall, t + 0.132, side > 0 ? 69 : 62, 0.095, true, 1.041);
        }
        sweep(bus, 'air', t, 0.467, 0.095, 94, 440, 0.212);
        break;
      case 'deflect':
        rush(bus, t, 0.137, 0.12, 2580 * pitch, 725, 0.79);
        sample(bus, 'sheen', t + 0.006, pitch * 1.24, 0.085, 0.198, 0.09);
        pluck(bus, t + 0.026, random() < 0.5 ? 81 : 74, 0.035, true, 0.201);
        break;
      case 'skybreak': {
        musicDip(t, 0.52, 1.12);
        const finish = t + 1.05;
        sweep(bus, 'air', t, 0.337, 0.111, 166, 880, 0.076);
        rush(bus, t, 0.38, 0.211, 318, 3500, 0.72, 0.147);
        [0.109, 0.248, 0.376, 0.489, 0.593, 0.68, 0.766].forEach((offset, i) => {
          windStroke(bus, t + offset, i % 2 ? -0.57 : 0.57, 0.86 + 0.083 * i, 0.82);
        });
        // Pull the spectrum down just before the ground strike.
        rush(bus, finish - 0.24, 0.264, 0.293, 3860, 117, 0.65, 0.175);
        sweep(bus, 'bass', finish - 0.209, 0.227, 0.097, 289, 60, 0.143);
        impact(0.88, 1.14, finish);
        rush(bus, finish, 0.875, 0.238, 1000, 80, 0.45, 0.076);
        sample(bus, 'sheen', finish + 0.015, 0.57, 0.244, 0.762, 0.14);
        ripple([81, 74, 69], 0.059, 0.081, finish + 0.021, 0.602);
        break;
      }
      case 'specter': {
        const side = spiritIndex++ % 2 ? -0.33 : 0.33;
        const stroke = travel(bus, t, 0.179, side, -side);
        sweep(stroke, 'bass', t, 0.395, 0.102, 132 * pitch, 49, 0.051);
        rush(stroke, t, 0.301, 0.257, 2340 * pitch, 121, 0.79, 0.055);
        sample(stroke, 'sheen', t + 0.056, 0.422 * pitch, 0.15, 0.329, 0.106);
        sample(stroke, 'arc', t + 0.054, 0.47 * pitch, 0.139, 0.39);
        sample(stroke, 'drum', t + 0.06, 1.12, 0.108, 0.373);
        sweep(stroke, 'choir', t + 0.067, 0.42, 0.041, 261, 231, 0.077);
        break;
      }
      case 'haunt':
        sample(bus, 'halo', t, 0.212, 0.189, 1.511, 0.392);
        phantoms(bus, t + 0.019, 1.507, 0.094);
        sweep(bus, 'bass', t, 1.199, 0.122, 82, 41, 0.159);
        for (let i = 0; i < 5; i++) {
          const ring = pan(bus, Math.cos(TAU * i / 5) * 0.55);
          const at = t + 0.216 * i;
          sample(ring, 'arc', at, 0.55, 0.153, 0.517);
          rush(ring, at, 0.422, 0.151, 1380, 178, 0.87, 0.08);
        }
        break;
      case 'requiem': {
        musicDip(t, 0.49, 1.22);
        const fall = t + 0.96;
        phantoms(bus, t, 0.928, 0.108);
        for (const [i, offset] of [0, 0.167, 0.311, 0.443, 0.558].entries()) {
          const at = t + offset;
          const side = i % 2 ? 0.49 : -0.49;
          const blade = travel(bus, at, 0.131, side, -side);
          rush(blade, at, 0.25, 0.198, 2390, 240, 0.6, 0.041);
          sample(blade, 'sheen', at + 0.041, 0.68 - 0.057 * i, 0.163, 0.276, 0.091);
          sweep(blade, 'bass', at, 0.262, 0.07, 288 - i * 36, 86, 0.038);
          sample(blade, 'arc', at + 0.04, 0.76, 0.157, 0.24);
        }
        sweep(bus, 'string', t + 0.598, 0.412, 0.166, 252, 48, 0.311);
        rush(bus, t + 0.64, 0.356, 0.318, 3010, 157, 0.51, 0.227);
        impact(0.711, 1.17, fall);
        sample(bus, 'halo', fall, 0.253, 0.219, 1.28, 0.412);
        sweep(bus, 'bass', fall, 0.974, 0.171, 67, 31, 0.076);
        rush(bus, fall, 1.153, 0.256, 720, 95, 0.52, 0.087);
        phantoms(bus, fall + 0.094, 1.16, 0.055);
        break;
      }
      case 'summoner': {
        const chord = track?.chord || harmonies.D;
        const key = chord[[4, 5, 6, 5][bookIndex++ % 4]];
        // A turning page and a rounded, two-part bell.
        rush(bus, t, 0.102, 0.073, 2400, 1380, 0.47, 0.022);
        rush(bus, t + 0.033, 0.107, 0.056, 1350, 3060, 0.64, 0.017);
        pluck(bus, t + 0.023, key, 0.13, false, 0.33);
        pluck(bus, t + 0.066, key + 12, 0.065, true, 0.341);
        break;
      }
      case 'pact': {
        const variant = petIndex++ % 3;
        const call = [440, 523.25, 587.33][variant];
        sample(bus, 'spray', t, 1.47, 0.128);
        [62, 69, 77].forEach((key, i) => pluck(bus, t + 0.052 * i, key, 0.104, false, 0.63));
        // Rounded chirps answer the summoner's plucked motif.
        const voice = travel(bus, t + 0.205, 0.312, -0.33, 0.23);
        sweep(voice, 'air', t + 0.206, 0.164, 0.079, call * 0.76, call * 1.52, 0.04);
        sweep(voice, 'air', t + 0.326, 0.237, 0.081, call * 1.37, call * 0.94, 0.049);
        pluck(bus, t + 0.466, 81, 0.062, true, 0.619);
        break;
      }
      case 'menagerie': {
        musicDip(t, 0.63, 1.42);
        [50, 57, 65, 69].forEach((key, i) => {
          sustain(pan(bus, (i - 1.5) * 0.31), 'choir', t + 0.058 * i,
            1.27, key, 0.082, 0.42, 0.725, 5);
        });
        sample(bus, 'drum', t + 0.226, 0.8, 0.212);
        const call = sweep(bus, 'horn', t + 0.172, 1.236, 0.17, 82, 82, 0.336);
        call.frequency.exponentialRampToValueAtTime(168, t + 0.524);
        call.frequency.exponentialRampToValueAtTime(62, t + 1.408);
        oscillator(gain(call.detune, 57), 'sine', t + 0.172, 1.228, 19, 33);
        sweep(bus, 'bass', t + 0.211, 1.249, 0.132, 110, 58, 0.314);
        rush(bus, t + 0.192, 1.231, 0.199, 337, 1310, 0.64, 0.323);
        [50, 57, 62, 65, 69, 74, 77, 81, 86].forEach((key, i) => {
          const side = pan(bus, (i - 4) * 0.14);
          pluck(side, t + 0.913 + 0.068 * i, key, 0.149 - i * 0.006, i > 5, 0.872);
        });
        break;
      }
      case 'light': {
        // Alternate the direction and articulation of repeated basic attacks.
        const accent = lightIndex++ % 2 === 1;
        const side = accent ? 0.29 : -0.29;
        const stroke = travel(bus, t, 0.115, side, -side);
        rush(stroke, t, 0.198, 0.227, 2070 * pitch, 370, 0.62, 0.027);
        sweep(stroke, 'air', t, 0.167, 0.061, 1070 * pitch, 414, 0.023);
        sample(stroke, 'sheen', t + 0.028, accent ? 1 : 0.75, accent ? 0.163 : 0.137, 0.297, 0.112);
        if (accent) sweep(bus, 'bass', t + 0.034, 0.22, 0.082, 145, 76);
        break;
      }
      case 'radiance':
        lightIndex = 0;
        sweep(bus, 'choir', t, 0.137, 0.086, 146.83, 587.33, 0.069);
        rush(bus, t, 0.338, 0.184, 510, 3060, 1.13, 0.097);
        sample(bus, 'sheen', t + 0.091, 1.125, 0.149, 0.407, 0.127);
        sweep(bus, 'bass', t + 0.089, 0.39, 0.121, 221, 73.42);
        sweep(bus, 'air', t + 0.107, 0.403, 0.074, 586.6, 585.8);
        break;
      case 'step': {
        const blink = travel(bus, t, 0.117, -0.39, 0.42);
        sweep(blink, 'air', t, 0.172, 0.106, 294, 1174.66, 0.035);
        rush(blink, t, 0.265, 0.166, 2710, 410, 0.91, 0.052);
        sample(blink, 'sheen', t + 0.067, 1.13, 0.142, 0.31, 0.074);
        pluck(bus, t + 0.133, 74, 0.072, true, 0.33);
        break;
      }
      case 'parry':
        sample(bus, 'sheen', t, 1, 0.277);
        sample(bus, 'halo', t + 0.006, 1, 0.135, 0.76, 0.144);
        sample(bus, 'drum', t + 0.011, 1.67, 0.181, 0.33);
        rush(bus, t + 0.016, 0.176, 0.159, 3460, 510, 0.85);
        sweep(bus, 'choir', t + 0.043, 0.405, 0.115, 146.83, 293.66, 0.041);
        ripple([69, 81], 0.073, 0.106, t + 0.074, 0.586);
        break;
      case 'judgement': {
        // The simulation plays 'slam' at 0.68 s. Gather light until the 1.05 s
        // beam release, then hold the chord for its full 1.2 s duration.
        const strike = t + 1.05;
        musicDip(t, 0.53, 1.84);
        sample(bus, 'halo', t, 0.5, 0.247, 0.987, 0.125);
        sustain(bus, 'choir', t, 0.511, 57, 0.103, 0.211, 0.189);
        sweep(bus, 'horn', t + 0.04, 0.639, 0.118, 293.66, 103, 0.513);
        rush(bus, t, 0.679, 0.224, 3300, 245, 0.77, 0.536);
        ripple([86, 81, 74, 69], 0.127, 0.078, t + 0.038, 0.316);
        sweep(bus, 'air', t + 0.694, 0.348, 0.093, 220, 880, 0.273);
        impact(0.82, 0.73, strike);
        sunbeam(bus, strike, 1.2, 1.01);
        break;
      }
      case 'chain':
        for (let i = 0; i < 3; i++) {
          const now = t + i * 0.058 + random() * 0.012;
          rush(bus, now, 0.119, 0.123 - i * 0.018, 3900 * pitch, 520, 0.83, 0.002);
          sweep(bus, 'air', now, 0.125, 0.047, (630 + i * 228) * pitch, 114);
        }
        sample(bus, 'arc', t, pitch * 1.21, 0.269);
        break;
      case 'blast':
        impact(1.08, 0.64);
        rush(bus, t + 0.076, 0.48, 0.089, 2300, 650, 1);
        break;
      case 'meteor':
        rush(bus, t, 0.69, 0.39, 2600, 159, 1.04, 0.26);
        sweep(bus, 'reed', t, 0.62, 0.105, 690 * pitch, 59, 0.169);
        rush(bus, t + 0.218, 0.5, 0.203, 540, 96, 0.47, 0.096);
        sample(bus, 'embers', t + 0.189, 0.71 * pitch, 0.297);
        break;
      case 'field':
        rush(bus, t, 1.05, 0.167, 182, 2600, 2.3, 0.37);
        sweep(bus, 'string', t, 1.02, 0.116, 73, 146.83, 0.26);
        sweep(bus, 'air', t, 0.93, 0.067, 221, 442, 0.32);
        ripple([57, 64, 69], 0.116, 0.095, t + 0.11);
        break;
      case 'combo':
        musicDip(t, 0.64, 0.27);
        impact(0.89, 0.86);
        rush(bus, t, 0.72, 0.215, 260, 5000, 1.38, 0.167);
        ripple([62, 69, 74, 77, 81, 86], 0.054, 0.13, t + 0.047, 0.81);
        break;
      case 'dash':
        rush(bus, t, 0.31, 0.224, 470, 2860, 0.9, 0.075);
        sweep(bus, 'air', t, 0.21, 0.079, 151, 519, 0.041);
        rush(bus, t + 0.106, 0.24, 0.143, 1700, 360, 0.92);
        break;
      case 'switch':
        rush(bus, t, 0.48, 0.173, 2600, 270, 1.36, 0.091);
        sweep(bus, 'air', t, 0.29, 0.09, 219, 875, 0.025);
        ripple([69, 76, 81], 0.055, 0.102, t + 0.054, 0.47);
        break;
      case 'hurt':
        musicDip(t, 0.71, 0.117);
        sample(bus, 'drum', t, 1.6, 0.203, 0.35);
        sweep(bus, 'horn', t, 0.324, 0.19, 227, 66);
        sweep(bus, 'horn', t + 0.021, 0.292, 0.118, 197, 63);
        rush(bus, t, 0.21, 0.19, 1950, 210, 0.56);
        break;
      case 'kill':
        rush(bus, t, 0.147, 0.104, 984 * pitch, 196, 1.13);
        sweep(bus, 'bass', t, 0.13, 0.084, 180 * pitch, 67);
        break;
      case 'gem': {
        const chord = track?.chord || harmonies.D;
        const key = chord[[3, 4, 5, 4, 6, 5][gemIndex++ % 6]] + 12;
        pluck(bus, t, key, 0.068, true, 0.249);
        break;
      }
      case 'heal':
        ripple([65, 69, 72, 77], 0.067, 0.114, t, 0.468);
        sweep(bus, 'air', t, 0.62, 0.066, 174.6, 349.2, 0.106);
        break;
      case 'level':
        musicDip(t, 0.65, 0.41);
        ripple([62, 65, 69, 72, 77, 81], 0.077, 0.147, t, 0.776);
        rush(bus, t, 0.81, 0.135, 560, 4200, 1.39, 0.25);
        break;
      case 'frost':
        sample(bus, 'arc', t + 0.023, 1.28 * pitch, 0.21);
        rush(bus, t, 0.61, 0.157, 1480, 6400, 1.04, 0.072);
        ripple([76, 81, 86, 88], 0.034, 0.091, t + 0.026, 0.69);
        break;
      case 'blizzard':
        rush(bus, t, 1.393, 0.11, 2300, 5900, 0.84, 0.141);
        for (const [i, key] of [81, 77, 74, 72, 69, 72, 74].entries()) {
          const ice = pan(bus, i ? Math.cos(i * TAU / 6) * 0.53 : 0);
          const at = t + 0.29 + 0.165 * i;
          sample(ice, 'arc', at, 1.42 - 0.084 * i, 0.149, 0.219);
          sweep(ice, 'air', at - 0.149, 0.202, 0.058, hz(key) * 1.62, hz(key) / 2, 0.112);
          pluck(ice, at, key, 0.079, true, 0.352);
        }
        sample(bus, 'sheen', t + 1.507, 1.148, 0.166, 0.402, 0.098);
        sample(bus, 'drum', t + 1.507, 1.47, 0.14, 0.402);
        rush(bus, t + 1.507, 0.405, 0.163, 3600, 639, 0.66);
        break;
      case 'prism':
        // Diverge, scatter seven coloured glints, then refocus at 1.17 s.
        for (const [i, key] of [65, 72, 81].entries()) {
          const ray = travel(bus, t, 0.22, 0, (i - 1) * 0.65);
          ray.pan?.linearRampToValueAtTime(0, t + 1.176);
          sweep(ray, 'air', t, 0.331, 0.059, 440, hz(key), 0.167);
          sustain(ray, 'air', t + 0.261, 0.73, key, 0.042, 0.06, 0.21);
        }
        sample(bus, 'halo', t, 0.75, 0.125, 0.43, 0.13);
        [65, 69, 72, 74, 77, 81, 84].forEach((key, i) =>
          pluck(pan(bus, (i - 3) * 0.184), t + 0.23 + 0.122 * i, key, 0.066, true, 0.398));
        sample(bus, 'sheen', t + 1.176, 1, 0.12, 0.441, 0.12);
        sustain(bus, 'choir', t + 1.176, 0.359, 65, 0.115, 0.032, 0.181);
        break;
      case 'dragon': {
        // Bronze gong, pentatonic plucks and an ascending, guttural cry.
        sample(bus, 'halo', t, 0.248, 0.182, 1.48, 0.4);
        sample(bus, 'drum', t + 0.044, 0.79, 0.191, 0.64);
        [50, 57, 62, 65, 69].forEach((key, i) =>
          pluck(bus, t + 0.058 * i, key, 0.089, false, 0.62));
        const flame = travel(bus, t + 0.09, 0.82, -0.42, 0.42);
        const cry = sweep(flame, 'horn', t + 0.072, 1.285, 0.203, 73.416, 225, 0.356);
        oscillator(gain(cry.detune, 89), 'sine', t + 0.072, 1.28, 17, 39);
        rush(flame, t + 0.079, 1.39, 0.225, 413, 1900, 0.73, 0.48);
        sample(flame, 'embers', t + 0.158, 0.54, 0.349);
        sample(flame, 'embers', t + 0.546, 0.81, 0.262);
        break;
      }
      case 'abyss': {
        const collapse = t + 2.142;
        // Detuned voices fall inward from opposite sides, converging in unison.
        for (const side of [-1, 1]) {
          const inward = travel(bus, t, 2.104, side * 0.74, 0);
          sweep(inward, 'choir', t, 2.121, 0.089, 235 + 47 * side, 55, 1.86);
          rush(inward, t + 0.423, 1.702, 0.104, 440, 3970, 1.22, 1.472);
        }
        sample(bus, 'halo', t, 0.49, 0.103, 1.267, 0.344);
        sweep(bus, 'bass', t, 1.41, 0.093, 74, 37, 0.071);
        // The game adds its own positional explosion at the same instant.
        sweep(bus, 'bass', collapse, 0.553, 0.138, 109, 33);
        sample(bus, 'arc', collapse, 0.69, 0.163);
        pluck(bus, collapse + 0.054, 57, 0.096, true, 0.529);
        break;
      }
      case 'lotus':
        sample(bus, 'spray', t, 1.12, 0.21);
        sustain(bus, 'choir', t + 0.057, 0.584, 57, 0.082, 0.176, 0.492);
        for (const [i, key] of [62, 69, 72, 76, 81].entries()) {
          pluck(pan(bus, (i - 2) * 0.22), t + i * 0.105, key, 0.127 - 0.008 * i,
            i >= 2, 0.855);
        }
        [62, 69, 74].forEach((key, i) =>
          pluck(bus, t + 0.35 + i * 1.02, key, 0.069, true, 0.573));
        break;
      case 'thunder':
        sample(bus, 'halo', t, 0.75, 0.157, 0.651, 0.17);
        for (let i = 0; i < 6; i++) {
          const fork = pan(bus, [-0.32, 0.42, 0.02, -0.44, 0.28, 0][i]);
          const at = t + 0.29 + 0.233 * i;
          sample(fork, 'arc', at, 1.16 - 0.15 * (i % 3), 0.232);
          rush(fork, at, 0.31, 0.173, 4070, 195, 0.61, 0.003);
          sample(fork, 'drum', at + 0.029, 1.28 - i * 0.105, 0.151, 0.441);
        }
        sweep(bus, 'bass', t + 0.309, 1.519, 0.128, 120, 43, 0.088);
        rush(bus, t + 0.319, 1.628, 0.197, 385, 82, 0.38, 0.172);
        rush(pan(bus, -0.47), t + 1.003, 0.81, 0.157, 231, 61, 0.47, 0.134);
        break;
      case 'scythe':
        for (let i = 0; i < 6; i++) {
          const at = t + 0.206 * (i % 3) + (i >= 3 ? 0.825 : 0);
          const side = i % 2 ? -0.53 : 0.53, arc = travel(bus, at, 0.163, side, -side);
          const pitchStep = i < 3 ? i : 5 - i;
          sample(arc, 'sheen', at + 0.049, 0.5 + pitchStep * 0.125, 0.121, 0.359, 0.151);
          sweep(arc, 'reed', at, 0.291, 0.056, 527 * pitch, 193, 0.052);
          rush(arc, at, 0.296, 0.166, 2120, 523, 0.87, 0.063);
        }
        break;
      case 'serpent': {
        const turn = 3.35 / 3;
        for (let i = 0; i < 3; i++) {
          const at = t + i * turn;
          const crest = travel(bus, at, turn / 2, 0.58, -0.58);
          crest.pan?.linearRampToValueAtTime(0.58, at + turn);
          sample(crest, 'spray', at, 0.904 + 0.07 * i, 0.284);
          rush(crest, at, 1.114, 0.194, 337, 2310, 0.56, 0.439);
          rush(crest, at + 0.472, 0.629, 0.135, 1980, 283, 0.87, 0.118);
        }
        const call = sweep(bus, 'air', t, 1.29, 0.113, 221, 109, 0.373);
        oscillator(gain(call.detune, 52), 'sine', t, 1.29, 3, 7);
        sweep(bus, 'bass', t + 0.319, 0.981, 0.097, 126, 63, 0.263);
        break;
      }
      case 'thorn':
        sample(bus, 'embers', t, pitch * 0.81, 0.38);
        sample(bus, 'drum', t, 2.3 * pitch, 0.12);
        rush(bus, t, 0.456, 0.227, 325, 1700, 0.81, 0.073);
        sweep(bus, 'string', t + 0.024, 0.29, 0.107, 128 * pitch, 430, 0.027);
        break;
      case 'shrine':
        // A bronze bell: hum, prime, tierce, quint and nominal.
        for (const [ratio, level] of [[0.5, 0.08], [1, 0.112], [1.19, 0.052],
          [1.5, 0.048], [2.002, 0.083], [2.77, 0.041]]) {
          sweep(bus, 'sine', t, 1.67, level, 293.66 * ratio, 293.21 * ratio, 0.013);
        }
        ripple([69, 74, 81], 0.115, 0.095, t + 0.17, 1.15);
        break;
      case 'charged':
        pluck(bus, t, 62, 0.121, false, 0.64);
        pluck(bus, t + 0.098, 69, 0.109, false, 0.59);
        pluck(bus, t + 0.186, 74, 0.162, true, 0.725);
        rush(bus, t, 0.54, 0.096, 850, 3180, 1.13, 0.183);
        break;
      case 'ult':
        musicDip(t, 0.51, 0.75);
        impact(0.81, 0.94);
        rush(bus, t + 0.034, 1.29, 0.234, 300, 5300, 1.2, 0.312);
        ripple([57, 62, 65, 69, 74, 76, 81, 86], 0.051, 0.121, t + 0.076, 0.94);
        sustain(bus, 'horn', t + 0.087, 0.92, 50, 0.121, 0.26, 0.67);
        sustain(bus, 'string', t + 0.13, 0.87, 57, 0.101, 0.23, 0.71);
        sample(bus, 'arc', t + 0.29, 0.55, 0.24);
        break;
      case 'revive':
        musicDip(t, 0.55, 0.59);
        sweep(bus, 'horn', t, 0.385, 0.18, 179, 51);
        rush(bus, t + 0.083, 0.89, 0.281, 247, 2900, 0.74, 0.234);
        sample(bus, 'embers', t + 0.247, 0.58, 0.34);
        ripple([53, 60, 69, 77, 81], 0.085, 0.152, t + 0.231, 1.06);
        sustain(bus, 'horn', t + 0.36, 0.67, 53, 0.108, 0.057, 0.53);
        break;
      case 'roar': {
        musicDip(t, 0.58, 0.49);
        rush(bus, t, 1.24, 0.262, 630, 190, 0.8, 0.19);
        const growl = sweep(bus, 'horn', t, 1.26, 0.219, 104, 48, 0.133);
        oscillator(gain(growl.detune, 71), 'sine', t, 1.26, 28, 17);
        sweep(bus, 'reed', t + 0.06, 1.17, 0.143, 166, 70, 0.17);
        sample(bus, 'arc', t + 0.03, 0.29, 0.23);
        break;
      }
      case 'warning':
        pluck(bus, t, 61, 0.175, true, 0.297);
        pluck(bus, t + 0.198, 67, 0.159, true, 0.38);
        sweep(bus, 'reed', t, 0.53, 0.083, 165, 236, 0.09);
        break;
      case 'slam':
        impact(0.83, 1.03);
        rush(bus, t + 0.041, 1.0, 0.224, 468, 78, 0.47, 0.068);
        for (let i = 0; i < 4; i++) {
          rush(bus, t + i * 0.071, 0.188, 0.107 - i * 0.019, 3850, 640, 1);
        }
        break;
      case 'victory':
        ripple([53, 60, 65, 69, 72, 77, 81, 84], 0.083, 0.142, t, 1.56);
        [53, 57, 60, 65].forEach((key, i) =>
          sustain(bus, 'horn', t + i * 0.166, 0.99, key, 0.112, 0.06, 0.64, 4));
        rush(bus, t, 1.37, 0.154, 790, 3400, 0.69, 0.381);
        break;
      case 'defeat':
        sample(bus, 'drum', t, 0.68, 0.21);
        [69, 65, 64, 62].forEach((key, i) => {
          pluck(bus, t + 0.236 * i, key, 0.142);
          sustain(bus, 'string', t + 0.236 * i, i === 3 ? 0.86 : 0.21,
            key - 12, 0.091, 0.069, 0.58, 4);
        });
        break;
    }
  }

  function audible() {
    return !document.hidden && musicLevel + effectsLevel > 0;
  }

  function syncFocus() {
    // Also mute the shared reverb tail when both sliders reach zero.
    approach(focusGain.gain, audible() ? 1 : 0, audible() ? 0.037 : 0.015);
    schedule();
  }

  function volume(music, sfx) {
    if (Number.isFinite(music)) musicLevel = clamp(music);
    if (Number.isFinite(sfx)) effectsLevel = clamp(sfx);
    if (!ctx) return;
    approach(musicMix.gain, musicLevel);
    approach(effectsMix.gain, effectsLevel);
    syncFocus();
  }

  function unlock() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        ctx = new Audio();
        mix();
      } catch (error) {
        ctx?.close?.().catch(() => {});
        ctx = null;
        return;
      }
      document.addEventListener('visibilitychange', syncFocus);
      scene(requested);
    }
    if (ctx.state !== 'running') return ctx.resume().then(schedule, () => {});
  }

  // Prepare PCM during idle menu frames. This never opens the audio device.
  // If the first interaction comes earlier, unlock() does the same work inline.
  if (window.AudioBuffer && window.requestIdleCallback) {
    requestIdleCallback(deadline => {
      if (ctx || deadline.timeRemaining() < 13) return;
      makeSamples();
      requestIdleCallback(next => {
        if (!ctx && next.timeRemaining() > 11) preparedImpulse = impulse(48000);
      });
    });
  }
  window.Score = Object.freeze({unlock, scene, volume, play});
})();

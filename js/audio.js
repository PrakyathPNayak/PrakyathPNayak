/* Sound for the four walls. Everything is synthesised live: no audio files.
 *
 * Three layers share one dark hall:
 *   score  a slow piece in D minor, written a bar at a time. Each room plays
 *          its own arrangement, and the harmony tightens as the story moves.
 *   air    rain, wind, mains hum, and the house settling.
 *   fx     objects. Wood, brass, glass and paper are modelled as struck,
 *          scraped or rubbed material instead of beeps.
 */
(() => {
  "use strict";

  const SAVE_MUTE = "shiny-cube-muted-v1";
  const LEVEL = 0.9;

  const S = {
    ctx: null,
    muted: false,
    started: false,
    buffers: {},
    sendGains: null,
    conductTimer: 0,
    videoCheckTimer: 0,
    videoDucked: false,
    fxDuckLevel: 1,
  };
  const mood = { room: "0", tension: 0, dark: false, over: false };

  try {
    S.muted = localStorage.getItem(SAVE_MUTE) === "1";
  } catch {
    S.muted = false;
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  /* ------------------------------------------------------------- signal path */

  function buffer(name, seconds, fill, channels = 1) {
    if (S.buffers[name]) return S.buffers[name];
    const rate = S.ctx.sampleRate;
    const buf = S.ctx.createBuffer(channels, Math.floor(rate * seconds), rate);
    for (let ch = 0; ch < channels; ch++) fill(buf.getChannelData(ch), rate, ch);
    S.buffers[name] = buf;
    return buf;
  }

  const white = () =>
    buffer("white", 4, (d) => {
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    });

  const brown = () =>
    buffer("brown", 6, (d) => {
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = last * 3.5;
      }
      // cross-fade the ends so the loop has no seam
      const n = Math.floor(d.length / 12);
      for (let i = 0; i < n; i++) {
        const k = i / n;
        d[d.length - n + i] = d[d.length - n + i] * (1 - k) + d[i] * k;
      }
    });

  // A large, dull room: the highs die long before the lows do.
  const hall = () =>
    buffer(
      "hall",
      5,
      (d, rate) => {
        let low = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / d.length;
          const cut = 0.42 * Math.pow(1 - t, 2.2) + 0.015;
          low += cut * (Math.random() * 2 - 1 - low);
          const attack = Math.min(1, i / (rate * 0.018));
          d[i] = low * attack * Math.pow(1 - t, 3.1) * 1.8;
        }
      },
      2,
    );

  function gain(value, ...to) {
    const g = S.ctx.createGain();
    g.gain.value = value;
    to.forEach((n) => g.connect(n));
    return g;
  }

  function filter(type, freq, q, ...to) {
    const f = S.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    to.forEach((n) => f.connect(n));
    return f;
  }

  function ensure() {
    if (S.ctx) {
      if (S.ctx.state !== "running" && S.ctx.state !== "closed" && !document.hidden && !S.muted) {
        S.ctx.resume().catch(() => {});
      }
      return S.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      S.ctx = new AC();
    } catch {
      return null;
    }
    const ctx = S.ctx;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -14;
    limit.knee.value = 10;
    limit.ratio.value = 12;
    limit.attack.value = 0.004;
    limit.release.value = 0.3;
    limit.connect(ctx.destination);

    // Everything passes through here, so mute really is silence.
    S.master = gain(S.muted ? 0 : LEVEL, limit);

    const verb = ctx.createConvolver();
    verb.buffer = hall();
    verb.connect(gain(0.9, S.master));
    S.hall = gain(1, verb);
    S.sendGains = new Map();

    S.fx = gain(1, S.master);
    S.air = gain(0.0001, S.master);

    // The score is always heard off an old tape: dull, and never quite in tune.
    S.score = gain(1);
    const wow = ctx.createDelay(0.1);
    wow.delayTime.value = 0.02;
    [
      [0.43, 0.0016],
      [5.7, 0.00008],
    ].forEach(([rate, depth]) => {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = rate;
      lfo.connect(gain(depth, wow.delayTime));
      lfo.start();
    });
    S.duck = gain(1, S.master, getSend(0.5));
    S.score.connect(wow);
    wow.connect(filter("lowpass", 3400, 0.4, S.duck));
    return ctx;
  }

  /* --------------------------------------------------------------- materials */

  // Reuse shared send gain nodes into S.hall so individual sounds never leak nodes.
  function getSend(amount) {
    const key = Math.round(amount * 20) / 20;
    if (!S.sendGains) S.sendGains = new Map();
    if (!S.sendGains.has(key)) {
      S.sendGains.set(key, gain(key, S.hall));
    }
    return S.sendGains.get(key);
  }

  function disconnectAll(nodes) {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (!n) continue;
      try {
        n.disconnect();
      } catch {
        /* already disconnected */
      }
    }
  }

  function cleanupOnEnd(src, nodes) {
    let cleaned = false;
    src.onended = () => {
      if (cleaned) return;
      cleaned = true;
      src.onended = null;
      disconnectAll(nodes);
    };
  }

  function out(node, send = 0.25, bus = S.fx, pan = 0, cleanup = null) {
    let end = node;
    if (pan && S.ctx.createStereoPanner) {
      end = S.ctx.createStereoPanner();
      end.pan.value = pan;
      node.connect(end);
      if (cleanup) cleanup.push(end);
    }
    end.connect(bus);
    if (send) end.connect(getSend(send));
  }

  function env(t, attack, peak, length) {
    const g = S.ctx.createGain();
    const safePeak = Math.max(0.0001, peak);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(safePeak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, length));
    return g;
  }

  // Close, quiet objects are lifted so they sit just above the score.
  const LIFT = {
    tick: 4.5,
    click: 3,
    paper: 3.4,
    page: 2.4,
    key: 3.2,
    take: 2.6,
    type: 2.4,
    jar: 3,
    glitch: 2.2,
    carriage: 1.3,
    shard: 1.6,
    match: 1.7,
    error: 1.4,
  };
  let lift = 1;

  // One oscillator with an envelope.
  function tone(f, o = {}) {
    const { when = 0, type = "sine", len = 1, g = 0.05, attack = 0.005, to = 0 } = o;
    const t = S.ctx.currentTime + when;
    const osc = S.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, f), t);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + len);
    const e = env(t, attack, g * lift, len);
    const nodes = [osc, e];
    if (o.cut) {
      const lp = filter("lowpass", o.cut, 0.7, e);
      osc.connect(lp);
      nodes.push(lp);
    } else osc.connect(e);
    out(e, o.send ?? 0.25, o.bus || S.fx, o.pan || 0, nodes);
    cleanupOnEnd(osc, nodes);
    osc.start(t);
    osc.stop(t + len + 0.05);
  }

  // Filtered noise: air, paper, dust, friction.
  function rub(o = {}) {
    const { when = 0, len = 0.3, f = 1000, to = 0, q = 0.8, g = 0.05, attack = 0.01 } = o;
    const t = S.ctx.currentTime + when;
    const src = S.ctx.createBufferSource();
    src.buffer = o.deep ? brown() : white();
    src.loop = true;
    const e = env(t, attack, g * lift, len);
    const band = filter(o.type || "bandpass", f, q, e);
    if (to) band.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + len);
    src.connect(band);
    const nodes = [src, band, e];
    out(e, o.send ?? 0.2, o.bus || S.fx, o.pan || 0, nodes);
    cleanupOnEnd(src, nodes);
    src.start(t, Math.random() * 3);
    src.stop(t + len + 0.05);
  }

  // A struck object is a handful of modes, each dying at its own speed.
  const MODES = {
    wood: [
      [1, 1, 0.16],
      [2.57, 0.5, 0.09],
      [4.9, 0.22, 0.05],
    ],
    brass: [
      [1, 0.8, 0.5],
      [2.76, 0.6, 0.36],
      [5.4, 0.32, 0.2],
      [8.93, 0.16, 0.1],
    ],
    glass: [
      [1, 0.8, 0.7],
      [2.32, 0.5, 0.5],
      [4.25, 0.3, 0.3],
      [6.63, 0.16, 0.18],
    ],
    bell: [
      [0.5, 0.7, 6],
      [1, 1, 4.4],
      [1.19, 0.65, 3.4],
      [1.5, 0.3, 2.6],
      [2.01, 0.5, 2.1],
      [2.67, 0.22, 1.2],
      [4.1, 0.1, 0.6],
    ],
  };

  function strike(kind, f, g, o = {}) {
    for (const [ratio, level, life] of MODES[kind]) {
      tone(f * ratio * rnd(0.995, 1.005), {
        ...o,
        g: g * level,
        len: life * (o.ring || 1),
        attack: 0.002,
      });
    }
    if (o.tap !== 0) {
      rub({
        ...o,
        f: Math.min(f * 3, 5000),
        q: 0.6,
        g: g * (o.tap || 0.7),
        len: 0.035,
        attack: 0.001,
      });
    }
  }

  // Old wood under load sticks and slips: a run of tiny cracks ringing a board.
  function creakBuffer(id) {
    return buffer(`creak${id}`, 1.9, (d, rate) => {
      const boards = [
        [rnd(170, 230), 0.9965, 1],
        [rnd(380, 520), 0.994, 0.7],
        [rnd(760, 1050), 0.99, 0.4],
      ].map(([f, r, level]) => {
        const w = (2 * Math.PI * f) / rate;
        return { a: 2 * r * Math.cos(w), b: -r * r, level: level * (1 - r) * 9, y1: 0, y2: 0 };
      });
      let next = 0;
      const low = rnd(22, 34);
      const high = rnd(60, 105);
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        let x = 0;
        if (i >= next) {
          x = rnd(0.5, 1);
          next = i + (rate / (low + (high - low) * Math.sin(t * Math.PI))) * rnd(0.72, 1.35);
        }
        let y = 0;
        for (const m of boards) {
          const v = x + m.a * m.y1 + m.b * m.y2;
          m.y2 = m.y1;
          m.y1 = v;
          y += v * m.level;
        }
        d[i] = y * Math.pow(Math.sin(Math.min(1, t * 1.04) * Math.PI), 0.7);
      }
      let top = 0;
      for (const v of d) top = Math.max(top, Math.abs(v));
      for (let i = 0; i < d.length; i++) d[i] /= top || 1;
    });
  }

  function creak(o = {}) {
    const t = S.ctx.currentTime + (o.when || 0);
    const src = S.ctx.createBufferSource();
    src.buffer = creakBuffer(Math.floor(Math.random() * 4));
    src.playbackRate.value = o.rate || rnd(0.8, 1.1);
    const g = gain(o.g || 0.16);
    const lp = filter("lowpass", o.cut || 1800, 0.5, g);
    src.connect(lp);
    const nodes = [src, lp, g];
    out(g, o.send ?? 0.4, o.bus || S.fx, o.pan || 0, nodes);
    cleanupOnEnd(src, nodes);
    src.start(t);
  }

  // A voice with the words worn off it.
  function murmur(o = {}) {
    const ctx = S.ctx;
    const { when = 0, len = 2, g = 0.1, pitch = 92, breath = false } = o;
    const t = ctx.currentTime + when;
    let src;
    if (breath) {
      src = ctx.createBufferSource();
      src.buffer = white();
      src.loop = true;
    } else {
      src = ctx.createOscillator();
      src.type = "sawtooth";
      src.frequency.setValueAtTime(pitch, t);
    }
    const mouth = gain(0.0001);
    const nodes = [src, mouth];
    const formants = [
      [480, 7, 1],
      [1150, 9, 0.6],
      [2350, 10, 0.3],
    ].map(([f, q, level]) => {
      const fg = gain(level, mouth);
      const b = filter("bandpass", f, q, fg);
      src.connect(b);
      nodes.push(fg, b);
      return b;
    });
    const vowels = [
      [300, 870, 2240],
      [530, 1840, 2480],
      [660, 1720, 2410],
      [440, 1020, 2240],
      [270, 2290, 3010],
    ];
    mouth.gain.setValueAtTime(0.0001, t);
    let at = t;
    while (at < t + len - 0.15) {
      const beat = rnd(0.11, 0.26);
      const v = pick(vowels);
      formants.forEach((b, i) => b.frequency.setTargetAtTime(v[i], at, 0.035));
      if (!breath) src.frequency.setTargetAtTime(pitch * rnd(0.9, 1.1), at, 0.06);
      mouth.gain.setTargetAtTime(Math.random() < 0.16 ? 0.0001 : g * rnd(0.5, 1), at, 0.03);
      mouth.gain.setTargetAtTime(g * 0.08, at + beat * 0.7, 0.03);
      at += beat;
    }
    mouth.gain.setTargetAtTime(0.0001, t + len - 0.12, 0.05);
    out(mouth, o.send ?? 0.5, o.bus || S.fx, o.pan || 0, nodes);
    cleanupOnEnd(src, nodes);
    src.start(t);
    src.stop(t + len + 0.4);
  }

  /* ------------------------------------------------------------------- score */

  const BAR = 7.2; // seconds
  // i, VI, iv with its sixth, V with a flat ninth. The last is where the dread is.
  const CHORDS = [
    [38, 45, 50, 53],
    [34, 41, 50, 53],
    [31, 43, 46, 52],
    [33, 40, 46, 49],
  ];
  const UNEASY = [39, 46, 50, 54]; // everything a half-step too high
  const REST = [38, 45, 54, 57]; // major, once the tape has finished

  // The operator's tune. The gramophone plays it whole; the rooms only recall it.
  const TUNE = [
    [0, 74, 1.5],
    [1.5, 77, 0.5],
    [2, 76, 1],
    [3, 69, 2],
    [5, 70, 1],
    [6, 69, 1.5],
    [7.5, 65, 0.5],
    [8, 67, 1],
    [9, 61, 3],
    [12, 62, 4],
  ];

  // How loud each player is in each room.
  const ROOMS = {
    0: { pad: 0.8, box: 0.25, bow: 0.5, pulse: 0.3, glass: 0, rain: 1, wind: 1, hum: 0 },
    1: { pad: 0.7, box: 0.12, bow: 0.4, pulse: 0.8, glass: 0, rain: 0.35, wind: 0.4, hum: 1 },
    2: { pad: 0.85, box: 0.8, bow: 0.35, pulse: 0.1, glass: 0.2, rain: 0.35, wind: 0.5, hum: 0 },
    3: { pad: 1, box: 0.45, bow: 0.7, pulse: 0.3, glass: 0.1, rain: 0.7, wind: 0.6, hum: 0 },
    ceiling: { pad: 0.55, box: 0, bow: 0.3, pulse: 0.2, glass: 1, rain: 1, wind: 0.9, hum: 0 },
  };
  const room = () => ROOMS[mood.room] || ROOMS[0];

  let bar = 0;
  let nextBar = 0;

  function padVoice(midi, when, len, g) {
    const t = S.ctx.currentTime + when;
    const e = S.ctx.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(g, t + len * 0.36);
    e.gain.setValueAtTime(g, t + len * 0.58);
    e.gain.linearRampToValueAtTime(0.0001, t + len);
    const lp = filter("lowpass", 150, 1.6, e);
    const open = 620 + mood.tension * 620;
    lp.frequency.setValueAtTime(150, t);
    lp.frequency.linearRampToValueAtTime(rnd(0.8, 1.2) * open, t + len * 0.5);
    lp.frequency.linearRampToValueAtTime(140, t + len);
    const spread = 5 + mood.tension * 9;
    const oscs = [-spread, spread * 0.8].map((cents) => {
      const o = S.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = hz(midi);
      o.detune.value = cents;
      o.connect(lp);
      o.start(t);
      o.stop(t + len + 0.1);
      return o;
    });
    e.connect(S.score);
    cleanupOnEnd(oscs[1], [oscs[0], oscs[1], lp, e]);
  }

  // A single bowed line, low, arriving late and leaving by a half-step.
  function bow(midi, when, len, g) {
    const t = S.ctx.currentTime + when;
    const o = S.ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(hz(midi) * 0.985, t);
    o.frequency.setTargetAtTime(hz(midi), t, 0.25);
    o.frequency.setTargetAtTime(hz(midi - 1), t + len * 0.62, 0.5);
    const vib = S.ctx.createOscillator();
    vib.frequency.value = 4.6;
    const depth = gain(0, o.detune);
    depth.gain.setTargetAtTime(11, t + 0.8, 0.7);
    vib.connect(depth);
    const e = env(t, len * 0.4, g, len);
    const body = filter("peaking", 260, 1.2, e);
    body.gain.value = 7;
    const lp = filter("lowpass", 1100, 0.8, body);
    o.connect(lp);
    e.connect(S.score);
    cleanupOnEnd(o, [o, vib, depth, lp, body, e]);
    [o, vib].forEach((n) => {
      n.start(t);
      n.stop(t + len + 0.1);
    });
  }

  // A music box with a bent comb.
  function box(midi, when, g, bus = S.score) {
    const f = hz(midi) * rnd(0.996, 1.003);
    const o = { when, bus, send: 0.5, attack: 0.003 };
    tone(f, { ...o, g, len: 2.6 });
    tone(f * 2.01, { ...o, g: g * 0.3, len: 1.1 });
    tone(f * 5.42, { ...o, g: g * 0.07, len: 0.25 });
  }

  function boom(when, g) {
    tone(116, { when, to: 70, len: 0.32, g: g * 0.5, attack: 0.008, bus: S.score, send: 0.5 });
    tone(58, { when, to: 31, len: 1.7, g, attack: 0.012, bus: S.score, send: 0.5 });
    rub({ when, f: 130, q: 0.5, len: 0.2, g: g * 0.5, deep: true, bus: S.score, send: 0.4 });
  }

  function writeBar(when) {
    const r = room();
    const { tension, over, dark } = mood;
    const step = bar % 8;
    const half = step % 2 === 0;
    const uneasy = !over && step === 5 && Math.random() < tension * 0.9;
    const chord = over && step >= 6 ? REST : uneasy ? UNEASY : CHORDS[(step >> 1) % 4];

    // harmony changes every two bars and overlaps itself
    if (half || uneasy) {
      const len = half ? BAR * 2.5 : BAR * 1.5;
      chord.forEach((n, i) => padVoice(n, when, len, (i ? 0.034 : 0.026) * r.pad));
    }
    tone(hz(chord[0] - 12 < 24 ? chord[0] : chord[0] - 12), {
      when,
      len: BAR * 1.15,
      g: 0.04,
      attack: BAR * 0.4,
      bus: S.score,
      send: 0.1,
    });

    if (Math.random() < r.bow * (0.45 + tension * 0.4)) {
      bow(pick([chord[1], chord[2]]), when + rnd(1, 2.4), rnd(4, 5.6), 0.06);
    }

    // a few notes of the tune, never all of it
    if (!dark && Math.random() < r.box) {
      const from = pick([0, 0, 3, 5, 8]);
      const beat = BAR / 8;
      const down = Math.random() < 0.4 ? 12 : 0;
      TUNE.slice(from, from + pick([2, 3, 4])).forEach(([at, n]) => {
        const start = (at - TUNE[from][0]) * beat + rnd(0, 0.07);
        box(n - down, when + 0.4 + start, 0.05);
      });
    }

    if (r.glass && Math.random() < r.glass) {
      [86, 87, 93].forEach((n, i) =>
        tone(hz(n) * rnd(0.997, 1.003), {
          when: when + i * 1.3,
          len: BAR * 0.8,
          g: 0.012,
          attack: 2.4,
          bus: S.score,
          send: 0.8,
        }),
      );
    }

    // a heart, or a machine. Slower than either should be.
    const pulse = over ? 0 : Math.min(1, r.pulse * 0.5 + tension * 0.7);
    if (pulse > 0.12) {
      for (let k = 0; k < 4; k++) {
        const at = when + (k * BAR) / 4;
        if (k % 2 === 0 || pulse > 0.5) boom(at, 0.11 * pulse);
        if (pulse > 0.75) boom(at + 0.34, 0.06 * pulse);
      }
    }

    // the house, somewhere else in it
    if (Math.random() < 0.3) {
      const pan = rnd(-0.8, 0.8);
      const far = { bus: S.air, send: 0.9, pan, when: when + rnd(0.5, 5) };
      pick([
        () => creak({ ...far, g: 0.07, rate: rnd(0.5, 0.75), cut: 700 }),
        () => strike("wood", rnd(70, 95), 0.07, far),
        () =>
          [0, 0.5, 1.2].forEach((d) =>
            strike("glass", 1250, 0.008, { ...far, when: far.when + d, tap: 0.1 }),
          ),
        () => murmur({ ...far, breath: true, len: rnd(1.2, 2.2), g: 0.09 }),
      ])();
    }
    bar++;
  }

  // Written ahead of time, so a busy page never makes it stumble.
  function conduct() {
    if (!S.ctx || S.ctx.state !== "running" || document.hidden || S.muted) return;
    const now = S.ctx.currentTime;
    if (nextBar < now) nextBar = now + 0.15;
    while (nextBar < now + 2.5) {
      writeBar(nextBar - now);
      nextBar += BAR;
    }
  }

  /* --------------------------------------------------------------------- air */

  function airStart() {
    const ctx = S.ctx;
    const loop = (buf, ...chain) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      chain.forEach((n) => src.connect(n));
      src.start();
    };
    const level = { rain: gain(0, S.air), wind: gain(0, S.air), hum: gain(0, S.air) };

    // rain: a low roar on the tiles, a little hiss, and separate heavy drops
    loop(brown(), filter("bandpass", 420, 0.35, gain(0.2, level.rain)));
    loop(white(), filter("bandpass", 1700, 0.4, gain(0.016, level.rain)));
    const drops = buffer("drops", 5, (d, rate) => {
      for (let n = 0; n < 130; n++) {
        const at = Math.floor(Math.random() * (d.length - rate * 0.04));
        const f = rnd(420, 1500);
        const a = Math.pow(Math.random(), 3);
        for (let i = 0; i < rate * 0.035; i++) {
          d[at + i] += a * Math.sin((2 * Math.PI * f * i) / rate) * Math.exp(-i / (rate * 0.006));
        }
      }
    });
    loop(drops, gain(0.05, level.rain, getSend(0.5)));

    // wind finding the gaps in the shutters
    const gap = filter("bandpass", 320, 1.8, gain(0.26, level.wind));
    loop(brown(), gap, filter("lowpass", 170, 0.5, gain(0.07, level.wind)));
    // three unrelated slow swells, so it never turns into a siren
    [
      [0.053, 60],
      [0.083, 45],
      [0.131, 35],
    ].forEach(([rate, depth]) => {
      const gust = ctx.createOscillator();
      gust.frequency.value = rate;
      gust.connect(gain(depth, gap.frequency));
      gust.start();
    });

    // mains hum off the red bulb
    [50, 100, 150].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      o.connect(gain([0.02, 0.014, 0.005][i], level.hum));
      o.start();
    });
    S.level = level;
    setRoom();
    S.air.gain.setTargetAtTime(1, ctx.currentTime, 2);
  }

  function setRoom() {
    if (!S.level || !S.ctx) return;
    const r = room();
    const now = S.ctx.currentTime;
    for (const k of Object.keys(S.level)) {
      const p = S.level[k].gain;
      p.cancelScheduledValues(now);
      p.setValueAtTime(p.value, now);
      p.setTargetAtTime(r[k], now, 0.7);
    }
  }

  function applyDuck() {
    if (!S.duck || !S.ctx) return;
    const target = S.videoDucked ? 0.0001 : S.fxDuckLevel;
    const now = S.ctx.currentTime;
    S.duck.gain.cancelScheduledValues(now);
    S.duck.gain.setValueAtTime(S.duck.gain.value, now);
    S.duck.gain.setTargetAtTime(target, now, 0.4);
  }

  // Step the score back while something in the room is playing (separate from video duck).
  let duckTimer = 0;
  function duck(level, seconds) {
    if (!S.duck) return;
    window.clearTimeout(duckTimer);
    duckTimer = 0;
    S.fxDuckLevel = level;
    applyDuck();
    if (seconds) {
      duckTimer = window.setTimeout(() => {
        duckTimer = 0;
        S.fxDuckLevel = 1;
        applyDuck();
      }, seconds * 1000);
    }
  }

  /* ----------------------------------------------------------------- objects */

  const fx = {
    // the interface: a fingernail on wood
    click() {
      strike("wood", rnd(300, 340), 0.07, { send: 0.12 });
    },
    paper() {
      for (let i = 0; i < 5; i++) {
        rub({
          when: i * 0.045 + rnd(0, 0.03),
          f: rnd(1500, 2900),
          q: 0.9,
          len: rnd(0.05, 0.13),
          g: rnd(0.03, 0.08),
        });
      }
    },
    page() {
      rub({ f: 900, to: 2400, q: 0.7, len: 0.34, g: 0.09, attack: 0.16 });
      rub({ when: 0.3, f: 1300, to: 500, q: 0.6, len: 0.16, g: 0.08 });
      tone(88, { when: 0.36, len: 0.12, g: 0.06, to: 60 });
    },
    // picked up and pocketed: cloth, then whatever it is
    key() {
      rub({ f: 700, q: 0.5, len: 0.22, g: 0.07, attack: 0.07 });
      [0.05, 0.13, 0.19].forEach((w) =>
        strike("brass", rnd(900, 1250), 0.018, { when: w, ring: 0.45, tap: 0.3 }),
      );
    },
    take() {
      rub({ f: 620, q: 0.5, len: 0.26, g: 0.08, attack: 0.08 });
      strike("wood", 210, 0.06, { when: 0.06 });
    },
    lock() {
      strike("brass", 420, 0.04, { ring: 0.2 });
      rub({ when: 0.1, f: 1700, q: 3, len: 0.09, g: 0.05 });
      strike("brass", 250, 0.06, { when: 0.24, ring: 0.35 });
      tone(74, { when: 0.25, len: 0.35, g: 0.2, to: 48 });
    },
    // refused: something solid that does not move
    error() {
      strike("wood", 104, 0.13, { send: 0.35 });
      strike("wood", 98, 0.1, { when: 0.13, send: 0.35 });
      rub({ when: 0.02, f: 240, q: 0.7, len: 0.2, g: 0.07, deep: true });
    },
    tick() {
      strike("brass", rnd(620, 680), 0.022, { ring: 0.12, tap: 1.2, send: 0.18 });
    },
    // crisp CW tones for the radio telegraph (1:3 dot/dash ratio)
    morseDot() {
      tone(700, { type: "sine", len: 0.15, g: 0.08, attack: 0.008, send: 0.16 });
    },
    morseDash() {
      tone(700, { type: "sine", len: 0.45, g: 0.08, attack: 0.008, send: 0.16 });
    },
    // typebar, then the platen behind it
    type() {
      rub({ f: 2100, q: 1, len: 0.03, g: 0.13, attack: 0.001 });
      strike("wood", rnd(170, 215), 0.13, { when: 0.012, send: 0.16 });
      strike("brass", rnd(1400, 1600), 0.007, { when: 0.016, ring: 0.3, tap: 0 });
    },
    carriage() {
      for (let i = 0; i < 13; i++)
        strike("brass", 520 + i * 9, 0.016, { when: i * 0.036, ring: 0.1, tap: 1 });
      strike("wood", 120, 0.15, { when: 0.5 });
      strike("bell", 880, 0.02, { when: 0.52, ring: 0.3, tap: 0 });
    },
    // the case clock: one low, slightly sour bell
    chime() {
      strike("bell", hz(50), 0.1, { send: 0.8, tap: 0.2 });
      strike("bell", hz(50) * 1.012, 0.045, { when: 0.02, send: 0.8, tap: 0 });
      strike("wood", 90, 0.1);
    },
    // a memory comes back: the tune's first notes, very far down
    success() {
      [62, 65, 64, 57].forEach((n, i) => box(n, 0.05 + i * 0.3, 0.05, S.fx));
      tone(hz(38), { len: 3.2, g: 0.07, attack: 0.5, send: 0.5 });
    },
    creak() {
      creak({ g: 0.24 });
    },
    // the safe: weight, hinges, then a stop
    door() {
      tone(46, { len: 1.8, g: 0.1, attack: 0.25, to: 36, send: 0.4 });
      creak({ g: 0.22, rate: 0.55, cut: 900, send: 0.6 });
      strike("brass", 92, 0.1, { when: 1.4, ring: 1.6, send: 0.7 });
    },
    drawer() {
      rub({ f: 260, to: 520, q: 1.4, len: 0.8, g: 0.28, attack: 0.2, deep: true });
      creak({ g: 0.1, rate: 1.3 });
      strike("wood", 118, 0.16, { when: 0.76 });
    },
    lid() {
      creak({ g: 0.26, rate: 0.7, cut: 1200, send: 0.55 });
      strike("brass", 300, 0.02, { when: 0.1, ring: 0.5 });
      strike("wood", 76, 0.2, { when: 1.15, send: 0.5 });
    },
    jar() {
      rub({ f: 520, to: 760, q: 4, len: 0.3, g: 0.14, attack: 0.06 });
      strike("glass", rnd(820, 980), 0.028, { when: 0.26, ring: 0.6, tap: 0.4 });
    },
    frame() {
      rub({ f: 380, to: 900, q: 2.4, len: 0.6, g: 0.13, attack: 0.15 });
      creak({ g: 0.14, rate: 1.2 });
      [0.62, 0.95, 1.2].forEach((w, i) => strike("wood", 190, 0.07 / (i + 1), { when: w }));
    },
    knock() {
      [0, 0.42, 0.9].forEach((when, i) => {
        strike("wood", 84, 0.22 - i * 0.04, { when, send: 0.6 });
        tone(52, { when, len: 0.3, g: 0.16, to: 40, send: 0.5 });
      });
    },
    match() {
      rub({ f: 2600, to: 3600, q: 0.8, len: 0.28, g: 0.11, attack: 0.05 });
      rub({ when: 0.24, f: 900, to: 260, q: 0.4, len: 1, g: 0.24, attack: 0.05, type: "lowpass" });
      for (let i = 0; i < 9; i++)
        rub({ when: 0.5 + rnd(0, 1.5), f: rnd(900, 2400), q: 2, len: 0.02, g: rnd(0.02, 0.06) });
      tone(hz(38), { when: 0.3, len: 4, g: 0.1, attack: 1, send: 0.6 });
    },
    // the radio finding a station that is not there any more
    glitch() {
      duck(0.25, 9);
      rub({ f: 1500, q: 0.3, len: 1.8, g: 0.05, attack: 0.1 });
      tone(1900, { len: 1.3, g: 0.012, to: 240, attack: 0.1 });
      tone(310, { when: 0.8, len: 0.9, g: 0.014, to: 620, attack: 0.2 });
    },
    broadcast() {
      duck(0.2, 11);
      rub({ f: 1300, q: 0.3, len: 10, g: 0.022, attack: 0.3 });
      [0.3, 3.3, 6.2].forEach((when) => murmur({ when, len: 2.5, g: 0.24, pitch: 88, send: 0.3 }));
      creak({ when: 9, g: 0.22, rate: 0.6 });
    },
    whisper() {
      murmur({ breath: true, len: 1.9, g: 0.6, pan: -0.6, send: 0.8 });
      murmur({ breath: true, when: 0.25, len: 1.7, g: 0.42, pan: 0.7, send: 0.8 });
      tone(41, { len: 2.6, g: 0.05, attack: 0.7 });
    },
    thunder() {
      const o = { deep: true, type: "lowpass", send: 0.5 };
      rub({ ...o, f: 420, to: 90, q: 0.3, len: 1.1, g: 0.5, attack: 0.02, pan: rnd(-0.5, 0.5) });
      for (let i = 0; i < 4; i++) {
        rub({
          ...o,
          when: 0.3 + i * rnd(0.5, 0.9),
          f: rnd(90, 190),
          to: 50,
          q: 0.4,
          len: rnd(1.8, 3.4),
          g: rnd(0.3, 0.55),
          attack: 0.3,
          pan: rnd(-0.6, 0.6),
        });
      }
      tone(40, { len: 4, g: 0.16, to: 26, attack: 0.1 });
    },
    // somebody is sitting in the chair
    dread() {
      duck(0.3, 5);
      creak({ g: 0.3, rate: 0.5, cut: 1100, send: 0.8 });
      [38, 39, 44, 45].forEach((n) =>
        tone(hz(n), {
          when: 0.5,
          type: "sawtooth",
          len: 6,
          g: 0.05,
          attack: 2.6,
          cut: 420,
          to: hz(n) * 0.94,
          send: 0.6,
        }),
      );
      [86, 87, 92].forEach((n) =>
        tone(hz(n), { when: 0.6, len: 5, g: 0.007, attack: 3, to: hz(n) * 1.06, send: 0.9 }),
      );
      boom(0.5, 0.3);
      boom(3.1, 0.26);
    },
    shard() {
      strike("glass", 640, 0.035, { send: 0.7, ring: 1.6 });
      strike("glass", 679, 0.02, { when: 0.09, send: 0.7, ring: 1.6 });
      tone(hz(38), { len: 2.4, g: 0.09, attack: 0.4 });
    },
    assemble() {
      strike("brass", 330, 0.05, { ring: 0.3 });
      for (let i = 0; i < 10; i++) strike("brass", 480, 0.014, { when: 0.2 + i * 0.07, ring: 0.1 });
      strike("wood", 110, 0.18, { when: 1 });
      [38, 45, 50, 53].forEach((n) => padVoice(n, 0.8, 5, 0.03));
    },
    // motor up to speed, then the hiss before the picture
    motor() {
      duck(0.2, 8);
      strike("brass", 260, 0.08, { ring: 0.3 });
      tone(24, { when: 0.1, type: "sawtooth", len: 5, g: 0.1, to: 52, cut: 240, attack: 0.5 });
      rub({ when: 0.6, f: 2600, q: 0.3, len: 5, g: 0.028, attack: 2 });
    },
    gramophone() {
      duck(0.06, 17);
      rub({ f: 1900, q: 0.4, len: 16, g: 0.016, attack: 0.1 });
      for (let i = 0; i < 46; i++)
        rub({
          when: rnd(0, 15),
          f: rnd(900, 2600),
          q: 3,
          len: 0.012,
          g: rnd(0.02, 0.09),
          attack: 0.001,
        });
      // A horn passes only the middle of things.
      const hornGain = gain(1.5, S.fx, getSend(0.35));
      const horn = filter("bandpass", 720, 0.8, hornGain);
      const beat = 0.62;
      TUNE.forEach(([at, n, len]) => {
        for (const [midi, g] of [
          [n, 0.1],
          [n - 12, 0.07],
          [n - 8.96, 0.03],
        ]) {
          tone(hz(midi) * rnd(0.994, 1.004), {
            when: 0.9 + at * beat,
            type: "triangle",
            len: len * beat + 0.5,
            g,
            attack: 0.05,
            bus: horn,
            send: 0,
          });
        }
      });
      window.setTimeout(() => disconnectAll([horn, hornGain]), 17500);
      creak({ when: 13, g: 0.26, rate: 0.55, send: 0.7 });
    },
    // the last bars, let go of
    ending() {
      duck(0.0001, 16);
      [
        [38, 45, 50, 53],
        [34, 41, 50, 53],
        [33, 40, 45, 52],
        [38, 45, 54, 57],
      ].forEach((chord, i) =>
        chord.forEach((n) =>
          tone(hz(n), {
            when: i * 3.6,
            type: "sawtooth",
            len: i === 3 ? 9 : 5.2,
            g: 0.035,
            attack: 1.6,
            cut: 460,
            send: 0.7,
          }),
        ),
      );
      TUNE.forEach(([at, n]) => box(n - 12, 1 + at * 0.72, 0.05, S.fx));
      box(66, 12.4, 0.05, S.fx);
    },
  };

  /* --------------------------------------------------------------------- API */

  const CubeAudio = {
    init() {
      if (S.muted) return false;
      if (!ensure()) return false;
      if (!S.started) {
        S.started = true;
        airStart();
        nextBar = S.ctx.currentTime + 0.8;
        conduct();
        if (!S.conductTimer) S.conductTimer = window.setInterval(conduct, 600);
      }
      if (S.master && S.ctx) {
        const now = S.ctx.currentTime;
        S.master.gain.cancelScheduledValues(now);
        S.master.gain.setValueAtTime(S.master.gain.value, now);
        S.master.gain.setTargetAtTime(S.muted ? 0 : LEVEL, now, 0.05);
      }
      return S.ctx.state === "running";
    },
    isRunning() {
      return !!(S.ctx && S.ctx.state === "running");
    },
    setMuted(m) {
      S.muted = !!m;
      try {
        localStorage.setItem(SAVE_MUTE, S.muted ? "1" : "0");
      } catch {
        /* storage may be unavailable */
      }
      if (!S.muted) {
        if (!S.started) {
          this.init();
        } else {
          ensure();
          if (S.master && S.ctx) {
            const now = S.ctx.currentTime;
            S.master.gain.cancelScheduledValues(now);
            S.master.gain.setValueAtTime(S.master.gain.value, now);
            S.master.gain.setTargetAtTime(LEVEL, now, 0.12);
          }
        }
      } else if (S.master && S.ctx) {
        const now = S.ctx.currentTime;
        S.master.gain.cancelScheduledValues(now);
        S.master.gain.setValueAtTime(S.master.gain.value, now);
        S.master.gain.setTargetAtTime(0, now, 0.08);
      }
      return S.muted;
    },
    toggleMute() {
      return this.setMuted(!S.muted);
    },
    isMuted() {
      return S.muted;
    },
    /* { tension: 0..1, dark: lamp is out, over: the tape has been played } */
    setMood(next) {
      Object.assign(mood, next);
      if (next && "room" in next) setRoom();
    },
    setVideoDuck(on) {
      const flag = !!on;
      if (S.videoDucked === flag) return;
      S.videoDucked = flag;
      if (!S.ctx) return;
      applyDuck();
      const now = S.ctx.currentTime;
      S.air.gain.cancelScheduledValues(now);
      S.air.gain.setValueAtTime(S.air.gain.value, now);
      S.air.gain.setTargetAtTime(flag ? 0.15 : 1, now, 0.5);
    },
    play(name) {
      if (S.muted || document.hidden || !fx[name]) return;
      if (!S.started) this.init();
      if (!ensure() || S.ctx.state !== "running") return;
      lift = LIFT[name] || 1;
      try {
        fx[name]();
      } finally {
        lift = 1;
      }
    },
    sounds: Object.keys(fx),
  };

  window.addEventListener("room:change", (ev) => {
    const d = ev.detail;
    if (!d) return;
    mood.room = d.type === "ceiling" ? "ceiling" : String(d.wall);
    if (!S.ctx) return;
    setRoom();
    // A video in the gallery brings its own sound. Step out of its way.
    window.clearTimeout(S.videoCheckTimer);
    S.videoCheckTimer = window.setTimeout(() => {
      S.videoCheckTimer = 0;
      const video = !!document.querySelector("#room-view iframe");
      CubeAudio.setVideoDuck(video);
    }, 120);
  });

  // Nothing plays to an empty chair.
  document.addEventListener("visibilitychange", () => {
    if (!S.ctx || S.ctx.state === "closed") return;
    if (document.hidden) S.ctx.suspend().catch(() => {});
    else if (!S.muted && S.ctx.state !== "running") S.ctx.resume().catch(() => {});
  });

  window.CubeAudio = CubeAudio;
})();

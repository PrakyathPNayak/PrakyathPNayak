/* Live-generated soundscape for the four walls.
 * No audio files: drones, creaks, whispers, paper, keys, clock chimes and a
 * gramophone melody are synthesised with the Web Audio API.
 */
(() => {
  "use strict";

  const SAVE_MUTE = "shiny-cube-muted-v1";

  const S = {
    ctx: null,
    master: null,
    wet: null,
    dry: null,
    ambient: null,
    muted: false,
    started: false,
    scheduled: [],
  };

  try {
    S.muted = localStorage.getItem(SAVE_MUTE) === "1";
  } catch {
    S.muted = false;
  }

  const NOTE = {
    A2: 110,
    C3: 130.81,
    D3: 146.83,
    E3: 164.81,
    F3: 174.61,
    G3: 196,
    A3: 220,
    B3: 246.94,
    C4: 261.63,
    D4: 293.66,
    E4: 329.63,
    F4: 349.23,
    G4: 392,
    A4: 440,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    G5: 783.99,
  };

  function impulse(seconds, decay) {
    const rate = S.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = S.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function ensure() {
    if (S.ctx) {
      if (S.ctx.state === "suspended") S.ctx.resume().catch(() => {});
      return S.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      S.ctx = new AC();
    } catch {
      return null;
    }
    S.master = S.ctx.createGain();
    S.master.gain.value = S.muted ? 0 : 0.85;

    const comp = S.ctx.createDynamicsCompressor();
    comp.threshold.value = -22;
    comp.knee.value = 20;
    comp.ratio.value = 8;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;

    S.dry = S.ctx.createGain();
    S.dry.gain.value = 0.82;
    S.wet = S.ctx.createGain();
    S.wet.gain.value = 0.22;

    const verb = S.ctx.createConvolver();
    verb.buffer = impulse(2.2, 2.4);

    S.master.connect(comp);
    S.dry.connect(comp);
    S.wet.connect(verb);
    verb.connect(comp);
    comp.connect(S.ctx.destination);
    return S.ctx;
  }

  function connect(node, dryGain = 1, wetGain = 0.3) {
    const d = S.ctx.createGain();
    d.gain.value = dryGain;
    node.connect(d);
    d.connect(S.dry);
    if (wetGain > 0) {
      const w = S.ctx.createGain();
      w.gain.value = wetGain;
      node.connect(w);
      w.connect(S.wet);
    }
  }

  function tone(freq, dur = 0.2, type = "sine", gain = 0.05, when = 0, glide = null) {
    const ctx = ensure();
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    connect(g, 1, type === "sine" ? 0.4 : 0.18);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur = 0.3, freq = 1000, q = 0.8, gain = 0.04, when = 0, type = "bandpass") {
    const ctx = ensure();
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.35), t + dur);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    connect(g, 1, 0.35);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function ambientStart() {
    const ctx = ensure();
    if (!ctx || S.ambient) return;

    const group = ctx.createGain();
    group.gain.value = 0.0001;

    const low = ctx.createOscillator();
    low.type = "sine";
    low.frequency.value = 55;
    const low2 = ctx.createOscillator();
    low2.type = "sine";
    low2.frequency.value = 82.42;
    const lowGain = ctx.createGain();
    lowGain.gain.value = 0.022;
    low.connect(lowGain);
    low2.connect(lowGain);
    lowGain.connect(group);

    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.5;
    }
    const wind = ctx.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 260;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.055;
    wind.connect(lp);
    lp.connect(windGain);
    windGain.connect(group);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(lowGain.gain);

    // steady rain on a tiled roof
    const rainBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const rd = rainBuf.getChannelData(0);
    for (let i = 0; i < rd.length; i++) {
      rd[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0012 ? 1 : 0.34);
    }
    const rain = ctx.createBufferSource();
    rain.buffer = rainBuf;
    rain.loop = true;
    const rainBand = ctx.createBiquadFilter();
    rainBand.type = "bandpass";
    rainBand.frequency.value = 2300;
    rainBand.Q.value = 0.35;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.026;
    rain.connect(rainBand);
    rainBand.connect(rainGain);
    rainGain.connect(group);

    // analogue synth bed: three slightly detuned saws behind a slow filter
    const pad = ctx.createBiquadFilter();
    pad.type = "lowpass";
    pad.frequency.value = 190;
    pad.Q.value = 5;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.017;
    const saws = [55, 55.35, 65.6].map((f) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.connect(pad);
      return o;
    });
    pad.connect(padGain);
    padGain.connect(group);
    const sweep = ctx.createOscillator();
    sweep.frequency.value = 0.031;
    const sweepGain = ctx.createGain();
    sweepGain.gain.value = 95;
    sweep.connect(sweepGain);
    sweepGain.connect(pad.frequency);
    const extra = [rain, sweep, ...saws];
    extra.forEach((n) => n.start());

    group.connect(S.dry);
    const wetG = ctx.createGain();
    wetG.gain.value = 0.5;
    group.connect(wetG);
    wetG.connect(S.wet);

    low.start();
    low2.start();
    wind.start();
    lfo.start();
    group.gain.setTargetAtTime(0.9, ctx.currentTime, 2.5);

    S.ambient = { group, low, low2, wind, lfo, extra };
  }

  function ambientStop() {
    if (!S.ambient || !S.ctx) return;
    const a = S.ambient;
    a.group.gain.setTargetAtTime(0.0001, S.ctx.currentTime, 0.4);
    window.setTimeout(() => {
      try {
        a.low.stop();
        a.low2.stop();
        a.wind.stop();
        a.lfo.stop();
        a.extra.forEach((n) => n.stop());
      } catch {
        /* already stopped */
      }
    }, 1200);
    S.ambient = null;
  }

  const sfx = {
    click() {
      tone(520, 0.06, "triangle", 0.035);
      tone(780, 0.04, "sine", 0.015, 0.02);
    },
    paper() {
      noise(0.32, 2100, 1.2, 0.05);
    },
    page() {
      noise(0.45, 1300, 0.7, 0.045);
      tone(180, 0.18, "sine", 0.012, 0.03);
    },
    key() {
      tone(1760, 0.18, "triangle", 0.04);
      tone(2460, 0.12, "sine", 0.02, 0.015);
      noise(0.14, 3200, 2, 0.02);
    },
    lock() {
      noise(0.08, 900, 2, 0.06);
      tone(140, 0.16, "square", 0.02, 0.02);
      tone(90, 0.22, "sine", 0.03, 0.08);
    },
    error() {
      tone(150, 0.28, "sawtooth", 0.03, 0, 92);
      noise(0.18, 300, 0.6, 0.025, 0.02);
    },
    chime() {
      [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C5 * 2].forEach((f, i) =>
        tone(f, 1.4, "sine", 0.035, i * 0.09),
      );
    },
    success() {
      [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5].forEach((f, i) =>
        tone(f, 0.8, "triangle", 0.03, i * 0.08),
      );
    },
    tick() {
      noise(0.04, 2400, 3, 0.025);
      tone(1200, 0.03, "square", 0.008);
    },
    glitch() {
      for (let i = 0; i < 6; i++) {
        tone(80 + Math.random() * 900, 0.06, "square", 0.02, i * 0.035);
      }
      noise(0.5, 1800, 0.4, 0.035);
    },
    whisper() {
      noise(1.5, 1100, 6, 0.035);
      noise(1.1, 700, 9, 0.025, 0.2);
      tone(70, 1.6, "sine", 0.02, 0, 60);
    },
    knock() {
      tone(62, 0.24, "sine", 0.07);
      noise(0.1, 220, 1.2, 0.04);
      tone(58, 0.24, "sine", 0.06, 0.34);
      noise(0.1, 200, 1.2, 0.035, 0.34);
    },
    thunder() {
      noise(3.6, 170, 0.3, 0.16, 0, "lowpass");
      noise(1.3, 420, 0.4, 0.05, 0.05, "lowpass");
      tone(44, 2.8, "sine", 0.07, 0.1, 27);
    },
    creak() {
      tone(176, 0.5, "sawtooth", 0.012, 0, 128);
      tone(231, 0.34, "sawtooth", 0.009, 0.3, 190);
      noise(0.5, 640, 9, 0.03, 0.05);
    },
    dread() {
      [49, 51.9, 73.4].forEach((f) => tone(f, 4.5, "sawtooth", 0.02, 0, f * 0.94));
      noise(3, 900, 5, 0.02, 0.3);
      tone(176, 0.5, "sawtooth", 0.012, 0.2, 128);
    },
    shard() {
      tone(880, 0.5, "sine", 0.025);
      tone(1320, 0.4, "sine", 0.015, 0.02);
      noise(0.35, 2600, 2, 0.02, 0.02);
    },
    assemble() {
      [NOTE.A3, NOTE.C4, NOTE.E4, NOTE.A4].forEach((f, i) => tone(f, 1.2, "sine", 0.03, i * 0.12));
      noise(1.2, 500, 0.5, 0.025);
    },
    gramophone() {
      const melody = [
        [NOTE.A3, 0],
        [NOTE.C4, 0.34],
        [NOTE.E4, 0.68],
        [NOTE.D4, 1.02],
        [NOTE.C4, 1.36],
        [NOTE.A3, 1.7],
        [NOTE.E4, 2.04],
        [NOTE.D4, 2.5],
        [NOTE.C4, 2.84],
        [NOTE.A3, 3.18],
      ];
      for (const [f, t] of melody) {
        tone(f, 0.5, "triangle", 0.035, t);
        tone(f * 2, 0.25, "sine", 0.009, t);
      }
      for (let i = 0; i < 14; i++) noise(0.03, 3000, 2, 0.006, i * 0.26);
      noise(0.8, 600, 0.4, 0.012, 3.2);
    },
    ending() {
      tone(55, 6, "sine", 0.05);
      [NOTE.A3, NOTE.E4, NOTE.C5, NOTE.B4, NOTE.G4].forEach((f, i) =>
        tone(f, 3.4, "sine", 0.026, 0.6 + i * 0.55),
      );
      noise(4, 700, 0.4, 0.02, 0.4);
    },
  };

  const CubeAudio = {
    init() {
      const ctx = ensure();
      if (!ctx) return false;
      if (!S.started) {
        S.started = true;
        ambientStart();
      }
      return true;
    },
    startAmbient() {
      ensure();
      ambientStart();
    },
    stopAmbient() {
      ambientStop();
    },
    setMuted(m) {
      S.muted = !!m;
      try {
        localStorage.setItem(SAVE_MUTE, S.muted ? "1" : "0");
      } catch {
        /* storage may be unavailable */
      }
      if (S.master && S.ctx) {
        S.master.gain.setTargetAtTime(S.muted ? 0 : 0.85, S.ctx.currentTime, 0.2);
      }
      return S.muted;
    },
    toggleMute() {
      return this.setMuted(!S.muted);
    },
    isMuted() {
      return S.muted;
    },
    play(name) {
      if (S.muted) return;
      ensure();
      const fn = sfx[name];
      if (fn) fn();
    },
    tone,
    note: NOTE,
  };

  window.CubeAudio = CubeAudio;
})();

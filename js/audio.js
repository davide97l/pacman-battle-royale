// Pacman Battle Royale 2 — Modern
// Procedural music engine (Web Audio API).
// The original game picked 1 of 14 tracks at random at the start of every match.
// This engine synthesizes 14 distinct synthwave/arcade tracks and behaves the same way.

const NUM_TRACKS = 14;

// Deterministic RNG so every track always sounds the same
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SCALES = [
  [0, 2, 3, 5, 7, 8, 10],  // natural minor
  [0, 2, 3, 5, 7, 9, 10],  // dorian
  [0, 1, 3, 5, 7, 8, 10],  // phrygian
  [0, 2, 3, 5, 7, 8, 11],  // harmonic minor
  [0, 2, 4, 5, 7, 9, 10],  // mixolydian
];

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

function buildTrack(index) {
  const rnd = mulberry32(index * 7919 + 12345);
  const bpm = Math.round(96 + rnd() * 40);            // 96..136
  const root = 33 + Math.floor(rnd() * 8);            // A1..F2
  const scale = SCALES[Math.floor(rnd() * SCALES.length)];
  const bars = 8;                                      // 8 bars loop
  const stepsPerBar = 16;                              // 16th notes
  const totalSteps = bars * stepsPerBar;
  const stepDur = 60 / bpm / 4;

  // Bass progression: 1 bar per chord (root, third, seventh of scale)
  const prog = [];
  const degs = [0, 0, 3, 2, 0, 5, 3, 4];
  for (let b = 0; b < bars; b++) {
    const deg = degs[b % degs.length];
    prog.push({
      deg,
      rootMidi: root + scale[deg % scale.length] + Math.floor(deg / scale.length) * 12,
    });
  }

  // Lead melody: random walk on the scale (2 octaves up)
  const melody = [];
  let mi = 2 + Math.floor(rnd() * 3);
  for (let s = 0; s < totalSteps; s++) {
    const r = rnd();
    if (r < 0.42) melody.push(null); // rest
    else {
      if (r < 0.62) mi += rnd() < 0.5 ? 1 : -1;
      else if (r < 0.72) mi += rnd() < 0.5 ? 2 : -2;
      else mi += rnd() < 0.5 ? 3 : -3;
      mi = Math.max(0, Math.min(scale.length * 2 - 1, mi));
      melody.push(scale[mi % scale.length] + Math.floor(mi / scale.length) * 12);
    }
  }

  // Arp pattern (8th notes) derived from the current chord
  const arp = [];
  for (let b = 0; b < bars; b++) {
    const { deg } = prog[b];
    const notes = [0, 1, 2, 3, 4].map(
      (o) => root + scale[(deg + o * 2) % scale.length] + Math.floor((deg + o * 2) / scale.length) * 12 + 12
    );
    const seq = [0, 1, 2, 1, 3, 2, 1, 2];
    for (let k = 0; k < stepsPerBar / 2; k++) arp.push(notes[seq[k % seq.length]]);
  }

  return { bpm, root, scale, bars, stepsPerBar, totalSteps, stepDur, prog, melody, arp };
}

export class MusicEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.trackGain = null;
    this.schedulerId = null;
    this.nextStep = 0;
    this.step = 0;
    this.track = null;
    this.noiseBuf = null;
    this.delay = null;
    this.current = -1;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
      // noise buffer
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return true;
  }

  get trackCount() {
    return NUM_TRACKS;
  }

  // Start a random track (like the original: one random track, looped)
  startRandom() {
    if (!this.ensure()) return;
    this.stop();
    this.current = Math.floor(Math.random() * NUM_TRACKS);
    this.track = buildTrack(this.current);
    this.trackGain = this.ctx.createGain();
    this.trackGain.gain.value = 1;
    // echo
    this.delay = this.ctx.createDelay(1.0);
    this.delay.delayTime.value = (60 / this.track.bpm) * 0.75;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.32;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.35;
    this.delay.connect(fb);
    fb.connect(this.delay);
    this.delay.connect(wet);
    wet.connect(this.trackGain);
    this.trackGain.connect(this.master);

    this.step = 0;
    this.nextStep = this.ctx.currentTime + 0.06;
    this.schedulerId = setInterval(() => this.schedule(), 25);
  }

  stop() {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.trackGain && this.ctx) {
      const g = this.trackGain;
      g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      setTimeout(() => {
        try { g.disconnect(); } catch (e) { /* noop */ }
      }, 400);
      this.trackGain = null;
    }
    this.delay = null;
  }

  schedule() {
    if (!this.ctx || !this.track) return;
    while (this.nextStep < this.ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextStep);
      this.nextStep += this.track.stepDur;
      this.step = (this.step + 1) % this.track.totalSteps;
    }
  }

  // ---- voices -----------------------------------------------------------
  playStep(s, t) {
    const tr = this.track;
    const bar = Math.floor(s / tr.stepsPerBar);
    const pos = s % tr.stepsPerBar;
    const chord = tr.prog[bar];

    // kick on every beat
    if (pos % 4 === 0) this.kick(t);
    // snare on beats 2 and 4
    if (pos % 8 === 4) this.snare(t);
    // hats on off-beats
    if (pos % 2 === 1) this.hat(t, 0.05 + 0.04 * (pos % 4 === 3 ? 1 : 0));

    // bass on 8th notes
    if (pos % 2 === 0) {
      const f = midiToFreq(chord.rootMidi - 12);
      this.bass(t, f, tr.stepDur * 2 * 0.92);
    }

    // arp on 8th notes
    const arpNote = tr.arp[bar * 8 + (pos >> 1)];
    if (arpNote !== undefined && pos % 2 === 1) {
      this.pluck(t, midiToFreq(arpNote), tr.stepDur * 0.9);
    }

    // lead
    const lead = tr.melody[s];
    if (lead !== null) {
      this.lead(t, midiToFreq(chord.rootMidi + 12 + lead), tr.stepDur * (rndGate() ? 2 : 1));
    }

    // pad chord at the start of each bar
    if (pos === 0) {
      const freqs = [0, 2, 4].map(
        (o) => midiToFreq(chord.rootMidi + scaleNote(tr, chord.deg, o))
      );
      this.pad(t, freqs, tr.stepDur * tr.stepsPerBar * 1.6);
    }
  }

  env(t, dur, peak = 0.3, attack = 0.005, curve = 4) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.trackGain);
    g.connect(this.delay ? this.delay : this.trackGain);
    return g;
  }

  kick(t) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g);
    g.connect(this.trackGain);
    o.start(t);
    o.stop(t + 0.3);
  }

  snare(t) {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.trackGain);
    n.start(t);
    n.stop(t + 0.2);
    const o = this.ctx.createOscillator();
    o.frequency.value = 190;
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.35, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(og);
    og.connect(this.trackGain);
    o.start(t);
    o.stop(t + 0.1);
  }

  hat(t, vol) {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    n.connect(hp);
    hp.connect(g);
    g.connect(this.trackGain);
    n.start(t);
    n.stop(t + 0.06);
  }

  bass(t, freq, dur) {
    const o = this.ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = freq;
    const sub = this.ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = freq / 2;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(250, t + dur);
    const g = this.env(t, dur, 0.42, 0.004);
    const sg = this.ctx.createGain();
    sg.gain.value = 0.5;
    o.connect(lp);
    sub.connect(sg);
    sg.connect(lp);
    lp.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
    sub.start(t);
    sub.stop(t + dur + 0.05);
  }

  pluck(t, freq, dur) {
    const o = this.ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 4200;
    const g = this.env(t, dur, 0.16, 0.004);
    o.connect(lp);
    lp.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  lead(t, freq, dur) {
    const o = this.ctx.createOscillator();
    o.type = "square";
    o.frequency.value = freq;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    const g = this.env(t, dur, 0.11, 0.01);
    o.connect(lp);
    lp.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  pad(t, freqs, dur) {
    for (const f of freqs) {
      for (const det of [-6, 6]) {
        const o = this.ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        o.detune.value = det;
        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 1100;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.05, t + 0.4);
        g.gain.setValueAtTime(0.05, t + dur * 0.6);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(lp);
        lp.connect(g);
        g.connect(this.trackGain);
        o.start(t);
        o.stop(t + dur + 0.1);
      }
    }
  }
}

function scaleNote(tr, deg, offset) {
  const steps = offset * 2;
  return tr.scale[(deg + steps) % tr.scale.length] + Math.floor((deg + steps) / tr.scale.length) * 12;
}

let gate = 0;
function rndGate() {
  gate = (gate + 1) % 7;
  return gate !== 5; // mostly long notes, occasional short one
}

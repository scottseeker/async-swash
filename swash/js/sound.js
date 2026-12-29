'use strict';
// Every sound is made here in code and the tunes were written for this game.
// Pops are always notes of the tune that is playing, so a long chain plays a run in key.
const Sound = (() => {
  let ac, out, mus, fx, buf, timer = 0, now = null, next = 0, pos = 0, rush = 0, last = {};
  const MUS = .3, FX = 2.2, on = { fx: true, mus: true }, hz = m => 440 * 2 ** ((m - 69) / 12);
  const note = i => SONGS[now?.song || 'neon'].pent[i % 5] + 12 * Math.floor(i / 5) + (now?.key || 0);
  const low = i => note(i) - (note(0) > 64 ? 12 : 0); // the same notes for matches, kept out of the shrill end whatever key the tune is in

  function wake() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // without this an iPhone's silent switch mutes the whole game
      try { ac = new A(); } catch { return; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 6; comp.attack.value = .002; comp.release.value = .12; const half = ac.createGain(), soft = ac.createWaveShaper(); half.gain.value = .5; soft.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2) * .98); soft.oversample = '2x'; comp.connect(half).connect(soft).connect(ac.destination); // rounds off the loudest peaks instead of crackling
      out = ac.createGain(); out.gain.value = .9; out.connect(comp); mus = ac.createGain(); mus.gain.value = on.mus ? MUS : 0; mus.connect(out); fx = ac.createGain(); fx.gain.value = on.fx ? FX : 0; fx.connect(out);
      buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    if (now && !timer) { next = ac.currentTime + .08; timer = setInterval(beat, 50); }
  }
  const env = (a, at, len, g, rise = .005) => { a.gain.setValueAtTime(.0001, at); a.gain.linearRampToValueAtTime(g, at + rise); a.gain.exponentialRampToValueAtTime(.0001, at + len); };
  function tone(to, f, at, len, type, g, f2, rise) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + len); env(a, at, len, g, rise); o.connect(a).connect(to); o.start(at); o.stop(at + len + .02); return o; }
  function hiss(to, at, len, f, q, g, type = 'bandpass', f2) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, at); if (f2) b.frequency.exponentialRampToValueAtTime(f2, at + len); b.Q.value = q; env(a, at, len, g, Math.min(.02, len * .3)); s.connect(b).connect(a).connect(to); s.start(at, Math.random() * .5); s.stop(at + len + .02); }
  function reed(to, f, at, len, g, cut, cut2, spread = 7, type = 'sawtooth') { const a = ac.createGain(), b = ac.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = 5; b.frequency.setValueAtTime(cut, at); b.frequency.exponentialRampToValueAtTime(cut2, at + len); env(a, at, len, g, .008); b.connect(a).connect(to); for (const d of spread ? [-spread, spread] : [0]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = d; o.connect(b); o.start(at); o.stop(at + len + .02); } }
  const ring = (at, f, ratios, len, g, type = 'sine') => ratios.forEach((r, i) => tone(fx, f * r, at, len * (1 - i * .13), type, g / (1 + i * .5)));
  const thump = (at, f, g, len = .28) => tone(fx, f, at, len, 'sine', g, f * .3);

  const duck = (k, len) => { if (!on.mus) return; const t = ac.currentTime, g = mus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(MUS * k, t, .015); g.setTargetAtTime(MUS, t + len, .18); }; // the music steps back for the big moments

  // ---- One signature sound each. p lifts it in semitones, g is how hard it hits ----
  const up = p => 2 ** (p / 12);
  const SIG = {
    vex(t, p, g) { g *= 1.5; reed(fx, 110 * up(p), t, .3, .3 * g, 500, 5200, 14); tone(fx, 220 * up(p), t, .26, 'sawtooth', .1 * g, 880 * up(p)); thump(t, 150, .4 * g); },                                     // an engine catching
    rook(t, p, g) { hiss(fx, t, .2, 2600, 2, .3 * g, 'bandpass', 9000); ring(t + .05, 1480 * up(p), [1, 1.51, 2.27, 3.1], .7, .13 * g); tone(fx, 370 * up(p), t + .05, .2, 'triangle', .22 * g); },   // a blade leaving its sheath
    sable(t, p, g) { for (const [d, a, b] of [[0, 500, 2600], [.09, 2400, 600], [.17, 700, 3200]]) { hiss(fx, t + d, .085, a * up(p * .5), 3, .5 * g, 'bandpass', b * up(p * .5)); tone(fx, a * .4, t + d, .08, 'sawtooth', .09 * g, b * .4); } thump(t + .26, 170, .45 * g); hiss(fx, t + .26, .1, 1900, .8, .3 * g); }, // a record scratch, then the drop
    gristle(t, p, g) { ring(t, 176 * up(p), [1, 1.48, 2.13, 2.94, 4.2], .55, .17 * g, 'square'); thump(t, 120, .7 * g, .32); hiss(fx, t, .12, 900, .7, .4 * g); },                                   // a girder hitting the floor
    ion(t, p, g) { g *= 1.6; [0, 7, 12, 19].forEach((s, i) => tone(fx, 330 * up(p + s), t + i * .035, .09, 'square', .13 * g)); tone(fx, 1900 * up(p), t + .14, .3, 'sawtooth', .1 * g, 260); hiss(fx, t + .14, .2, 5200, 1, .18 * g, 'highpass'); }, // power up, then a beam
    calyx(t, p, g) { tone(fx, 1500 * up(p), t, .12, 'sine', .3 * g, 210); hiss(fx, t + .1, .06, 3800, .7, .65 * g); [0, 3, 6, 9].forEach((s, i) => reed(fx, 196 * up(p + s), t + .1 + i * .02, .5, .07 * g, 2200, 500, 9)); },             // a vine whip and a bad chord
    orin(t, p, g) { g *= 1.5; for (let i = 0; i < 4; i++) tone(fx, 1240 * up(p), t + i * .12, .24, 'sine', .3 * g * .55 ** i, 420 * up(p)); tone(fx, 78, t, .5, 'triangle', .3 * g, 52); },                      // a signal with an echo
    kestrel(t, p, g) { thump(t, 135, .85 * g, .5); hiss(fx, t, .4, 1500, .6, .5 * g, 'lowpass', 160); for (const s of [0, 7, 12]) reed(fx, 147 * up(p + s), t + .06, .42, .1 * g, 700, 2400, 5); },   // a cannon and a horn
    axel(t, p, g) { reed(fx, 92 * up(p), t, .42, .34 * g, 380, 3000, 20); tone(fx, 138 * up(p), t, .2, 'sawtooth', .12 * g, 300 * up(p)); tone(fx, 300 * up(p), t + .2, .2, 'sawtooth', .1 * g, 190 * up(p)); hiss(fx, t + .02, .3, 1500, 4, .4 * g, 'bandpass', 900); },      // tyres, then second gear
    ondine(t, p, g) { g *= 1.4; [0, 4, 7, 11].forEach((s, i) => { tone(fx, 294 * up(p + s), t + i * .07, .55, 'sine', .2 * g, undefined, .04); tone(fx, 588 * up(p + s), t + i * .07, .3, 'triangle', .05 * g); }); hiss(fx, t, .5, 700, .7, .16 * g, 'bandpass', 2600); },         // a harp under a wave
    lux(t, p, g) { hiss(fx, t, .05, 4200, 2, .4 * g); ring(t + .04, 784 * up(p), [1, 1.5, 2.02, 2.76], .8, .17 * g); reed(fx, 196 * up(p), t + .04, .4, .12 * g, 500, 1900, 6); thump(t, 130, .35 * g); },                                                                  // the case clicks open
    soren(t, p, g) { for (const d of [0, .03, .075]) hiss(fx, t + d, .045, 3000 - d * 12000, 1.4, .55 * g); ring(t + .09, 554 * up(p), [1, 1.34, 2.05, 2.9], .8, .16 * g, 'triangle'); thump(t + .07, 120, .55 * g, .4); }                                                       // ice cracks, a blade comes free
  };
  // ---- Shouts: a breath, then a buzz through two mouth-shaped filters ----
  const VOWEL = { a: [760, 1220], o: [480, 880], e: [540, 1800], u: [340, 760] };
  const VOICE = { vex: { f: 232, v: 'a' }, rook: { f: 98, v: 'o', q: 8 }, sable: { f: 124, v: 'a', rough: 31 }, gristle: { f: 68, v: 'o', rough: 24, loud: 1.5 }, ion: { f: 110, v: 'e', wave: 'square', flat: 1, loud: .7 }, calyx: { f: 208, v: 'e', rough: 42, air: 1 }, orin: { f: 116, v: 'u', q: 9, loud: 1.4, flat: 1 }, kestrel: { f: 150, v: 'a', loud: 1.1 },
    axel: { f: 122, v: 'a', loud: 1.15 }, ondine: { f: 262, v: 'a', q: 7, air: 1 }, lux: { f: 196, v: 'o', q: 6, air: 1, loud: 1.2 }, soren: { f: 104, v: 'e', q: 7, loud: 1.2 } };
  const CALL = { // what each of them says to a combo: [when, how high, how long, how hard]
    vex: [[0, 0, .1, .7], [.13, 4, .26, 1]], rook: [[0, 0, .1, .8], [.14, -2, .32, 1]], sable: [[0, 2, .09, .9], [.12, 2, .09, .9], [.24, -1, .24, 1]], gristle: [[0, 3, .42, 1.1]],
    ion: [[0, 0, .08, .9], [.1, 5, .08, .9], [.2, 12, .16, .8]], calyx: [[0, 5, .09, .8], [.11, 3, .09, .8], [.22, 0, .28, 1]], orin: [[0, 3, .16, 1], [.2, 3, .16, .55], [.4, 3, .16, .3]], kestrel: [[0, -2, .12, .8], [.15, 3, .34, 1]],
    axel: [[0, 0, .08, .9], [.1, 0, .08, .9], [.2, 5, .32, 1]], ondine: [[0, 0, .13, .8], [.14, 4, .13, .8], [.28, 7, .34, .9]], lux: [[0, 3, .16, .8], [.2, -2, .34, 1]], soren: [[0, -3, .13, .9], [.17, 0, .36, 1]]
  };
  function shout(id, t, s, len, g, fall = .72) {
    const v = VOICE[id], f = v.f * up(s), o = ac.createOscillator(), a = ac.createGain(), m = ac.createGain(); o.type = v.wave || 'sawtooth'; o.frequency.setValueAtTime(f * (v.flat ? 1 : 1.08), t); if (!v.flat) o.frequency.exponentialRampToValueAtTime(f * fall, t + len);
    env(a, t + .02, len, g * .72 * (v.loud || 1), .02); hiss(fx, t, .07 + (v.air ? len * .7 : 0), VOWEL[v.v][1], 1.2, .22 * g);
    if (v.rough) { const l = ac.createOscillator(), k = ac.createGain(); l.type = 'triangle'; l.frequency.value = v.rough; k.gain.value = .5; l.connect(k).connect(m.gain); l.start(t); l.stop(t + len + .05); }
    VOWEL[v.v].forEach((F, i) => { const b = ac.createBiquadFilter(), k = ac.createGain(); b.type = 'bandpass'; b.Q.value = v.q || 5; b.frequency.value = F; k.gain.value = i ? .8 : 1.3; o.connect(b).connect(k).connect(a); }); a.connect(m).connect(fx); o.start(t); o.stop(t + len + .06);
  }
  const DO = {
    pick(id, t) { SIG[id](t, 0, .95); shout(id, t + .16, 2, .24, .8); }, go(id, t) { shout(id, t, 4, .2, .7); },
    link(id, t, n) { SIG[id](t, Math.min(7, n - 2), Math.min(1, .4 + n * .1)); shout(id, t + .16, Math.min(5, n - 1), .2, .8); },
    combo(id, t, n) { const up = Math.min(3, (n - 4) * .75) + Math.random() - .5; for (const [d, s, len, g] of CALL[id]) shout(id, t + .04 + d, s + up, len, g * 1.5); if (n > 5) SIG[id](t + .3, 0, .7); },
    big(id, t, n) { SIG[id](t, 5, 1); for (let i = 0, k = Math.min(3, n - 2); i < k; i++) shout(id, t + .12 + i * .17, i * 3, i === k - 1 ? .34 : .13, .85); },
    danger(id, t) { shout(id, t, 5, .15, .7, 1.25); }, lose(id, t) { shout(id, t + .1, 2, .7, .9, .42); }, win(id, t) { SIG[id](t + .75, 0, .8); [0, 4, 7].forEach((s, i) => shout(id, t + .85 + i * .16, s, i === 2 ? .4 : .13, .85)); }
  };

  // ---- Tunes: drums and bass are 16 steps, chords one a bar, lead 8 bars ----
  const bars = s => s.trim().split(/\s+/).map(v => v === '.' ? 0 : +v), C5 = [60, 62, 64, 67, 69], F5 = [65, 67, 69, 72, 74];
  const SONGS = {
    neon: { bpm: 122, swing: 0, pent: C5, kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx', bass: 'r.r.r.r.r.r.r.o.', comp: 'x..x..x.........', chord: [[45, 60, 64, 69], [41, 60, 65, 69], [48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 60, 65, 69], [38, 57, 62, 65], [40, 59, 64, 68]], lead: bars(`
      76 . . 72 . . 69 . 72 . 74 . 76 . . .   77 . . 76 . . 72 . 69 . . . . . 72 .   76 . . 79 . . 76 . 74 . 72 . 74 . . .   74 . . 71 . . 67 . 71 . 74 . . . . .
      81 . . 76 . . 72 . 76 . 81 . 79 . 76 .   77 . . 81 . . 77 . 72 . . . 77 . 76 .   74 . 77 . . 74 . . 81 . . 77 . 74 . .   71 . 76 . 80 . . 76 . . 71 . 68 . . .`) },
    strut: { bpm: 104, swing: .22, pent: C5, kick: 'x..x..x...x.....', snare: '....x..-....x..-', hat: 'x.x.x.x.x.x.x.xx', bass: 'r..r..o..r.5..o.', comp: '..x....x..x.....', chord: [[36, 58, 64, 67], [36, 58, 64, 67], [41, 57, 60, 63], [36, 58, 64, 67], [46, 58, 62, 65], [41, 57, 60, 63], [43, 59, 62, 65], [43, 59, 62, 65]], lead: bars(`
      . . 72 . 70 . 67 . . 70 . . 72 . . .   . . 72 . 75 . 76 . . 72 . 70 . 67 . .   . . 75 . 77 . 75 . 72 . . 69 . . . .   . . 72 . 70 . 67 . . . . 64 67 . . .
      . . 74 . 77 . . 74 . 70 . . 74 . . .   . . 75 . 72 . . 69 . 72 . . 75 . . .   74 . 74 . . 77 . . 79 . . 77 . 74 . .   71 . . . . 74 . . 77 . 74 . 71 . 67 .`) },
    drift: { bpm: 94, swing: .14, pent: F5, kick: 'x.......x.x.....', snare: '....x.......x...', hat: '..x..x..x..x..x.', bass: 'r.....5...r...o.', comp: 'x.......x.......', chord: [[41, 57, 60, 64], [45, 55, 60, 64], [46, 57, 62, 65], [48, 58, 62, 64], [41, 57, 60, 64], [38, 57, 60, 65], [43, 58, 62, 65], [48, 58, 62, 64]], lead: bars(`
      77 . . 72 . . 74 . 77 . . 79 . . . .   76 . . 72 . . 69 . 72 . . . . . 70 .   74 . . 70 . . 72 . 74 . 77 . 74 . . .   72 . 74 . 76 . . 79 . . 76 . 72 . . .
      81 . . 79 . . 77 . 72 . . 77 . . . .   77 . . 74 . . 69 . 74 . . . . . 72 .   70 . . 74 . . 79 . 77 . 74 . 70 . . .   72 . 76 . 79 . . 76 . . 74 . 76 . . .`) },
    dash: { bpm: 134, swing: 0, pent: F5, kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: 'r.rrr.rrr.rro.5r', comp: 'x.....x...x.....', chord: [[38, 57, 62, 65], [38, 57, 60, 65], [46, 58, 62, 65], [48, 60, 64, 67], [43, 58, 62, 67], [38, 57, 62, 65], [45, 57, 61, 64], [45, 57, 61, 67]], lead: bars(`
      74 . . 77 . . 74 . 81 . 79 . 77 . 76 .   74 . . 69 . . 74 . 77 . 76 . 74 . 72 .   70 . . 74 . . 77 . 82 . 81 . 77 . 74 .   79 . . 76 . . 72 . 76 . 79 . 84 . 82 .
      82 . . 79 . . 74 . 79 . 82 . 81 . 79 .   81 . . 77 . . 74 . 77 . 81 . 79 . 77 .   76 . . 73 . . 69 . 73 . 76 . 79 . 76 .   73 . 76 . 79 . 82 . 81 . . . . . . .`) },
    velvet: { bpm: 106, swing: .12, pent: C5, kick: 'x.....x.x.....x.', snare: '....-..-....x..-', hat: 'x.xxx.xxx.xxx.xx', bass: 'r.....5.r.....o.', comp: '..x..x....x..x..', chord: [[45, 60, 64, 67], [38, 60, 65, 69], [43, 59, 62, 65], [48, 59, 64, 67], [41, 57, 60, 64], [47, 57, 62, 65], [40, 56, 62, 64], [45, 60, 64, 69]], lead: bars(`
      . . 76 . . 77 76 . 72 . . . 69 . 71 .   72 . . 74 . . 77 . 76 . 74 . . . . .   . . 74 . . 76 74 . 71 . . . 67 . 69 .   71 . . 72 . . 76 . 74 . 71 . . . . .
      . . 72 . . 74 72 . 69 . . . 65 . 67 .   69 . . 71 . . 74 . 77 . 74 . . . 71 .   68 . . 71 . . 74 . 76 . 74 . 71 . 68 .   69 . . . 72 . . 76 . . . . . . . .`) },
    night: { bpm: 120, swing: 0, pent: [64, 67, 69, 71, 74], kick: 'x...x...x...x...', snare: '....x.......x..x', hat: '..x...x...x...x.', bass: 'r.rr.rr.r.rr.ro.', comp: 'x.....x.....x...', chord: [[40, 59, 64, 67], [48, 60, 64, 67], [43, 59, 62, 67], [38, 57, 62, 66], [40, 59, 64, 67], [48, 60, 64, 67], [45, 60, 64, 69], [47, 57, 63, 66]], lead: bars(`
      71 . . . 76 . . . 74 . 71 . 67 . . .   72 . . . 76 . . 74 . . 72 . 67 . . .   74 . . 71 . . 74 . 79 . . 78 . . 74 .   78 . . 76 . . 74 . 69 . . . . . . .
      71 . . . 76 . . . 78 . 79 . 83 . . .   84 . . 83 . . 79 . 76 . . . 79 . . .   81 . . 79 . . 76 . 72 . . 76 . . 81 .   83 . . 81 . . 78 . 75 . . . 78 . . .`) }
  };
  const THEME = { vex: { song: 'neon', key: 0, lead: 'saw' }, rook: { song: 'dash', key: -3, bpm: 118, lead: 'pluck' }, sable: { song: 'strut', key: 0, lead: 'vibes' }, gristle: { song: 'strut', key: -4, bpm: 112, lead: 'horn' }, ion: { song: 'neon', key: 3, bpm: 134, lead: 'pulse' }, calyx: { song: 'dash', key: 1, bpm: 130, lead: 'organ' }, orin: { song: 'drift', key: 0, lead: 'vibes' }, kestrel: { song: 'drift', key: 4, bpm: 114, lead: 'horn' },
    axel: { song: 'night', key: -2, lead: 'saw' }, ondine: { song: 'velvet', key: -2, bpm: 96, lead: 'flute' }, lux: { song: 'velvet', key: 0, bpm: 112, lead: 'vibes' }, soren: { song: 'night', key: -4, bpm: 102, lead: 'pulse' } };
  const LEAD = {
    saw(f, t, g) { reed(mus, f, t, .3, .17 * g, 3600, 900, 9); }, pulse(f, t, g) { reed(mus, f, t, .2, .13 * g, 4200, 1200, 5, 'square'); }, horn(f, t, g) { reed(mus, f / 2, t, .26, .24 * g, 700, 2100, 4); },
    pluck(f, t, g) { tone(mus, f, t, .3, 'triangle', .3 * g); tone(mus, f * 2, t, .16, 'sawtooth', .05 * g); }, vibes(f, t, g) { tone(mus, f, t, .6, 'sine', .32 * g); tone(mus, f * 4, t, .12, 'sine', .07 * g); }, flute(f, t, g) { tone(mus, f, t, .42, 'sine', .34 * g, undefined, .03); tone(mus, f * 1.004, t, .4, 'triangle', .09 * g, undefined, .04); hiss(mus, t, .05, 2600, 1, .05 * g); }, organ(f, t, g) { for (const [r, k] of [[.5, .16], [1, .16], [1.5, .07], [2, .08]]) tone(mus, f * r, t, .24, 'sine', k * g, 0, .015); }
  };
  function beat() {
    if (!ac || !now || ac.state !== 'running') return; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .18) {
      const s = SONGS[now.song], six = 60 / ((now.bpm || s.bpm) * (1 + rush * .08)) / 4, i = pos % 128, b = i % 16, ch = s.chord[i >> 4], at = next + (b % 2 ? six * s.swing : 0), k = now.key, round = Math.floor(pos / 128) % 2, n = s.lead[i];
      if (n) { LEAD[now.lead](hz(n + k), at, 1); LEAD[now.lead](hz(n + k), at + six * 3, .28); if (round) LEAD.pluck(hz(n + k - 12), at, .45); }
      const r = { r: 0, o: 12, 5: 7 }[s.bass[b]]; if (r !== undefined) reed(mus, hz(ch[0] + k + r), at, six * 1.7, .34, 900, 160, 0);
      if (s.comp[b] === 'x') for (let j = 1; j < 4; j++) reed(mus, hz(ch[j] + k), at, now.song === 'drift' ? six * 7 : .16, .055, 1800, 700, 6);
      if (s.kick[b] === 'x') tone(mus, 150, at, .2, 'sine', .75, 42); if (s.snare[b] !== '.') { const g = s.snare[b] === 'x' ? 1 : .3; hiss(mus, at, .15, 1900, .7, .42 * g); tone(mus, 210, at, .09, 'triangle', .25 * g, 140); } if (s.hat[b] === 'x') hiss(mus, at, b % 4 === 2 ? .07 : .035, 8500, .8, .11, 'highpass');
      next += six; pos++;
    }
  }
  const ok = (k, gap) => { if (!ac || !on.fx || ac.state !== 'running') return 0; const t = ac.currentTime; if (last[k] && t - last[k] < gap) return 0; last[k] = t; return t + .001; };

  return {
    calls: CALL, wake, say(id, what, n) { const t = ok('say ' + what, .12); if (t && SIG[id]) DO[what](id, t, n); },
    theme(id) { if (now !== THEME[id]) { now = THEME[id]; pos = 0; if (ac) next = ac.currentTime + .12; } if (ac) wake(); },
    hush() { clearInterval(timer); timer = 0; }, unhush() { if (ac) wake(); }, rush(v) { rush = v; },
    set(k, v) { on[k] = v; if (k === 'mus') globalThis.asyncLabs?.volume(+v); /* the film before the game */ if (ac) (k === 'fx' ? fx : mus).gain.setTargetAtTime(v ? (k === 'fx' ? FX : MUS) : 0, ac.currentTime, .03); },
    tap() { const t = ok('tap', .02); if (t) { tone(fx, 660, t, .06, 'square', .2, 990); hiss(fx, t, .04, 3000, 1, .4); } },
    grab() { const t = ok('grab', .03); if (t) { tone(fx, 360, t, .07, 'triangle', .6, 620); hiss(fx, t, .035, 4200, 1.5, .4); } },
    swap() { const t = ok('swap', .03); if (t) { hiss(fx, t, .09, 1400, 1.4, 1.1, 'bandpass', 3800); tone(fx, 520, t + .015, .08, 'triangle', .5, 290); } },
    land() { const t = ok('land', .05); if (t) { tone(fx, 170, t, .11, 'sine', .7, 70); tone(fx, 430, t, .07, 'triangle', .5, 190); hiss(fx, t, .05, 900, .8, .5); } },
    pop(n, q) { const t = ok('pop', .02); if (!t) return; const f = hz(low(2 + Math.min(4, n) + Math.min(6, Math.floor((q - 1) * 1.5)))); hiss(fx, t, .05, 2200, .9, .7); tone(fx, f, t, .26, 'triangle', .66); reed(fx, f, t, .16, .2, 3800, 800, 8); if (q > 2) tone(fx, f * 1.5, t + .03, .2, 'triangle', .14); }, // climbs with every pop and every link
    combo(n) { const t = ok('combo', .05); if (t) { thump(t, 150, .5); for (let i = 0; i < Math.min(8, n); i++) reed(fx, hz(low(1 + i)), t + i * .045, .2, .14, 3000, 800, 9); duck(.5, .35); } },
    chain(q) { const t = ok('chain', .05); if (!t) return; duck(.45, .35); const b = Math.min(7, q - 1), k = Math.min(1, q / 6); thump(t, 160, .55 + .4 * k, .36); [0, 2, 4, 5].forEach((d, i) => reed(fx, hz(low(b + d)), t + i * .025, .42, .13 + k * .05, 3600, 600, 11)); hiss(fx, t, .4 + k * .6, 500, .7, .2 + k * .22, 'bandpass', 4200); },
    chainEnd(q) { const t = ok('end', .1); if (t) { [0, 2, 4, 5].forEach(d => reed(fx, hz(low(2 + d)), t, .8, .1, 2600, 400, 12)); for (let i = 0; i < Math.min(10, q * 2); i++) tone(fx, hz(low(7 + i % 6)), t + .06 + i * .045, .12, 'triangle', .13); } },
    warn() { const t = ok('warn', .5); if (t) for (const d of [0, .14]) tone(fx, 740, t + d, .1, 'square', .2, 700); },
    count(go) { const t = ok('count', .05); if (t) { tone(fx, hz(note(go ? 10 : 5)), t, go ? .5 : .14, 'square', .16); thump(t, go ? 180 : 120, .5); } },
    level() { const t = ok('level', .2); if (t) { hiss(fx, t, .5, 600, .8, .3, 'bandpass', 5200); [0, 2, 4, 5, 7].forEach((d, i) => reed(fx, hz(note(5 + d)), t + i * .06, .2, .15, 4800, 1200, 8)); } },
    win() { const t = ok('win', .5); if (t) { [0, 2, 3, 5, 7, 8, 10].forEach((d, i) => reed(fx, hz(note(5 + d)), t + i * .09, .32, .09, 5200, 900, 9)); thump(t + .54, 150, .45, .5); duck(.35, 1.4); } },
    lose() { const t = ok('lose', .5); if (t) { [8, 6, 5, 3].forEach((d, i) => reed(fx, hz(note(d)), t + i * .15, .3, .1, 2600, 300, 12)); tone(fx, 200, t + .6, .9, 'sawtooth', .09, 38); thump(t + .6, 110, .45, .6); duck(.2, 1.8); } },
    get node() { return out; }, get ctx() { return ac; }
  };
})();

'use strict';
// Every sound is synthesised here, and both tunes were written for this game.
// The tunes sit in F major and D minor, which share one five-note scale, so pops always land in key.
const Sound = (() => {
  let ac, out, mus, fx, buf, timer = 0, song = null, next = 0, pos = 0, rush = 0, last = {};
  const on = { fx: true, mus: true }, hz = m => 440 * 2 ** ((m - 69) / 12), PENT = [65, 67, 69, 72, 74];
  const note = i => PENT[i % 5] + 12 * Math.floor(i / 5);

  function wake() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { ac = new A(); } catch { return; }
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = .85; out.connect(comp);
      mus = ac.createGain(); mus.gain.value = on.mus ? .5 : 0; mus.connect(out); fx = ac.createGain(); fx.gain.value = on.fx ? .9 : 0; fx.connect(out);
      buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    if (song && !timer) { next = ac.currentTime + .08; timer = setInterval(beat, 50); }
  }
  function tone(to, f, at, len, type, g, f2) {
    const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + len);
    a.gain.setValueAtTime(.0001, at); a.gain.linearRampToValueAtTime(g, at + .006); a.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(a).connect(to); o.start(at); o.stop(at + len + .02);
  }
  function hiss(to, at, len, f, q, g, type = 'bandpass', f2) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, at); if (f2) b.frequency.exponentialRampToValueAtTime(f2, at + len); b.Q.value = q;
    a.gain.setValueAtTime(.0001, at); a.gain.linearRampToValueAtTime(g, at + Math.min(.02, len * .3)); a.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(b).connect(a).connect(to); s.start(at, Math.random() * .5); s.stop(at + len + .02);
  }
  const wooden = (to, m, at, g, len = .34) => { tone(to, hz(m), at, len, 'sine', g); tone(to, hz(m) * 3.93, at, .07, 'sine', g * .35); };

  const bars = s => s.trim().split(/\s+/).map(v => v === '.' ? 0 : +v);
  const SONGS = {
    shore: { bpm: 108, swing: .16, chord: [[41, 57, 60, 65], [45, 57, 60, 64], [46, 58, 62, 65], [48, 58, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [43, 58, 62, 67], [48, 58, 60, 64]], lead: bars(`
      77 . . 72 . . 74 . 77 . . 79 . . . .   76 . . 72 . . 69 . 72 . . . . . 70 .
      74 . . 70 . . 72 . 74 . 77 . 74 . . .   72 . 74 . 76 . . 79 . . 76 . 72 . . .
      81 . . 79 . . 77 . 72 . . 77 . . . .   77 . . 74 . . 69 . 74 . . . . . 72 .
      70 . . 74 . . 79 . 77 . 74 . 70 . . .   72 . 76 . 79 . . 76 . . 74 . 76 . . .`) },
    duel: { bpm: 134, swing: .06, chord: [[38, 57, 62, 65], [38, 57, 60, 65], [46, 58, 62, 65], [48, 60, 64, 67], [43, 58, 62, 67], [38, 57, 62, 65], [45, 57, 61, 64], [45, 57, 61, 67]], lead: bars(`
      74 . . 77 . . 74 . 81 . 79 . 77 . 76 .   74 . . 69 . . 74 . 77 . 76 . 74 . 72 .
      70 . . 74 . . 77 . 82 . 81 . 77 . 74 .   79 . . 76 . . 72 . 76 . 79 . 84 . 82 .
      82 . . 79 . . 74 . 79 . 82 . 81 . 79 .   81 . . 77 . . 74 . 77 . 81 . 79 . 77 .
      76 . . 73 . . 69 . 73 . 76 . 79 . 76 .   73 . 76 . 79 . 82 . 81 . . . . . . .`) }
  };
  function beat() {
    if (!ac || !song || ac.state !== 'running') return;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .18) {
      const s = SONGS[song], six = 60 / (s.bpm * (1 + rush * .09)) / 4, i = pos % s.lead.length, b = i % 16, ch = s.chord[i >> 4], at = next + (b % 2 ? six * s.swing : 0), again = Math.floor(pos / s.lead.length) % 2;
      const n = s.lead[i]; if (n) { wooden(mus, n, at, .26); if (again) wooden(mus, n - 12, at + six * .02, .12); }
      if (b === 0 || b === 6 || b === 10) tone(mus, hz(ch[0] + (b === 10 ? 7 : 0)), at, six * 3.4, 'triangle', .3);
      if (b % 8 === 4 || b === 14) for (let j = 1; j < 4; j++) tone(mus, hz(ch[j]), at + j * .011, .16, 'triangle', .085);
      if (b % 2 === 0) hiss(mus, at, .05, 7500, .8, b % 4 ? .05 : .025, 'highpass');
      if (b % 8 === 0 || (song === 'duel' && b === 11)) tone(mus, 130, at, .15, 'sine', .42, 44);
      if (b % 8 === 4) hiss(mus, at, .11, 1700, .9, .13);
      next += six; pos++;
    }
  }
  const ok = (k, gap) => { if (!ac || !on.fx || ac.state !== 'running') return 0; const t = ac.currentTime; if (last[k] && t - last[k] < gap) return 0; last[k] = t; return t + .001; };

  return {
    wake, note,
    play(id) { if (song === id) { if (ac) wake(); return; } song = id; pos = 0; rush = 0; if (ac) { next = ac.currentTime + .1; wake(); } },
    hush() { clearInterval(timer); timer = 0; }, unhush() { if (ac) wake(); },
    rush(v) { rush = v; },
    set(k, v) { on[k] = v; if (ac) (k === 'fx' ? fx : mus).gain.setTargetAtTime(v ? (k === 'fx' ? .9 : .5) : 0, ac.currentTime, .03); },
    tap() { const t = ok('tap', .02); if (t) wooden(fx, 72, t, .2, .1); },
    grab() { const t = ok('grab', .03); if (t) tone(fx, 520, t, .05, 'sine', .12, 640); },
    swap() { const t = ok('swap', .03); if (t) { hiss(fx, t, .045, 2400, 1.4, .2); tone(fx, 330, t, .06, 'triangle', .16, 430); } },
    land() { const t = ok('land', .05); if (t) tone(fx, 170, t, .07, 'sine', .2, 95); },
    // each pop climbs the scale; each link of a chain starts higher up it
    pop(n, q) { const t = ok('pop', .02); if (!t) return; const i = Math.min(22, n + (q - 1) * 3); wooden(fx, note(i), t, .4, .3); hiss(fx, t, .05, 3000, 1, .1); if (q > 2) tone(fx, hz(note(i) + 12), t, .2, 'triangle', .07); },
    combo(n) { const t = ok('combo', .05); if (t) for (let i = 0; i < Math.min(6, n - 2); i++) wooden(fx, note(5 + i), t + i * .045, .24, .3); },
    chain(q) {
      const t = ok('chain', .05); if (!t) return; const b = Math.min(15, (q - 1) * 2), k = Math.min(1, q / 6);
      [0, 2, 4, 5].forEach((d, i) => { tone(fx, hz(note(b + d)), t + i * .055, .42, 'triangle', .2 + k * .06); if (q > 2) tone(fx, hz(note(b + d) - 12), t + i * .055, .36, 'square', .035 + k * .02); });
      hiss(fx, t, .5 + k * .7, 500, .7, .12 + k * .22, 'bandpass', 2600); tone(fx, 90, t, .3, 'sine', .3 * k, 42);
    },
    chainEnd(q) { const t = ok('end', .1); if (t) { [0, 2, 4].forEach(d => tone(fx, hz(note(5 + d)), t, .7, 'triangle', .12)); hiss(fx, t, .5 + q * .12, 2600, .6, .1 + Math.min(.2, q * .03), 'bandpass', 350); } },
    slam(n) { const t = ok('slam', .06); if (t) { tone(fx, 120, t, .28, 'sine', .55, 38); hiss(fx, t, .16, 420, .8, .3 + Math.min(.3, n * .05)); } },
    crack() { const t = ok('crack', .05); if (t) { hiss(fx, t, .07, 1300, 2, .35); hiss(fx, t + .07, .06, 1900, 2, .28); tone(fx, 240, t, .1, 'square', .06, 120); } },
    send() { const t = ok('send', .1); if (t) tone(fx, 300, t, .25, 'sine', .16, 900); },
    warn() { const t = ok('warn', .5); if (t) { tone(fx, hz(77), t, .1, 'square', .045); tone(fx, hz(77), t + .14, .1, 'square', .045); } },
    count(go) { const t = ok('count', .05); if (t) wooden(fx, go ? 84 : 72, t, .4, go ? .6 : .2); },
    level() { const t = ok('level', .2); if (t) [0, 3, 5].forEach((d, i) => wooden(fx, note(6 + d), t + i * .07, .28)); },
    win() { const t = ok('win', .5); if (t) [0, 2, 3, 5, 7, 8, 10].forEach((d, i) => { wooden(fx, note(5 + d), t + i * .1, .36, .5); tone(fx, hz(note(d)), t + i * .1, .3, 'triangle', .12); }); },
    lose() { const t = ok('lose', .5); if (t) [8, 6, 5, 3, 1, 0].forEach((d, i) => tone(fx, hz(note(d)), t + i * .15, .34, 'triangle', .2)); }
  };
})();

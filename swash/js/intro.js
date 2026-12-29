/* Async Labs: the film before every game, the game's own loading screen after it if there is still something to wait for, and a word for
   devices that will struggle. See README.md. Goes first in <head>, so it is on screen while the rest of the page is still on its way.
   Every line is a job of its own: they set off together, finish in any order, and the last one keeps everybody waiting. When the name is
   whole it stands for three seconds and then fades for three. The game itself is started once the name stands: a phone that is busy
   building a world cannot stop a picture that does not move. */
(() => {
  const me = document.currentScript?.dataset || {}, where = location.search + location.hash;
  if (window.asyncLabs) return;

  // ---- the game's own loading screen: whatever its page marks with data-loading ----
  // In it data-along crosses its own width, and data-show is uncovered from the left. Both only by transform, and the way is laid out beforehand: so it all goes on while the game builds its world and the page itself stands still.
  document.head.append(Object.assign(document.createElement('style'), { textContent: '[data-loading]{position:fixed;inset:0;z-index:2147483000;overflow:hidden;cursor:default;user-select:none;-webkit-user-select:none}[data-loading] :is([data-along],[data-show],[data-show]>*){will-change:transform}[data-show]{overflow:hidden;transform:translateX(-100%)}[data-show]>*{transform:translateX(100%)}@media(prefers-reduced-motion:reduce){[data-loading] *{animation:none!important}}' }));
  const wait = { from: 0, to: 0, moves: [], known: false, gone: false, get e() { return document.querySelector('[data-loading]'); }, get at() { const p = this.moves[0]?.effect.getComputedTiming().progress; return this.from + (this.to - this.from) * (p ?? 1); },
    move(k, duration, easing = 'linear') {
      const was = this.moves, a = this.at, all = (q, f) => [...this.e?.querySelectorAll(q) || []].map(e => e.animate([{ transform: `translateX(${f(a) * 100}%)` }, { transform: `translateX(${f(k) * 100}%)` }], { duration, easing, fill: 'both' }));
      this.from = a; this.to = k; this.moves = [...all('[data-along]', v => v), ...all('[data-show]', v => v - 1), ...all('[data-show]>*', v => 1 - v)]; for (const m of was) m.cancel();
    },
    /** For a game that cannot say how far it is: quick at first, and slower the longer it takes. */
    go() { if (!this.known && !this.gone) this.move(.93, 20000, 'cubic-bezier(.1,.55,.3,1)'); },
    progress(k) { k = Math.max(0, Math.min(1, k)); if (this.gone || this.known && k <= this.to) return; this.known = true; this.move(Math.max(k, this.at), 350); },
    /** The menu is there. unseen: nobody has seen this screen yet, so it does not say goodbye either. */
    done(unseen) { const e = this.e; if (this.gone) return; this.gone = true; if (!e || 'stuck' in e.dataset) return; if (unseen) return e.remove(); this.move(1, 240, 'ease-out'); e.style.pointerEvents = 'none'; const bye = () => e.remove(); e.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 200, duration: 400, easing: 'ease-in', fill: 'both' }).onfinish = bye; setTimeout(bye, 2000); } };
  // Browser tests get the game and nothing in front of it, unless they ask for the film with ?intro.
  if (/\bnointro\b/.test(where) || (navigator.webdriver && !/\bintro\b/.test(where))) { window.asyncLabs = { start: f => f(), ready() { wait.done(true); }, progress(v) { wait.progress(v); }, brief() {}, volume() {}, over: Promise.resolve() }; return; }

  const kept = (box, k, v) => { try { const s = window[box]; if (v === undefined) return s.getItem('asynclabs:' + k); s.setItem('asynclabs:' + k, v); } catch { return null; } };
  const chinese = (() => { if (/^zh/i.test(document.documentElement.lang)) return true; try { return Object.keys(localStorage).some(k => /(tongue|lang)$/i.test(k) && /zh/.test(localStorage.getItem(k))); } catch { return false; } })();
  const WORDS = chinese ? {
    any: '按任意键继续', tap: '点按屏幕继续', go: '继续', slow: '运行有点慢。关掉其他标签页，接上电源，会流畅一些。', dial: '运行有点慢。可以在设置里调低画质。',
    none: t => ['这个浏览器运行不了 ' + t, '游戏需要 3D 图形（WebGL 2），这里没有或被关闭了。请在浏览器设置里打开硬件加速并重启浏览器，或换一个新的浏览器或设备。'],
    soft: t => [t + ' 在这里可能会很卡', '浏览器没有使用显卡来绘制 3D 画面。请在浏览器设置里打开硬件加速，然后重启浏览器。'],
    small: t => [t + ' 在这里可能会很卡', '这台设备的内存对 3D 游戏来说偏小。关掉其他标签页和应用会有帮助。'],
  } : {
    any: 'Press any key to continue', tap: 'Tap to continue', go: 'Play anyway', slow: 'Running slowly. Closing other tabs and plugging in helps.', dial: 'Running slowly. You can turn the graphics down in Settings.',
    none: t => [t + ' can’t run in this browser', 'It needs 3D graphics (WebGL 2), which are missing or switched off here. Turn on hardware acceleration in the browser’s settings and restart it, or try a newer browser or another device.'],
    soft: t => [t + ' may run badly here', 'Your browser is drawing 3D without the graphics card. Turn on hardware acceleration in the browser’s settings, then restart it.'],
    small: t => [t + ' may run badly here', 'This device has little memory for a 3D game. Closing other tabs and apps helps.'],
  };

  // ---- the letters: width, then jobs. A job is a path, or several one after another. Three lines to a stroke, six apart, two thick. ----
  const GLYPH = {
    A: [43, '29.5,0 1.1,70|30,14.8 7.6,70|30,30.7 14,70|30,0 30,70|36,0 36,70|42,0 42,70|29.7,34 43,34|27.3,40 43,40|24.8,46 43,46'],
    S: [44, '44,1 1,1 1,41 31,41 31,57 0,57|44,7 7,7 7,35 37,35 37,63 0,63|44,13 13,13 13,29 43,29 43,69 0,69'],
    Y: [46, '1,0 17,39 17,70|45,0 29,39 29,70|8,0 23,36.6 23,70/38,0 23,36.6|15,0 23,19.6 31,0'],
    N: [46, '1,70 1,0|7,70 7,0|13,70 13,0 33,49.2|33,70 33,0|39,70 39,0|45,70 45,0|13,14.6 33,63.8|13,29.2 29.6,70'],
    C: [44, '44,1 1,1 1,69 44,69|44,7 7,7 7,63 44,63|44,13 13,13 13,57 44,57'],
    L: [42, '1,0 1,70|7,0 7,64|13,0 13,58|13,57 42,57|7,63 42,63|1,69 42,69'],
    B: [44, '1,69 1,1 37,1 37,29 43,29 43,69 1,69|7,63 7,7 31,7 31,35 37,35 37,63 7,63/7,35 31,35|13,29 13,13 25,13 25,29 13,29/13,57 13,41 31,41 31,57 13,57'],
  };
  // When each job starts and how long it takes, in ms. A third number: it stops halfway and is kept waiting for that long. All over the
  // name at once and done in no order at all; the middle line of the first S is the one everybody waits for.
  const LETTERS = [
    ['A', [[40, 1100], [620, 900], [260, 1500], [900, 640], [420, 1250], [1240, 560], [1500, 420], [1180, 640], [1720, 380]]],
    ['S', [[300, 1700], [80, 2960, 900], [900, 1500]]], ['Y', [[560, 900], [120, 1240], [980, 760], [1380, 420]]],
    ['N', [[200, 1000], [760, 900], [60, 2100], [1100, 620], [420, 1700], [1560, 700], [900, 1300], [1300, 1240]]], ['C', [[700, 1500], [140, 2000], [1200, 900]]],
    ['L', [[100, 900], [480, 1000], [820, 700], [1500, 520], [240, 1700], [1160, 1000]]],
    ['A', [[880, 1100], [180, 1300], [1300, 900], [540, 1500], [1040, 1240], [360, 900], [2060, 420], [1700, 560], [2280, 440]]],
    ['B', [[380, 2000], [1000, 1300], [60, 1500]]], ['S', [[640, 2100], [160, 1560], [1120, 1700]]],
  ];
  const DONE = 3040, SLOW = 1.5, STANDS = DONE * SLOW, EMBER = 800, HOLD = 3000, FADE = 3000, GAP = 14, SPACE = 26, CYAN = '#06b6d4', WHITE = '#f1f5f9', NIGHT = '#070b16';

  // ---- the stage ----
  const host = document.createElement('async-labs'), root = host.attachShadow({ mode: 'open' }), el = (at, k, css = '') => { const e = document.createElement(k); e.style.cssText = css; at.append(e); return e; };
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;display:block;overflow:hidden;contain:strict;user-select:none;-webkit-user-select:none;touch-action:none;cursor:default';
  host.setAttribute('role', 'status'); host.setAttribute('aria-label', 'Async Labs');
  el(root, 'div', `position:absolute;inset:0;background:${NIGHT}`);
  const FONT = 'font:500 13px/1.5 ui-monospace,"Cascadia Code",Consolas,Menlo,monospace;', box = el(root, 'div', 'position:absolute;left:50%;top:50%;width:0;height:0;will-change:transform');
  const mid = el(box, 'div', 'position:absolute;left:0;top:0'), word = el(mid, 'div', 'position:absolute;left:0;top:0'), all = [], play = (e, frames, delay, duration, easing = 'linear', more) => { const a = e.animate(frames, { delay: delay * SLOW, duration: duration * SLOW, easing, fill: 'both', ...more }); all.push(a); return a; };

  /** One straight piece of a job: a bar that grows out of its first end. Upright and level ones are never turned, so they stay sharp. */
  function bar(at, [x1, y1], [x2, y2], color) {
    const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy) + 2, flat = Math.abs(dy) < .01, up = Math.abs(dx) < .01, neg = (flat ? dx : dy) < 0, e = el(at, 'div', `position:absolute;background:${color};will-change:transform,opacity;`);
    const S = e.style, turn = flat || up ? '' : `rotate(${Math.atan2(dy, dx)}rad) `, axis = up ? 'scaleY' : 'scaleX';
    if (flat || up) { S.left = Math.min(x1, x2) - 1 + 'px'; S.top = Math.min(y1, y2) - 1 + 'px'; S.width = (flat ? n : 2) + 'px'; S.height = (flat ? 2 : n) + 'px'; } else { S.left = x1 + 'px'; S.top = y1 - 1 + 'px'; S.width = n - 2 + 'px'; S.height = '2px'; }
    const ends = up ? ['50% 0', '50% 100%'] : ['0 50%', '100% 50%']; if (neg && !turn) ends.reverse(); S.transformOrigin = ends[0];
    return { e, n, v: k => `${turn}${axis}(${k})` };
  }
  /** All the pieces of a job, one after another: quick off the mark and slower at the end, or stuck in the middle. */
  function job(at, paths, color, [start, long, stuck = 0]) {
    const L = paths.split('/').flatMap(p => { const q = p.split(' ').map(s => s.split(',').map(Number)); return q.slice(1).map((b, i) => bar(at, q[i], b, color)); }), total = L.reduce((n, l) => n + l.n, 0), run = long - stuck; let sum = 0;
    const when = s => start + run * (1 - Math.pow(1 - s, .75)) + (s > .45 ? stuck : 0);
    for (const l of L) {
      const a = sum / total, b = (sum += l.n) / total, t0 = when(a), t1 = when(b), F = [{ transform: l.v(0), offset: 0 }, { transform: l.v(1), offset: 1 }];
      if (stuck && a <= .45 && b > .45) { const k = (.45 - a) / (b - a), T = t1 - t0, t = when(.45) - t0; F.splice(1, 0, { transform: l.v(k), offset: t / T }, { transform: l.v(k), offset: (t + stuck) / T }); }
      play(l.e, F, t0, Math.max(1, t1 - t0)); play(l.e, [{ opacity: .5 }, { opacity: 1 }], start + long - 40, 120);
    }
  }

  const seats = LETTERS.map(([k, jobs], i) => { const at = el(word, 'div', 'position:absolute;left:0;top:0'); GLYPH[k][1].split('|').forEach((p, j) => job(at, p, i % 5 ? WHITE : CYAN, jobs[j])); return at; });
  // Everybody is there: the only thing they all do at once.
  play(word, [{ transform: 'scale(1)' }, { transform: 'scale(1.035)', offset: .3 }, { transform: 'scale(1)' }], DONE, 300, 'ease-out', { fill: 'none' });
  // And they light up: a halo behind the name, a glow in the shape of the letters, and for a blink the lines themselves white hot. The glow sinks to an ember and stays.
  const lit = (blur, thick, white) => { const e = el(word, 'div', `position:absolute;left:0;top:0;opacity:0;will-change:opacity;${blur ? `filter:blur(${blur}px)` : ''}`), svg = shape => `<svg width="${W}" height="${H}" style="display:block;overflow:visible" fill="none" stroke-width="${thick}" aria-hidden="true">${['#0ff', '#7dd3fc'].map((c, n) => `<path stroke="${white ? '#fff' : c}" d="${shape(!n)}"/>`).join('')}</svg>`; lights.push(shape => { e.innerHTML = svg(shape); }); return e; }, lights = [];
  const halo = el(word, 'div', 'position:absolute;opacity:0;will-change:opacity,transform;background:radial-gradient(closest-side,rgba(6,182,212,.42),rgba(6,182,212,.13) 45%,rgba(6,182,212,0))');
  play(halo, [{ opacity: 0, transform: 'scale(.55)' }, { opacity: 1, transform: 'scale(.9)', offset: .14 }, { opacity: 0, transform: 'scale(1.25)' }], DONE - 20, 1300, 'ease-out');
  for (const [e, stay] of [[lit(9, 5), .3], [lit(2.5, 3), .4]]) word.prepend(e), play(e, [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: stay }], DONE - 20, 1200, 'ease-out');
  word.prepend(halo); play(lit(0, 2, true), [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 0 }], DONE - 10, 420, 'ease-out');

  const title = () => me.title || document.title || '';

  /** Everything in its place for this screen: one row, or two where it is upright. Asked again whenever the screen changes, and it does
      while the film is running: a phone says 980 wide until the page has got as far as its viewport line, and people turn their phones. */
  let W = 0, H = 0, was = ''; function fit() {
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; if (was === w + ' ' + h) return; was = w + ' ' + h; const tall = h > w * 1.15, spots = []; let x = 0, y = 0;
    LETTERS.forEach(([k], i) => { if (i === 5) { if (tall) { x = 0; y = 70 + 24; } else x += SPACE; } spots.push([x, y]); seats[i].style.transform = `translate(${x}px,${y}px)`; x += GLYPH[k][0] + GAP; }); W = Math.max(...spots.map(([x], i) => x + GLYPH[LETTERS[i][0]][0])); H = spots[8][1] + 70;
    box.style.transform = `scale(${Math.min(w * (tall ? .76 : .66) / W, h * .26 / 70, 2.6)})`; mid.style.transform = `translate(${-W / 2}px,${-H / 2 - 8}px)`; word.style.transformOrigin = `${W / 2}px ${H / 2 + 8}px`;
    Object.assign(halo.style, { left: -W * .3 + 'px', top: H / 2 - W * .34 + 'px', width: W * 1.6 + 'px', height: W * .68 + 'px' }); const shape = lead => LETTERS.map(([k], i) => !(i % 5) === lead ? GLYPH[k][1].split(/[|/]/).map(p => 'M' + p.split(' ').map(q => { const [x, y] = q.split(','); return `${+x + spots[i][0]} ${+y + spots[i][1]}`; }).join('L')).join('') : '').join(''); for (const f of lights) f(shape);
  }

  // ---- the sound: quiet, and made of the drawing. A tick for every line that sets off, a note for every letter that is done, and when everybody is there the chord they add up to. ----
  /** Worked out beforehand into one piece of sound, so that a busy game cannot make it crackle and it can come in halfway. */
  function score(A) {
    const T = SLOW / 1000, end = STANDS / 1000, C = new A(2, 44100 * (end + 4.6), 44100), out = C.createGain(), room = C.createConvolver(), damp = C.createBiquadFilter(), wet = C.createGain(); out.gain.value = .9; damp.frequency.value = 2600; wet.gain.value = .55; room.connect(damp).connect(wet).connect(out); out.connect(C.destination);
    const air = C.createBuffer(2, 44100 * 2.2, 44100); for (const c of [0, 1]) { const d = air.getChannelData(c); for (let i = 0; i < d.length; i++) { const t = i / 44100; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 2.3) * Math.min(1, t * 90); } } room.buffer = air;
    const gain = (at, v) => { const g = C.createGain(); g.gain.value = v; if (at) g.connect(at); return g; }, wave = (type, f, t, long, to) => { const o = C.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t); o.stop(t + long); return o; };
    /** Something struck, glassy: v how loud, seat whose letter it belongs to, long how long it rings, glass how much of it is overtone. */
    const echo = gain(room, .8), chairs = LETTERS.map((l, i) => { const p = C.createStereoPanner(); p.pan.value = i / 8 * 1.4 - .7; p.connect(out); p.connect(echo); return p; }), strike = (t, f, v, seat, long, glass) => { const g = gain(chairs[seat], 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(v * .0008, t + long); const o = wave('sine', f, t, long, g), m = gain(null, 0); m.connect(o.frequency); m.gain.setValueAtTime(f * glass, t); m.gain.exponentialRampToValueAtTime(f * .001, t + long * .35); wave('sine', f * 3.01, t, long, m); };
    const UP = [293.66, 369.99, 440, 493.88, 587.33, 659.26, 739.99, 880], TICK = [1174.66, 1479.98, 1760, 1975.53, 2349.32], done = LETTERS.map(([, jobs]) => Math.max(...jobs.map(([a, b]) => a + b))), order = [...done].sort((a, b) => a - b);
    LETTERS.forEach((l, i) => { if (done[i] < DONE) strike(done[i] * T, UP[order.indexOf(done[i])], .075, i, 1.7, 1.1); });
    LETTERS.flatMap(([, jobs], i) => jobs.map(([a]) => [a, i])).sort((a, b) => a[0] - b[0]).forEach(([a, i], n) => strike(a * T + .02, TICK[(n * 2 + (n >> 2)) % 5], .017 + .013 * Math.min(1, n / 20), i, .34, .35));
    const hum = gain(out, 0); hum.connect(gain(room, .6)); hum.gain.setValueAtTime(0, 0); hum.gain.linearRampToValueAtTime(.022, end - .4); hum.gain.linearRampToValueAtTime(0, end + .3); for (const f of [146.83, 220.4]) wave('triangle', f, 0, end + .3, hum);
    // while the last one is waited for: air, slowly opening, cut off by the chord
    const hiss = C.createBufferSource(), band = C.createBiquadFilter(), swell = gain(out, 0); band.type = 'bandpass'; band.Q.value = 1.2; const flat = C.createBuffer(1, 44100 * 2, 44100), F = flat.getChannelData(0); for (let i = 0; i < F.length; i++) F[i] = Math.random() * 2 - 1; hiss.buffer = flat; hiss.connect(band).connect(swell); swell.connect(gain(room, .5)); band.frequency.setValueAtTime(260, end - 1.7); band.frequency.exponentialRampToValueAtTime(2400, end); swell.gain.setValueAtTime(0, end - 1.7); swell.gain.linearRampToValueAtTime(.03, end - .05); swell.gain.linearRampToValueAtTime(0, end + .06); hiss.start(end - 1.7); hiss.stop(end + .1);
    // the chord: D major, with the seventh and the ninth
    const soft = C.createBiquadFilter(), pad = gain(out, 0); soft.type = 'lowpass'; soft.Q.value = .6; soft.connect(pad); pad.connect(gain(room, .7)); soft.frequency.setValueAtTime(500, end); soft.frequency.exponentialRampToValueAtTime(2300, end + .16); soft.frequency.exponentialRampToValueAtTime(380, end + 3.4); pad.gain.setValueAtTime(0, end); pad.gain.linearRampToValueAtTime(1, end + .05); pad.gain.exponentialRampToValueAtTime(.3, end + 1.4); pad.gain.exponentialRampToValueAtTime(.001, end + 4.6);
    [73.42, 146.83, 220, 277.18, 329.63, 369.99].forEach((f, i) => { for (const off of [-1, 0, 1]) { const o = wave('sawtooth', f, end, 4.8, gain(soft, (i ? .017 : .028) * (off ? .75 : 1))); o.detune.value = off * 5; } });
    const deep = gain(out, 0); deep.gain.setValueAtTime(0, end); deep.gain.linearRampToValueAtTime(.16, end + .012); deep.gain.exponentialRampToValueAtTime(.0005, end + .75); const low = wave('sine', 110, end, .8, deep); low.frequency.exponentialRampToValueAtTime(55, end + .16);
    [[1174.66, 0], [1760, .07], [2217.46, .15]].forEach(([f, t], i) => strike(end + t, f, .032, i * 3 + 1, 2.6, .5)); return C.startRendering();
  }
  // A browser says nothing before the visitor has touched the page, unless they came from a page of ours they had touched. So it may come in late, or not at all: a press skips the film, it does not switch its sound on.
  let ac = null, song = null, sung = null, loud = null; const volume = (v => v === null ? 1 : Math.max(0, Math.min(1, +v || 0)))(kept('localStorage', 'volume'));
  let began = null; const sing = () => {
    const from = began?.(); if (!ac || !song || sung || left || from == null || ac.state !== 'running') return; const at = (performance.now() - from) / 1000 + (ac.outputLatency || 0); if (at < 0) return void setTimeout(sing, 50 - at * 1000);
    sung = ac.createBufferSource(); sung.buffer = song; loud = ac.createGain(); loud.gain.setValueAtTime(0, ac.currentTime); loud.gain.linearRampToValueAtTime(volume, ac.currentTime + (at > .5 ? .12 : .005)); sung.connect(loud).connect(ac.destination); sung.start(0, at);
  };
  const quiet = s => { if (!ac) return; const c = ac; ac = null; if (loud) loud.gain.setTargetAtTime(0, c.currentTime, s); setTimeout(() => c.close().catch(() => {}), s * 6000); };
  /** from: says when the film began, on the page's clock, or null while it has not. */
  function tune(from) { began = from; const A = window.AudioContext, O = window.OfflineAudioContext; if (!A || !O || !volume) return; try { ac = new A(); ac.onstatechange = sing; score(O).then(b => { song = b; sing(); }, () => {}); } catch { ac = null; } }

  // ---- can this device play it? ----
  /** none: no 3D at all. soft: drawn by the processor. small: next to no memory. '' is fine, as far as a page can tell. */
  function probe() {
    const need = me.needs || 'webgl2'; if (need === 'none') return ''; let g; try { const c = document.createElement('canvas'); c.width = c.height = 1; g = c.getContext(need) || (need === 'webgl' && c.getContext('webgl2')); } catch { /* the same as none */ } if (!g) return 'none';
    let name = ''; try { const x = g.getExtension('WEBGL_debug_renderer_info'); name = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { /* not told */ } g.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name) ? 'soft' : navigator.deviceMemory <= 2 ? 'small' : '';
  }
  let panel = null, trouble = null; const look = () => { if (trouble === null) { trouble = probe(); if (trouble && trouble !== 'none' && kept('localStorage', 'told') === trouble) trouble = ''; } };
  function warn() {
    const [head, text] = WORDS[trouble](title()), why = trouble; panel = el(root, 'div', FONT + `position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);box-sizing:border-box;width:min(30rem,88vw);max-height:92vh;overflow:auto;color:#b6c4d6;font-size:14px`); panel.setAttribute('role', 'alertdialog'); panel.setAttribute('aria-label', head);
    el(panel, 'h1', `margin:0 0 .7em;font-size:21px;line-height:1.3;font-weight:700;color:${WHITE}`).textContent = head; el(panel, 'p', 'margin:0 0 1.6em').textContent = text;
    const b = el(panel, 'button', FONT + `all:unset;${FONT}box-sizing:border-box;padding:.7em 1.3em;border:2px solid ${CYAN};color:${WHITE};font-size:14px;font-weight:700;cursor:pointer`); b.textContent = WORDS.go; b.onfocus = () => { b.style.background = '#0a3d4c'; }; b.onblur = () => { b.style.background = 'none'; };
    b.onclick = () => { if (why !== 'none') kept('localStorage', 'told', why); panel.remove(); panel = null; trouble = ''; box.style.visibility = ''; go(true); }; box.style.visibility = ask.style.visibility = 'hidden'; panel.press = () => b.click(); b.focus({ preventScroll: true });
  }

  // ---- coming and going ----
  let up = false, done = false, left = false, hurry = false, fade = null, tell, seen; const over = new Promise(r => { tell = r; }), there = new Promise(r => { seen = r; }), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, brief = kept('sessionStorage', 'brief');
  const soon = f => { let n = 0; const once = () => { if (!n) { n = 1; f(); } }; requestAnimationFrame(() => requestAnimationFrame(once)); setTimeout(once, 400); };
  const jobs = []; let going = false; const begin = () => { going = true; for (const f of jobs.splice(0)) setTimeout(f); };
  const fades = (delay, duration) => { fade?.cancel(); fade = host.animate([{ opacity: 1 }, { opacity: 0 }], { delay, duration, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' }); };
  /** The name is whole and the glow has sunk. The rest of the three seconds is counted, the fade and the loading screen are laid out, and then the game may have the machine. */
  const stands = quick => { if (up) return; up = true; const at = quick ? 1e6 : STANDS + EMBER; if (quick) quiet(.08); if (quick || calm) for (const a of all) if (a.currentTime < at) a.currentTime = at; soon(() => { const t = performance.now(); look(); const rest = Math.max(0, (quick ? 300 : HOLD - EMBER + 130) - performance.now() + t); if (!trouble) fades(rest, quick ? 450 : FADE); wait.go(); setTimeout(() => { done = true; go(quick, true); }, rest); soon(begin); }); };
  const go = (quick, laid) => { if (left || !done || panel) return; look(); if (trouble) return warn(); leave(quick || hurry, laid); };
  // Said from the start, and gone with the film.
  const ask = el(root, 'div', FONT + 'position:absolute;left:0;right:0;bottom:max(7vh,calc(env(safe-area-inset-bottom) + 20px));text-align:center;font-size:15px;color:#9fb3c8;opacity:0'); ask.textContent = matchMedia('(hover: none) and (pointer: coarse)').matches ? WORDS.tap : WORDS.any;
  ask.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 500, duration: 700, fill: 'forwards' }); if (!calm) ask.animate([{ opacity: 1 }, { opacity: .5 }], { delay: 1600, duration: 1300, easing: 'ease-in-out', direction: 'alternate', iterations: 1e4 });
  /** Slowly, over the menu, or over the loading screen if there is no menu yet. Halfway, when the menu is plain to see, the game gets the keys and the pointer. A press before or after that ends the fade. */
  let freed = false, press = null; const free = () => { if (freed) return; freed = true; for (const k of KEYS) removeEventListener(k, hush, true); host.style.pointerEvents = 'none'; host.style.touchAction = 'auto'; for (const k of ['keydown', 'pointerdown']) addEventListener(k, press, true); };
  function leave(quick, laid) {
    left = true; if (!laid && quick || !fade) fades(0, quick ? 450 : FADE); press = () => { quiet(.12); fade.updatePlaybackRate(6); }; if (quick) { quiet(.12); free(); } else setTimeout(free, FADE / 2);
    const end = () => { if (!host.isConnected) return; free(); for (const k of ['keydown', 'pointerdown']) removeEventListener(k, press, true); host.remove(); quiet(.3); tell(); }; fade.finished.then(end, end); setTimeout(end, FADE + 3000);
  }
  // Any key, click, tap or button, from the first moment: on to the loading screen, or straight to the menu if that is there. It goes no further than this: nobody starts a new game with it.
  const enough = () => { ask.style.visibility = 'hidden'; if (left) { press(); setTimeout(free, 250); return; } if (hurry) return; hurry = true; if (up) { done = true; go(true); } else stands(true); };
  const KEYS = ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'wheel', 'contextmenu'];
  function hush(e) {
    const ours = e.composedPath().includes(host); if (/^key/.test(e.type) && (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key))) return; if (panel && ours && !/^key/.test(e.type)) return; e.stopImmediatePropagation(); if (e.cancelable && !/^(touch|wheel)/.test(e.type)) e.preventDefault();
    if (e.type === 'keydown' && !e.repeat && !/^(Shift|Tab|CapsLock)$/.test(e.key)) { if (panel) { if (/^(Enter| |Escape)$/.test(e.key)) panel.press(); } else enough(); } else if (e.type === 'pointerdown' && !panel) enough();
  }
  for (const k of KEYS) addEventListener(k, hush, { capture: true, passive: false });
  /** A controller has no events to hold back. The game sees none until the film is over and the button that ended it has been let go. */
  function pads() {
    let real; try { real = navigator.getGamepads.bind(navigator); real(); navigator.getGamepads = () => []; } catch { return; } let held = true, since = 0;
    (function look() { let on = false; for (const p of real()) on ||= !!p?.buttons.some(b => b.pressed); if (freed && (!on || (since ||= performance.now()) < performance.now() - 2000)) { delete navigator.getGamepads; return; } if (on && !held && !freed) { if (panel) panel.press(); else enough(); } held = on; requestAnimationFrame(look); })();
  }

  /** Once the game is on the screen: if it really crawls for a quarter of a minute, say so, once ever. */
  function watch() {
    if (kept('localStorage', 'told')) return; let last = 0, D = [], since = performance.now() + 6000, bad = 0; const stop = since + 9e5;
    requestAnimationFrame(function tick(t) {
      const d = t - last; last = t; if (t > stop) return; if (document.hidden || t < since || d > 1500) { D = []; return requestAnimationFrame(tick); } D.push(d); if (D.reduce((n, v) => n + v, 0) < 8000) return requestAnimationFrame(tick);
      const m = D.sort((a, b) => a - b)[D.length >> 1]; D = []; bad = m > 55 ? bad + 1 : 0; if (bad < 2) return requestAnimationFrame(tick); kept('localStorage', 'told', 'slow'); note(WORDS['dial' in me ? 'dial' : 'slow']);
    });
  }
  function note(text) {
    const n = el(document.documentElement, 'async-labs', `all:initial;${FONT}position:fixed;z-index:2147483647;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);max-width:88vw;box-sizing:border-box;padding:.6em 1.1em;background:${NIGHT};color:${WHITE};border-bottom:2px solid ${CYAN};text-align:center;pointer-events:none`); n.setAttribute('role', 'status'); n.textContent = text;
    n.animate([{ opacity: 0 }, { opacity: 1, offset: .04 }, { opacity: 1, offset: .94 }, { opacity: 0 }], { duration: 9000, fill: 'both' }).onfinish = () => n.remove();
  }

  window.asyncLabs = {
    /** The game itself: called once the name stands, so that building a world does not make the lines stutter. */
    start(f) { if (going) f(); else jobs.push(f); },
    /** The menu is there: the loading screen goes, or never comes. Without data-wait on the script this is the page's own load event. settled:
        for a picture that fills in bit by bit, says whether that is over. It is asked ten times a second, for 25 seconds at the most. */
    ready(settled) { if (wait.asked) return; wait.asked = true; const end = performance.now() + 25000, ask = () => { let yes = true; try { yes = !settled || settled(); } catch { /* cannot say */ } if (yes || performance.now() > end) soon(() => { wait.done(host.isConnected && +getComputedStyle(host).opacity > .97); seen(); }); else setTimeout(ask, 100); }; ask(); },
    /** How far along, 0 to 1, for games that know. */
    progress(v) { patience(); wait.progress(v); },
    /** Before a game reloads its own page: the next time there is only its loading screen. */
    brief() { kept('sessionStorage', 'brief', 1); },
    /** How loud the player has the game, 0 to 1. Kept for the next time: the film plays before the game can say anything. */
    volume(v) { kept('localStorage', 'volume', v); },
    /** Kept once the film is over and the game is on the screen. */
    over,
  };
  // A game that fell over must not hide behind its loading screen, and nothing holds it for ever.
  let long; const patience = () => { clearTimeout(long); long = setTimeout(() => window.asyncLabs.ready(), 9e4); }; patience();
  addEventListener('error', e => { if (e.error) window.asyncLabs.ready(); }); addEventListener('unhandledrejection', () => setTimeout(() => window.asyncLabs.ready(), 8000)); if (!('wait' in me)) addEventListener('load', () => window.asyncLabs.ready());
  Promise.all([over, there]).then(watch);
  if (brief) { try { sessionStorage.removeItem('asynclabs:brief'); } catch { /* nothing kept here */ } left = true; for (const k of KEYS) removeEventListener(k, hush, true); tell(); const load = () => soon(() => { wait.go(); soon(begin); }); if (document.readyState === 'loading') addEventListener('DOMContentLoaded', load); else load(); return; }

  document.documentElement.append(host); fit(); pads(); const eye = new ResizeObserver(fit); eye.observe(host); addEventListener('resize', fit); over.then(() => { eye.disconnect(); removeEventListener('resize', fit); });
  // Counted by the film itself, not by a clock: it starts when the browser first draws it, which on a phone can be a while after this line.
  if (calm) { stands(); const t = performance.now() - STANDS; tune(() => t); word.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 }); } else {
    const beat = word.animate([{ opacity: 1 }, { opacity: 1 }], { duration: STANDS + EMBER }); all.push(beat); beat.onfinish = () => stands(); tune(() => beat.startTime); beat.ready.then(sing, () => {});
    if (document.hidden) { for (const a of all) a.pause(); document.addEventListener('visibilitychange', () => { for (const a of all) a.play(); beat.ready.then(sing, () => {}); }, { once: true }); }
  }
})();

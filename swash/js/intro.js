/* Async Labs: the film before every game, the loading screen after it, and a word for devices that will struggle. See README.md.
   Goes first in <head>, so it is on screen while the rest of the page is still on its way. Every line is a job of its own: they set off
   together, finish in any order, and the last one keeps everybody waiting. Only transform and opacity ever move, which the browser does
   beside the page, so the film runs on while the game builds its world and the page itself stands still. */
(() => {
  const me = document.currentScript?.dataset || {}, where = location.search + location.hash, from = performance.now();
  // Browser tests get the game and nothing in front of it, unless they ask for the film with ?intro.
  if (window.asyncLabs) return; if (/\bnointro\b/.test(where) || (navigator.webdriver && !/\bintro\b/.test(where))) { window.asyncLabs = { ready() {}, progress() {}, over: Promise.resolve() }; return; }

  const kept = (box, k, v) => { try { const s = window[box]; if (v === undefined) return s.getItem('asynclabs:' + k); s.setItem('asynclabs:' + k, v); } catch { return null; } };
  const chinese = (() => { if (/^zh/i.test(document.documentElement.lang)) return true; try { return Object.keys(localStorage).some(k => /(tongue|lang)$/i.test(k) && /zh/.test(localStorage.getItem(k))); } catch { return false; } })();
  const WORDS = chinese ? {
    load: t => '正在加载 ' + t, go: '继续', slow: '运行有点慢。关掉其他标签页，接上电源，会流畅一些。', dial: '运行有点慢。可以在设置里调低画质。',
    none: t => ['这个浏览器运行不了 ' + t, '游戏需要 3D 图形（WebGL 2），这里没有或被关闭了。请在浏览器设置里打开硬件加速并重启浏览器，或换一个新的浏览器或设备。'],
    soft: t => [t + ' 在这里可能会很卡', '浏览器没有使用显卡来绘制 3D 画面。请在浏览器设置里打开硬件加速，然后重启浏览器。'],
    small: t => [t + ' 在这里可能会很卡', '这台设备的内存对 3D 游戏来说偏小。关掉其他标签页和应用会有帮助。'],
  } : {
    load: t => 'Loading ' + t, go: 'Play anyway', slow: 'Running slowly. Closing other tabs and plugging in helps.', dial: 'Running slowly. You can turn the graphics down in Settings.',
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
  // When each job starts and how long it takes, in ms. A third number: it stops halfway and is kept waiting for that long.
  const MARK_A = [[40, 560], [180, 400], [90, 760], [260, 480], [160, 660], [440, 380], [740, 300], [600, 420], [980, 260]], MARK_L = [[260, 480], [160, 660], [440, 380], [680, 340], [760, 460], [800, 760, 430]];
  const LETTERS = [ // word order; the order they are done in is another matter
    ['A', MARK_A], ['S', [[2120, 520], [2040, 1000, 480], [2200, 460]]], ['Y', [[1990, 380], [2100, 420], [1930, 560], [2260, 260]]],
    ['N', [[1800, 300], [1880, 340], [1760, 520], [2000, 260], [1900, 380], [1840, 300], [2060, 300], [2140, 260]]], ['C', [[1950, 640], [2060, 420], [1880, 540]]],
    ['L', MARK_L], ['A', [[2060, 380], [2180, 260], [2120, 420], [1980, 340], [2080, 480], [2240, 280], [2380, 220], [2300, 260], [2460, 240]]],
    ['B', [[2020, 780], [2120, 620], [1960, 660]]], ['S', [[1860, 460], [1920, 620], [1800, 420]]],
  ];
  const DONE1 = 1560, SPLIT = 1640, DONE2 = 3040, END = 3560, GAP = 14, SPACE = 26, CYAN = '#06b6d4', WHITE = '#f1f5f9', NIGHT = '#070b16';

  // ---- the stage ----
  const host = document.createElement('async-labs'), root = host.attachShadow({ mode: 'open' }), el = (at, k, css = '') => { const e = document.createElement(k); e.style.cssText = css; at.append(e); return e; };
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;display:block;overflow:hidden;contain:strict;user-select:none;-webkit-user-select:none;touch-action:none;cursor:default';
  host.setAttribute('role', 'status'); host.setAttribute('aria-label', 'Async Labs');
  const FONT = 'font:500 13px/1.5 ui-monospace,"Cascadia Code",Consolas,Menlo,monospace;', night = el(root, 'div', `position:absolute;inset:0;background:${NIGHT}`), box = el(root, 'div', 'position:absolute;left:50%;top:50%;width:0;height:0;will-change:transform');
  const word = el(box, 'div', 'position:absolute;left:0;top:0'), all = [], lines = [], play = (e, frames, delay, duration, easing = 'linear', more) => { const a = e.animate(frames, { delay, duration, easing, fill: 'both', ...more }); all.push(a); return a; };

  /** One straight piece of a job: a bar that grows out of its first end. Upright and level ones are never turned, so they stay sharp. */
  function bar(at, [x1, y1], [x2, y2], color) {
    const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy) + 2, flat = Math.abs(dy) < .01, up = Math.abs(dx) < .01, neg = (flat ? dx : dy) < 0, e = el(at, 'div', `position:absolute;background:${color};will-change:transform,opacity;`);
    const S = e.style, turn = flat || up ? '' : `rotate(${Math.atan2(dy, dx)}rad) `, axis = up ? 'scaleY' : 'scaleX';
    if (flat || up) { S.left = Math.min(x1, x2) - 1 + 'px'; S.top = Math.min(y1, y2) - 1 + 'px'; S.width = (flat ? n : 2) + 'px'; S.height = (flat ? 2 : n) + 'px'; } else { S.left = x1 + 'px'; S.top = y1 - 1 + 'px'; S.width = n - 2 + 'px'; S.height = '2px'; }
    const ends = up ? ['50% 0', '50% 100%'] : ['0 50%', '100% 50%']; if (neg && !turn) ends.reverse(); S.transformOrigin = ends[0];
    const line = { e, n, v: k => `${turn}${axis}(${k})`, far: ends[1] }; lines.push(line); return line;
  }
  /** All the pieces of a job, one after another: quick off the mark and slower at the end, or stuck in the middle. */
  function job(at, paths, color, [start, long, stuck = 0]) {
    const L = paths.split('/').flatMap(p => { const q = p.split(' ').map(s => s.split(',').map(Number)); return q.slice(1).map((b, i) => bar(at, q[i], b, color)); }), total = L.reduce((n, l) => n + l.n, 0), run = long - stuck; let sum = 0;
    const when = s => start + run * (1 - Math.pow(1 - s, .5)) + (s > .45 ? stuck : 0);
    for (const l of L) {
      const a = sum / total, b = (sum += l.n) / total, t0 = when(a), t1 = when(b), F = [{ transform: l.v(0), offset: 0 }, { transform: l.v(1), offset: 1 }];
      if (stuck && a <= .45 && b > .45) { const k = (.45 - a) / (b - a), T = t1 - t0, t = when(.45) - t0; F.splice(1, 0, { transform: l.v(k), offset: t / T }, { transform: l.v(k), offset: (t + stuck) / T }); }
      play(l.e, F, t0, Math.max(1, t1 - t0)); play(l.e, [{ opacity: .5 }, { opacity: 1 }], start + long - 40, 120);
    }
  }

  const tall = innerHeight > innerWidth * 1.15, spots = []; { let x = 0, y = 0; LETTERS.forEach(([k], i) => { if (i === 5) { if (tall) { x = 0; y = 70 + 24; } else x += SPACE; } spots.push([x, y]); x += GLYPH[k][0] + GAP; }); }
  const W = Math.max(...spots.map(([x], i) => x + GLYPH[LETTERS[i][0]][0])), H = spots[8][1] + 70, size = () => { const s = Math.min(innerWidth * (tall ? .76 : .66) / W, innerHeight * .26 / 70, 2.6); box.style.transform = `scale(${s})`; return s; }, unit = size(), big = Math.min(innerWidth * .62 / 71, innerHeight * .46 / 70, 7) / unit;
  const middle = `translate(${-W / 2}px,${-H / 2 - 8}px)`; word.style.transform = middle;
  LETTERS.forEach(([k, jobs], i) => {
    const [x, y] = spots[i], lead = i === 0 || i === 5, at = el(word, 'div', `position:absolute;left:0;top:0;transform-origin:0 0;transform:translate(${x}px,${y}px)`); GLYPH[k][1].split('|').forEach((p, j) => job(at, p, lead ? CYAN : WHITE, jobs[j]));
    // The two letters of the mark share a stem in the middle of the screen, then go to their places, neither waiting for the other.
    if (lead) { const mx = W / 2 - 35.5 * big + (i ? 29 * big : 0), my = H / 2 + 8 - 35 * big; play(at, [{ transform: `translate(${mx}px,${my}px) scale(${big})` }, { transform: `translate(${x}px,${y}px) scale(1)` }], SPLIT + (i ? 90 : 0), i ? 520 : 640, 'cubic-bezier(.76,0,.18,1)'); }
  });
  // Everybody is there: the only thing they all do at once.
  for (const [t, k] of [[DONE1, 1.05], [DONE2, 1.035]]) play(word, [{ transform: middle + ' scale(1)' }, { transform: `${middle} scale(${k})`, offset: .3 }, { transform: middle + ' scale(1)' }], t, 300, 'ease-out', { fill: 'none' });
  word.style.transformOrigin = `${W / 2}px ${H / 2 + 8}px`;

  // ---- the loading screen: three lanes that keep different time. Set going now, so that it comes on even while the page stands still. ----
  const wait = el(box, 'div', `position:absolute;left:${-W / 2}px;top:${H / 2 + 14}px;width:${W}px;height:14px`), lanes = [1150, 1700, 1400].map((ms, i) => {
    const lane = el(wait, 'div', `position:absolute;left:0;right:0;top:${i * 6}px;height:2px;overflow:hidden`); el(lane, 'div', `position:absolute;inset:0;background:${CYAN};opacity:.16`);
    const fill = el(lane, 'div', `position:absolute;inset:0;background:${CYAN};transform:scaleX(0);transform-origin:0 50%;transition:transform ${.25 + i * .3}s ease-out`), run = el(lane, 'div', `position:absolute;left:0;top:0;width:24%;height:100%;background:${CYAN};will-change:transform`);
    run.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(420%)' }], { duration: ms, iterations: Infinity, easing: 'cubic-bezier(.45,0,.55,1)', delay: -i * 300 }); return { fill, run };
  });
  const label = el(root, 'div', FONT + `position:absolute;left:0;right:0;bottom:max(24px,8vh);text-align:center;color:#7f93ad;letter-spacing:.04em`); play(wait, [{ opacity: 0 }, { opacity: 1 }], END - 120, 260); play(label, [{ opacity: 0 }, { opacity: 1 }], END + 400, 300);
  const title = () => me.title || document.title || '';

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
    b.onclick = () => { if (why !== 'none') kept('localStorage', 'told', why); panel.remove(); panel = null; trouble = ''; for (const e of [box, label]) e.style.visibility = ''; go(); }; for (const e of [box, label]) e.style.visibility = 'hidden'; panel.press = () => b.click(); b.focus({ preventScroll: true });
  }

  // ---- coming and going ----
  let ready = false, done = false, left = false, tell; const over = new Promise(r => { tell = r; }), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, again = kept('sessionStorage', 'seen');
  const jump = t => { for (const a of all) if (a.currentTime < t) a.currentTime = t; }, go = () => { if (left || !done || panel) return; look(); if (trouble) return warn(); if (ready) leave(); }, enough = () => { if (done) return; done = true; jump(END + (again ? 0 : -140)); go(); };
  const soon = f => { let n = 0; const once = () => { if (!n) { n = 1; f(); } }; requestAnimationFrame(() => requestAnimationFrame(once)); setTimeout(once, 400); };
  function leave() {
    left = true; removeEventListener('resize', size); jump(END - 140);
    lines.forEach((l, i) => { l.e.style.transformOrigin = l.far; l.e.animate([{ transform: l.v(1) }, { transform: l.v(0) }], { duration: calm ? 1 : 160 + (i * 67) % 190, delay: calm ? 200 : (i * 41) % 110, easing: 'ease-in', fill: 'both' }); });
    for (const e of [wait, label]) e.animate([{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: 160, fill: 'both' }); night.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 140, easing: 'ease-in-out', fill: 'both' });
    setTimeout(() => { for (const k of KEYS) removeEventListener(k, hush, true); host.remove(); tell(); watch(); }, 580); // until then the press that skipped it is still ours, its release too
  }
  // Any key, click or button hurries it along, and goes no further than this: nobody starts a new game by skipping the film.
  const KEYS = ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'wheel', 'contextmenu'];
  function hush(e) {
    const ours = e.composedPath().includes(host); if (/^key/.test(e.type) && (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key))) return; if (panel && ours && !/^key/.test(e.type)) return; e.stopImmediatePropagation(); if (e.cancelable && !/^(touch|wheel)/.test(e.type)) e.preventDefault();
    if (e.type === 'keydown' && !e.repeat && !/^(Shift|Tab|CapsLock)$/.test(e.key)) { if (panel) { if (/^(Enter| |Escape)$/.test(e.key)) panel.press(); } else enough(); } else if (e.type === 'pointerdown' && !panel) enough();
  }
  for (const k of KEYS) addEventListener(k, hush, { capture: true, passive: false }); addEventListener('resize', size);
  let held = true; (function pads() { if (left) return; let on = false; try { for (const p of navigator.getGamepads()) on ||= !!p?.buttons.some(b => b.pressed); } catch { return; } if (on && !held) { if (panel) panel.press(); else enough(); } held = on; requestAnimationFrame(pads); })();
  (function name() { if (left) return; const t = title(); if (t) { label.textContent = WORDS.load(t); host.setAttribute('aria-label', WORDS.load(t)); } else setTimeout(name, 60); })();

  /** After the film: if the game really crawls for a quarter of a minute, say so, once ever. */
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
    /** The game's first picture is there. Without data-wait on the script this is the page's own load event. settled: for a picture that
        fills in bit by bit, says whether that is over. It is asked ten times a second, for eight seconds at the most. */
    ready(settled) { if (ready) return; const end = performance.now() + 8000, ask = () => { let yes = true; try { yes = !settled || settled(); } catch { /* cannot say */ } if (yes || performance.now() > end) soon(() => { ready = true; go(); }); else setTimeout(ask, 100); }; ask(); },
    /** How far along, 0 to 1, for games that know. */
    progress(v) { for (const l of lanes) { l.run.style.visibility = 'hidden'; l.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; } },
    /** Kept once the film is over and the game is on the screen. */
    over,
  };
  document.documentElement.append(host); kept('sessionStorage', 'seen', 1);
  if (again) enough(); else if (calm) { jump(DONE2 + 300); word.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); setTimeout(enough, 1400); } else setTimeout(enough, Math.max(0, END - 60 - (performance.now() - from)));
  soon(() => setTimeout(look, 250));
  if (!('wait' in me)) addEventListener('load', () => window.asyncLabs.ready());
  // A game that fell over must not hide behind the film, and nothing holds it for ever.
  addEventListener('error', e => { if (e.error) window.asyncLabs.ready(); }); addEventListener('unhandledrejection', () => setTimeout(() => window.asyncLabs.ready(), 8000)); setTimeout(() => window.asyncLabs.ready(), 9e4);
})();

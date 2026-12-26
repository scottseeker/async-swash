'use strict';
{
const E = Engine, { W, H, T } = E, $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const INK = Art.INK, CREAM = '#fff8e8', HOT = '#ff2e7e', SUN = '#ffd21f', BIG = '"Dela Gothic One", Impact, "Arial Black", sans-serif', TXT = 'Figtree, system-ui, sans-serif';

const CAST = [ // they all play the same; pick the one you like
  { id: 'vex', name: 'Vex', line: 'Courier. Never late, never sorry.' }, { id: 'rook', name: 'Rook', line: 'Duels at dawn. Naps by nine.' },
  { id: 'sable', name: 'Sable', line: 'Late-night DJ. Very late.' }, { id: 'gristle', name: 'Gristle', line: 'Owns the scrapyard. And your car.' },
  { id: 'ion', name: 'Ion', line: 'Sword machine. Retired twice.' }, { id: 'calyx', name: 'Calyx', line: 'Hexes, herbs, light biting.' },
  { id: 'orin', name: 'Orin', line: 'Went to space. Mostly came back.' }, { id: 'kestrel', name: 'Kestrel', line: 'Sky captain. One eye, no map.' }
];
const RANKS = [[1, 'Rookie'], [2, 'Live wire'], [3, 'Hot streak'], [4, 'Troublemaker'], [5, 'Chain reactor'], [7, 'Menace'], [9, 'Meltdown']];

// ---- Saved on this device only ----
const KEY = 'swash.v1', save = { best: { endless: 0, rush: 0 }, chain: 1, combo: 3, chains: {}, combos: {}, who: 'vex', school: {}, hist: [], fx: true, mus: true, lv: 1, taught: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
if (!CAST.some(c => c.id === save.who)) save.who = 'vex';
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ---- State ----
let scr = 'title', G = null, L = {}, back = null, tiles = null, clock = 0, shake = 0, freeze = 0, surge = 0, level = 0, glow = 0, cheer = 0, want = 'endless', vw = 0, vh = 0, dpr = 1;
let holds = [], parts = [], notes = [], cur = null, demo = null;

function show(id) {
  scr = id; for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id);
  $('hud').classList.toggle('on', !!G && id === 'play'); if (id !== 'play') holds = [];
  if (id === 'title' || id === 'pick') { G = null; cheer = 0; Sound.theme(save.who); Sound.rush(0); }
  if (id === 'title') title(); if (id === 'pick') pick(); if (id === 'school') school(); if (id === 'log') logbook(); switches();
  if (id === 'how') startDemo(); else demo = null;
  layout();
}

function layout() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2.5);
  if (cv.width !== Math.round(vw * dpr) || cv.height !== Math.round(vh * dpr)) { cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); }
  const wide = vw / vh > .78, l = { wide };
  if (wide) {
    l.C = Math.floor(Math.min((vh - 44) / H, (vw - 260) / W)); const side = Math.min(230, vw - l.C * W - 60);
    l.bx = Math.round((vw - l.C * W - side - 26) / 2); l.by = Math.round((vh - l.C * H) / 2) + 2; l.sx = l.bx + l.C * W + 26; l.sw = side;
  } else {
    l.C = Math.floor(Math.min((vw - 26) / W, (vh - 98 - 64) / H)); l.bx = Math.round((vw - l.C * W) / 2);
    const spare = vh - 98 - 64 - l.C * H; l.by = 96 + Math.round(Math.min(spare / 3, 26));
  }
  L = l; const px = Math.round(l.C * dpr); if (!tiles || tiles.px !== px) { tiles = Art.sprites(px); tiles.px = px; }
  const key = [vw, vh, dpr, save.who, !G].join();
  if (back?.key !== key) { back = Art.scene(vw, vh, dpr, save.who, G ? .5 : .47); back.key = key; }
  const p = $('pause'), f = $('foot');
  const hs = Math.min(128, l.by - 12); l.hero = wide ? { x: l.sx, y: l.by - 6, w: l.sw, h: clamp(l.C * H - (G?.mode === 'school' ? 340 : 336), 96, 250) } : { x: l.bx + l.C * W - hs / 2 + 2, y: l.by - 8, s: hs };
  if (wide) { p.style.cssText = `left:${l.sx + l.sw - 46}px;top:${l.by}px`; f.style.cssText = `left:${l.sx}px;width:${l.sw}px;top:${l.by + l.C * H - (G?.mode === 'school' ? 148 : 50)}px;flex-direction:column`; }
  else { p.style.cssText = `left:12px;top:${l.by - 66}px`; f.style.cssText = `left:${l.bx - 6}px;width:${l.C * W + 12}px;top:${l.by + l.C * H + 13}px`; }
}

// ---- Starting and ending games ----
const speedFor = lv => Math.max(48, 800 * .925 ** (lv - 1));
function start(mode, opt = 0) {
  Sound.wake(); holds = []; parts = []; notes = []; freeze = shake = surge = level = glow = 0; cur = null;
  G = { mode, opt, t: 0, wait: mode === 'school' ? 0 : 110, end: 0, mood: 0, moodT: 0, combo: 0, chain: 1, fresh: 0, lv: 1, matches: 0, won: false };
  if (mode === 'school') { const p = lesson(opt); G.S = E.create({ map: p.m, still: true, moves: p.s.length, kinds: 6 }); G.undo = []; G.path = []; G.pre = JSON.stringify(G.S); G.show = opt === 0 && !save.school[0]; }
  else if (mode === 'rush') G.S = E.create({ rt: 430, kinds: 5, fill: 6 });
  else { G.lv = save.lv; G.S = E.create({ rt: speedFor(G.lv), kinds: G.lv > 7 ? 6 : 5, fill: 5 }); }
  Sound.theme(save.who); Sound.rush(0);
  $('lift').hidden = mode === 'school'; for (const b of ['undo', 'again', 'hint']) $(b).hidden = mode !== 'school';
  show('play');
}
const LES = SCHOOL.flatMap((g, i) => g.list.map((p, j) => ({ ...p, g: i, j }))), lesson = i => LES[i];

function finish(won) {
  if (G.end) return; G.end = 1; G.won = won; holds = []; G.S.raise = false; const S = G.S, fresh = won || S.score > (save.best[G.mode] || 0) && save.best[G.mode] > 0;
  won ? Sound.win() : Sound.lose(); Sound.say(save.who, won ? 'win' : 'lose'); mood(won ? 1 : 2, 999); G.glad = fresh;
  G.was = save.best[G.mode] || 0; if (G.mode in save.best && S.score > G.was) { save.best[G.mode] = S.score; }
  if (G.mode !== 'school' && G.t > 900) { save.hist.push(Math.round(S.score / (G.t / 3600))); save.hist = save.hist.slice(-14); }
  if (G.mode === 'school') save.school[G.opt] = 1;
  note(won ? (G.mode === 'school' ? 'Clear!' : 'Time!') : 'Topped out!', L.bx + L.C * 3, L.by + L.C * 5, L.C * 1.15, 90); keep();
}
function results() {
  const S = G.S, sc = G.mode === 'school'; let go = 'Play again', act = () => start(G.mode, G.opt), b = 'Change character', bAct = () => { want = G.mode; show('pick'); };
  $('rT').textContent = sc ? 'Lesson clear' : S.score > G.was && G.was ? 'New best!' : G.mode === 'rush' ? 'Time is up' : 'Good run';
  $('rS').textContent = sc ? SCHOOL[lesson(G.opt).g].tip : G.chain > 1 ? `Your best chain was ${G.chain} links.` : 'Next goal: let one pop drop another match.';
  const n = [[S.score.toLocaleString(), 'Score', S.score > G.was && !sc], [G.chain, 'Best chain', G.fresh & 1], [G.combo || '–', 'Best combo', G.fresh & 2]];
  $('rN').innerHTML = n.map(([a, l, f]) => `<div class="${f ? 'new' : ''}"><b>${a}</b>${l}${f ? ', a record' : ''}</div>`).join(''); $('rN').hidden = sc;
  if (sc) { b = 'All lessons'; bAct = () => show('school'); if (G.opt < LES.length - 1) { go = 'Next lesson'; act = () => start('school', G.opt + 1); } }
  $('rGo').textContent = go; $('rGo').onclick = act; $('rB').textContent = b; $('rB').onclick = bAct; show('result'); if (G.glad && !G.won) { Sound.win(); Sound.say(save.who, 'win'); }
}

// ---- Fingers ----
const cellAt = (px, py) => ({ x: Math.floor((px - L.bx) / L.C), y: H - Math.floor((py - L.by + G.S.rise * L.C) / L.C), f: ((py - L.by + G.S.rise * L.C) / L.C) % 1 });
const mid = x => L.bx + (x + .5) * L.C;
cv.addEventListener('pointerdown', e => {
  Sound.wake(); if (scr !== 'play' || G.end || holds.length > 1) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {}
  const px = e.clientX, py = e.clientY; if (px < L.bx - 14 || px > L.bx + L.C * W + 14 || py < L.by - 8 || py > L.by + L.C * H + 14) return;
  let { x, y, f } = cellAt(clamp(px, L.bx + 1, L.bx + L.C * W - 1), py); const S = G.S, h = { pid: e.pointerId, id: 0, sx: px, sy: py, fx: px, fy: py, ax: 0, up: 0, given: 0, vx: x, lift: false }; y = clamp(y, 1, H);
  let q = S.g[y][x]; if (!q && f > .5 && y > 1) q = S.g[y - 1][x]; if (!q && f < .3 && y < H) q = S.g[y + 1][x]; // forgive near misses
  if (q && q.k >= 0 && q.s !== 'm') { h.id = q.id; h.ax = px - mid(x); Sound.grab(); }
  holds.push(h);
});
cv.addEventListener('pointermove', e => {
  const h = holds.find(h => h.pid === e.pointerId && !h.up); if (!h) return; h.fx = e.clientX; h.fy = e.clientY;
  const dx = Math.abs(h.fx - h.sx), dy = h.sy - h.fy; if (!h.lift && !h.moved && G.mode !== 'school' && dy > L.C * .6 && dy > dx * 2) { h.lift = true; h.id = 0; }
});
const lift = e => { const h = holds.find(h => h.pid === e.pointerId && !h.up); if (h) h.up = 1; };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());

function fingers() {
  const S = G.S; S.holds = [];
  holds = holds.filter(h => {
    if (h.lift) { const want = Math.max(0, (h.sy - h.fy) / L.C) * 1.15; if (want > h.given) { S.pull = Math.min(2, S.pull + want - h.given); h.given = want; } return !h.up; }
    if (!h.id) return !h.up;
    const f = E.find(S, h.id); if (!f || f.c.s === 'm') return false;
    if (f.c.s === 'f' || f.c.c) { h.fell = true; h.vx = f.x; if (h.up) return false; return true; }
    if (h.fell && f.c.s === 'i') { h.fell = false; h.ax = h.fx - mid(f.x); } // it dropped: pick it up again from where it landed
    const pos = clamp((h.fx - h.ax - L.bx) / L.C - .5, 0, W - 1), tx = Math.abs(pos - f.x) > .5 ? Math.round(pos) : f.x;
    h.vx += (clamp(pos, f.x - .5, f.x + .5) - h.vx) * .6; if (tx !== f.x) { S.holds.push({ id: h.id, tx }); h.moved = true; }
    if (h.up && (tx === f.x || h.up++ > 14)) return false; return true;
  });
}

// ---- One tick ----
const mood = (m, t) => { G.mood = m; G.moodT = t; };
function tick() {
  clock += 1 / 60; fx(); if (demo) demoTick();
  if (scr !== 'play' || !G) return;
  if (G.end) { if (++G.end > (G.mode === 'school' ? 70 : 105)) results(); return; }
  if (G.wait > 0) { G.wait--; if (G.wait === 60 || G.wait === 30) Sound.count(false); if (!G.wait) { Sound.count(true); Sound.say(save.who, 'go'); note('Go!', L.bx + L.C * 3, L.by + L.C * 4, L.C * 1.2, 50); } return; }
  if (freeze > 0) { freeze--; return; }
  const { S } = G; G.t++; if (G.moodT && !--G.moodT) G.mood = 0;
  fingers(); if (G.mode === 'school' && E.settled(S) && G.preM !== S.moves) { G.pre = JSON.stringify(S); G.preM = S.moves; }
  E.step(S); const mine = S.ev; S.ev = []; for (const e of mine) react(e);
  if (S.danger > 1 && !G.end) { if (!G.mood) mood(2, 15); if (G.t % 48 === 0) Sound.warn(); if (!G.scared) Sound.say(save.who, 'danger'); G.scared = 240; } else if (G.scared) G.scared--;
  Sound.rush(S.danger > 1 ? 2 : S.danger || (G.mode === 'rush' && G.t > 5400) ? 1 : 0);
  if (G.mode === 'endless') { const lv = save.lv + Math.floor(S.cleared / 22); if (lv > G.lv) { G.lv = lv; S.rt = speedFor(lv); if (lv > 7) S.kinds = 6; Sound.level(); glow = 1; mood(1, 70); note('Speed ' + lv, L.bx + L.C * 3, L.by + L.C * 1.6, L.C * .6, 60); } }
  if (G.mode === 'rush' && G.t >= 7200) finish(true);
  if (G.mode === 'school' && !G.end && G.t > 10 && E.settled(S)) { if (E.empty(S)) finish(true); else if (S.moves === 0 && !G.stuck) { G.stuck = true; mood(2, 90); note('So close', L.bx + L.C * 3, L.by + L.C * 4, L.C * .9, 90); $('undo').classList.add('go'); } }
}

function react(e) {
  const S = G.S, X = L.bx + ((e.x ?? 0) + .5) * L.C, Y = L.by + (H - (e.y ?? 0) + .5 - S.rise) * L.C;
  if (e.e === 'match') {
    G.matches++; if (save.taught < 3) { save.taught++; keep(); }
    if (e.n > 3) {
      G.combo = Math.max(G.combo, e.n); save.combos[e.n] = (save.combos[e.n] || 0) + 1; if (e.n > save.combo) { save.combo = e.n; G.fresh |= 2; } keep();
      if (e.q < 2) { Sound.combo(e.n); Sound.say(save.who, 'combo', e.n); note(e.n + ' combo', X, Y - L.C * .3, L.C * .58, 60, '+' + e.pts); mood(1, 60); glow = Math.max(glow, .6); if (!calm) shake = Math.min(8, e.n * .8); }
    }
    if (e.q > 1) {
      Sound.chain(e.q); Sound.say(save.who, 'link', e.q); surge = Math.max(surge, Math.min(1, e.q / 7)); glow = 1; G.chain = Math.max(G.chain, e.q); mood(1, 90);
      note(e.q + (e.n > 3 ? ' links, ' + e.n + ' combo' : ' links'), X, Y - L.C * .3, L.C * Math.min(1, (e.n > 3 ? .46 : .58) + e.q * .06), 72, '', e.q);
      if (!calm) { freeze = Math.min(8, e.q + 1); shake = Math.min(11, e.q * 1.6); } try { navigator.vibrate?.(12 + e.q * 8); } catch {}
    }
  } else if (e.e === 'chainEnd') {
    save.chains[e.n] = (save.chains[e.n] || 0) + 1; if (e.n > save.chain) { save.chain = e.n; G.fresh |= 1; note('Longest chain yet!', L.bx + L.C * 3, L.by + L.C * 3, L.C * .5, 90); } Sound.chainEnd(e.n); if (e.n > 2) Sound.say(save.who, 'big', e.n); keep();
  } else if (e.e === 'over') finish(false);
  else if (e.e === 'swap') { Sound.swap(); if (G.mode === 'school') { G.undo.push(G.pre); G.path.push([e.x, e.y]); } }
  else if (e.e === 'land') Sound.land();
  else if (e.e === 'pop') { Sound.pop(e.n, e.q); burst(X, Y, Art.KIND[e.k], e.q); }
}
function burst(x, y, col, q) {
  const n = calm ? 3 : Math.min(12, 6 + q); if (parts.length > 170) parts.splice(0, 40); parts.push({ x, y, r: L.C * .3, ring: 1, t: 0, l: 20, c: '#fff' });
  for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random(), v = (1.6 + Math.random() * 2.2 + q * .25) * L.C / 48; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4, r: L.C * (.09 + Math.random() * .1), a, va: (Math.random() - .5) * .5, t: 0, l: 26 + Math.random() * 16, c: i % 3 ? col[i % 2] : '#fff' }); }
}
const note = (s, x, y, size, l, sub, pow = 0) => { notes.push({ s: String(s), x, y, size, l, t: 0, sub, pow }); if (notes.length > 6) notes.shift(); };
function fx() {
  parts = parts.filter(p => { if (!p.ring) { p.x += p.vx; p.y += p.vy; p.vy += .16; p.vx *= .97; p.a += p.va; } return ++p.t < p.l; }); notes = notes.filter(n => ++n.t < n.l);
  shake *= .86; if (shake < .3) shake = 0; surge *= .99; glow *= .97; if (cheer) cheer--;
}

// ---- Drawing ----
function stack(c, S, bx, by, C, set, hs = []) {
  const top = Array(W).fill(0); for (let y = 1; y <= H; y++) for (let x = 0; x < W; x++) { const q = S.g[y][x]; if (q && (q.k < 0 || q.s === 'i')) top[x] = y; }
  const put = (img, x, y, sx = 1, sy = 1) => { const w = C * sx, h = C * sy; c.drawImage(img, x + (C - w) / 2, y + C - h, w, h); }, late = [];
  for (let y = 0; y <= H + 1; y++) for (let x = 0; x < W; x++) {
    const q = S.g[y][x]; if (!q || q.k < 0) continue; let X = bx + x * C, Y = by + (H - y - S.rise) * C; const s = set[q.k];
    if (!y) { put(s[4], X, Y); continue; }
    if (q.s === 'm') {
      const total = q.p + T.flash + q.n * T.pop, e = total - q.t; if (q.t <= q.p) continue; put(s[1], X, Y, 1, 1);
      if (e < 22) { c.globalAlpha = calm ? .5 * (1 - e / 22) : 1 - e / 22; put(s[3], X, Y); c.globalAlpha = 1; } else if (q.t - q.p < 5) put(s[1], X, Y + C * .06, 1.12, 1.12); continue;
    }
    if (q.s === 's') X -= q.d * C * q.t / T.swap; if (q.s === 'f') Y -= C * Math.max(0, 1 - q.t / T.fall);
    const h = hs.find(h => h.id === q.id); if (h) { late.push([s, bx + h.vx * C, Y]); continue; }
    let sx = 1, sy = 1; if (q.l) { const k = Math.sin(q.l / T.land * Math.PI) * .13; sy = 1 - k; sx = 1 + k * .5; }
    const hot = !S.still && top[x] >= H - 1; if (hot && !calm) { const k = Math.abs(Math.sin(clock * 9 + x)) * .09; sy *= 1 - k; }
    put(s[hot ? 2 : 0], X, Y, sx, sy);
  }
  for (const [s, X, Y] of late) { c.save(); Art.RR(c, X - C * .06, Y - C * .1, C * 1.12, C * 1.14, C * .2, '#fff', INK, C * .06); put(s[0], X, Y - C * .02, 1.04, 1.04); c.restore(); }
}

const text = (s, x, y, size, font, fill, align = 'left', out) => { cx.font = `${font === BIG ? 400 : 800} ${size}px ${font}`; cx.textAlign = align; cx.textBaseline = 'alphabetic'; if (out) { cx.lineJoin = 'round'; cx.lineWidth = out; cx.strokeStyle = INK; cx.strokeText(s, x, y); } cx.fillStyle = fill; cx.fillText(s, x, y); };
const stat = (label, v, x, y, big, align) => { // on its own plate, so it reads against every sky
  v = String(v); cx.font = `400 ${big}px ${BIG}`; let w = cx.measureText(v).width; cx.font = `800 14px ${TXT}`; w = Math.max(w, cx.measureText(label).width) + 20;
  Art.RR(cx, align === 'right' ? x - w + 10 : x - 10, y - 17, w, big + 25, 8, CREAM, INK, 3); text(label, x, y, 14, TXT, INK, align); text(v, x, y + big * .96, big, BIG, INK, align); };
function star(c, x, y, rx, ry, n, rot, fill, lw = 4) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / n * Math.PI, k = i % 2 ? .72 : 1 + (i % 4 ? .1 : 0); c.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } c.closePath(); c.fillStyle = fill; c.fill(); if (lw) { c.lineJoin = 'miter'; c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }

function bust(c, x, base, s, m, k = 0) { // the character standing behind an edge at y = base; k is how worked up they are
  if (k > .08) { star(c, x, base - s * .42, s * (.5 + k * .22), s * (.5 + k * .22), 11, calm ? 0 : clock * .6, SUN); }
  const hop = calm ? 0 : m === 1 ? -Math.abs(Math.sin(clock * 9)) * s * .05 * Math.min(1, k + .3) : m === 2 ? Math.sin(clock * 34) * s * .008 : Math.sin(clock * 2) * s * .008; c.save(); c.beginPath(); c.rect(x - s * 2, base - s * 3, s * 4, s * 3); c.clip(); Art.who(c, save.who, x, base - s * .49 + Math.max(-s * .03, hop) , s, m, clock); c.restore();
}
function panel(c, w, h, id, m, t, s) { // a portrait in front of the character's own sky
  const K = Art.WORLD[id]; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, K.sky[0]); g.addColorStop(1, K.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); Art.O(c, w * .72, h * .4, h * .3, h * .3, K.sun); Art.who(c, id, w / 2, h - s * .49, s, m, t);
}

function hud() {
  const { S, mode } = G, left = Math.max(0, 7200 - G.t), second = mode === 'endless' ? ['Speed', G.lv] : mode === 'rush' ? ['Time', `${Math.floor(left / 3600)}:${String(Math.floor(left / 60) % 60).padStart(2, '0')}`] : ['Swaps left', S.moves], first = mode === 'school' ? ['Lesson', G.opt + 1] : ['Score', S.score.toLocaleString()];
  if (L.wide) {
    const { x, y, w, h } = L.hero; cx.save(); cx.beginPath(); cx.roundRect(x, y, w, h, 10); cx.save(); cx.clip(); cx.translate(x, y); panel(cx, w, h, save.who, G.mood, clock, Math.min(h * .98, w)); cx.restore(); cx.beginPath(); cx.roundRect(x, y, w, h, 10); cx.strokeStyle = INK; cx.lineWidth = 4; cx.stroke(); cx.restore();
    let v = y + h + 34; for (const q of [first, second, ...(mode === 'school' ? [] : [['Best chain', G.chain]])]) { if (v + 36 > L.by + L.C * H - (mode === 'school' ? 148 : 50)) break; stat(...q, x + 12, v, 32); v += 72; } return;
  }
  const y = L.by - 59, edge = L.hero.x - L.hero.s * .5 - 13, wide = (s, z) => { cx.font = `400 ${z}px ${BIG}`; const w = cx.measureText(s).width; cx.font = `800 14px ${TXT}`; return w; }; let big = 24;
  while (big > 13 && 80 + wide(String(first[1]), big) + 24 > edge - Math.max(wide(String(second[1]), big), cx.measureText(second[0]).width) - 10) big--; // long scores shrink to fit
  stat(...first, 80, y + 7, big); stat(...second, edge, y + 7, big, 'right');
}

function board() {
  const { S } = G, { bx, by, C } = L, w = C * W, h = C * H, danger = S.danger > 1 && !G.end, K = Art.WORLD[save.who];
  Art.RR(cx, bx - 9, by - 3, w + 18, h + 18, 14, INK); Art.RR(cx, bx - 9, by - 9, w + 18, h + 18, 14, danger && Math.sin(clock * 10) > 0 ? HOT : '#fff', INK, 4);
  cx.save(); cx.beginPath(); cx.roundRect(bx - 1, by - 1, w + 2, h + 2, 7); cx.clip();
  const g = cx.createLinearGradient(0, by, 0, by + h); g.addColorStop(0, K.well[0]); g.addColorStop(1, K.well[1]); cx.fillStyle = g; cx.fillRect(bx - 1, by - 1, w + 2, h + 2);
  // The soda stands about as high as the stack, and swells with a chain
  let sum = 0; for (let x = 0; x < W; x++) for (let y = H; y > 0; y--) if (S.g[y][x]) { sum += y; break; }
  const goal = sum / W + S.rise + .6 + surge * 4; level += (goal - level) * .06; const wy = by + h - level * C;
  for (const [o, a, f] of [[-8, 5, '#fff'], [-3, 5, K.soda[0]], [C * .5, 7, K.soda[1]]]) { cx.fillStyle = f; cx.beginPath(); cx.moveTo(bx - 2, by + h + 2); for (let i = 0; i <= 12; i++) cx.lineTo(bx + w * i / 12, wy + o + Math.sin(clock * 2 + i * .9 + o) * a * (1 + surge * 2)); cx.lineTo(bx + w + 2, by + h + 2); cx.fill(); }
  if (!calm) for (let i = 0; i < 12; i++) { const k = (clock * (.12 + i % 4 * .04) + i * .37) % 1, y = by + h - k * level * C; Art.O(cx, bx + (i * 61.8 % 100) / 100 * w + Math.sin(clock * 2 + i) * 3, y, 1.5 + i % 3 * 1.3, 0, 'rgba(255,255,255,.65)'); }
  if (S.chain > 1) { cx.globalAlpha = .35 + glow * .6; text(S.chain, bx + w / 2, by + h * .4, C * (3 + glow * .7), BIG, SUN, 'center', C * .3); cx.globalAlpha = 1; }
  stack(cx, S, bx, by, C, tiles, holds.filter(q => q.id));
  if (G.end && !G.won) { const y = by + h * Math.max(0, 1 - G.end / 50); cx.globalAlpha = .8; cx.fillStyle = K.soda[1]; cx.fillRect(bx - 2, y, w + 4, h); cx.globalAlpha = 1; cx.fillStyle = '#fff'; cx.fillRect(bx - 2, y - 5, w + 4, 6); }
  if (danger && !S.busy) { cx.fillStyle = INK; cx.fillRect(bx - 1, by - 1, w + 2, 9); cx.fillStyle = HOT; cx.fillRect(bx, by, w * S.hp / S.hpMax, 6); }
  if (cur) { const y = by + (H - cur.y - S.rise) * C; for (const [c, l] of [[INK, 9], ['#fff', 4]]) { cx.strokeStyle = c; cx.lineWidth = l; cx.beginPath(); cx.roundRect(bx + cur.x * C, y, C * 2, C, C * .16); cx.stroke(); } }
  cx.restore();
  teach();
}

function teach() { // a finger that shows the next useful drag
  let m = null; const S = G.S;
  if (G.end || holds.length || G.wait) return;
  if (G.mode === 'school') { if (!G.show || !E.settled(S)) return; const p = lesson(G.opt), n = G.path.length; if (n >= p.s.length || G.path.some(([x, y], i) => y !== p.s[i][1] || Math.abs(x - p.s[i][0]) > 1)) return; m = { x: p.s[n][0], y: p.s[n][1] }; }
  else { if (save.taught >= 3 || S.busy || G.t < 40) return; if (G.t % 30 === 1 || !G.tip) G.tip = E.hint(S); m = G.tip; }
  if (!m) return; const a = S.g[m.y][m.x], k = clock * .8 % 1, go = clamp((k - .25) / .4, 0, 1), e = go * go * (3 - 2 * go), from = a ? m.x : m.x + 1, d = a ? 1 : -1;
  const y = L.by + (H - m.y + .5 - S.rise) * L.C; cx.globalAlpha = k > .85 ? (1 - k) / .15 : Math.min(1, k * 8); Art.hand(cx, mid(from + d * e), y, L.C * .95, k > .15 && k < .8); cx.globalAlpha = 1;
}

function sea() { // soda surges up the screen with long chains
  const k = surge, y = vh - 14 - k * vh * .22, K = Art.WORLD[save.who]; if (k < .04) return;
  for (const [o, f] of [[-18, '#fff'], [-6, K.soda[0]], [26, K.soda[1]]]) { cx.fillStyle = f; cx.beginPath(); cx.moveTo(0, vh); for (let i = 0; i <= 14; i++) cx.lineTo(vw * i / 14, y + o * k + Math.sin(clock * 2.4 + i * .8 + o) * 16 * k); cx.lineTo(vw, vh); cx.fill(); }
}

function poster() { // title: your character behind a wall of tiles, soda at the front
  const t = $('menu').getBoundingClientRect().top, s0 = Math.max($('rank').getBoundingClientRect().bottom, document.querySelector('h1').getBoundingClientRect().bottom), room = t - s0 - 8; if (room < 70) return;
  const q = clamp(room * .19, 26, 58), base = t - 12 - q * .3, s = Math.min(room - q * 1.1, vw * .94), n = Math.ceil(vw / q / 2) + 1, x0 = vw / 2, hot = Math.floor(clock * 1.4);
  bust(cx, x0, base - q * .92, s, cheer ? 1 : 0, cheer / 60);
  for (let i = -n; i < n; i++) { const far = Math.abs(i + .5) * q > s * .52, h = far ? 1 + (i * i * 3 + 5) % 3 : 1; for (let j = 0; j < h; j++) { const k = ((i + 40) * 5 + j * 2 + (i & 1) * 2) % 6; cx.drawImage(tiles[k][(i + 40 + j * 7) % 13 === hot % 13 ? 1 : 0], x0 + i * q, base - (j + 1) * q, q, q); } }
  const K = Art.WORLD[save.who]; for (const [o, a, f] of [[-q * .26, 4, '#fff'], [-q * .14, 4, K.soda[0]], [q * .45, 6, K.soda[1]]]) { cx.fillStyle = f; cx.beginPath(); cx.moveTo(0, vh); for (let i = 0; i <= 18; i++) cx.lineTo(vw * i / 18, base + o + Math.sin(i * .9 + (calm ? 0 : clock * 1.6) + o) * a); cx.lineTo(vw, vh); cx.fill(); }
}
function podium() { // character select: the one you picked, as big as it fits
  const b = $('band').getBoundingClientRect(), base = L.wide ? vh : b.top + 1, w = L.wide ? b.left - 10 : vw; bust(cx, w / 2, base, Math.min(base - (L.wide ? 60 : 6), w * .98, 560), cheer ? 1 : 0, cheer / 60);
}

function draw() {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(back, 0, 0, cv.width, cv.height); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!G) { if (scr === 'title') poster(); else if (scr === 'pick') podium(); return; }
  sea(); if (!L.wide) bust(cx, L.hero.x, L.hero.y, L.hero.s, G.mood, G.mood === 1 ? glow : 0); cx.save(); if (shake) cx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); board(); cx.restore(); hud(); if (scr === 'result') face();
  for (const p of parts) { const k = 1 - p.t / p.l; if (p.ring) { cx.globalAlpha = k; cx.strokeStyle = '#fff'; cx.lineWidth = 4 * k + .5; cx.beginPath(); cx.arc(p.x, p.y, p.r * (2 - k), 0, TAU); cx.stroke(); } else { cx.globalAlpha = Math.min(1, k * 2); const q = p.r * (.5 + k * .5); cx.fillStyle = p.c; cx.beginPath(); for (let i = 0; i < 3; i++) cx.lineTo(p.x + Math.cos(p.a + i * 2.1) * q, p.y + Math.sin(p.a + i * 2.1) * q * 1.3); cx.fill(); } } cx.globalAlpha = 1;
  for (const n of notes) { // the burst goes quickly, so it never hides the stack for long
    const a = Math.min(1, n.t / 7), pop = a < 1 ? .5 + a * .65 : 1.15 - Math.min(.15, (n.t - 7) * .03); cx.globalAlpha = Math.min(1, (n.l - n.t) / 14); let sz = n.size; cx.font = `400 ${sz}px ${BIG}`; const tw = cx.measureText(n.s).width, fit = Math.min(1, (vw - 30) / (tw * 1.15)); sz *= fit;
    const half = tw * fit * .58, x = clamp(n.x, half + 8, vw - half - 8); cx.save(); cx.translate(x, Math.max(n.y, L.by + 20) - (calm ? 0 : n.t * .35)); cx.scale(pop, pop); if (n.pow > 1 && n.t < 34) { const al = cx.globalAlpha; cx.globalAlpha = Math.min(1, (34 - n.t) / 10); star(cx, 0, -sz * .36, half * 1.12, sz * (1.05 + n.pow * .07), 13, n.pow, HOT, 5); cx.globalAlpha = al; } text(n.s, 0, 0, sz, BIG, n.pow ? '#fff' : SUN, 'center', sz * .26); if (n.sub) text(n.sub, 0, sz * .8, Math.max(17, sz * .46), TXT, '#fff', 'center', 6); cx.restore();
  } cx.globalAlpha = 1;
  if (G.wait > 0) intro(); else if (G.mode === 'school' && G.t < 170 && !G.end && !G.path.length) banner(SCHOOL[lesson(G.opt).g].name, SCHOOL[lesson(G.opt).g].tip, L.by + L.C * 1.2);
}
function banner(a, b, y) { cx.font = `800 17px ${TXT}`; const x = L.bx + L.C * 3, ws = b.split(' '), ls = ['']; for (const w of ws) { const t = (ls.at(-1) + ' ' + w).trim(); if (cx.measureText(t).width > L.C * W - 36) ls.push(w); else ls[ls.length - 1] = t; } Art.RR(cx, L.bx + 6, y - 40, L.C * W - 12, 64 + ls.length * 22, 10, CREAM, INK, 4); text(a, x, y, 26, BIG, INK, 'center'); ls.forEach((l, i) => text(l, x, y + 27 + i * 22, 17, TXT, INK, 'center')); }
function intro() { text('Ready?', L.bx + L.C * 3, L.by + L.C * 2.7, L.C * .95, BIG, '#fff', 'center', L.C * .24); }
function face() { const c = $('rC'), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } const k = c.getContext('2d'); k.setTransform(dpr, 0, 0, dpr, 0, 0); panel(k, w, h, save.who, G.glad ? 1 : 2, clock, h * .98); }

// ---- Menus ----
function title() {
  const r = RANKS.filter(([n]) => save.chain >= n).at(-1)[1], done = Object.keys(save.school).length;
  $('rank').textContent = save.chain > 1 ? `${r}, longest chain ${save.chain}` : ''; 
  $('endNote').textContent = save.best.endless ? 'Best ' + save.best.endless.toLocaleString() : ''; $('rushNote').textContent = save.best.rush ? 'Best ' + save.best.rush.toLocaleString() : ''; $('schNote').textContent = done ? `${done} of ${LES.length} clear` : '';
}
function switches() { for (const b of document.querySelectorAll('[data-snd]')) b.setAttribute('aria-pressed', !!save[b.dataset.snd]); }
function pick() {
  const me = CAST.find(c => c.id === save.who), box = $('cast'); $('pN').textContent = me.name; $('pL').textContent = me.line; $('spdRow').hidden = want !== 'endless'; speeds();
  if (!box.children.length) for (const f of CAST) {
    const b = document.createElement('button'), e = document.createElement('canvas'), c = e.getContext('2d'); e.width = 252; e.height = 252; panel(c, 252, 252, f.id, 0, 1, 246); e.style.objectFit = 'cover'; b.append(e); b.dataset.id = f.id; b.setAttribute('aria-label', f.name);
    b.onclick = () => { save.who = f.id; keep(); Sound.wake(); Sound.theme(f.id); cheer = 60; Sound.say(f.id, 'pick'); pick(); layout(); }; box.append(b);
  }
  for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.id === save.who);
}
function school() {
  let n = 0; $('lessons').innerHTML = SCHOOL.map(g => `<div style="margin-top:14px"><h3>${g.name}</h3><div class="les">${g.list.map(() => { const i = n++; return `<button data-i="${i}" class="${save.school[i] ? 'done' : ''}" aria-label="Lesson ${i + 1}${save.school[i] ? ', clear' : ''}">${i + 1}</button>`; }).join('')}</div></div>`).join('');
  for (const b of $('lessons').querySelectorAll('button')) b.onclick = () => start('school', +b.dataset.i);
}
function speeds() { $('spd').innerHTML = [1, 5, 10, 16].map(v => `<button data-v="${v}" aria-pressed="${save.lv === v}">${v}</button>`).join(''); for (const b of $('spd').children) b.onclick = () => { save.lv = +b.dataset.v; keep(); Sound.tap(); speeds(); }; }
function logbook() {
  const row = (o, from, to, c, unit) => { const m = Math.max(1, ...Object.values(o)); let s = ''; for (let i = from; i <= to; i++) { const v = o[i] || 0; s += `<div class="bar ${c}"><span>${i} ${unit}</span><i style="width:${v ? Math.max(6, v / m * 100) : 0}%"></i><span>${v}</span></div>`; } return s; };
  $('lgNums').innerHTML = [[save.chain > 1 ? save.chain : '–', 'Longest chain'], [save.combo > 3 ? save.combo : '–', 'Biggest combo'], [Object.values(save.chains).reduce((a, b) => a + b, 0), 'Chains so far']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
  $('lgCh').innerHTML = row(save.chains, 2, Math.max(5, save.chain), 'c', 'links'); $('lgCo').innerHTML = row(save.combos, 4, Math.max(6, save.combo), '', 'tiles');
  const h = save.hist, m = Math.max(1, ...h); $('hist').hidden = $('hist').previousElementSibling.hidden = !h.length; $('hist').innerHTML = h.map(v => `<i style="height:${v / m * 100}%"></i>`).join(''); $('hNote').textContent = h.length ? `Best ${m.toLocaleString()}` : '';
}

function startDemo() { const p = SCHOOL[3].list[0]; demo = { S: E.create({ map: p.m, still: true, moves: p.s.length, kinds: 6 }), p, t: 0 }; }
function demoTick() {
  const d = demo, c = $('demo'), w = c.clientWidth, h = c.clientHeight; d.t++; if (d.t > 80 && d.S.moves > 0 && E.settled(d.S)) { const [x, y] = d.p.s[d.p.s.length - d.S.moves]; E.swap(d.S, x, y, 1); } E.step(d.S); d.S.ev.length = 0; if (E.empty(d.S) && !d.done) d.done = d.t; if (d.done && d.t > d.done + 60) return startDemo();
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } const k = c.getContext('2d'), C = Math.min(44, w / 7); k.setTransform(dpr, 0, 0, dpr, 0, 0); k.clearRect(0, 0, w, h); const K = Art.WORLD[save.who]; k.fillStyle = K.well[0]; k.fillRect(0, 0, w, h); k.fillStyle = K.soda[0]; k.fillRect(0, h * .4, w, h);
  const bx = (w - C * W) / 2, by = h - C * H - 8; stack(k, d.S, bx, by, C, tiles); if (d.t < 86) { const [x, y] = d.p.s[0], e = clamp((d.t - 45) / 35, 0, 1), a = d.S.g[y][x]; Art.hand(k, bx + ((a ? x : x + 1) + (a ? e : -e) + .5) * C, by + (H - y + .5) * C, C, d.t > 30); }
  if (d.S.chain > 1) { k.font = `400 26px ${BIG}`; k.textAlign = 'right'; k.fillStyle = INK; k.fillText(d.S.chain + ' links', w - 14, 38); }
}

// ---- Buttons and keys ----
const on = (id, f) => $(id).addEventListener('click', () => { Sound.wake(); Sound.tap(); f(); });
const choose = m => () => { want = m; show('pick'); }; on('mEnd', choose('endless')); on('mRush', choose('rush')); on('pStart', () => start(want)); on('mSchool', () => show('school')); on('mLog', () => show('log')); on('mHow', () => show('how')); on('howBack', () => show('title'));
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => { Sound.tap(); show(b.dataset.go); });
for (const b of document.querySelectorAll('[data-snd]')) b.addEventListener('click', () => { const k = b.dataset.snd; save[k] = !save[k]; Sound.set(k, save[k]); Sound.wake(); if (scr === 'paused') Sound.hush(); Sound.tap(); keep(); switches(); });
$('title').addEventListener('click', e => { if (e.target.id === 'title') { Sound.wake(); cheer = 60; Sound.say(save.who, 'pick'); } }); Sound.set('fx', save.fx); Sound.set('mus', save.mus);
const pause = () => { if (scr === 'play' && G && !G.end) { G.S.raise = false; Sound.hush(); show('paused'); } }, resume = () => { Sound.unhush(); show('play'); };
on('pause', pause); on('pGo', resume); on('pAgain', () => { Sound.unhush(); start(G.mode, G.opt); }); on('pQuit', () => { Sound.unhush(); show('title'); }); on('rQuit', () => show('title'));
const redo = (S, n) => { G.S = S; G.undo.length = n; G.path.length = n; G.stuck = false; G.preM = null; holds = []; $('undo').classList.remove('go'); };
on('undo', () => { if (G.undo?.length && !G.end) redo(JSON.parse(G.undo.at(-1)), G.undo.length - 1); }); on('again', () => { start('school', G.opt); $('undo').classList.remove('go'); }); on('hint', () => { const o = G.opt; start('school', o); $('undo').classList.remove('go'); G.show = true; G.t = 200; });
const raise = v => e => { e.preventDefault(); if (G && scr === 'play' && !G.end && !G.wait) G.S.raise = v; $('lift').classList.toggle('down', v); };
$('lift').addEventListener('pointerdown', raise(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('lift').addEventListener(n, raise(false));
addEventListener('keydown', e => {
  if (e.key === 'Escape' || e.key === 'p') return scr === 'paused' ? resume() : pause(); if (scr !== 'play' || G.end) return;
  const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (mv) { e.preventDefault(); cur ||= { x: 2, y: 4 }; cur.x = clamp(cur.x + mv[0], 0, W - 2); cur.y = clamp(cur.y + mv[1], 1, H); } else if ((e.key === ' ' || e.key === 'z') && cur && !G.wait) { e.preventDefault(); const a = G.S.g[cur.y][cur.x]; E.swap(G.S, a ? cur.x : cur.x + 1, cur.y, a ? 1 : -1); } else if (e.key === 'Shift' || e.key === 'x') G.S.raise = !G.wait;
});
addEventListener('keyup', e => { if (e.key === 'Shift' || e.key === 'x') if (G) G.S.raise = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.hush(); } else if (scr !== 'paused') Sound.unhush(); });
addEventListener('resize', layout);

// ---- Loop ----
let last = 0, acc = 0;
function frame(now) { requestAnimationFrame(frame); acc = Math.min(acc + (now - last) / 1000, .1); last = now; let n = 0; while (acc >= 1 / 60 && n++ < 6) { acc -= 1 / 60; tick(); } if (n) draw(); }
const hot = window.claude?.hot;
hot?.snapshot?.(() => G && !G.end && ['play', 'paused'].includes(scr) ? { v: 2, who: save.who, mode: G.mode, opt: G.opt, t: G.t, wait: G.wait, S: G.S, path: G.path || [], undo: G.undo || [], chain: G.chain, combo: G.combo, lv: G.lv } : {});
function boot(d) {
  show('title'); if (d?.v === 2) try { save.who = d.who; start(d.mode, d.opt); Object.assign(G, { t: d.t, wait: d.wait, S: d.S, chain: d.chain, combo: d.combo, lv: d.lv, path: d.path, undo: d.undo }); pause(); } catch { show('title'); }
  requestAnimationFrame(t => { last = t; frame(t); }); document.fonts?.load(`40px "Dela Gothic One"`).then(() => layout()).catch(() => {});
}
hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (location.protocol === 'file:' || location.hostname === 'localhost') window.__swash = { get G() { return G; }, get L() { return L; }, get scr() { return scr; }, start, show, save, finish, tick };
}

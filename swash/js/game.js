'use strict';
{
const E = Engine, { W, H, T } = E, $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const INK = '#0b3940', CREAM = '#fff3dc', CORAL = '#d42f45', BIG = 'Shrikhand, Georgia, serif', TXT = 'Figtree, system-ui, sans-serif';

const RIVALS = [
  { id: 'moss', name: 'Moss', line: 'Oh... are we starting?', win: 'Nap time. For you.', lose: 'Worth waking up for.', every: 112, wit: .2, deep: 0, slip: .42, tire: .915, rt: 640, give: .5, sky: Art.SKY },
  { id: 'dot', name: 'Dot', line: 'I puff when I am winning!', win: 'Puff! Puff! Puff!', lose: 'I am fine. I am NOT deflating.', every: 66, wit: .5, deep: 1, hold: 5, slip: .26, tire: .935, rt: 720, give: .75, sky: ['#5cc3d8', '#e4f6d8', '#fffbe0', '#ffffff', '#2fb39c', '#12827a', '#fbe3ad', '#7fb58a'] },
  { id: 'crumb', name: 'Captain Crumb', line: 'Your chips. My chips.', win: 'Tasty.', lose: 'I meant to drop that.', every: 50, wit: .8, deep: 3, hold: 6, slip: .12, tire: .95, rt: 760, give: 1, sky: ['#f58a7c', '#ffd9b8', '#fff0c9', '#ffb6a0', '#4aa7b5', '#1d6f86', '#f5cf9b', '#c96f72'] },
  { id: 'velvet', name: 'Velvet', line: 'Eight arms. You have a bucket.', win: 'Not even winded.', lose: 'Hm. Do that again.', every: 38, wit: 1, deep: 6, hold: 6, slip: .06, tire: .965, rt: 800, give: 1, sky: ['#b55f9e', '#ffbfa8', '#ffe9b8', '#d987b0', '#3c93a5', '#1a5f7c', '#efc4a0', '#8f4a86'] },
  { id: 'lantern', name: 'Old Lantern', line: 'I have read this book before.', win: 'Chapter closed.', lose: 'Well. A twist ending.', every: 28, wit: 1.2, deep: 12, hold: 7, slip: .02, tire: .975, rt: 820, give: 1, sky: ['#3d5f86', '#e79a86', '#ffd98a', '#6f7fa0', '#2b7c90', '#134f66', '#d8b48e', '#33506f'] },
  { id: 'brine', name: 'Queen Brine', line: 'The whole tide is mine.', win: 'Kneel. Do crabs kneel?', lose: 'The tide... turns.', every: 19, wit: 1.4, deep: 20, hold: 7, slip: 0, tire: .985, rt: 840, give: 1, sky: ['#57397a', '#e0668b', '#ffd0b5', '#8b4f91', '#3a6f9d', '#1b4470', '#d9a59a', '#472c69'] }
];
const RANKS = [[1, 'Paddler'], [2, 'Wader'], [3, 'Swimmer'], [4, 'Diver'], [5, 'Surfer'], [7, 'Wave rider'], [9, 'Tidecaller']];

// ---- Saved on this device only ----
const KEY = 'swash.v1', save = { best: { endless: 0, rush: 0 }, chain: 1, combo: 3, chains: {}, combos: {}, rung: 0, school: {}, hist: [], fx: true, mus: true, lv: 1, taught: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ---- State ----
let scr = 'title', G = null, L = {}, back = null, tiles = null, clock = 0, shake = 0, freeze = 0, surge = 0, level = 0, glow = 0, vw = 0, vh = 0, dpr = 1;
let holds = [], parts = [], notes = [], shots = [], cur = null, demo = null;

function show(id) {
  scr = id; for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id);
  $('hud').classList.toggle('on', !!G && id === 'play'); if (id !== 'play') holds = [];
  if (id === 'title') { G = null; title(); Sound.play('shore'); Sound.rush(0); }
  if (id === 'ladder') ladder(); if (id === 'school') school(); if (id === 'log') logbook(); if (id === 'speed') speeds();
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
  const sky = G && G.foe ? G.foe.sky : Art.SKY, key = [vw, vh, dpr, sky[0], scr === 'title' || !G].join();
  if (back?.key !== key) { back = Art.scene(vw, vh, dpr, sky, G ? .5 : .47); back.key = key; }
  const p = $('pause'), f = $('foot');
  if (wide) { p.style.cssText = `left:${l.sx + l.sw - 46}px;top:${l.by}px`; f.style.cssText = `left:${l.sx}px;width:${l.sw}px;top:${l.by + l.C * H - (G?.mode === 'school' ? 148 : 50)}px;flex-direction:column`; }
  else { p.style.cssText = `left:12px;top:${l.by - 66}px`; f.style.cssText = `left:${l.bx - 6}px;width:${l.C * W + 12}px;top:${l.by + l.C * H + 13}px`; }
}

// ---- Starting and ending games ----
const speedFor = lv => Math.max(48, 800 * .925 ** (lv - 1));
function start(mode, opt = 0) {
  Sound.wake(); holds = []; parts = []; notes = []; shots = []; freeze = shake = surge = level = glow = 0; cur = null;
  G = { mode, opt, t: 0, wait: mode === 'school' ? 0 : mode === 'versus' ? 190 : 110, end: 0, mood: 0, moodT: 0, rmood: 0, rmoodT: 0, combo: 0, chain: 1, fresh: 0, lv: 1, matches: 0, won: false, foe: null, cd: 60 };
  if (mode === 'versus') { const f = G.foe = RIVALS[opt]; G.S = E.create({ rt: 780, kinds: 5, fill: 5 }); G.R = E.create({ rt: f.rt, kinds: 5, fill: 5 }); }
  else if (mode === 'school') { const p = lesson(opt); G.S = E.create({ map: p.m, still: true, moves: p.s.length, kinds: 6 }); G.undo = []; G.path = []; G.pre = JSON.stringify(G.S); G.show = opt === 0 && !save.school[0]; }
  else if (mode === 'rush') G.S = E.create({ rt: 430, kinds: 5, fill: 6 });
  else { G.lv = save.lv; G.S = E.create({ rt: speedFor(G.lv), kinds: G.lv > 7 ? 6 : 5, fill: 5 }); }
  Sound.play(mode === 'versus' ? 'duel' : 'shore'); Sound.rush(0);
  $('lift').hidden = mode === 'school'; for (const b of ['undo', 'again', 'hint']) $(b).hidden = mode !== 'school';
  show('play');
}
const LES = SCHOOL.flatMap((g, i) => g.list.map((p, j) => ({ ...p, g: i, j }))), lesson = i => LES[i];

function finish(won) {
  if (G.end) return; G.end = 1; G.won = won; holds = []; G.S.raise = false; const v = G.mode === 'versus', S = G.S;
  won ? Sound.win() : Sound.lose(); mood(won ? 1 : 2, 999); if (v) rmood(won ? 2 : 1, 999);
  if (v && won) save.rung = Math.max(save.rung, Math.min(RIVALS.length, G.opt + 1));
  G.was = save.best[G.mode] || 0; if (G.mode in save.best && S.score > G.was) { save.best[G.mode] = S.score; }
  if (G.mode !== 'school' && G.t > 900) { save.hist.push(Math.round(S.score / (G.t / 3600))); save.hist = save.hist.slice(-14); }
  if (G.mode === 'school') save.school[G.opt] = 1;
  note(won ? (G.mode === 'school' ? 'Clear!' : v ? 'You win!' : 'Time!') : 'Swamped!', L.bx + L.C * 3, L.by + L.C * 5, L.C * 1.15, 90); keep();
}
function results() {
  const S = G.S, v = G.mode === 'versus', sc = G.mode === 'school'; let go = 'Play again', act = () => start(G.mode, G.opt), b = 'Chain School', bAct = () => show('school');
  $('rT').textContent = sc ? 'Lesson clear' : v ? (G.won ? 'You beat ' + G.foe.name : G.foe.name + ' wins') : S.score > G.was && G.was ? 'New best!' : G.mode === 'rush' ? 'Time is up' : 'Good run';
  $('rS').textContent = sc ? SCHOOL[lesson(G.opt).g].tip : v ? '“' + (G.won ? G.foe.lose : G.foe.win) + '”' : G.chain > 1 ? `Your best chain was ${G.chain} links.` : 'Next goal: let one pop drop another match.';
  const n = [[S.score.toLocaleString(), 'Score', S.score > G.was && !v && !sc], [G.chain, 'Best chain', G.fresh & 1], [G.combo || '–', 'Best combo', G.fresh & 2]];
  $('rN').innerHTML = n.map(([a, l, f]) => `<div class="${f ? 'new' : ''}"><b>${a}</b>${l}${f ? ', a record' : ''}</div>`).join(''); $('rN').hidden = sc;
  if (v) { b = 'Rivals'; bAct = () => show('ladder'); if (G.won && G.opt < RIVALS.length - 1) { go = 'Next: ' + RIVALS[G.opt + 1].name; act = () => start('versus', G.opt + 1); } else if (!G.won) go = 'Rematch'; }
  if (sc) { b = 'All lessons'; if (G.opt < LES.length - 1) { go = 'Next lesson'; act = () => start('school', G.opt + 1); } }
  $('rGo').textContent = go; $('rGo').onclick = act; $('rB').textContent = b; $('rB').onclick = bAct; show('result');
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
const mood = (m, t) => { G.mood = m; G.moodT = t; }, rmood = (m, t) => { G.rmood = m; G.rmoodT = t; };
function tick() {
  clock += 1 / 60; fx(); if (demo) demoTick();
  if (scr !== 'play' || !G) return;
  if (G.end) { if (++G.end > (G.mode === 'school' ? 70 : 105)) results(); return; }
  if (G.wait > 0) { G.wait--; if (G.wait === 60 || G.wait === 30) Sound.count(false); if (!G.wait) { Sound.count(true); note('Swash!', L.bx + L.C * 3, L.by + L.C * 4, L.C * 1.2, 50); } return; }
  if (freeze > 0) { freeze--; return; }
  const { S, R, foe } = G; G.t++; if (G.moodT && !--G.moodT) G.mood = 0; if (G.rmoodT && !--G.rmoodT) G.rmood = 0;
  fingers(); if (G.mode === 'school' && E.settled(S) && G.preM !== S.moves) { G.pre = JSON.stringify(S); G.preM = S.moves; }
  E.step(S); const mine = S.ev; S.ev = []; for (const e of mine) react(e, true);
  if (R && !G.end) {
    const ramp = .985 ** (G.t / 300); S.rt = Math.max(90, 780 * ramp); R.rt = Math.max(80, foe.rt * foe.tire ** (G.t / 300)); // rivals tire at their own pace
    if (--G.cd <= 0) { G.cd = foe.every * (.7 + Math.random() * .6); const m = E.think(R, foe); if (m) E.swap(R, m.x, m.y, 1); else if (R.tall < (foe.hold || 0) && !R.busy) R.pull = 1; }
    E.step(R); const theirs = R.ev; R.ev = []; for (const e of theirs) react(e, false);
    if (!G.rmood && R.danger > 1) rmood(2, 20);
  }
  if (S.danger > 1 && !G.end) { if (!G.mood) mood(2, 15); if (G.t % 48 === 0) Sound.warn(); }
  Sound.rush(S.danger > 1 ? 2 : S.danger || (G.mode === 'rush' && G.t > 5400) ? 1 : 0);
  if (G.mode === 'endless') { const lv = save.lv + Math.floor(S.cleared / 22); if (lv > G.lv) { G.lv = lv; S.rt = speedFor(lv); if (lv > 7) S.kinds = 6; Sound.level(); note('Speed ' + lv, L.bx + L.C * 3, L.by + L.C * 1.6, L.C * .6, 60); } }
  if (G.mode === 'rush' && G.t >= 7200) finish(true);
  if (G.mode === 'school' && !G.end && G.t > 10 && E.settled(S)) { if (E.empty(S)) finish(true); else if (S.moves === 0 && !G.stuck) { G.stuck = true; mood(2, 90); note('So close', L.bx + L.C * 3, L.by + L.C * 4, L.C * .9, 90); $('undo').classList.add('go'); } }
}

function react(e, me) {
  const S = me ? G.S : G.R, X = L.bx + ((e.x ?? 0) + .5) * L.C, Y = L.by + (H - (e.y ?? 0) + .5 - G.S.rise) * L.C;
  if (e.e === 'match') {
    if (me) {
      G.matches++; if (save.taught < 3) { save.taught++; keep(); }
      if (e.n > 3 && e.q < 2) { Sound.combo(e.n); G.combo = Math.max(G.combo, e.n); save.combos[e.n] = (save.combos[e.n] || 0) + 1; if (e.n > save.combo) { save.combo = e.n; G.fresh |= 2; } note(e.n + ' combo', X, Y - L.C * .3, L.C * .62, 60, '+' + e.pts); mood(1, 60); keep(); }
      else if (e.n > 3) { G.combo = Math.max(G.combo, e.n); save.combos[e.n] = (save.combos[e.n] || 0) + 1; save.combo = Math.max(save.combo, e.n); }
      if (e.q > 1) {
        Sound.chain(e.q); surge = Math.max(surge, Math.min(1, e.q / 7)); glow = 1; G.chain = Math.max(G.chain, e.q); mood(1, 90);
        note(e.q + (e.n > 3 ? ' links, ' + e.n + ' combo' : ' links'), X, Y - L.C * .3, L.C * Math.min(1.05, (e.n > 3 ? .5 : .62) + e.q * .06), 72);
        if (!calm) { freeze = Math.min(8, e.q + 1); shake = Math.min(11, e.q * 1.6); } try { navigator.vibrate?.(12 + e.q * 8); } catch {}
      }
    }
    if (G.R && e.n > 3 && (me || Math.random() < G.foe.give)) attack(me, Math.min(W, e.n - 1), e.n > 7 ? 2 : 1, X, Y);
  } else if (e.e === 'chainEnd') {
    if (me) { save.chains[e.n] = (save.chains[e.n] || 0) + 1; if (e.n > save.chain) { save.chain = e.n; G.fresh |= 1; note('Longest chain yet!', L.bx + L.C * 3, L.by + L.C * 3, L.C * .56, 90); } Sound.chainEnd(e.n); keep(); }
    if (G.R && (me || Math.random() < G.foe.give)) attack(me, W, e.n - 1, L.bx + L.C * 3, L.by + L.C * 6);
  } else if (e.e === 'over') finish(!me);
  else if (me) {
    if (e.e === 'swap') { Sound.swap(); if (G.mode === 'school') { G.undo.push(G.pre); G.path.push([e.x, e.y]); } }
    else if (e.e === 'land') Sound.land();
    else if (e.e === 'pop') { Sound.pop(e.n, e.q); burst(X, Y, Art.KIND[e.k], e.q); }
    else if (e.e === 'slam') { Sound.slam(e.h); if (!calm) shake = Math.min(14, 4 + e.h * 2); mood(2, 50); try { navigator.vibrate?.(30); } catch {} }
    else if (e.e === 'thaw' || e.e === 'crack') Sound.crack();
  }
}
function attack(me, w, h, x, y) {
  const o = me ? G.R : G.S; E.send(o, w, h); me ? mood(1, 60) : rmood(1, 80); Sound.send(); const f = L.foe || { x: vw - 60, y: 50 };
  shots.push(me ? { x0: x, y0: y, x1: f.x, y1: f.y, t: 0, n: h } : { x0: f.x, y0: f.y, x1: L.bx + L.C * 3, y1: L.by, t: 0, n: h });
}
function burst(x, y, col, q) {
  const n = calm ? 3 : Math.min(12, 6 + q); if (parts.length > 170) parts.splice(0, 40); parts.push({ x, y, r: L.C * .3, ring: 1, t: 0, l: 20, c: '#fff' });
  for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random(), v = (1.6 + Math.random() * 2.2 + q * .25) * L.C / 48; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4, r: L.C * (.05 + Math.random() * .08), t: 0, l: 26 + Math.random() * 16, c: i % 3 ? col[i % 2] : '#fff' }); }
}
const note = (s, x, y, size, l, sub) => { notes.push({ s: String(s), x, y, size, l, t: 0, sub }); if (notes.length > 6) notes.shift(); };
function fx() {
  parts = parts.filter(p => { if (!p.ring) { p.x += p.vx; p.y += p.vy; p.vy += .16; p.vx *= .97; } return ++p.t < p.l; }); notes = notes.filter(n => ++n.t < n.l); shots = shots.filter(s => ++s.t < 30);
  shake *= .86; if (shake < .3) shake = 0; surge *= .99; glow *= .97;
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
  for (const id in S.slabs) {
    const b = S.slabs[id]; if (b.y > H + 1) continue; const w = b.w * C, h = b.h * C, X = bx + b.x * C, off = b.s === 'f' ? C * Math.max(0, 1 - b.t / T.fall) : b.l ? Math.sin(b.l / 14 * Math.PI) * C * .05 : 0, Y = by + (H - b.y - b.h + 1 - S.rise) * C - off;
    c.save(); c.translate(X, Y); Art.wood(c, w, h, C, b.s === 'w' ? Math.max(.12, .75 - (b.t0 - b.t) / 40) : 0); c.restore();
    if (b.s === 'w') { const k = Math.floor(clamp((b.t0 - b.t - T.flash) / (b.t0 - T.flash - T.tail), 0, 1) * b.w + .01); for (let i = 0; i < k; i++) put(set[b.rev[b.w - 1 - i]][1], X + (b.w - 1 - i) * C, by + (H - b.y - S.rise) * C); }
  }
  for (const [s, X, Y] of late) { c.save(); Art.RR(c, X - C * .06, Y - C * .1, C * 1.12, C * 1.14, C * .28, 'rgba(255,255,255,.9)'); put(s[0], X, Y - C * .02, 1.04, 1.04); c.restore(); }
}

const text = (s, x, y, size, font, fill, align = 'left', out) => { cx.font = `${font === BIG ? 400 : 800} ${size}px ${font}`; cx.textAlign = align; cx.textBaseline = 'alphabetic'; if (out) { cx.lineJoin = 'round'; cx.lineWidth = out; cx.strokeStyle = INK; cx.strokeText(s, x, y); } cx.fillStyle = fill; cx.fillText(s, x, y); };
const stat = (label, v, x, y, big, align) => { // on a cream plate, so it reads against every sky
  cx.font = `400 ${big}px ${BIG}`; let w = cx.measureText(v).width; cx.font = `800 14px ${TXT}`; w = Math.max(w, cx.measureText(label).width) + 20;
  Art.RR(cx, align === 'right' ? x - w + 10 : x - 10, y - 17, w, big + 27, 14, CREAM); text(label, x, y, 14, TXT, INK, align); text(v, x, y + big * .98, big, BIG, INK, align); };
const badge = (id, x, y, r, m) => { Art.O(cx, x, y + 3, r + 3, r + 3, 'rgba(6,42,50,.45)'); Art.O(cx, x, y, r + 3, r + 3, CREAM); Art.O(cx, x, y, r, r, '#1f8f96'); cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.rect(x - r, y - r * 1.5, r * 2, r * 1.5); cx.clip(); Art.who(cx, id, x, y + r * .1, r * 1.85, m, clock); cx.restore(); };

function mini(S, x, y, k) {
  Art.RR(cx, x - 4, y - 4, k * W + 8, k * H + 8, 7, CREAM); Art.RR(cx, x - 1, y - 1, k * W + 2, k * H + 2, 4, '#0a3f47');
  for (let j = 1; j <= H; j++) for (let i = 0; i < W; i++) { const q = S.g[j][i]; if (!q || (q.s === 'm' && q.t <= q.p)) continue; cx.fillStyle = q.k < 0 ? '#b27c46' : q.s === 'm' ? '#fff' : Art.KIND[q.k][0]; cx.fillRect(x + i * k + .4, y + (H - j) * k + .4, k - .8, k - .8); }
}

function hud() {
  const { S, R, mode, foe } = G, time = `${Math.floor(Math.max(0, 7200 - G.t) / 3600)}:${String(Math.floor(Math.max(0, 7200 - G.t) / 60) % 60).padStart(2, '0')}`;
  const second = mode === 'endless' ? ['Speed', G.lv] : mode === 'rush' ? ['Time', time] : mode === 'school' ? ['Swaps left', S.moves] : null, score = S.score.toLocaleString();
  if (L.wide) {
    const x = L.sx, w = L.sw, m = x + w / 2; let y = L.by;
    if (foe) { const r = Math.min(46, w * .28), k = Math.floor(Math.min(14, (vh - 330) / H)); L.foe = { x: x + r + 6, y: y + r + 6 }; badge(foe.id, L.foe.x, L.foe.y, r, G.rmood); text(foe.name, x, y + r * 2 + 36, 18, TXT, CREAM, 'left', 5); if (k > 4) mini(R, x + 4, y + r * 2 + 52, k); stat('Score', score, x + 10, L.by + L.C * H - 118, 34); }
    else { badge('nib', x + 44, y + 48, 40, G.mood); stat(mode === 'school' ? 'Lesson' : 'Score', mode === 'school' ? G.opt + 1 : score, x + 10, y + 128, 44); if (second) stat(second[0], second[1], x + 10, y + 216, 44); if (mode !== 'school') stat('Best chain', G.chain, x + 10, y + 304, 44); }
    return;
  }
  const y = L.by - 62;
  if (foe) {
    const k = 6.3, mx = vw - 14 - k * W; mini(R, mx, L.by - 16 - k * H, k); L.foe = { x: mx - 44, y: y + 20 }; badge(foe.id, L.foe.x, L.foe.y, 29, G.rmood); badge('nib', 94, y + 20, 25, G.mood); stat('Score', score, 137, y + 10, score.length > 5 ? 20 : 26);
  } else { badge('nib', vw - 48, y + 20, 30, G.mood); stat(mode === 'school' ? 'Lesson' : 'Score', mode === 'school' ? G.opt + 1 : score, 78, y + 7, 30); if (second) stat(second[0], second[1], vw - 100, y + 7, 30, 'right'); }
}

function board() {
  const { S } = G, { bx, by, C } = L, w = C * W, h = C * H, danger = S.danger > 1 && !G.end;
  Art.RR(cx, bx - 9, by - 7, w + 18, h + 20, 20, 'rgba(6,42,50,.4)'); Art.RR(cx, bx - 9, by - 9, w + 18, h + 18, 20, danger && Math.sin(clock * 10) > 0 ? '#ff8d86' : CREAM);
  cx.save(); cx.beginPath(); cx.roundRect(bx - 2, by - 2, w + 4, h + 4, 13); cx.clip();
  cx.fillStyle = '#0a3a43'; cx.fillRect(bx - 2, by - 2, w + 4, h + 4);
  // Water stands about as high as the stack, and swells with a chain
  let sum = 0; for (let x = 0; x < W; x++) for (let y = H; y > 0; y--) if (S.g[y][x]) { sum += y; break; }
  const goal = sum / W + S.rise + .6 + surge * 4; level += (goal - level) * .06; const wy = by + h - level * C;
  for (const [o, a, f] of [[-7, 5, '#14646d'], [0, 6, glow > .1 ? '#178a92' : '#117079']]) { cx.fillStyle = f; cx.beginPath(); cx.moveTo(bx - 2, by + h + 2); for (let i = 0; i <= 12; i++) cx.lineTo(bx + w * i / 12, wy + o + Math.sin(clock * 2 + i * .9 + o) * a * (1 + surge * 2)); cx.lineTo(bx + w + 2, by + h + 2); cx.fill(); }
  if (S.chain > 1) { cx.globalAlpha = .3 + glow * .5; text(S.chain, bx + w / 2, by + h * .42, C * (3.4 + glow * .7), BIG, '#ffe2ad', 'center'); cx.globalAlpha = 1; }
  stack(cx, S, bx, by, C, tiles, holds.filter(q => q.id));
  if (G.end && !G.won) { cx.globalAlpha = Math.min(.6, G.end / 60); cx.fillStyle = '#117079'; const y = by + h * Math.max(0, 1 - G.end / 50); cx.fillRect(bx - 2, y, w + 4, h); cx.globalAlpha = 1; }
  if (danger && !S.busy) { cx.fillStyle = '#ee4654'; cx.fillRect(bx, by, w * S.hp / S.hpMax, 5); }
  if (cur) { const y = by + (H - cur.y - S.rise) * C; cx.strokeStyle = '#fff'; cx.lineWidth = 5; cx.beginPath(); cx.roundRect(bx + cur.x * C, y, C * 2, C, C * .26); cx.stroke(); }
  cx.restore();
  S.inq.slice(0, 5).forEach((q, i) => { const k = C * .13, X = bx + 8 + i * (k * 6 + 8), ww = k * q.w, hh = Math.min(k * 1.5 * q.h, C * .9), y = by - 10 + (q.t < 40 && !calm ? Math.sin(q.t) * 2 : 0); cx.save(); cx.translate(X, y); Art.wood(cx, Math.max(20, ww), Math.max(11, hh), k * 2.4); cx.restore(); });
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

function sea() { // the front wave surges with long chains
  const k = surge, y = vh - 14 - k * vh * .22; if (k < .04) return;
  for (const [o, f] of [[-16, 'rgba(255,255,255,.55)'], [0, 'rgba(23,138,146,.75)']]) { cx.fillStyle = f; cx.beginPath(); cx.moveTo(0, vh); for (let i = 0; i <= 14; i++) cx.lineTo(vw * i / 14, y + o * k + Math.sin(clock * 2.4 + i * .8 + o) * 16 * k); cx.lineTo(vw, vh); cx.fill(); }
}

function poster() { // title picture: Nib riding a raft of creatures
  const t = $('menu').getBoundingClientRect().top, s0 = $('rank').getBoundingClientRect().bottom, room = t - s0 - 12; if (room < 80) return;
  const q = Math.min(room / 5, vw / 7.4, 74), bob = i => calm ? 0 : Math.sin(clock * 1.5 + i * .7) * q * .05, rows = [[4, 1, 0, 5, 3, 2], [2, 3, 4, 1], [0, 5]], bx = vw / 2, by = t - 14 - q * .42; let n = 0;
  rows.forEach((r, j) => r.forEach((k, i) => { const x = bx + (i - r.length / 2) * q, y = by - (j + 1) * q + bob(i + j) + q * .25; cx.drawImage(tiles[k][n++ % 4 === Math.floor(clock / 1.3) % 4 ? 1 : 0], x, y, q, q); }));
  Art.who(cx, 'nib', bx, by - 3 * q - q * .62 + bob(1) + q * .25, q * 2.05, Math.sin(clock * .7) > .6 ? 1 : 0, clock);
  for (const [o, a, f] of [[-q * .3, 5, 'rgba(255,255,255,.8)'], [-q * .18, 5, '#2fa7a4'], [q * .22, 6, '#168088']]) { cx.fillStyle = f; cx.beginPath(); cx.moveTo(0, vh); for (let i = 0; i <= 18; i++) cx.lineTo(vw * i / 18, by + o + Math.sin(i * .9 + (calm ? 0 : clock * 1.6) + o) * a); cx.lineTo(vw, vh); cx.fill(); }
}

function draw() {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(back, 0, 0, cv.width, cv.height); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!G) { if (scr === 'title') poster(); return; }
  sea(); cx.save(); if (shake) cx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); board(); cx.restore(); hud();
  for (const p of parts) { const k = 1 - p.t / p.l; if (p.ring) { cx.globalAlpha = k; cx.strokeStyle = '#fff'; cx.lineWidth = 4 * k + .5; cx.beginPath(); cx.arc(p.x, p.y, p.r * (2 - k), 0, TAU); cx.stroke(); } else { cx.globalAlpha = Math.min(1, k * 2); Art.O(cx, p.x, p.y, p.r * (.5 + k * .5), p.r * (.5 + k * .5), p.c); } } cx.globalAlpha = 1;
  for (const s of shots) { const k = s.t / 30, e = k * k * (3 - 2 * k); for (let i = 0; i < 5; i++) { const q = clamp(e - i * .05, 0, 1), x = s.x0 + (s.x1 - s.x0) * q, y = s.y0 + (s.y1 - s.y0) * q - Math.sin(q * Math.PI) * 60; Art.O(cx, x, y, (9 + s.n * 2) * (1 - i * .17), (9 + s.n * 2) * (1 - i * .17), i ? '#8be0dc' : '#fff'); } }
  for (const n of notes) {
    const a = Math.min(1, n.t / 7), pop = a < 1 ? .5 + a * .65 : 1.15 - Math.min(.15, (n.t - 7) * .03); cx.globalAlpha = Math.min(1, (n.l - n.t) / 14); let sz = n.size; cx.font = `400 ${sz}px ${BIG}`; const tw = cx.measureText(n.s).width, fit = Math.min(1, (vw - 30) / (tw * 1.15)); sz *= fit;
    const half = tw * fit * .58, x = clamp(n.x, half + 8, vw - half - 8); cx.save(); cx.translate(x, Math.max(n.y, L.by + 20) - (calm ? 0 : n.t * .35)); cx.scale(pop, pop); text(n.s, 0, 0, sz, BIG, CREAM, 'center', sz * .22); if (n.sub) text(n.sub, 0, sz * .74, Math.max(16, sz * .42), TXT, '#ffd76a', 'center', 6); cx.restore();
  } cx.globalAlpha = 1;
  if (G.wait > 0) intro(); else if (G.mode === 'school' && G.t < 170 && !G.end && !G.path.length) banner(SCHOOL[lesson(G.opt).g].name, SCHOOL[lesson(G.opt).g].tip, L.by + L.C * 1.2);
}
function banner(a, b, y) { cx.font = `800 17px ${TXT}`; const x = L.bx + L.C * 3, ws = b.split(' '), ls = ['']; for (const w of ws) { const t = (ls.at(-1) + ' ' + w).trim(); if (cx.measureText(t).width > L.C * W - 36) ls.push(w); else ls[ls.length - 1] = t; } Art.RR(cx, L.bx + 6, y - 40, L.C * W - 12, 64 + ls.length * 22, 18, CREAM); text(a, x, y, 32, BIG, CORAL, 'center'); ls.forEach((l, i) => text(l, x, y + 27 + i * 22, 17, TXT, INK, 'center')); }
function intro() {
  const x = L.bx + L.C * 3, y = L.by + L.C * 2.7;
  if (G.foe) { Art.RR(cx, L.bx + 6, y - L.C * 1.9, L.C * W - 12, L.C * 4.5, 22, CREAM); badge(G.foe.id, x, y - L.C * .35, L.C * 1.05, 0); text(G.foe.name, x, y + L.C * 1.45, Math.min(34, L.C * .66), BIG, CORAL, 'center'); text('“' + G.foe.line + '”', x, y + L.C * 2.05, Math.min(17, L.C * .33), TXT, INK, 'center'); }
  else text('Ready?', x, y, L.C * 1.1, BIG, CREAM, 'center', L.C * .2);
}

// ---- Menus ----
function title() {
  const r = RANKS.filter(([n]) => save.chain >= n).at(-1)[1], done = Object.keys(save.school).length;
  $('rank').textContent = save.chain > 1 ? `${r}, longest chain ${save.chain}` : ''; $('vsNote').textContent = '';
  $('endNote').textContent = save.best.endless ? 'Best ' + save.best.endless.toLocaleString() : ''; $('rushNote').textContent = save.best.rush ? 'Best ' + save.best.rush.toLocaleString() : ''; $('schNote').textContent = done ? `${done} of ${LES.length} clear` : '';
  for (const [b, k] of [['tFx', 'fx'], ['tMus', 'mus']]) $(b).setAttribute('aria-pressed', !!save[k]);
}
function ladder() {
  $('foes').innerHTML = RIVALS.map((f, i) => `<button data-i="${i}" ${i > save.rung ? 'disabled aria-label="Locked rival"' : ''}><canvas width="252" height="252"></canvas>${i > save.rung ? '' : f.name}</button>`).join('');
  for (const b of $('foes').children) { const c = b.firstChild.getContext('2d'); c.scale(2.52, 2.52); Art.who(c, RIVALS[b.dataset.i].id, 50, 52, 88, b.dataset.i < save.rung ? 2 : 0, 1); b.onclick = () => start('versus', +b.dataset.i); }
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
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } const k = c.getContext('2d'), C = Math.min(44, w / 7); k.setTransform(dpr, 0, 0, dpr, 0, 0); k.clearRect(0, 0, w, h); k.fillStyle = '#117079'; k.fillRect(0, h * .3, w, h);
  const bx = (w - C * W) / 2, by = h - C * H - 8; stack(k, d.S, bx, by, C, tiles); if (d.t < 86) { const [x, y] = d.p.s[0], e = clamp((d.t - 45) / 35, 0, 1), a = d.S.g[y][x]; Art.hand(k, bx + ((a ? x : x + 1) + (a ? e : -e) + .5) * C, by + (H - y + .5) * C, C, d.t > 30); }
  if (d.S.chain > 1) { k.font = `400 34px ${BIG}`; k.textAlign = 'right'; k.fillStyle = '#ffe2ad'; k.fillText(d.S.chain + ' links', w - 14, 38); }
}

// ---- Buttons and keys ----
const on = (id, f) => $(id).addEventListener('click', () => { Sound.wake(); Sound.tap(); f(); });
on('mVs', () => show('ladder')); on('mEnd', () => show('speed')); on('goEnd', () => start('endless')); on('mRush', () => start('rush')); on('mSchool', () => show('school')); on('mLog', () => show('log')); on('mHow', () => show('how')); on('howBack', () => show('title'));
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => { Sound.tap(); show(b.dataset.go); });
for (const [b, k] of [['tFx', 'fx'], ['tMus', 'mus']]) on(b, () => { save[k] = !save[k]; Sound.set(k, save[k]); keep(); title(); }); Sound.set('fx', save.fx); Sound.set('mus', save.mus);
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
hot?.snapshot?.(() => G && !G.end && ['play', 'paused'].includes(scr) ? { v: 1, mode: G.mode, opt: G.opt, t: G.t, wait: G.wait, S: G.S, R: G.R || null, path: G.path || [], undo: G.undo || [], chain: G.chain, combo: G.combo, lv: G.lv } : {});
function boot(d) {
  show('title'); if (d?.v === 1) try { start(d.mode, d.opt); Object.assign(G, { t: d.t, wait: d.wait, S: d.S, chain: d.chain, combo: d.combo, lv: d.lv, path: d.path, undo: d.undo }); if (d.R) G.R = d.R; pause(); } catch { show('title'); }
  requestAnimationFrame(t => { last = t; frame(t); }); document.fonts?.load(`40px Shrikhand`).then(() => layout()).catch(() => {});
}
hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (location.protocol === 'file:' || location.hostname === 'localhost') window.__swash = { get G() { return G; }, get L() { return L; }, get scr() { return scr; }, start, show, save, finish, tick };
}

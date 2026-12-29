'use strict';
{
const E = Engine, { W, H, T } = E, $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d'), ux = $('un').getContext('2d'); // bottom to top: back (the scene), un (the well), gl (blocks and characters), cv (words and fingers)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const INK = Art.INK, CREAM = '#fff8e8', HOT = '#ff2e7e', SUN = '#ffd21f', BIG = '"Dela Gothic One", Impact, "Arial Black", sans-serif', TXT = 'Figtree, system-ui, sans-serif';

const CAST = [ // they all play the same; pick the one you like. The first five are there from the start, the rest turn up after that many finished games
  { id: 'vex', name: 'Vex', line: 'Courier. Never late, never sorry.', at: 0 }, { id: 'axel', name: 'Axel', line: 'Getaway driver. You\'re already gone.', at: 0 },
  { id: 'calyx', name: 'Calyx', line: 'Hexes, herbs, light biting.', at: 0 }, { id: 'kestrel', name: 'Kestrel', line: 'Sky captain. One eye, no map.', at: 0 },
  { id: 'sable', name: 'Sable', line: 'Late-night DJ. Very late.', at: 0 }, { id: 'rook', name: 'Rook', line: 'Duels at dawn. Naps by nine.', at: 2 },
  { id: 'ondine', name: 'Ondine', line: 'Sings to ships. Ships listen.', at: 4 }, { id: 'ion', name: 'Ion', line: 'Sword machine. Retired twice.', at: 7 },
  { id: 'gristle', name: 'Gristle', line: 'Owns the scrapyard. And your car.', at: 10 }, { id: 'lux', name: 'Lux', line: 'Jewel thief. Returns the ugly ones.', at: 14 },
  { id: 'orin', name: 'Orin', line: 'Went to space. Mostly came back.', at: 18 }, { id: 'soren', name: 'Soren', line: 'Frost knight. Warm once. Hated it.', at: 24 }
];
const RANKS = [[1, 'Rookie'], [2, 'Live wire'], [3, 'Hot streak'], [4, 'Troublemaker'], [5, 'Chain reactor'], [7, 'Menace'], [9, 'Meltdown']];

Vox.init($('gl'), Art.KIND);

// ---- Saved on this device only ----
const KEY = 'swash.v1', save = { best: { endless: 0, rush: 0 }, chain: 1, combo: 3, chains: {}, combos: {}, who: 'vex', school: {}, hist: [], fx: true, mus: true, lv: 1, taught: 0, games: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
if (!CAST.some(c => c.id === save.who)) save.who = 'vex';
const all = /[?&]all\b/.test(location.search), open = c => all || c.at <= save.games || c.id === save.kept, toGo = c => `${c.at - save.games} more game${c.at - save.games > 1 ? 's' : ''}`; if (!open(CAST.find(c => c.id === save.who))) save.kept = save.who; // whoever you already played with stays yours
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ---- State ----
let scr = 'title', seen = save.who, G = null, L = {}, back = null, tiles = null, clock = 0, shake = 0, freeze = 0, surge = 0, level = 0, glow = 0, cheer = 0, want = 'endless', vw = 0, vh = 0, dpr = 1;
let sharp = 2, holds = [], parts = [], bits = [], cutin = 0, turn = 0, grip = null, thumbs = [], notes = [], cur = null, demo = null, bow = 0, building = false; // bow: ticks until the new one steps out of the dark

function show(id) {
  scr = id; bow = 0; seen = id === 'meet' ? G.meet.id : save.who; for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id);
  $('hud').classList.toggle('on', !!G && id === 'play'); if (id !== 'play') holds = [];
  if (id === 'title' || id === 'pick') { G = null; cheer = 0; one()?.ready(); Sound.theme(save.who); Sound.rush(0); }
  if (id === 'title') title(); if (id === 'pick') pick(); if (id === 'meet') meet(); if (id === 'school') school(); if (id === 'log') logbook(); switches();
  if (id === 'how') startDemo(); else demo = null;
  layout();
}

function layout() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2.5);
  for (const e of [$('back'), $('un'), cv]) if (e.width !== Math.round(vw * dpr) || e.height !== Math.round(vh * dpr)) { e.width = Math.round(vw * dpr); e.height = Math.round(vh * dpr); if (e.id === 'back') back = null; }
  Vox.size(vw, vh, Math.min(dpr, sharp));
  const wide = vw / vh > .78, low = wide && vh <= 430, l = { wide, low };
  if (wide) {
    l.C = Math.floor(Math.min((vh - (low ? 28 : 44)) / H, (vw - 260) / W)); const side = Math.min(230, vw - l.C * W - 60);
    l.bx = Math.round((vw - l.C * W - side - 26) / 2); l.by = Math.round((vh - l.C * H) / 2) + (low ? -1 : 2); l.sx = l.bx + l.C * W + 26; l.sw = side;
  } else {
    l.C = Math.floor(Math.min((vw - 26) / W, (vh - 98 - 64) / H)); l.bx = Math.round((vw - l.C * W) / 2);
    const spare = vh - 98 - 64 - l.C * H; l.by = 96 + Math.round(Math.min(spare / 3, 26));
  }
  L = l; const px = Math.round(l.C * dpr); if (!tiles || tiles.px !== px) { tiles = Art.sprites(px); tiles.px = px; }
  const key = [vw, vh, dpr, seen, !G || scr === 'meet'].join();
  if (back !== key) { back = key; $('back').getContext('2d').drawImage(Art.scene(vw, vh, dpr, seen, G && scr !== 'meet' ? .5 : .47), 0, 0); }
  const p = $('pause'), f = $('foot');
  const hs = Math.min(vw < 350 ? 62 : 128, l.by - 12); l.hero = wide ? { x: l.sx, y: l.by - 6, w: l.sw, h: clamp(l.C * H - (G?.mode === 'school' ? 340 : 336), 96, 250) } : { x: l.bx + l.C * W - hs / 2 + 2, y: l.by - 8, s: hs };
  if (wide) { p.style.cssText = `left:${l.sx + l.sw - 46}px;top:${l.by}px`; f.style.cssText = `left:${l.sx}px;width:${l.sw}px;top:${l.by + l.C * H - (G?.mode === 'school' ? 148 : 50)}px;flex-direction:column`; }
  else { p.style.cssText = `left:12px;top:${l.by - 66}px`; f.style.cssText = `left:${l.bx - 6}px;width:${l.C * W + 12}px;top:${l.by + l.C * H + 13}px`; }
}

// ---- Starting and ending games ----
const speedFor = lv => Math.max(48, 800 * .925 ** (lv - 1));
function start(mode, opt = 0) {
  seen = save.who; Sound.wake(); one()?.ready(); holds = []; parts = []; bits = []; cutin = 0; notes = []; freeze = shake = surge = level = glow = 0; cur = null;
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
  won ? Sound.win() : Sound.lose(); mood(won ? 1 : 2, 999); G.glad = fresh; one()?.danger(false, true); acts(won ? 'win' : 'lose'); tell(save.who, won ? 'win' : 'lose');
  G.was = save.best[G.mode] || 0; if (G.mode in save.best && S.score > G.was) { save.best[G.mode] = S.score; }
  if (G.mode !== 'school' && G.t > 900) { save.hist.push(Math.round(S.score / (G.t / 3600))); save.hist = save.hist.slice(-14); }
  if (G.mode === 'school') save.school[G.opt] = 1; else { save.games++; G.meet = CAST.find(c => c.at === save.games && c.id !== save.kept && !all); }
  note(won ? (G.mode === 'school' ? 'Clear!' : 'Time!') : 'Topped out!', L.bx + L.C * 3, L.by + L.C * 5, L.C * 1.15, 90); keep();
}
function results() {
  if (G.meet && !G.met) { G.met = true; return show('meet'); } const next = CAST.find(c => !open(c));
  const S = G.S, sc = G.mode === 'school'; let go = 'Play again', act = () => start(G.mode, G.opt), b = 'Change character', bAct = () => { want = G.mode; show('pick'); };
  $('rT').textContent = sc ? 'Lesson clear' : S.score > G.was && G.was ? 'New best!' : G.mode === 'rush' ? 'Time is up' : 'Good run';
  $('rS').textContent = sc ? SCHOOL[lesson(G.opt).g].tip : next ? `${toGo(next)} until ${next.name} turns up.` : G.chain > 1 ? `Your best chain was ${G.chain} links.` : 'Next goal: let one pop drop another match.';
  const n = [[S.score.toLocaleString(), 'Score', S.score > G.was && !sc], [G.chain, 'Best chain', G.fresh & 1], [G.combo || '–', 'Best combo', G.fresh & 2]];
  $('rN').innerHTML = n.map(([a, l, f]) => `<div class="${f ? 'new' : ''}"><b>${a}</b>${l}${f ? ', a record' : ''}</div>`).join(''); $('rN').hidden = sc;
  if (sc) { b = 'All lessons'; bAct = () => show('school'); if (G.opt < LES.length - 1) { go = 'Next lesson'; act = () => start('school', G.opt + 1); } }
  $('rGo').textContent = go; $('rGo').onclick = act; $('rB').textContent = b; $('rB').onclick = bAct; show('result'); if (!sc && G.was && S.score > G.was) acts('record'); if (G.glad && !G.won) { Sound.win(); tell(save.who, 'win'); }
}

// ---- Fingers ----
const cellAt = (px, py) => ({ x: Math.floor((px - L.bx) / L.C), y: H - Math.floor((py - L.by + G.S.rise * L.C) / L.C), f: ((py - L.by + G.S.rise * L.C) / L.C) % 1 });
const mid = x => L.bx + (x + .5) * L.C;
cv.addEventListener('pointerdown', e => {
  Sound.wake(); if (scr !== 'play' || G.end || holds.length > 1) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {}
  const px = e.clientX, py = e.clientY; if (px < L.bx - 14 || px > L.bx + L.C * W + 14 || py < L.by - 8 || py > L.by + L.C * H + 14) return;
  let { x, y, f } = cellAt(clamp(px, L.bx + 1, L.bx + L.C * W - 1), py); const S = G.S, h = { pid: e.pointerId, id: 0, sx: px, sy: py, fx: px, fy: py, ax: 0, up: 0, given: 0, vx: x, lift: false, lo: 0, hi: W - 1 }; y = clamp(y, 1, H);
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
    if (f.c.s === 'f' || f.c.c) { h.fell = true; h.vx = f.x; h.lo = 0; h.hi = W - 1; if (h.up) return false; return true; }
    if (h.fell && f.c.s === 'i') { h.fell = false; h.ax = h.fx - mid(f.x); } // it dropped: pick it up again from where it landed
    S.g[f.y].forEach((q, x) => { if (q && q.s === 'm') x < f.x ? h.lo = Math.max(h.lo, x + 1) : h.hi = Math.min(h.hi, x - 1); }); // a line in its way is a wall, and stays one until you let go, so nothing is pulled through the hole it leaves
    const pos = clamp((h.fx - h.ax - L.bx) / L.C - .5, h.lo ? h.lo - .1 : 0, h.hi < W - 1 ? h.hi + .1 : W - 1), tx = Math.abs(pos - f.x) > .5 ? Math.round(pos) : f.x;
    const was = h.vx; h.vx += (clamp(pos, f.x - .5, f.x + .5) - h.vx) * .6; h.tilt = (h.tilt || 0) * .8 + (h.vx - was) * .9; if (tx !== f.x) { S.holds.push({ id: h.id, tx }); h.moved = true; }
    if (h.up && (tx === f.x || h.up++ > 14)) return false; return true;
  });
}

// ---- Whoever is on stage ----
// What they do is in acts.js, how it moves in life.js. They only ever look on: nothing here changes the game.
const one = () => Vox.ok ? Life.of(seen) : null, acts = (what, n) => one()?.play(what, n), SAY = { // when each shout of theirs comes and how long it lasts (see sound.js), so that their mouth goes with it
  pick: () => [[.16, .24]], go: () => [[0, .2]], link: () => [[.16, .2]], combo: id => Sound.calls[id].map(([t, , l]) => [t + .04, l]), big: (id, n) => Array.from({ length: Math.min(3, n - 2) }, (_, i) => [.12 + i * .17, i > 1 ? .34 : .13]), danger: () => [[0, .15]], lose: () => [[.1, .7]], win: () => [[.85, .13], [1.01, .13], [1.17, .4]] };
const tell = (id, what, n) => { Sound.say(id, what, n); if (Vox.ok) Life.of(id).speak(SAY[what](id, n), true); };
/** Where a point on the screen is for them: left to right and down to up, from -1 to 1. */
function toward(px, py) {
  if (!G || scr !== 'play') return [clamp((px - vw / 2) / (vw * .45), -1, 1), clamp((vh * .4 - py) / (vh * .5), -1, 1)];
  const h = L.hero, x = L.wide ? h.x + h.w / 2 : h.x, y = L.wide ? h.y + h.h * .55 : h.y - h.s * .45; return [clamp((px - x) / (L.C * 4.5), -1, 1), clamp((y - py) / (L.C * 9) - .12, -1, 1)];
}
const eyes = (px, py, secs) => one()?.see(...toward(px, py), secs);
function alive() {
  const me = one(); if (!me || !['play', 'title', 'pick', 'meet', 'result'].includes(scr) || scr === 'result' && !G) return; me.edge = scr === 'play' && !L.wide; me.watch = null; if (cutin && me.edge) { me.see(0, .1, .2); me.face.b = -1; me.face.next = Math.max(me.face.next, .2); } // in the close-up they look at you, and do not blink
  if (scr === 'play' && G) { const h = holds[0], S = G.S; if (h) { eyes(h.fx, h.fy, .4); me.idle = 0; } let x = 2.5, y = 3; if (S.danger) for (let i = 0; i < W; i++) for (let j = H; j > y; j--) if (S.g[j][i]) { x = i; y = j; } me.watch = toward(mid(x), L.by + (H - y) * L.C); } // when nothing else goes on they watch the stack, and when it is high its top
  me.tick(1 / 60);
}

// ---- One tick ----
const mood = (m, t) => { G.mood = m; G.moodT = t; };
function tick() {
  clock += 1 / 60; fx(); alive(); if (demo) demoTick();
  if (bow && !--bow) { cheer = 90; Sound.win(); acts('pick'); tell(seen, 'win'); } if (scr !== 'play' || !G) return;
  if (G.end) { if (++G.end > (G.mode === 'school' ? 70 : 105)) results(); return; }
  if (G.wait > 0) { G.wait--; if (G.wait === 60 || G.wait === 30) Sound.count(false); if (!G.wait) { Sound.count(true); acts('go'); tell(save.who, 'go'); note('Go!', L.bx + L.C * 3, L.by + L.C * 4, L.C * 1.2, 50); } return; }
  if (freeze > 0) { freeze--; return; }
  const { S } = G; G.t++; if (G.moodT && !--G.moodT) G.mood = 0;
  fingers(); if (G.mode === 'school' && E.settled(S) && G.preM !== S.moves) { G.pre = JSON.stringify(S); G.preM = S.moves; }
  E.step(S); const mine = S.ev; S.ev = []; for (const e of mine) react(e);
  if (S.danger > 1 && !G.end) { if (!G.mood) mood(2, 15); if (G.t % 48 === 0) Sound.warn(); if (!G.scared) tell(save.who, 'danger'); G.scared = 240; one()?.danger(true); } else if (G.scared && --G.scared === 190) one()?.danger(false);
  Sound.rush(S.danger > 1 ? 2 : S.danger || (G.mode === 'rush' && G.t > 5400) ? 1 : 0);
  if (G.mode === 'endless') { const lv = save.lv + Math.floor(S.cleared / 22); if (lv > G.lv) { G.lv = lv; S.rt = speedFor(lv); if (lv > 7) S.kinds = 6; Sound.level(); glow = 1; mood(1, 70); acts('mid'); note('Speed ' + lv, L.bx + L.C * 3, L.by + L.C * 1.6, L.C * .6, 60); } }
  if (G.mode === 'rush' && G.t >= 7200) finish(true);
  if (G.mode === 'school' && !G.end && G.t > 10 && E.settled(S)) { if (E.empty(S)) finish(true); else if (S.moves === 0 && !G.stuck) { G.stuck = true; mood(2, 90); acts('oops'); note('So close', L.bx + L.C * 3, L.by + L.C * 4, L.C * .9, 90); $('undo').classList.add('go'); } }
}

function react(e) {
  const S = G.S, X = L.bx + ((e.x ?? 0) + .5) * L.C, Y = L.by + (H - (e.y ?? 0) + .5 - S.rise) * L.C;
  if (e.e === 'match') {
    G.matches++; eyes(X, Y, 1); acts(e.q > 3 ? 'mid' : e.n > 3 || e.q > 1 ? 'small' : 'nod'); if (save.taught < 3) { save.taught++; keep(); }
    if (e.n > 3) {
      G.combo = Math.max(G.combo, e.n); save.combos[e.n] = (save.combos[e.n] || 0) + 1; if (e.n > save.combo) { save.combo = e.n; G.fresh |= 2; } keep();
      if (e.q < 2) { Sound.combo(e.n); tell(save.who, 'combo', e.n); note(e.n + ' combo', X, Y - L.C * .3, L.C * .58, 60, '+' + e.pts); mood(1, 60); glow = Math.max(glow, .6); if (!calm) shake = Math.min(8, e.n * .8); }
    }
    if (e.q > 1) {
      if (e.q > 3) cutin = 56; Sound.chain(e.q); tell(save.who, 'link', e.q); surge = Math.max(surge, Math.min(1, e.q / 7)); glow = 1; G.chain = Math.max(G.chain, e.q); mood(1, 90);
      note(e.q + (e.n > 3 ? ' links, ' + e.n + ' combo' : ' links'), X, Y - L.C * .3, L.C * Math.min(1, (e.n > 3 ? .46 : .58) + e.q * .06), 72, '', e.q);
      if (!calm) { freeze = Math.min(8, e.q + 1); shake = Math.min(11, e.q * 1.6); } try { navigator.vibrate?.(12 + e.q * 8); } catch {}
    }
  } else if (e.e === 'chainEnd') {
    save.chains[e.n] = (save.chains[e.n] || 0) + 1; if (e.n > save.chain) { save.chain = e.n; G.fresh |= 1; note('Longest chain yet!', L.bx + L.C * 3, L.by + L.C * 3, L.C * .5, 90); } Sound.chainEnd(e.n); if (e.n > 2) { acts('big'); tell(save.who, 'big', e.n); } keep();
  } else if (e.e === 'over') finish(false);
  else if (e.e === 'swap') { Sound.swap(); if (G.mode === 'school') { G.undo.push(G.pre); G.path.push([e.x, e.y]); } }
  else if (e.e === 'land') Sound.land();
  else if (e.e === 'pop') { Sound.pop(e.n, e.q); burst(X, Y, Art.KIND[e.k], e.q); }
}
function burst(x, y, col, q) { // the block comes apart into little cubes
  parts.push({ x, y, r: L.C * .3, t: 0, l: 20 }); if (parts.length > 40) parts.shift(); const n = calm ? 3 : Math.min(13, 8 + q), X = (x - L.bx) / L.C, Y = H - (y - L.by) / L.C; if (bits.length > 220) bits.splice(0, 60);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random(), v = .035 + Math.random() * .055 + q * .006, h = col[i % 3]; bits.push({ x: X + Math.cos(a) * .2, y: Y + Math.sin(a) * .2, z: Math.random() * .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v + .05, vz: .02 + Math.random() * .09, s: .12 + Math.random() * .13, a: Math.random() * 6, va: (Math.random() - .5) * .4, t: 0, l: 30 + Math.random() * 16, k: 1, c: [1, 3, 5].map(j => parseInt(h.slice(j, j + 2), 16)) }); }
}
const note = (s, x, y, size, l, sub, pow = 0) => { notes.push({ s: String(s), x, y, size, l, t: 0, sub, pow }); if (notes.length > 6) notes.shift(); };
function fx() {
  parts = parts.filter(p => ++p.t < p.l); bits = bits.filter(p => { p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vy -= .0052; p.a += p.va; if (++p.t > p.l - 10) p.s *= .86; return p.t < p.l; }); notes = notes.filter(n => ++n.t < n.l);
  shake *= .86; if (shake < .3) shake = 0; surge *= .99; glow *= .97; if (cheer) cheer--; if (cutin) cutin--; if (!grip) turn *= .9;
}

// ---- Drawing ----
function cubes(S, hs = [], still) { // where every block is this instant, for the 3D view. Same timing as ever; only the look is new
  const top = Array(W).fill(0), out = []; for (let y = 1; y <= H; y++) for (let x = 0; x < W; x++) if (S.g[y][x]?.s === 'i') top[x] = y;
  for (let y = 0; y <= H + 1; y++) for (let x = 0; x < W; x++) {
    const q = S.g[y][x]; if (!q || q.k < 0) continue; const b = { k: q.k, x: x + .5, y: y - .5 + S.rise }; if (!y) { b.dim = .55; out.push(b); continue; }
    if (q.s === 'm') {
      const total = q.p + T.flash + q.n * T.pop, e = total - q.t, left = q.t - q.p; if (left <= 0) continue;
      if (e < 22) { b.flash = 1 - e / 22; b.z = calm ? 0 : Math.sin(e / 22 * Math.PI) * .5; } else b.flash = .12; if (!calm) { b.ry = Math.sin(e * .42) * .22; b.s = 1.03; if (left < 9) { const k = 1 - left / 9; b.ry += k * k * 3; b.s = 1 + k * .22; b.z = k * .6; b.flash = k * .7; } } out.push(b); continue;
    }
    if (q.s === 's') { b.x -= q.d * q.t / T.swap; if (!calm) b.ry = q.d * Math.sin(q.t / T.swap * Math.PI) * .42; } if (q.s === 'f') { b.y += Math.max(0, 1 - q.t / T.fall); if (!calm) b.rx = -.12; }
    if (q.l) { const k = Math.sin(q.l / T.land * Math.PI) * .13; b.sy = 1 - k; b.sx = 1 + k * .5; } const h = hs.find(h => h.id === q.id); if (h) { b.x = h.vx + .5; b.z = .4; b.s = 1.05; b.edge = 2; if (!calm) b.ry = clamp(h.tilt || 0, -.55, .55); }
    if (!S.still && !still && top[x] >= H - 1) { b.edge ||= 1; if (!calm) b.sy = (b.sy ?? 1) * (1 - Math.abs(Math.sin(clock * 9 + x)) * .09); } if (b.sy) b.y -= (1 - b.sy) / 2; out.push(b);
  }
  return out;
}
const lens = (bx, by, C) => ({ bx, by: by + C * H, C, cx: bx + C * W / 2, cy: by + C });
function actor(box, o) { // the chosen character, wherever they are needed
  if (Vox.ok) return Vox.figure(one(), box, { rimc: Art.WORLD[seen].sun.length === 7 ? Art.WORLD[seen].sun : '#ffffff', ...o }); const s = Math.min(box.w, box.h), c = o.clip || box; ux.save(); ux.beginPath(); ux.rect(c.x, c.y, c.w, c.h); ux.clip(); Art.who(ux, seen, box.x + box.w / 2, box.y + box.h - s * .49, s, o.mood || 0, clock, o.dark); ux.restore();
}
const BUST = { from: 18, to: 55, wide: 17, pitch: 0 };
function rays(c, x, y, r, n, col, a) { // speed lines rushing in from the edges
  c.save(); c.globalAlpha = a; c.fillStyle = col; const s = Math.floor(clock * 20); for (let i = 0; i < n; i++) { const q = (Math.sin((i + s * 7) * 91.7) * 4375.5 % 1 + 1) % 1, b = i / n * TAU + q * .1, w = .008 + q * .03, k = r * (.75 + q * .5); c.beginPath(); c.moveTo(x + Math.cos(b) * k, y + Math.sin(b) * k); c.lineTo(x + Math.cos(b - w) * r * 5, y + Math.sin(b - w) * r * 5); c.lineTo(x + Math.cos(b + w) * r * 5, y + Math.sin(b + w) * r * 5); c.fill(); } c.restore();
}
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

const text = (s, x, y, size, font, fill, align = 'left', out, c = cx) => { c.font = `${font === BIG ? 400 : 800} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'alphabetic'; if (out) { c.lineJoin = 'round'; c.lineWidth = out; c.strokeStyle = INK; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); };
const stat = (label, v, x, y, big, align) => { // on its own plate, so it reads against every sky
  v = String(v); cx.font = `400 ${big}px ${BIG}`; let w = cx.measureText(v).width; cx.font = `800 14px ${TXT}`; w = Math.max(w, cx.measureText(label).width) + 20;
  Art.RR(cx, align === 'right' ? x - w + 10 : x - 10, y - 17, w, big + 25, 8, CREAM, INK, 3); text(label, x, y, 14, TXT, INK, align); text(v, x, y + big * .96, big, BIG, INK, align); };
function star(c, x, y, rx, ry, n, rot, fill, lw = 4) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / n * Math.PI, k = i % 2 ? .72 : 1 + (i % 4 ? .1 : 0); c.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } c.closePath(); c.fillStyle = fill; c.fill(); if (lw) { c.lineJoin = 'miter'; c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }

function panel(c, w, h, id, m, t, key, dark, me) { // a portrait in front of the character's own sky
  const K = Art.WORLD[id], g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, K.sky[0]); g.addColorStop(1, K.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); Art.O(c, w * .72, h * .4, h * .3, h * .3, K.sun); if (dark) { c.fillStyle = 'rgba(29,18,56,.3)'; c.fillRect(0, 0, w, h); }
  if (Vox.ok) Vox.snap(c, 0, 0, w, h, me || new Life.One(id).settle(.4), { ...BUST, dark, rimc: K.sun.length === 7 ? K.sun : '#ffffff', line: key ? 1.6 : 2.4 }); else Art.who(c, id, w / 2, h - h * .98 * .49, h * .98, m, t, dark);
}

function hud() {
  const { S, mode } = G, left = Math.max(0, 7200 - G.t), second = mode === 'endless' ? ['Speed', G.lv] : mode === 'rush' ? ['Time', `${Math.floor(left / 3600)}:${String(Math.floor(left / 60) % 60).padStart(2, '0')}`] : ['Swaps left', S.moves], first = mode === 'school' ? ['Lesson', G.opt + 1] : ['Score', S.score.toLocaleString()];
  if (L.wide) {
    const { x, y, h } = L.hero;
    let v = y + h + 34; for (const q of [first, second, ...(mode === 'school' ? [] : [['Best chain', G.chain]])]) { if (v + 36 > L.by + L.C * H - (mode === 'school' ? 148 : 50)) break; stat(...q, x + 12, v, 32); v += 72; } return;
  }
  const y = L.by - 59, edge = L.hero.x - L.hero.s * .5 - (vw < 350 ? 4 : 13), wide = (s, z) => { cx.font = `400 ${z}px ${BIG}`; const w = cx.measureText(s).width; cx.font = `800 14px ${TXT}`; return w; }; let big = 24;
  while (big > 13 && 80 + wide(String(first[1]), big) + 24 > edge - Math.max(wide(String(second[1]), big), cx.measureText(second[0]).width) - 10) big--; // long scores shrink to fit
  stat(...first, 80, y + 7, big); stat(...second, edge, y + 7, big, 'right');
}

function board() { // behind the blocks: the frame, a box with some depth to it, and the soda
  const c = ux, { S } = G, { bx, by, C } = L, w = C * W, h = C * H, danger = S.danger > 1 && !G.end, K = Art.WORLD[seen], B = lens(bx, by, C);
  Art.RR(c, bx - 9, by - 3, w + 18, h + 18, 14, INK); Art.RR(c, bx - 9, by - 9, w + 18, h + 18, 14, danger && Math.sin(clock * 10) > 0 ? HOT : '#fff', INK, 4);
  c.save(); c.beginPath(); c.roundRect(bx - 1, by - 1, w + 2, h + 2, 7); c.clip();
  const [x0, y0] = Vox.at(B, 0, H, -.95), [x1, y1] = Vox.at(B, W, 0, -.95), g = c.createLinearGradient(0, by, 0, by + h); g.addColorStop(0, K.well[0]); g.addColorStop(1, K.well[1]); c.fillStyle = g; c.fillRect(bx - 1, by - 1, w + 2, h + 2);
  c.fillStyle = 'rgba(29,18,56,.2)'; c.beginPath(); for (const p of [[bx - 1, by - 1], [x0, y0], [x0, y1], [bx - 1, by + h + 1]]) c.lineTo(...p); c.fill(); c.beginPath(); for (const p of [[bx + w + 1, by - 1], [x1, y0], [x1, y1], [bx + w + 1, by + h + 1]]) c.lineTo(...p); c.fill();
  c.fillStyle = 'rgba(29,18,56,.045)'; for (let i = 1; i < W; i += 2) { const a = Vox.at(B, i, H, -.95)[0], b = Vox.at(B, i + 1, H, -.95)[0]; c.fillRect(a, y0, b - a, y1 - y0); } // faint columns, to line things up by
  // The soda stands about as high as the stack, and swells with a chain
  let sum = 0; for (let x = 0; x < W; x++) for (let y = H; y > 0; y--) if (S.g[y][x]) { sum += y; break; }
  const goal = sum / W + S.rise + .6 + surge * 4; level += (goal - level) * .06; const wy = by + h - level * C;
  for (const [o, a, f] of [[-8, 5, '#fff'], [-3, 5, K.soda[0]], [C * .5, 7, K.soda[1]]]) { c.fillStyle = f; c.beginPath(); c.moveTo(bx - 2, by + h + 2); for (let i = 0; i <= 12; i++) c.lineTo(bx + w * i / 12, wy + o + Math.sin(clock * 2 + i * .9 + o) * a * (1 + surge * 2)); c.lineTo(bx + w + 2, by + h + 2); c.fill(); }
  if (!calm) for (let i = 0; i < 12; i++) { const k = (clock * (.12 + i % 4 * .04) + i * .37) % 1, y = by + h - k * level * C; Art.O(c, bx + (i * 61.8 % 100) / 100 * w + Math.sin(clock * 2 + i) * 3, y, 1.5 + i % 3 * 1.3, 0, 'rgba(255,255,255,.65)'); }
  if (S.chain > 1) { c.globalAlpha = .35 + glow * .6; text(S.chain, bx + w / 2, by + h * .4, C * (3 + glow * .7), BIG, SUN, 'center', C * .3, c); c.globalAlpha = 1; }
  if (!Vox.ok) stack(c, S, bx, by, C, tiles, holds.filter(q => q.id));
  c.restore();
}
function lid() { // in front of the blocks
  const { S } = G, { bx, by, C } = L, w = C * W, h = C * H, K = Art.WORLD[seen]; cx.save(); cx.beginPath(); cx.roundRect(bx - 1, by - 1, w + 2, h + 2, 7); cx.clip();
  if (G.end && !G.won) { const y = by + h * Math.max(0, 1 - G.end / 50); cx.globalAlpha = .8; cx.fillStyle = K.soda[1]; cx.fillRect(bx - 2, y, w + 4, h); cx.globalAlpha = 1; cx.fillStyle = '#fff'; cx.fillRect(bx - 2, y - 5, w + 4, 6); }
  if (S.danger > 1 && !G.end && !S.busy) { cx.fillStyle = INK; cx.fillRect(bx - 1, by - 1, w + 2, 9); cx.fillStyle = HOT; cx.fillRect(bx, by, w * S.hp / S.hpMax, 6); }
  if (cur) { const y = by + (H - cur.y - S.rise) * C; for (const [c, l] of [[INK, 9], ['#fff', 4]]) { cx.strokeStyle = c; cx.lineWidth = l; cx.beginPath(); cx.roundRect(bx + cur.x * C, y, C * 2, C, C * .16); cx.stroke(); } }
  cx.restore(); teach();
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
  const k = surge, y = vh - 14 - k * vh * .22, K = Art.WORLD[seen]; if (k < .04) return;
  for (const [o, f] of [[-18, '#fff'], [-6, K.soda[0]], [26, K.soda[1]]]) { ux.fillStyle = f; ux.beginPath(); ux.moveTo(0, vh); for (let i = 0; i <= 14; i++) ux.lineTo(vw * i / 14, y + o * k + Math.sin(clock * 2.4 + i * .8 + o) * 16 * k); ux.lineTo(vw, vh); ux.fill(); }
}

const burstAt = (x, y, s, k) => { if (k > .08) star(ux, x, y, s * (.5 + k * .24), s * (.5 + k * .24), 11, calm ? 0 : clock * .6, SUN); }, spin = () => calm ? 0 : cheer > 26 ? ((cheer - 26) / 34) ** 2 * TAU : 0, mooded = () => cheer && cheer < 40 ? 1 : 0;
function poster() { // title: your character behind a wall of blocks, soda at the front
  if (L.low) return beside(); const t = $('menu').getBoundingClientRect().top, s0 = Math.max($('rank').getBoundingClientRect().bottom, document.querySelector('h1').getBoundingClientRect().bottom), room = t - s0; if (room < 70) return;
  const q = clamp(room * .17, 24, 56), base = t - 12 - q * .3, h = room - q * .75 + (L.wide ? 0 : 14), n = Math.ceil(vw / q / 2) + 1, x0 = vw / 2, y = base - q * .85 - h, list = [];
  burstAt(x0, y + h * .5, h * .9, cheer / 60); actor({ x: 0, y, w: vw, h }, { mood: mooded(), k: 1, spin: spin(), from: 0, to: 57, wide: 14, clip: { x: 0, y: 0, w: vw, h: base } });
  for (let i = -n; i < n; i++) { const far = Math.abs(i + .5) * q > h * .42, hi = far ? 1 + (i * i * 3 + 5) % 3 : 1; for (let j = 0; j < hi; j++) { const f = (clock * .23 + ((i + 40) * 7 + j * 11) % 17 / 17) % 1; list.push({ k: ((i + 40) * 5 + j * 2 + (i & 1) * 2) % 6, x: i + n + .5, y: j + .5, ry: !calm && f < .05 ? f / .05 * TAU : 0, z: !calm && f < .05 ? Math.sin(f / .05 * Math.PI) * .5 : 0 }); } }
  if (Vox.ok) Vox.pile({ bx: x0 - n * q, by: base, C: q, cx: x0, cy: base - q * 6 }, list); else for (const b of list) ux.drawImage(tiles[b.k][0], x0 + (b.x - n - .5) * q, base - (b.y + .5) * q, q, q);
  const K = Art.WORLD[seen]; for (const [o, a, f] of [[-q * .26, 4, '#fff'], [-q * .14, 4, K.soda[0]], [q * .45, 6, K.soda[1]]]) { cx.fillStyle = f; cx.beginPath(); cx.moveTo(0, vh); for (let i = 0; i <= 18; i++) cx.lineTo(vw * i / 18, base + o + Math.sin(i * .9 + (calm ? 0 : clock * 1.6) + o) * a); cx.lineTo(vw, vh); cx.fill(); }
}
function beside() { // the title on a phone held sideways: your character next to the menu, on a row of blocks
  const w = $('menu').getBoundingClientRect().left - 10, q = 30, base = vh - 16, h = base - q * .6 - 6, x0 = w / 2, y = base - q * .85 - h, K = Art.WORLD[seen], n = Math.ceil(vw / q) + 1; burstAt(x0, y + h * .5, h * .9, cheer / 60);
  actor({ x: 0, y, w, h }, { mood: mooded(), k: 1, spin: spin(), from: 0, to: 57, wide: 14 }); const list = Array.from({ length: n }, (_, i) => ({ k: (i * 5 + (i & 1) * 2) % 6, x: i + .5, y: .5, ry: 0, z: 0 })), left = x0 - Math.ceil(x0 / q) * q;
  if (Vox.ok) Vox.pile({ bx: left, by: base, C: q, cx: vw / 2, cy: base - q * 5 }, list); else for (const b of list) ux.drawImage(tiles[b.k][0], left + (b.x - .5) * q, base - q, q, q);
  for (const [o, a, f] of [[-8, 2, '#fff'], [-4, 2, K.soda[0]], [7, 2, K.soda[1]]]) { cx.fillStyle = f; cx.beginPath(); cx.moveTo(0, vh); for (let i = 0; i <= 18; i++) cx.lineTo(vw * i / 18, base + o + Math.sin(i * .9 + (calm ? 0 : clock * 1.6) + o) * a); cx.lineTo(vw, vh); cx.fill(); }
}
function podium() { // character select: the one you picked, head to toe
  const b = document.querySelector('.scr.on .band').getBoundingClientRect(), dark = scr === 'meet' ? bow > 0 : !open(CAST.find(c => c.id === seen)), base = L.wide ? vh - 14 : b.top, w = L.wide ? b.left - 10 : vw, h = base - (L.wide ? 50 : 4); if (cheer) rays(ux, w / 2, base - h * .5, h * .55, 60, '#fff', cheer / 80); burstAt(w / 2, base - h * .5, h * .95, cheer / 60);
  Art.O(ux, w / 2, base - 5, h * .27, h * .035, 'rgba(29,18,56,.35)'); actor({ x: 0, y: base - h, w, h }, { mood: dark ? 0 : mooded(), dark, k: 1, spin: spin() + turn, from: -2, to: 59, wide: 17 });
}
function hero() { // in play: watching over the edge of the board, or in a panel beside it
  const k = G.mood === 1 ? glow : 0, m = G.mood; if (L.wide) { const { x, y, w, h } = L.hero, K = Art.WORLD[seen], g = ux.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, K.sky[0]); g.addColorStop(1, K.sky[1]); ux.save(); ux.beginPath(); ux.roundRect(x, y, w, h, 10); ux.fillStyle = g; ux.fill(); ux.clip(); Art.O(ux, x + w * .72, y + h * .4, h * .3, h * .3, K.sun); if (k > .1 && G.chain > 1) rays(ux, x + w / 2, y + h / 2, h * .5, 40, '#fff', k * .8); ux.restore(); Art.RR(cx, x, y, w, h, 10, null, INK, 4); return actor({ x: x + 2, y: y + 2, w: w - 4, h: h - 4 }, { ...BUST, mood: m, k: k + .3 }); }
  const { x, y, s } = L.hero; burstAt(x, y - s * .42, s, k); actor({ x: x - s * .75, y: y - s, w: s * 1.5, h: s }, { ...BUST, mood: m, k: k + .3, line: 1.2, clip: { x: x - s * .75, y: 0, w: s * 1.5, h: y - 1 } });
}
function closeup() { // a long chain: the eyes, straight across the top, over the score and never over the stack
  const h = L.by - 10, k = Math.min(1, (56 - cutin) / 7, cutin / 9), K = Art.WORLD[seen], y0 = 3; if (k <= 0 || L.wide || !Vox.ok || h < 50) return null; const e = closeup.e ||= document.createElement('canvas'), W2 = Math.round(vw * dpr), H2 = Math.round((h - y0) * dpr); if (e.width !== W2 || e.height !== H2) { e.width = W2; e.height = H2; }
  const c = e.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = K.soda[1]; c.fillRect(0, 0, vw, h); c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 16; i++) { const q = (Math.sin(i * 77.7) * 999 % 1 + 1) % 1, x = vw - (clock * 1500 * (.6 + q) + q * 900) % (vw * 1.8); c.fillRect(x, i / 16 * h, 60 + q * 170, 1 + q * 2.6); }
  const me = one(), [x, y] = me.eyes(); Vox.snap(c, 0, 0, vw, h - y0, me, { from: y - 5.6, to: y + 5.6, at: x, wide: 0, pitch: 0, line: 2.4, rimc: '#ffffff' }); return { k, y0, h: h - y0 };
}

function draw() {
  if (scr === 'title' || scr === 'pick' || scr === 'meet') { // build the cast a piece at a time: who is on stage first, then the others
    const next = scr === 'pick' && thumbs[0]; building = Vox.warm(seen) || (next ? Vox.warm(next.id) : CAST.some(c => Vox.warm(c.id))); if (next && !building) { thumbs.shift().draw(); building = true; }
  }
  const close = G && cutin ? closeup() : null; if (G && scr === 'result') face(); if (demo) demoDraw(); // these borrow the 3D canvas, so they go first
  for (const c of [ux, cx]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(dpr, 0, 0, dpr, 0, 0); } if (Vox.ok) Vox.clear();
  if (!G || scr === 'meet') { if (scr === 'title') poster(); else if (scr === 'pick' || scr === 'meet') podium(); return; }
  const jx = shake ? (Math.random() - .5) * shake : 0, jy = shake ? (Math.random() - .5) * shake : 0, B = lens(L.bx + jx, L.by + jy, L.C), S = G.S;
  if (glow > .12 && S.chain > 1 && !calm) rays(ux, L.bx + L.C * 3, L.by + L.C * 6, L.C * 5.2, 90, '#fff', Math.min(.75, glow * .3 * (S.chain - 1))); sea(); hero(); ux.save(); ux.translate(jx, jy); board(); ux.restore();
  if (Vox.ok) Vox.pile(B, cubes(S, holds.filter(q => q.id)), bits, [L.bx + jx - 1, L.by + jy - 1, L.C * W + 2, L.C * H + 2]); else for (const p of bits) { const [x, y] = Vox.at(B, p.x, p.y, p.z), z = p.s * L.C; ux.fillStyle = `rgb(${p.c})`; ux.fillRect(x - z / 2, y - z / 2, z, z); }
  cx.save(); cx.translate(jx, jy); lid(); cx.restore(); hud();
  if (close) { const { k, y0, h } = close, x = (1 - k) * (cutin > 28 ? vw : -vw); cx.save(); cx.beginPath(); cx.moveTo(x - 20, y0 + 7); cx.lineTo(x + vw + 20, y0); cx.lineTo(x + vw + 20, y0 + h - 7); cx.lineTo(x - 20, y0 + h); cx.closePath(); cx.save(); cx.clip(); cx.drawImage(closeup.e, x, y0, vw, h); cx.restore(); cx.lineWidth = 5; cx.strokeStyle = INK; cx.stroke(); cx.restore(); }
  for (const p of parts) { const k = 1 - p.t / p.l; cx.globalAlpha = k; cx.strokeStyle = '#fff'; cx.lineWidth = 4 * k + .5; cx.beginPath(); cx.arc(p.x, p.y, p.r * (2 - k), 0, TAU); cx.stroke(); } cx.globalAlpha = 1;
  for (const n of notes) { // the burst goes quickly, so it never hides the stack for long
    const a = Math.min(1, n.t / 7), pop = a < 1 ? .5 + a * .65 : 1.15 - Math.min(.15, (n.t - 7) * .03); cx.globalAlpha = Math.min(1, (n.l - n.t) / 14); let sz = n.size; cx.font = `400 ${sz}px ${BIG}`; const tw = cx.measureText(n.s).width, fit = Math.min(1, (vw - 30) / (tw * 1.15)); sz *= fit;
    const half = tw * fit * .58, x = clamp(n.x, half + 8, vw - half - 8); cx.save(); cx.translate(x, Math.max(n.y, L.by + 20) - (calm ? 0 : n.t * .35)); cx.scale(pop, pop); if (n.pow > 1 && n.t < 34) { const al = cx.globalAlpha; cx.globalAlpha = Math.min(1, (34 - n.t) / 10); star(cx, 0, -sz * .36, half * 1.12, sz * (1.05 + n.pow * .07), 13, n.pow, HOT, 5); cx.globalAlpha = al; } text(n.s, 0, 0, sz, BIG, n.pow ? '#fff' : SUN, 'center', sz * .26); if (n.sub) text(n.sub, 0, sz * .8, Math.max(17, sz * .46), TXT, '#fff', 'center', 6); cx.restore();
  } cx.globalAlpha = 1;
  if (G.wait > 0) intro(); else if (G.mode === 'school' && G.t < 170 && !G.end && !G.path.length) banner(SCHOOL[lesson(G.opt).g].name, SCHOOL[lesson(G.opt).g].tip, L.by + L.C * 1.2);
}
function banner(a, b, y) { cx.font = `800 17px ${TXT}`; const x = L.bx + L.C * 3, ws = b.split(' '), ls = ['']; for (const w of ws) { const t = (ls.at(-1) + ' ' + w).trim(); if (cx.measureText(t).width > L.C * W - 36) ls.push(w); else ls[ls.length - 1] = t; } Art.RR(cx, L.bx + 6, y - 40, L.C * W - 12, 64 + ls.length * 22, 10, CREAM, INK, 4); text(a, x, y, 26, BIG, INK, 'center'); ls.forEach((l, i) => text(l, x, y + 27 + i * 22, 17, TXT, INK, 'center')); }
function intro() { text('Ready?', L.bx + L.C * 3, L.by + L.C * 2.7, L.C * .95, BIG, '#fff', 'center', L.C * .24); }
function face() { const c = $('rC'), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } const k = c.getContext('2d'); k.setTransform(dpr, 0, 0, dpr, 0, 0); panel(k, w, h, seen, G.glad ? 1 : 2, clock, 'card', false, one()); }

// ---- Menus ----
function title() {
  const r = RANKS.filter(([n]) => save.chain >= n).at(-1)[1], done = Object.keys(save.school).length;
  $('rank').textContent = save.chain > 1 ? `${r}, longest chain ${save.chain}` : ''; 
  $('endNote').textContent = save.best.endless ? 'Best ' + save.best.endless.toLocaleString() : ''; $('rushNote').textContent = save.best.rush ? 'Best ' + save.best.rush.toLocaleString() : ''; $('schNote').textContent = done ? `${done} of ${LES.length} clear` : '';
}
function switches() { for (const b of document.querySelectorAll('[data-snd]')) b.setAttribute('aria-pressed', !!save[b.dataset.snd]); }
function meet() { // someone new: a shape against their own sky, then the lights go up
  const c = G.meet; $('mN').textContent = c.name; $('mL').textContent = c.line; $('mGo').textContent = 'Play as ' + c.name; bow = calm ? 1 : 55; turn = 0; Sound.rush(0);
}
function pick() {
  const me = CAST.find(c => c.id === seen), box = $('cast'), mine = open(me); $('pN').textContent = me.name; $('pL').textContent = mine ? me.line : `Finish ${toGo(me)} to unlock.`; $('pStart').disabled = !mine; $('spdRow').hidden = want !== 'endless'; speeds();
  if (!box.children.length) for (const f of CAST) {
    const b = document.createElement('button'), e = document.createElement('canvas'); e.width = 252; e.height = 252; e.style.objectFit = 'cover'; b.append(e); b.dataset.id = f.id; box.append(b);
    b.onclick = () => { seen = f.id; Sound.wake(); if (open(f)) { save.who = f.id; keep(); Sound.theme(f.id); cheer = 60; acts('pick'); tell(f.id, 'pick'); } else { cheer = 0; Sound.tap(); } pick(); layout(); };
  }
  for (const b of box.children) { const f = CAST.find(c => c.id === b.dataset.id), o = String(open(f)); if (b.dataset.open === o) continue; b.dataset.open = o; b.setAttribute('aria-label', f.name + (open(f) ? '' : ', locked')); thumbs.push({ id: f.id, draw: () => panel(b.firstChild.getContext('2d'), 252, 252, f.id, 0, 1, 0, !open(f)) }); }
  for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.id === seen);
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
function demoTick() { const d = demo; d.t++; if (d.t > 80 && d.S.moves > 0 && E.settled(d.S)) { const [x, y] = d.p.s[d.p.s.length - d.S.moves]; E.swap(d.S, x, y, 1); } E.step(d.S); d.S.ev.length = 0; if (E.empty(d.S) && !d.done) d.done = d.t; if (d.done && d.t > d.done + 60) startDemo(); }
function demoDraw() {
  const d = demo, c = $('demo'), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } const k = c.getContext('2d'), C = Math.min(44, w / 7), K = Art.WORLD[seen]; k.setTransform(dpr, 0, 0, dpr, 0, 0); k.fillStyle = K.well[0]; k.fillRect(0, 0, w, h); k.fillStyle = K.soda[0]; k.fillRect(0, h * .4, w, h);
  const bx = (w - C * W) / 2, by = h - C * H - 8; if (Vox.ok) Vox.snapPile(k, w, h, lens(bx, by, C), cubes(d.S, [], true).filter(b => b.y > 0)); else stack(k, d.S, bx, by, C, tiles); if (d.t < 86) { const [x, y] = d.p.s[0], e = clamp((d.t - 45) / 35, 0, 1), a = d.S.g[y][x]; Art.hand(k, bx + ((a ? x : x + 1) + (a ? e : -e) + .5) * C, by + (H - y + .5) * C, C, d.t > 30); }
  if (d.S.chain > 1) { k.font = `400 26px ${BIG}`; k.textAlign = 'right'; k.fillStyle = INK; k.fillText(d.S.chain + ' links', w - 14, 38); }
}

// ---- Buttons and keys ----
const on = (id, f) => $(id).addEventListener('click', () => { Sound.wake(); Sound.tap(); f(); });
const choose = m => () => { want = m; show('pick'); }; on('mEnd', choose('endless')); on('mRush', choose('rush')); on('pStart', () => start(want)); on('mGo', () => { save.who = seen; keep(); start(G.mode, G.opt); }); on('mOn', results); on('mSchool', () => show('school')); on('mLog', () => show('log')); on('mHow', () => show('how')); on('howBack', () => show('title'));
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => { Sound.tap(); show(b.dataset.go); });
for (const b of document.querySelectorAll('[data-snd]')) b.addEventListener('click', () => { const k = b.dataset.snd; save[k] = !save[k]; Sound.set(k, save[k]); Sound.wake(); if (scr === 'paused') Sound.hush(); Sound.tap(); keep(); switches(); });
for (const stage of document.querySelectorAll('.stage')) stage.addEventListener('pointerdown', e => { if (e.target === stage) grip = e.clientX; }); addEventListener('pointermove', e => { if (grip !== null) { turn += (e.clientX - grip) * .014; grip = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { grip = null; }); // drag to turn them round
addEventListener('pointermove', e => { if (scr === 'title' || scr === 'pick') eyes(e.clientX, e.clientY, 1.6); });
$('title').addEventListener('click', e => { if (e.target.id === 'title') { Sound.wake(); cheer = 60; acts('pick'); tell(save.who, 'pick'); } }); Sound.set('fx', save.fx); Sound.set('mus', save.mus);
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
let last = 0, acc = 0, pace = { n: 0, ms: 0, before: 0 };
function steady(ms) { // a phone that cannot keep up gets a softer 3D picture, unless that turns out not to help
  if (building) { building = false; return; } if (pace.done || !Vox.ok || ms > 250 || !['play', 'title', 'pick', 'meet'].includes(scr)) return; pace.ms += ms; if (++pace.n < 90) return; const mean = pace.ms / pace.n; pace.n = pace.ms = 0;
  if (pace.before) { pace.done = true; if (mean > pace.before * .85) { sharp = 2; layout(); } } else if (mean > 23) { pace.before = mean; sharp = 1.2; layout(); }
}
function frame(now) { steady(now - last); requestAnimationFrame(frame); acc = Math.min(acc + (now - last) / 1000, .1); last = now; let n = 0; while (acc >= 1 / 60 && n++ < 6) { acc -= 1 / 60; tick(); } if (n) draw(); }
const hot = window.claude?.hot;
hot?.snapshot?.(() => G && !G.end && ['play', 'paused'].includes(scr) ? { v: 2, who: save.who, mode: G.mode, opt: G.opt, t: G.t, wait: G.wait, S: G.S, path: G.path || [], undo: G.undo || [], chain: G.chain, combo: G.combo, lv: G.lv } : {});
function boot(d) {
  show('title'); if (d?.v === 2) try { save.who = d.who; start(d.mode, d.opt); Object.assign(G, { t: d.t, wait: d.wait, S: d.S, chain: d.chain, combo: d.combo, lv: d.lv, path: d.path, undo: d.undo }); pause(); } catch { show('title'); }
  requestAnimationFrame(t => { last = t; frame(t); window.asyncLabs?.ready(); }); document.fonts?.load(`40px "Dela Gothic One"`).then(() => layout()).catch(() => {});
}
hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname)) window.__swash = { get G() { return G; }, get L() { return L; }, get scr() { return scr; }, start, show, save, finish, tick, eyes() { cutin = 34; } };
}

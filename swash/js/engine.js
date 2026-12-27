'use strict';
// Swash rules engine. No drawing, no DOM: plain JSON state, one step() per 1/60 s.
// Rows: 0 is the row still under the sand, 1..H are visible, above H is off-screen (driftwood falls from there).
const Engine = (() => {
  const W = 6, H = 12, TOP = 26;
  const T = { swap: 4, hover: 11, slip: 7, fall: 2, flash: 34, pop: 7, tail: 8, land: 10 };

  // Tile: {k kind, s state, t timer, c chain flag, id, l landing squash}
  // States: i idle, s swapping, h hovering, f falling, m matched. Driftwood cells are {k:-1, b:slab id}.
  const rnd = S => {
    S.seed = (S.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(S.seed ^ S.seed >>> 15, 1 | S.seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const tile = (S, k) => ({ k, s: 'i', t: 0, c: 0, id: S.nid++, l: 0 });
  const st = (S, c) => c.k < 0 ? S.slabs[c.b].s : c.s;

  function pick(S, x, y) {
    const g = S.g, k = (a, b) => g[b] && g[b][a] ? g[b][a].k : -9;
    for (let i = 0; i < 40; i++) {
      const v = Math.floor(rnd(S) * S.kinds);
      if (k(x - 1, y) === v && k(x - 2, y) === v) continue;
      if (k(x, y + 1) === v && k(x, y + 2) === v) continue;
      if (k(x, y - 1) === v && k(x, y - 2) === v) continue;
      return v;
    }
    return 0;
  }

  function create(o = {}) {
    const S = {
      g: Array.from({ length: TOP }, () => Array(W).fill(null)), slabs: {}, nid: 1, inq: [], gcd: 0, side: 0,
      seed: (o.seed ?? Math.random() * 1e9) | 0, kinds: o.kinds || 5, rise: 0, rt: o.rt || 800, stop: 0, raise: false, pull: 0,
      still: !!o.still, moves: o.moves ?? -1, chain: 1, best: 1, score: 0, cleared: 0, hp: 0, hpMax: o.hp || 140,
      over: 0, tick: 0, busy: false, flag: false, danger: 0, holds: [], ev: []
    };
    S.hp = S.hpMax;
    if (o.map) {
      o.map.forEach((row, i) => [...row].forEach((ch, x) => { if (ch !== '.') S.g[o.map.length - i][x] = tile(S, +ch); }));
    } else {
      const base = o.fill ?? 5;
      for (let x = 0; x < W; x++) {
        const h = base + Math.floor(rnd(S) * 3) - 1;
        for (let y = 0; y <= h; y++) S.g[y][x] = tile(S, 0);
      }
      for (let y = 0; y < TOP; y++) for (let x = 0; x < W; x++) if (S.g[y][x]) S.g[y][x].k = -9;
      for (let y = 0; y < TOP; y++) for (let x = 0; x < W; x++) if (S.g[y][x]) S.g[y][x].k = pick(S, x, y);
    }
    return S;
  }

  const find = (S, id) => {
    for (let y = 1; y < TOP; y++) for (let x = 0; x < W; x++) { const c = S.g[y][x]; if (c && c.id === id) return { c, x, y }; }
    return null;
  };

  // Move the tile at x,y one column in direction d, trading places with whatever is there.
  function swap(S, x, y, d) {
    const g = S.g, x2 = x + d;
    if (S.over || S.moves === 0 || y < 1 || y > H || x < 0 || x2 < 0 || x >= W || x2 >= W) return false;
    const ok = (c, yy) => !c || (c.k >= 0 && (c.s === 'i' || (c.s === 'h' && !c.c && yy > 1 && !g[yy - 1][c === g[yy][x] ? x : x2])));
    const a = g[y][x], b = g[y][x2];
    if ((!a && !b) || !ok(a, y) || !ok(b, y)) return false;
    g[y][x] = b; g[y][x2] = a;
    if (a) { a.s = 's'; a.t = T.swap; a.d = d; }
    if (b) { b.s = 's'; b.t = T.swap; b.d = -d; }
    if (S.moves > 0) S.moves--;
    S.ev.push({ e: 'swap', x, y });
    return true;
  }

  function moveSlab(S, b) {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { S.g[y - 1][x] = S.g[y][x]; S.g[y][x] = null; }
    b.y--;
  }

  function slabFall(S, b) {
    if (b.l > 0) b.l--;
    if (b.s === 'w') return;
    let solid = b.y === 1, wait = false;
    if (!solid) for (let x = b.x; x < b.x + b.w; x++) { const u = S.g[b.y - 1][x]; if (u) { if (st(S, u) === 'f') wait = true; else solid = true; } }
    if (b.s === 'i') { if (!solid && !wait) { moveSlab(S, b); b.s = 'f'; b.t = 0; } }
    else if (++b.t >= T.fall) {
      if (solid) { b.s = 'i'; b.l = 14; S.ev.push({ e: 'slam', x: b.x, y: b.y, w: b.w, h: b.h }); }
      else if (wait) b.t = T.fall;
      else { moveSlab(S, b); b.t = 0; }
    }
  }

  function crack(S, b) {
    for (let i = 0; i < b.w; i++) {
      const c = tile(S, b.rev[i]); c.s = 'h'; c.t = T.hover; c.c = 1;
      S.g[b.y][b.x + i] = c;
    }
    S.ev.push({ e: 'crack', x: b.x, y: b.y, w: b.w });
    b.y++; b.h--; b.rev = null; b.s = 'i';
    if (!b.h) delete S.slabs[b.id];
  }

  function step(S) {
    if (S.over) return;
    const g = S.g, ev = S.ev; S.tick++;
    const gone = [];
    // Timers
    for (let y = 1; y < TOP; y++) for (let x = 0; x < W; x++) {
      const c = g[y][x]; if (!c || c.k < 0) continue;
      if (c.l > 0) c.l--;
      if (c.s === 's') { if (--c.t <= 0) { c.s = 'i'; c.t = 0; } }
      else if (c.s === 'm') {
        c.t--;
        if (c.t === c.p) ev.push({ e: 'pop', x, y, k: c.k, n: c.n, q: c.q });
        if (c.t <= 0) { g[y][x] = null; gone.push([x, y]); }
      }
    }
    for (const id in S.slabs) { const b = S.slabs[id]; if (b.s === 'w' && --b.t <= 0) crack(S, b); }
    // Whatever sat on cleared tiles now falls, and can continue the chain
    for (const [x, y] of gone) for (let yy = y + 1; yy < TOP; yy++) {
      const c = g[yy][x]; if (!c || c.k < 0 || c.s === 'm') break;
      c.c = 1; if (c.s === 'i') { c.s = 'h'; c.t = T.hover; }
    }
    // Tiles under a finger slide toward it (before gravity, so a quick drag can cross a gap). One that makes a line on the way stops there
    for (const h of S.holds) {
      const f = find(S, h.id);
      if (f && f.x !== h.tx && f.c.s !== 's' && !lined(S, f.x, f.y)) swap(S, f.x, f.y, Math.sign(h.tx - f.x));
    }
    // Gravity, bottom up
    for (let y = 1; y < TOP; y++) for (let x = 0; x < W; x++) {
      const c = g[y][x]; if (!c) continue;
      if (c.k < 0) { const b = S.slabs[c.b]; if (b.x === x && b.y === y) slabFall(S, b); continue; }
      if (c.s === 'm' || c.s === 's') continue;
      const u = y > 1 ? g[y - 1][x] : null, us = y === 1 ? 'i' : u ? st(S, u) : null;
      if (c.s === 'i') {
        if (us === null) { c.s = 'h'; c.t = T.slip; }
        else if (us === 'h') { c.s = 'h'; c.t = Math.max(1, u.t); }
        else if (us === 'f') { c.s = 'h'; c.t = 1; }
      } else {
        if (c.s === 'h' ? --c.t > 0 : ++c.t < T.fall) continue;
        if (us === null) { g[y - 1][x] = c; g[y][x] = null; c.s = 'f'; c.t = 0; }
        else if (us === 'h') { c.s = 'h'; c.t = Math.max(1, u.t); }
        else if (us === 'f') c.t = c.s === 'f' ? T.fall : 1;
        else { c.s = 'i'; c.t = 0; c.l = T.land; ev.push({ e: 'land', x, y }); }
      }
    }
    match(S);
    // Chain bookkeeping
    let clearing = false, flag = false, tall = 0;
    for (let y = 1; y < TOP; y++) for (let x = 0; x < W; x++) {
      const c = g[y][x]; if (!c) continue;
      if (c.k < 0) { if (st(S, c) === 'w') clearing = true; if (st(S, c) !== 'f') tall = Math.max(tall, y); continue; }
      if (c.s !== 'f') tall = Math.max(tall, y);
      if (c.s === 'm') clearing = true;
      else if (c.c) {
        const us = y === 1 ? 'i' : g[y - 1][x] ? st(S, g[y - 1][x]) : null;
        if (c.s === 'i' && (us === 'i' || us === 's')) c.c = 0; else flag = true;
      }
    }
    S.busy = clearing; S.flag = flag; S.tall = tall;
    S.danger = tall >= H - 1 ? 2 : tall >= H - 2 ? 1 : 0;
    if (!clearing && !flag && S.chain > 1) { ev.push({ e: 'chainEnd', n: S.chain }); S.chain = 1; }
    driftwood(S);
    if (!S.still) tide(S, clearing, tall >= H);
  }

  // The kind of a tile that is at rest and can be part of a line, or -1
  const rest = (S, x, y) => {
    const g = S.g, c = y > 0 && y <= H && g[y][x]; if (!c || c.k < 0 || c.s !== 'i') return -1;
    if (y > 1) { const u = g[y - 1][x]; if (!u) return -1; const s = st(S, u); if (s === 'h' || s === 'f') return -1; }
    return c.k;
  };
  const lined = (S, x, y) => {
    const k = rest(S, x, y), n = (dx, dy) => { let i = 1; while (rest(S, x + dx * i, y + dy * i) === k) i++; return i - 1; };
    return k >= 0 && (n(1, 0) + n(-1, 0) > 1 || n(0, 1) + n(0, -1) > 1);
  };

  function match(S) {
    const g = S.g, hit = new Set(), mk = (x, y) => rest(S, x, y);
    const run = (x, y, dx, dy, len) => {
      let k = -1, n = 0;
      for (let i = 0; i <= len; i++) {
        const v = i < len ? mk(x + dx * i, y + dy * i) : -1;
        if (v >= 0 && v === k) n++;
        else { if (k >= 0 && n >= 3) for (let j = 1; j <= n; j++) hit.add((y + dy * (i - j)) * W + x + dx * (i - j)); k = v; n = 1; }
      }
    };
    for (let y = 1; y <= H; y++) run(0, y, 1, 0, W);
    for (let x = 0; x < W; x++) run(x, 1, 0, 1, H);
    const n = hit.size; if (!n) return;
    const cells = [...hit].map(i => [i % W, Math.floor(i / W)]).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    const linked = cells.some(([x, y]) => g[y][x].c);
    if (linked) S.chain++;
    const q = linked ? S.chain : 1, total = T.flash + n * T.pop + T.tail;
    S.best = Math.max(S.best, q);
    cells.forEach(([x, y], i) => { const c = g[y][x]; c.s = 'm'; c.n = i; c.q = q; c.t = total; c.p = total - T.flash - i * T.pop; c.c = 0; });
    // Driftwood touching the match splits, and so does any driftwood touching that
    const todo = [], see = (x, y) => {
      const c = g[y] && g[y][x]; if (!c || c.k >= 0 || y < 1) return;
      const b = S.slabs[c.b]; if (b.s === 'w' || b.s === 'f') return;
      b.s = 'w'; b.t0 = b.t = T.flash + Math.min(110, b.w * b.h * 5) + T.tail; b.rev = [];
      for (let i = 0; i < b.w; i++) { let v; do v = Math.floor(rnd(S) * S.kinds); while (i > 1 && b.rev[i - 1] === v && b.rev[i - 2] === v); b.rev.push(v); }
      todo.push(b); ev(b);
    }, ev = b => S.ev.push({ e: 'thaw', x: b.x, y: b.y, w: b.w, h: b.h });
    for (const [x, y] of cells) { see(x + 1, y); see(x - 1, y); see(x, y + 1); see(x, y - 1); }
    while (todo.length) {
      const b = todo.pop();
      for (let x = b.x; x < b.x + b.w; x++) { see(x, b.y - 1); see(x, b.y + b.h); }
      for (let y = b.y; y < b.y + b.h; y++) { see(b.x - 1, y); see(b.x + b.w, y); }
    }
    const pts = n * 10 + (n > 3 ? (n - 3) * (n - 2) * 15 : 0) + (q > 1 ? 40 * q * (q - 1) : 0);
    S.score += pts; S.cleared += n;
    let stop = 0;
    if (n > 3) stop = 40 + n * 12;
    if (q > 1) stop = Math.max(stop, 60 + q * 30);
    if (stop && S.danger) stop += 80;
    S.stop = Math.max(S.stop, stop);
    S.ev.push({ e: 'match', n, q, pts, x: cells.reduce((a, c) => a + c[0], 0) / n, y: cells[0][1] });
  }

  const send = (S, w, h) => S.inq.push({ w, h: Math.min(h, 9), t: 100 });
  function driftwood(S) {
    if (S.gcd > 0) S.gcd--;
    for (const q of S.inq) if (q.t > 0) q.t--;
    const q = S.inq[0]; if (!q || q.t > 0 || S.gcd || S.busy || S.flag) return;
    const x = q.w >= W ? 0 : (S.side ^= 1) ? 0 : W - q.w;
    for (let y = H + 1; y < TOP; y++) for (let i = 0; i < q.w; i++) if (S.g[y][x + i]) return;
    S.inq.shift(); S.gcd = 22;
    const b = { id: S.nid++, x, y: H + 1, w: q.w, h: q.h, s: 'f', t: 0, t0: 0, l: 0, rev: null };
    S.slabs[b.id] = b;
    for (let y = b.y; y < b.y + b.h; y++) for (let i = 0; i < b.w; i++) S.g[y][x + i] = { k: -1, b: b.id };
  }

  function newRow(S) {
    for (let y = TOP - 1; y > 0; y--) S.g[y] = S.g[y - 1];
    for (const id in S.slabs) S.slabs[id].y++;
    S.g[0] = Array(W).fill(null);
    for (let x = 0; x < W; x++) S.g[0][x] = tile(S, pick(S, x, 0));
  }

  function tide(S, clearing, topped) {
    if (clearing) return;
    if (S.stop > 0 && !S.raise && S.pull <= 0) { S.stop--; if (!topped) S.hp = Math.min(S.hpMax, S.hp + 1); return; }
    if (topped) { S.pull = 0; if (--S.hp <= 0) { S.over = 1; S.ev.push({ e: 'over' }); } return; }
    S.hp = Math.min(S.hpMax, S.hp + 1);
    let r = 1 / S.rt; const hand = S.raise || S.pull > 0;
    if (hand) { r = S.raise ? .11 : Math.min(.14, S.pull); S.pull = Math.max(0, S.pull - r); S.stop = 0; }
    S.rise += r;
    if (S.rise >= 1) { S.rise = 0; newRow(S); if (hand) S.score++; S.ev.push({ e: 'row', hand }); }
  }

  const settled = S => {
    for (const id in S.slabs) if (S.slabs[id].s !== 'i') return false;
    for (let y = 1; y < TOP; y++) for (let x = 0; x < W; x++) { const c = S.g[y][x]; if (c && c.k >= 0 && c.s !== 'i') return false; }
    return true;
  };
  const empty = S => S.g.every((r, y) => !y || r.every(c => !c));

  // ---- Looking ahead: used by the rivals, by the first-game hint, and to build the puzzles ----
  const N = (H + 1) * W;
  function flat(S) {
    const K = new Int8Array(N).fill(-2);
    for (let y = 1; y <= H; y++) for (let x = 0; x < W; x++) { const c = S.g[y][x]; K[y * W + x] = !c ? -1 : c.k >= 0 && c.s === 'i' ? c.k : -2; }
    return K;
  }
  const settle = K => {
    for (let x = 0; x < W; x++) { let to = W + x; for (let i = W + x; i < N; i += W) { const v = K[i]; if (v === -2) to = i + W; else if (v >= 0) { if (i !== to) { K[to] = v; K[i] = -1; } to += W; } } }
  };
  const mark = new Uint8Array(N);
  function resolve(K) { // mutates K; returns what a swap would earn
    const R = { n: 0, first: 0, chain: 0, wood: 0 };
    for (;;) {
      settle(K); mark.fill(0); let n = 0;
      for (let i = W; i < N; i++) {
        const v = K[i]; if (v < 0) continue; const x = i % W;
        if (x < W - 2 && K[i + 1] === v && K[i + 2] === v) mark[i] = mark[i + 1] = mark[i + 2] = 1;
        if (i + 2 * W < N && K[i + W] === v && K[i + 2 * W] === v) mark[i] = mark[i + W] = mark[i + 2 * W] = 1;
      }
      for (let i = W; i < N; i++) if (mark[i]) {
        const x = i % W; n++;
        if ((x && K[i - 1] === -2) || (x < W - 1 && K[i + 1] === -2) || (i + W < N && K[i + W] === -2)) R.wood++;
      }
      if (!n) return R;
      for (let i = W; i < N; i++) if (mark[i]) K[i] = -1;
      R.chain++; R.n += n; if (R.chain === 1) R.first = n;
    }
  }
  const swaps = K => {
    const o = [];
    for (let i = W; i < N; i++) if (i % W < W - 1 && K[i] >= -1 && K[i + 1] >= -1 && K[i] !== K[i + 1]) o.push(i);
    return o;
  };
  const tryIt = (K, i) => { const c = K.slice(); const a = c[i]; c[i] = c[i + 1]; c[i + 1] = a; return c; };

  function think(S, ai) {
    const K = flat(S), all = swaps(K), out = i => ({ x: i % W, y: Math.floor(i / W) });
    let best = -1, top = 0;
    for (const i of all) {
      const R = resolve(tryIt(K, i)); if (!R.n) continue;
      const v = R.n * 2 + (R.first - 3) * 6 * ai.wit + (R.chain - 1) * 25 * ai.wit + (R.wood ? 16 : 0) + Math.floor(i / W) * .4;
      if (v > top) { top = v; best = i; }
    }
    // A slip: weaker rivals sometimes just fumble a tile
    if (ai.slip && all.length && Math.random() < ai.slip) return out(all[Math.floor(Math.random() * all.length)]);
    // Sharper rivals look one swap further for a chain or a wide combo, and wait for more tiles rather than settle for three
    if (ai.deep && S.tall < 10 && top < 26) {
      let set = -1, high = 0;
      for (let z = 0; z < ai.deep && all.length; z++) {
        const i = all[Math.floor(Math.random() * all.length)], A = tryIt(K, i); if (resolve(A.slice()).n) continue;
        for (const j of swaps(A)) { const R = resolve(tryIt(A, j)), v = (R.chain - 1) * 22 + Math.max(0, R.first - 3) * 9; if (v > high) { high = v; set = i; } }
      }
      if (set >= 0) return out(set);
      if (S.tall < ai.hold && !S.inq.length) return null;
    }
    if (best >= 0) return out(best);
    // Level the stack
    const h = Array(W).fill(0); for (let i = W; i < N; i++) if (K[i] !== -1) h[i % W] = Math.floor(i / W);
    const hi = h.indexOf(Math.max(...h)), lo = h.indexOf(Math.min(...h));
    if (h[hi] - h[lo] >= (S.tall > 8 ? 2 : 4)) {
      const d = Math.sign(lo - hi), i = h[hi] * W + hi; if (K[i] >= 0 && K[i + d] === -1) return out(d > 0 ? i : i - 1);
      for (let x = hi; x !== lo; x += d) if (h[x] > h[x + d] && K[h[x] * W + x] >= 0) return out(h[x] * W + (d > 0 ? x : x - 1));
    }
    // Walk the cheapest trio toward one column
    let cost = 99, mv = null;
    for (let y = 1; y <= H - 2; y++) for (let k = 0; k < S.kinds; k++) for (let x = 0; x < W; x++) {
      let sum = 0, m = null;
      for (let r = 0; r < 3 && sum < cost; r++) {
        let d = 9, at = 0;
        for (const s of [-1, 1]) for (let q = x, e = 0; q >= 0 && q < W && K[(y + r) * W + q] >= 0; q += s, e++) if (K[(y + r) * W + q] === k) { if (e < d) { d = e; at = q; } break; }
        sum += d; if (d > 0 && d < 9 && !m) m = { x: at < x ? at : at - 1, y: y + r };
      }
      if (m && sum < cost) { cost = sum; mv = m; }
    }
    return cost < 9 ? mv : null;
  }
  const hint = S => { const K = flat(S); let b = -1, v = 0; for (const i of swaps(K)) { if (K[i] < 0 || K[i + 1] < 0) continue; const R = resolve(tryIt(K, i)); if (R.n > v) { v = R.n; b = i; } } return b < 0 ? null : { x: b % W, y: Math.floor(b / W) }; };

  return { W, H, TOP, T, create, step, swap, find, send, settled, empty, think, hint, flat, swaps, tryIt, resolve, settle, st, N };
})();
if (typeof module !== 'undefined') module.exports = Engine;

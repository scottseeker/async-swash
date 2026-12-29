'use strict';
// Voxel models: a grid to build in, and the six blocks. x is right, y is up, z is towards you. A colour ending in ! glows.
// A figure is {scale, body (with .legs), armL, armR, handL(kind), handR(kind), head, tail?, x1? x2? (pieces that move by themselves), prop?, arm and legs: where the joints are, face: how it is painted}, about 48 tall once scaled. See rig.js.
const Models = (() => {
  const INK = '#1d1238', CREAM = '#fff8e8';
  class Grid {
    constructor(m, up = 0) { this.m = new Map(m); this.up = up; } // up: for what reaches far below the ground, a sword held by its hilt; it is built that much higher
    copy() { return new Grid(this.m); }
    static key(x, y, z) { return x + 64 | y + 32 << 7 | z + 64 << 14; }
    set(x, y, z, c) { const k = Grid.key(Math.round(x), Math.round(y) + this.up, Math.round(z)); c ? this.m.set(k, c) : this.m.delete(k); return this; }
    get(x, y, z) { return this.m.get(Grid.key(x, y, z)); }
    box(x0, y0, z0, x1, y1, z1, c) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
    two(x0, y0, z0, x1, y1, z1, c) { return this.box(x0, y0, z0, x1, y1, z1, c).box(-1 - x1, y0, z0, -1 - x0, y1, z1, typeof c === 'function' ? (x, y, z) => c(-1 - x, y, z) : c); } // the same on both sides
    ball(cx, cy, cz, rx, ry, rz, c, p = 2, keep) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let z = Math.floor(cz - rz); z <= cz + rz; z++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (Math.abs((x - cx) / rx) ** p + Math.abs((y - cy) / ry) ** p + Math.abs((z - cz) / rz) ** p <= 1 && (!keep || keep(x, y, z))) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
    spike(a, b, r0, r1, c) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.6); for (let i = 0; i <= n; i++) { const k = i / n, r = r0 + (r1 - r0) * k, p = a.map((v, j) => v + (b[j] - v) * k); for (let y = -Math.ceil(r); y <= r; y++) for (let z = -Math.ceil(r); z <= r; z++) for (let x = -Math.ceil(r); x <= r; x++) if (x * x + y * y + z * z <= r * r + .3) this.set(p[0] + x, p[1] + y, p[2] + z, typeof c === 'function' ? c(k) : c); } return this; }
    twin(a, b, r0, r1, c) { return this.spike(a, b, r0, r1, c).spike([-1 - a[0], a[1], a[2]], [-1 - b[0], b[1], b[2]], r0, r1, c); }
    front(x, y) { for (let z = 40; z > -40; z--) if (this.get(x, y, z)) return z; return null; }
    stamp(rows, x, y, pal, flip, lift = 0) { rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = pal[ch]; if (!c) return; const X = flip ? -1 - (x + i) : x + i, z = this.front(X, y - j); if (z !== null) this.set(X, y - j, z + lift, c); })); return this; } // paint pixels onto whatever is frontmost
    mark() { this.face = new Int8Array(1024).fill(-99); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) this.face[x + y * 32] = this.front(x - 16, y + 40) ?? -99; return this; } // what is in front now is what a face is painted on, whatever hair comes over it later
    paint(f) { for (const [k, c] of this.m) { const n = f((k & 127) - 64, (k >> 7 & 127) - 32, (k >> 14) - 64, c); if (n) this.m.set(k, n); } return this; }
  }
  const G = () => new Grid();

  // ---- The cast lives in people.js; this is the flower on Calyx's back, in the bigger voxels ----
  const CAST = {
    trap() { // the flower that rides on Calyx's back, in the bigger voxels
      const back = G(); for (const s of [0, 1]) { const f = (x, y, z, c) => back.set(s ? -1 - x : x, y, z, c); for (let y = -13; y <= 14; y++) for (let x = -1; x < 16; x++) { const q = ((x - 5) / 10) ** 2 + (y / 13) ** 2; if (q <= 1) { const z = -8 + Math.round(q * 4); f(x, 32 + y, z, q > .72 ? '#0c9a52' : q > .6 ? '#ff8fc0' : '#ff3d8b'); f(x, 32 + y, z - 1, '#0a7a42'); } } for (let i = 0; i < 9; i++) { const a = -1.15 + i * .34, X = 5 + Math.cos(a) * 9.6, Y2 = 32 + Math.sin(a) * 12.4; const m = v => s ? -1 - v : v; back.spike([m(X), Y2, -4], [m(X + Math.cos(a) * 5.5), Y2 + Math.sin(a) * 6, 0], 1.1, .2, CREAM); } }
      return { back: () => Object.assign(back, { scale: 1 }) };
    }
  };

  // ---- Blocks: a chunky cube with a raised pixel emblem on the front ----
  const MARK = [
    ['..WWWWWW..', '.WWWWWWWW.', 'WWWWWWWWWW', 'WKKKWWKKKW', 'WKKKWWKKKW', 'WWKKWWKKWW', '.WWWKKWWW.', '..WWWWWW..', '..WKWWKW..', '..WKWWKW..'],
    ['.....WWWW.', '....WWWW..', '...WWWW...', '..WWWW....', '.WWWWWWWW.', '.WWWWWWWW.', '....WWWW..', '...WWWW...', '...WWW....', '..WWW.....'],
    ['..WWWWWW..', '...WPPW...', '...WWWW...', '...WWWW...', '..WWWWWW..', '..WPPPPW..', '.WPPwPPPW.', '.WPPPPwPW.', 'WPPwPPPPPW', 'WWWWWWWWWW'],
    ['..........', '..WWWWWW..', '.WWYYYYWW.', 'WWYYKKYYWW', 'WWYYKKYYWW', 'WWYYKKYYWW', 'WWYYKKYYWW', '.WWYYYYWW.', '..WWWWWW..', '..........'],
    ['...WWWW...', '.WWWW.....', '.WWW...W..', 'WWW...WWW.', 'WWW..WWWWW', 'WWW...WWW.', 'WWWW...W..', '.WWWW...W.', '.WWWWWWWW.', '...WWWWW..'],
    ['....WW....', '....WWW...', '.W.WWWWW..', '.WWWWWWWW.', 'WWWWYWWWW.', 'WWWYYYWWWW', 'WWYYYYYWWW', 'WWYYYYYYWW', '.WWYYYYWW.', '..WWWWWW..']
  ];
  function block(k, col) { // 14 wide and tall, 10 deep, emblem one voxel proud; centred on 0
    const g = G(), pal = { W: CREAM, w: '#fff', K: INK, P: '#ff3d8b', Y: '#ffc800' }; g.box(-7, -7, -5, 6, 6, 4, (x, y, z) => { const e = (x === -7 || x === 6) + (y === -7 || y === 6) + (z === -5 || z === 4); return e > 1 ? 0 : y > 4 && z > 3 || y === 6 ? col[2] : y < -5 ? col[1] : col[0]; });
    MARK[k].forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) g.set(-5 + i, 4 - j, 5, pal[ch]); })); return g;
  }
  return { Grid, block, make: id => CAST[id](), add: more => Object.assign(CAST, more) };
})();

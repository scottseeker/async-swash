'use strict';
// The bones of the cast. people.js models everybody standing straight; here each corner of that model is told which bones hold it, and a pose (life.js) becomes one matrix a bone.
// Hands and feet are put where they belong and the elbows and knees follow, so a hand on a hip is on the hip whatever the hip does. R is the side on your right, L the one on your left.
// Lengths are voxels, angles radians: yaw to the right, pitch forwards, roll to the left. Matrices are three rows of four.
const Rig = (() => {
  const { sin, cos, sqrt, min, max, abs, exp } = Math, BONE = ['hip', 'che', 'hea', 'uaR', 'faR', 'uaL', 'faL', 'hR0', 'hR1', 'hR2', 'hR3', 'hL0', 'hL1', 'hL2', 'hL3', 'thR', 'shR', 'foR', 'thL', 'shL', 'foL', 'skR', 'skL', 'loR', 'loL', 'ta1', 'ta2', 'x1', 'x2', 'prop'], I = Object.fromEntries(BONE.map((b, i) => [b, i])), N = BONE.length;
  const soft = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };

  // ---- Which bones hold a corner. weigh() fills in up to three of them; zone() says which cells move as one, so that only those are merged into bigger faces ----
  const B = [0, 0, 0], V = [0, 0, 0], set = (a, u, b = 0, v = 0, c = 0, w = 0) => { B[0] = a; V[0] = u; B[1] = b; V[1] = v; B[2] = c; V[2] = w; };
  function skin(f, part) {
    const R = c => c[0] >= 0, hair = c => f.locks && c[1] < 54 && (c[0] > 8 || c[0] < -9 || c[1] < 46), top = f.tailTop ?? 58, elbow = f.arm[1][1] + 3, rigid = b => ({ weigh() { set(b, 1); }, zone: () => 0 }), blend = (a, b, k) => set(a, 1 - k, b, k);
    const how = {
      body: { weigh(x, y, z) { if (y > 43.5 && x * x + z * z < 14) blend(I.che, I.hea, soft((y - 43.5) / 4)); else if (y >= 36) set(I.che, 1); else if (y > 28) blend(I.hip, I.che, soft((y - 28) / 8)); else if (y < 25 && f.skirt) { const k = soft((25 - y) / 15), s = soft((x + 4) / 8); set(I.hip, 1 - k, I.skR, k * s, I.skL, k * (1 - s)); } else set(I.hip, 1); }, zone: (x, y) => y > 42 ? 9e6 + x * 64 + y : y >= 36 ? 1 : y >= 28 ? 100 + y : y >= 25 || !f.skirt ? 0 : x >= 4 || x < -4 ? 200 + y * 2 + (x > 0) : 1e4 + x * 64 + y },
      legs: { weigh(x, y, z, c) { const s = R(c) ? 0 : I.thL - I.thR; if (y > 6) blend(I.thR + s, I.shR + s, soft((16 - y) / 5)); else blend(I.shR + s, I.foR + s, soft((6 - y) / 3)); }, zone: (x, y) => (x < 0 ? 1000 : 0) + (y >= 16 ? 99 : y >= 11 ? y : y >= 6 ? 98 : y >= 3 ? y : 97) },
      head: { weigh(x, y, z, c) { if (hair(c)) blend(I.hea, R(c) ? I.loR : I.loL, soft((54 - y) / 16)); else set(I.hea, 1); }, zone: (x, y) => hair([x, y]) ? 10 + y * 2 + (x < 0) : 0 },
      tail: { weigh(x, y) { if (y > 48) blend(I.hea, I.ta1, soft((top - y) / 8)); else blend(I.ta1, I.ta2, soft((48 - y) / 14)); }, zone: (x, y) => y },
    }, one = s => ({ weigh(x, y) { blend(I['ua' + s], I['fa' + s], soft((elbow - y) / 6)); }, zone: (x, y) => y >= elbow ? 99 : y < elbow - 6 ? 98 : y });
    const q = how[part] || (part.startsWith('arm') ? one(part[3]) : rigid(I[part]));
    return { zone: q.zone, hold(x, y, z, c, out) { q.weigh(x, y, z, c); const a = Math.round(V[0] * 255), b = Math.round(V[1] * 255); out.push(B[0], B[1], B[2], 0, a, V[2] ? b : 255 - a, V[2] ? 255 - a - b : 0, 0); } };
  }

  // ---- Small sums on vectors and matrices; none of them makes anything new ----
  const mat = () => new Float64Array(12), T = mat(), U = mat(), p1 = [0, 0, 0], p2 = [0, 0, 0], p3 = [0, 0, 0], p4 = [0, 0, 0], p5 = [0, 0, 0], p6 = [0, 0, 0];
  const euler = (o, y, x, z) => { const a = sin(y), b = cos(y), c = sin(x), d = cos(x), e = sin(z), f = cos(z); o[0] = b * f + a * c * e; o[1] = a * c * f - b * e; o[2] = a * d; o[4] = d * e; o[5] = d * f; o[6] = -c; o[8] = b * c * e - a * f; o[9] = a * e + b * c * f; o[10] = b * d; return o; };
  const pin = (o, r, n) => { for (let i = 0; i < 3; i++) o[i * 4 + 3] = n[i] - o[i * 4] * r[0] - o[i * 4 + 1] * r[1] - o[i * 4 + 2] * r[2]; return o; }; // moves it so that the point r comes to lie at n
  const mul = (o, a, b) => { for (let i = 0; i < 12; i += 4) { const x = a[i], y = a[i + 1], z = a[i + 2], w = a[i + 3]; for (let j = 0; j < 4; j++) o[i + j] = x * b[j] + y * b[j + 4] + z * b[j + 8]; o[i + 3] += w; } return o; };
  const at = (o, m, x, y, z) => { for (let i = 0; i < 3; i++) o[i] = m[i * 4] * x + m[i * 4 + 1] * y + m[i * 4 + 2] * z + m[i * 4 + 3]; return o; }, along = (o, m, x, y, z) => { for (let i = 0; i < 3; i++) o[i] = m[i * 4] * x + m[i * 4 + 1] * y + m[i * 4 + 2] * z; return o; }, back = (o, m, x, y, z) => { for (let i = 0; i < 3; i++) o[i] = m[i] * x + m[i + 4] * y + m[i + 8] * z; return o; };
  const norm = v => { const l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return l; }, cross = (o, a, b) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (o, a, b) => { o[0] = a[0] - b[0]; o[1] = a[1] - b[1]; o[2] = a[2] - b[2]; return o; };
  /** A turn from the direction a to the direction b. */
  const fromTo = (o, a, b) => { const c = dot(a, b), k = 1 / max(.05, 1 + c), v = cross(p5, a, b), x = v[0], y = v[1], z = v[2]; o[0] = c + x * x * k; o[1] = x * y * k - z; o[2] = x * z * k + y; o[4] = x * y * k + z; o[5] = c + y * y * k; o[6] = y * z * k - x; o[8] = x * z * k - y; o[9] = y * z * k + x; o[10] = c + z * z * k; return o; };
  const axes = (o, x, d) => { const y0 = -d[0], y1 = -d[1], y2 = -d[2]; o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y0; o[5] = y1; o[9] = y2; o[2] = x[1] * y2 - x[2] * y1; o[6] = x[2] * y0 - x[0] * y2; o[10] = x[0] * y1 - x[1] * y0; return o; }; // a limb that points along d and bends about x
  const flip = (o, a) => { o[0] = a[0]; o[5] = a[5]; o[10] = a[10]; o[1] = a[4]; o[4] = a[1]; o[2] = a[8]; o[8] = a[2]; o[6] = a[9]; o[9] = a[6]; o[3] = o[7] = o[11] = 0; return o; };
  const invert = (o, a) => { flip(o, a); const x = a[3], y = a[7], z = a[11]; for (let i = 0; i < 12; i += 4) o[i + 3] = -(o[i] * x + o[i + 1] * y + o[i + 2] * z); return o; };

  /** Something that dangles: its end lags behind, swings past and settles. It hangs from `at`, reaches to `to`, and is held by the bone `on`. g: how much it hangs straight down whatever that bone does. */
  class Bob {
    constructor(bone, on, a, to, { k = 70, d = 7, g = .5, most = 1.1 } = {}) { Object.assign(this, { bone, on, a, to, k, d, g, most }); this.len = Math.hypot(to[0] - a[0], to[1] - a[1], to[2] - a[2]); this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.fresh = true; }
    tick(dt, m, o, wind) {
      const { a, to } = this, A = at(p1, m, a[0], a[1], a[2]), r = sub(p2, at(p2, m, to[0], to[1], to[2]), A); norm(r); const w = p3; for (let i = 0; i < 3; i++) w[i] = r[i] * (1 - this.g) + (this.to[i] - this.a[i]) / this.len * this.g; norm(w); const { p, v, len } = this;
      if (this.fresh) { for (let i = 0; i < 3; i++) { p[i] = A[i] + w[i] * len; v[i] = 0; } this.fresh = false; }
      for (let i = 0; i < 3; i++) { v[i] += ((A[i] + w[i] * len - p[i]) * this.k + (wind ? wind[i] * len : 0) - v[i] * this.d) * dt; p4[i] = p[i] + v[i] * dt - A[i]; } norm(p4); const c = dot(p4, r), lo = cos(this.most); if (c < lo) { const k = (lo - c) * .8; for (let i = 0; i < 3; i++) p4[i] += r[i] * k; norm(p4); }
      for (let i = 0; i < 3; i++) { const n = A[i] + p4[i] * len; if (dt) v[i] = max(-260, min(260, (n - p[i]) / dt)); p[i] = n; } fromTo(T, r, p4); T[3] = T[7] = T[11] = 0; pin(T, A, A); return mul(o, T, m);
    }
  }

  class Body {
    constructor(f) {
      this.f = f; this.bones = new Float32Array(N * 12); this.b = BONE.map((_, i) => this.bones.subarray(i * 12, i * 12 + 12)); for (const m of this.b) m[0] = m[5] = m[10] = 1; this.fresh = true; const s = this.side = {}, bones = (a, b, pole) => { const d = sub([0, 0, 0], b, a), len = norm(d), x = cross([0, 0, 0], d, pole); norm(x); return { len, inv: flip(mat(), axes(mat(), x, d)) }; };
      for (const [n, m] of [['R', 1], ['L', -1]]) { const j = f.arm.map(([x, y, z]) => [x * m, y, z]), l = f.legs.map(([x, y, z]) => [x * m, y, z]), W = f.wrist || 25; s[n] = { m, j, l, up: bones(j[0], j[1], [0, 0, -1]), low: bones(j[1], j[2], [0, 0, -1]), th: bones(l[0], l[1], [0, 0, 1]), sh: bones(l[1], l[2], [0, 0, 1]), full: Math.hypot(l[0][0] - l[2][0], l[0][1] - l[2][1], l[0][2] - l[2][2]), wrist: [j[2][0], W, j[2][2]], v: [0, -1, 0], dv: [0, 0, 0], r: 16, dr: 0, e: [m * .3, 0, -1], w: [0, 0, 0], hand: [0, 0, 0], S: [0, 0, 0] }; }
      this.bobs = f.bobs?.(Bob) || []; this.sway = [0, 0]; this.swv = [0, 0]; this.was = [0, 0]; this.hold = {}; this.blade = [0, -1, 0]; this.grip = 0; this.pp = [0, 0, 0]; this.ease = {};
    }
    /** Where a spot is right now. q: { at: 'w' the floor, 'p' pelvis, 'c' chest, 'h' head, 'g' along what is held; x, y, z }, x outwards from the middle on that hand's own side. */
    spot(o, q, m) { const x = q.x * m; if (q.at === 'g') { for (let i = 0; i < 3; i++) o[i] = this.pp[i] + this.blade[i] * q.y; return o; } if (q.at === 'w') { o[0] = x; o[1] = q.y; o[2] = q.z; return o; } return at(o, this.b[q.at === 'h' ? I.hea : q.at === 'p' ? I.hip : I.che], x, q.y, q.z); }
    armTo(n, P, dt) {
      const s = this.side[n], q = P[n], che = this.b[I.che], S = at(s.S, che, s.j[0][0], s.j[0][1] + P['s' + n], s.j[0][2]), a0 = s.up.len, b0 = s.low.len, t = this.spot(p1, q, s.m); sub(t, t, S); back(p2, che, t[0], t[1], t[2]); let r = min(norm(p2), (a0 + b0) * 1.3); // short arms and big heads: they give a little when they have to reach far
      // the direction and the distance follow on springs of their own, so a hand goes round the body in an arc and not through it
      const w = P.quick * (q.w || 1), k = w * w, d = 2 * P.damp * w; if (this.fresh || !dt) { for (let i = 0; i < 3; i++) { s.v[i] = p2[i]; s.dv[i] = 0; s.e[i] = q.e[i] * (i ? 1 : s.m); s.w[i] = q.r[i]; } s.r = r; s.dr = 0; } else { for (let i = 0; i < 3; i++) { s.dv[i] += ((p2[i] - s.v[i]) * k - s.dv[i] * d) * dt; s.v[i] += s.dv[i] * dt; const g = 1 - exp(-w * .7 * dt); s.e[i] += (q.e[i] * (i ? 1 : s.m) - s.e[i]) * g; s.w[i] += (q.r[i] - s.w[i]) * g; } s.dr += ((r - s.r) * k - s.dr * d) * dt; s.r += s.dr * dt; }
      p2[0] = s.v[0]; p2[1] = s.v[1]; p2[2] = s.v[2]; norm(p2); r = min((a0 + b0) * 1.3, max(abs(a0 - b0) + .6, s.r)); const st = max(1, (r + .05) / (a0 + b0)), a = a0 * st, b = b0 * st; const dir = along(p3, che, p2[0], p2[1], p2[2]); norm(dir); const pole = along(p4, che, s.e[0], s.e[1], s.e[2]), c = dot(pole, dir); for (let i = 0; i < 3; i++) pole[i] -= dir[i] * c; norm(pole);
      const ca = (a * a + r * r - b * b) / (2 * a * r), sa = sqrt(max(0, 1 - ca * ca)), x = cross(p5, dir, pole); for (let i = 0; i < 3; i++) { p1[i] = dir[i] * ca + pole[i] * sa; p2[i] = S[i] + p1[i] * a; p4[i] = S[i] + dir[i] * r - p2[i]; } norm(p4); const X = p6; X[0] = x[0]; X[1] = x[1]; X[2] = x[2];
      const u = this.b[I['ua' + n]], l = this.b[I['fa' + n]]; axes(U, X, p1); U[3] = U[7] = U[11] = 0; U[1] *= st; U[5] *= st; U[9] *= st; mul(u, U, s.up.inv); pin(u, s.j[0], S); axes(U, X, p4); const h = this.b[I['h' + n + (q.h || 0)]]; mul(T, U, s.low.inv); U[1] *= st; U[5] *= st; U[9] *= st; mul(l, U, s.low.inv); pin(l, s.j[1], p2);
      at(p1, l, s.wrist[0], s.wrist[1], s.wrist[2]); for (let i = 0; i < 4; i++) { const o = this.b[I['h' + n + i]]; if (o !== h) { o.fill(0); o[3] = p1[0]; o[7] = p1[1]; o[11] = p1[2]; } } U.set(T); euler(T, s.w[1] * s.m, s.w[0], s.w[2] * s.m); U[3] = U[7] = U[11] = 0; mul(h, U, T); pin(h, s.wrist, p1); at(s.hand, h, s.j[2][0], s.j[2][1], s.j[2][2]); // the other shapes of the hand are folded away
    }
    leg(n, P) {
      const s = this.side[n], F = P['f' + n], a = s.th.len, b = s.sh.len, h = s.l[0], H = at(p1, this.b[I.hip], h[0], h[1], h[2]), d = p2; d[0] = F.x - H[0]; d[1] = F.y - H[1]; d[2] = F.z - H[2]; const r = min(norm(d), a + b - .02), pole = p3; pole[0] = sin(F.yaw); pole[1] = .1; pole[2] = cos(F.yaw); const c = dot(pole, d); for (let i = 0; i < 3; i++) pole[i] -= d[i] * c; norm(pole);
      const ca = (a * a + r * r - b * b) / (2 * a * r), sa = sqrt(max(0, 1 - ca * ca)), x = cross(p5, d, pole), X0 = x[0], X1 = x[1], X2 = x[2]; for (let i = 0; i < 3; i++) p4[i] = d[i] * ca + pole[i] * sa; const K0 = H[0] + p4[0] * a, K1 = H[1] + p4[1] * a, K2 = H[2] + p4[2] * a, X = p5; X[0] = X0; X[1] = X1; X[2] = X2;
      axes(U, X, p4); U[3] = U[7] = U[11] = 0; pin(mul(this.b[I['th' + n]], U, s.th.inv), s.l[0], H); const k = s.knee ||= [0, 0, 0]; k[0] = K0; k[1] = K1; k[2] = K2; p4[0] = H[0] + d[0] * r - K0; p4[1] = H[1] + d[1] * r - K1; p4[2] = H[2] + d[2] * r - K2; norm(p4); axes(U, X, p4); mul(this.b[I['sh' + n]], U, s.sh.inv); pin(this.b[I['sh' + n]], s.l[1], k);
      const e = s.ankle ||= [0, 0, 0]; for (let i = 0; i < 3; i++) e[i] = H[i] + d[i] * r; pin(euler(this.b[I['fo' + n]], F.yaw, F.pitch, 0), s.l[2], e);
      // a skirt or a coat goes where the leg goes, half with the knee and half with the foot, and swings a little by itself
      if (this.f.skirt) { const w = this.sway; for (let i = 0; i < 3; i++) p3[i] = (k[i] - H[i]) / a * .5 + d[i] * .5; p3[0] += w[0]; p3[2] += w[1]; norm(p3); along(p4, this.b[I.hip], 0, -1, 0); fromTo(T, p4, p3); T[3] = T[7] = T[11] = 0; const o = this.b[I['sk' + n]], l = min(1, r / s.full); mul(o, T, this.b[I.hip]); o[1] *= l; o[5] *= l; o[9] *= l; pin(o, s.l[0], H); } // and folds when the knees do, or it would go through the floor
    }
    /** Every bone from one pose, P. */
    solve(P, dt) {
      const b = this.b, f = this.f, hip = b[I.hip], che = b[I.che], hea = b[I.hea]; euler(hip, P.yaw + P.hy, P.hp, P.hr); pin(hip, [0, 25, 0], P.pelvis);
      euler(T, P.cy, P.cp, P.cl); const br = P.breath; for (let i = 0; i < 12; i += 4) { T[i] *= 1 + .014 * br; T[i + 1] *= 1 + .006 * br; T[i + 2] *= 1 + .035 * br; } pin(T, WAIST, WAIST); mul(che, hip, T);
      const o = at(p1, che, 0, 46, -.6); along(p2, che, 0, 0, P.nz); for (let i = 0; i < 3; i++) o[i] += p2[i]; euler(hea, P.ny, P.np, P.nr); pin(hea, NECK, o);
      if (f.skirt) for (let i = 0; i < 2; i++) { const w = this.sway, v = this.swv, x = P.pelvis[i * 2], a = this.fresh ? 0 : x - this.was[i]; v[i] += (-w[i] * 60 - v[i] * 6) * dt - a * .09; w[i] = max(-.3, min(.3, w[i] + v[i] * dt)); this.was[i] = x; }
      this.leg('R', P); this.leg('L', P);
      const first = f.held || 'R', other = first === 'R' ? 'L' : 'R'; this.armTo(first, P, dt); if (f.prop) this.wield(P, dt, first); this.armTo(other, P, dt);
      for (const n of ['x2', 'x1']) if (f[n]) this.piece(n, P, dt); for (const q of this.bobs) { const own = q.on === q.bone, out = b[I[q.bone]]; q.tick(dt, b[I[q.on]], own ? BOB : out, P.wind); if (own) out.set(BOB); } this.fresh = false;
    }
    /** What they hold: in the hand, or where it hangs when nobody holds it. P.aim: which way it points. */
    wield(P, dt, n) {
      const s = this.side[n], home = this.f.home, w = P.quick, g = 1 - exp(-w * (P.aimw || .8) * dt), to = P.grip || !home ? 1 : 0; this.grip = this.fresh || !dt ? to : this.grip + max(-dt * 9, min(dt * 9, to - this.grip)); const k = home ? soft(this.grip) : 1, a = this.aim ||= [...P.aim];
      if (home && this.grip < .02) along(a, this.b[I.che], ...home[1]); else for (let i = 0; i < 3; i++) a[i] += (P.aim[i] - a[i]) * (this.fresh || !dt ? 1 : g); norm(a); const d = this.blade, p = this.pp, o = P.off || ZERO; for (let i = 0; i < 3; i++) { d[i] = a[i]; p[i] = s.hand[i] + o[i]; }
      if (k < 1) { at(p1, this.b[I.che], ...home[0]); along(p2, this.b[I.che], ...home[1]); for (let i = 0; i < 3; i++) { p[i] = p1[i] + (p[i] - p1[i]) * k; d[i] = p2[i] + (d[i] - p2[i]) * k; } } norm(d);
      p3[0] = -d[0]; p3[1] = -d[1]; p3[2] = -d[2]; const z = abs(d[2]) > .93 ? UP : FRONT, x = cross(p4, p3, z); norm(x); const m = this.b[I.prop]; axes(m, x, d); if (P.roll) { euler(T, P.roll, 0, 0); T[3] = T[7] = T[11] = 0; U.set(m); mul(m, U, T); } m[3] = p[0]; m[7] = p[1]; m[11] = p[2];
    }
    /** The pieces that move by themselves: ears, a jaw, glasses, a hat. They sit on their bone, a little shifted (P.x1: [x, y, z, pitch, yaw, roll]), or go along with the hand that has taken hold of them. */
    piece(n, P, dt) {
      const [on, pivot] = this.f.sits[n], m = this.b[I[n]], q = P[n], hand = P.take && P.take[n], was = this.hold[n]; if (hand && !was && !this.fresh) { const h = this.held(hand); invert(T, h); this.hold[n] = { hand, rel: mul(mat(), T, m) }; }
      const own = OWN; euler(T, q[4], q[3], q[5]); p1[0] = pivot[0] + q[0]; p1[1] = pivot[1] + q[1]; p1[2] = pivot[2] + q[2]; pin(T, pivot, p1); mul(own, this.b[I[on]], T);
      if (this.hold[n] && hand) { mul(m, this.held(hand), this.hold[n].rel); this.ease[n] = 1; } else { this.hold[n] = null; const e = this.ease[n] = max(0, (this.ease[n] || 0) - dt * 6); if (e > 0) { const k = 1 - exp(-16 * dt) + (1 - e) * .2; for (let i = 0; i < 12; i++) m[i] += (own[i] - m[i]) * k; } else m.set(own); }
    }
    /** Head over heels: turns all of them about a point y high. */
    tumble(a, y) { euler(T, 0, 0, a); p1[0] = p1[2] = 0; p1[1] = y; pin(T, p1, p1); for (const m of this.b) { U.set(m); mul(m, T, U); } }
    held(n) { const h0 = I['h' + n + '0']; for (let i = 0; i < 4; i++) if (this.b[h0 + i][0] || this.b[h0 + i][1] || this.b[h0 + i][2]) return this.b[h0 + i]; return this.b[I['fa' + n]]; }
  }
  const WAIST = [0, 31, -.2], NECK = [0, 46, -.6], ZERO = [0, 0, 0], UP = [0, 1, 0], FRONT = [0, 0, 1], OWN = mat(), BOB = mat();
  return { N, skin, Body, Bob, I };
})();

'use strict';
// What the cast do with their bodies: how each of them stands, breathes, looks about and takes what happens on the board. acts.js says what everybody does; this makes it move. rig.js turns it into bones, faces.js into a face.
// An act is a row of poses with times. Nothing jumps from one to the next: every joint is on a spring, quick for some people and slow for others, so a hand swings past a little and settles.
const Life = (() => {
  const { Poise, Face, clamp } = Motion, { sin, cos, sqrt, abs, min, max, PI, exp } = Math, ease = k => k * k * (3 - 2 * k), calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // What a pose can say, and how quickly each follows compared with an arm. hx hz hips to a side and forward, c knees give, h* c* n* hips, chest and head (y yaw, p pitch, r or l roll), nz neck forward, sR sL shoulders up, tk knees up in the air, a* where the held thing points, o* how far it is from the hand, u* v* the pieces x1 and x2, roll of the held thing
  const CH = { hx: .75, hz: .75, c: .85, hy: .8, hp: .8, hr: .75, cy: .9, cp: .85, cl: .85, ny: .8, np: .8, nr: .7, nz: .8, sR: .9, sL: .9, tk: 1, ax: 1, ay: 1, az: 1, ox: 1.6, oy: 1.6, oz: 1.6, u0: 1.2, u1: 1.2, u2: 1.2, u3: 1.2, u4: 1.2, u5: 1.2, v0: 1.2, v1: 1.2, v2: 1.2, v3: 1.2, v4: 1.2, v5: 1.2, roll: .8 }, NAME = Object.keys(CH), RATE = Object.values(CH), n = Object.fromEntries(NAME.map((k, i) => [k, i]));
  const RANK = { fidget: 0, bored: 0, nod: 1, small: 2, go: 2, oops: 3, mid: 3, phew: 3, pick: 4, big: 4, win: 6, lose: 6, record: 7 };

  class One {
    constructor(id) {
      const f = this.f = Models.make(id); this.id = id; this.body = new Rig.Body(f); this.bones = this.body.bones; this.paint = new Uint8Array(64 * 32 * 4); this.look = ''; this.x = new Float64Array(NAME.length); this.v = new Float64Array(NAME.length); this.to = new Float64Array(NAME.length);
      const A = this.acts = Acts[id]({ f, X: f.arm[0][0], H: f.arm[2][0] }), own = this.own = { quick: 15, damp: .62, sway: 1, heavy: 1, g: 420, head: .5, ...A.own }; this.stands = Array.isArray(A.stand) ? A.stand : [A.stand]; this.stand = this.stands[0]; this.seed(CODE(id)); this.gaze = [0, 0]; this.watch = null; this.lastAct = {};
      this.P = { yaw: 0, hy: 0, hp: 0, hr: 0, cy: 0, cp: 0, cl: 0, ny: 0, np: 0, nr: 0, nz: 0, breath: 0, pelvis: [0, 25, 0], sR: 0, sL: 0, quick: own.quick, damp: own.damp, R: null, L: null, fR: null, fL: null, aim: [0, -1, 0], aimw: .8, off: [0, 0, 0], grip: 0, roll: 0, x1: [0, 0, 0, 0, 0, 0], x2: [0, 0, 0, 0, 0, 0], take: null, wind: [0, 0, 0] };
      const l = f.legs[2]; this.feet = { R: { x: l[0], y: l[1], z: l[2], yaw: 0, pitch: 0, t: -1 }, L: { x: -l[0], y: l[1], z: l[2], yaw: 0, pitch: 0, t: -1 } }; this.P.fR = this.feet.R; this.P.fL = this.feet.L; this.yaw = 0; this.turnTo = 0; this.settle();
    }
    /** The same every time from here on, for pictures. */
    seed(s) { this.r = this.poise ? this.poise.r : null; this.poise = new Poise(s); this.face = new Face(s); this.r = this.poise.r; this.t = this.r() * 9; this.act = null; this.hop = this.vy = 0; this.air = false; this.next = 3 + this.r() * 4; this.idle = 0; this.seen = 0; this.peek = 1 + this.r() * 3; this.you = true; this.scared = null; this.spun = this.over = 0; this.whirl = null; this.o = {}; this.fo = {}; this.spoken = null; return this; }
    /** Straight into standing, without the way there. */
    settle(t = 1) { this.body.fresh = true; for (const b of this.body.bobs) b.fresh = true; this.aim0(); for (let i = 0; i < NAME.length; i++) { this.x[i] = this.val(this.stand[NAME[i]] ?? HOME[NAME[i]] ?? 0, 0); this.v[i] = 0; } this.plant(true); this.tick(1 / 60); for (let i = 0; i < t * 60; i++) this.tick(1 / 60); return this; }
    get board() { return this.seen > 0 ? this.gaze : this.watch || NOWHERE; }
    val(q, t) { return typeof q === 'function' ? q(t, this) : q; }
    aim0() { this.yaw = this.turnTo; }
    /** Something happens. kind: small, big, lose and so on, see acts.js. Louder things interrupt quieter ones. */
    play(kind, o = {}) {
      const list = this.acts[kind]; if (!list) return false; const now = this.act; if (now && RANK[kind] < RANK[now.kind] && now.t < now.end) return false; if (now && kind === now.kind && now.t < now.end * .45 && RANK[kind] < 4) return false;
      let i = Math.floor(this.r() * list.length); if (list.length > 1 && i === this.lastAct[kind]) i = (i + 1) % list.length; if (o.which !== undefined) i = o.which % list.length; this.lastAct[kind] = i; const keys = list[i], end = keys.at(-1)[0];
      this.act = { kind, keys, t: 0, i: -1, end, rate: RANK[kind] > 3 ? 1 : .92 + this.r() * .2, stay: keys.stay }; this.next = 2.5 + this.r() * 5; this.idle = kind === 'fidget' || kind === 'bored' ? this.idle : 0; if (o.say) this.speak(o.say); return true;
    }
    /** Opens the mouth: [[when, how long, how wide], ...] from now. heard: there is a sound to it, and that is what the mouth should go with. */
    speak(list, heard) { if (heard || !this.spoken?.heard) this.spoken = { list, t: 0, heard }; }
    /** Stands some other way. Behind the board there is an edge to lean on. */
    another() { const l = this.edge && this.acts.lean, n = this.stands.length; this.stand = l && this.r() < .5 ? l : this.stands[Math.floor(this.r() * n)]; }
    /** A new game: whatever they were doing is over. */
    ready() { this.stand = this.stands[0]; this.act = null; this.scared = null; this.idle = 0; this.next = 2 + this.r() * 3; }
    /** Where their eyes are, for a camera: across and up, in the measure of Vox.figure. */
    eyes() { const m = this.bones, o = Rig.I.hea * 12, s = this.f.scale, h = this.f.face.high || 55; return [(m[o + 1] * h + m[o + 2] * 8 + m[o + 3]) * s, (m[o + 5] * h + m[o + 6] * 8 + m[o + 7]) * s]; }
    /** Where the thing is that matters: left to right and down to up, from -1 to 1, seen from the front. The rest of the time they look at `watch`, if there is one, and now and then at you.  */
    see(x, y, hold = 1.2) { this.gaze[0] = x; this.gaze[1] = y; this.seen = hold; }
    danger(on, quiet) { if (on) { this.scared ??= 0; } else if (this.scared !== null) { const long = this.scared > .7; this.scared = null; if (long && !quiet) this.play('phew'); } }
    get base() { return this.scared !== null ? this.acts.high : this.stand; }

    tick(dt) {
      this.t += dt; const { own, P, r } = this; let pose = this.base, act = this.act, key = 1, t = this.t;
      if (this.scared !== null) { this.scared += dt; t = this.scared; }
      if (act) {
        act.t += dt * act.rate; while (act.i < act.keys.length - 1 && act.t >= act.keys[act.i + 1][0]) { act.i++; const q = act.keys[act.i][1]; if (q) this.enter(q, act); }
        const q = act.i < 0 ? null : act.keys[act.i][1]; if (q) { if (q.from !== this.stand) { q.from = this.stand; q.all = { ...this.stand, w: 1, ...q }; } pose = q.all; t = act.t - act.keys[act.i][0]; key = q.w || 1; } else if (act.i >= 0) { this.act = act = null; this.face.for = min(this.face.for, .3); if (r() < .35) this.another(); }
      } else if (this.idling !== false && this.scared === null) { this.idle += dt; if ((this.next -= dt) < 0) { this.next = 4 + r() * 6; if (this.idle > 14 && r() < .5) { this.play('bored') || this.play('fidget'); } else if (r() < .75) this.play('fidget'); else this.another(); } }
      const w = own.quick * key, o = this.poise.tick(dt, { v: 0, air: this.air, vy: this.vy / 42, watch: !!act || this.seen > 0 || this.scared !== null }, this.o), quiet = (act ? .35 : 1) * own.sway;
      // every joint goes towards what the pose says
      for (let i = 0; i < NAME.length; i++) { const k = NAME[i], q = pose[k] ?? HOME[k] ?? 0; this.to[i] = typeof q === 'function' ? q(t, this) : q; } const m = calm ? .45 : 1;
      this.to[n.hx] += o.shift * 42 * quiet; this.to[n.hr] += o.list * .8 * quiet; this.to[n.cl] -= o.list * 1.15 * quiet; this.to[n.cp] += o.chest * quiet; this.to[n.cy] += sin(this.t * .43 + 1) * .035 * quiet; this.to[n.hy] += sin(this.t * .31) * .04 * quiet; this.to[n.nr] += (sin(this.t * .57 + 2) * .03 - o.list * .25) * quiet; this.to[n.sR] += o.breath * .22; this.to[n.sL] += o.breath * .22;
      for (let i = 0; i < NAME.length; i++) { const k = w * RATE[i]; if (own.servo) { const d = this.to[i] - this.x[i], s = (abs(d) + .02) * k * .55 + .02; this.x[i] += clamp(d, -s * dt * 4, s * dt * 4); this.v[i] = 0; } else { this.v[i] += ((this.to[i] - this.x[i]) * k * k - this.v[i] * 2 * own.damp * k) * dt; this.x[i] += this.v[i] * dt; } }
      const x = this.x; if (this.air || this.vy) { this.vy -= own.g * dt; this.hop += this.vy * dt; if (this.hop <= 0) { this.hop = 0; this.vy = 0; this.air = false; this.v[n.c] += 30; } }
      // turning: the feet follow one after the other
      this.yaw += clamp((this.turnTo + (this.val(pose.yaw ?? 0, t))) - this.yaw, -1, 1) * (1 - exp(-w * .45 * dt)); this.plant(false, pose, dt, t); const { R, L } = this.feet, cx = (R.px + L.px) / 2, cz = (R.pz + L.pz) / 2 + .7;
      P.yaw = this.yaw; P.hy = x[n.hy]; P.hp = x[n.hp]; P.hr = x[n.hr]; P.cy = x[n.cy]; P.cp = x[n.cp]; P.cl = x[n.cl]; P.nz = x[n.nz]; P.breath = o.breath * own.heavy; P.sR = x[n.sR]; P.sL = x[n.sL]; P.quick = w; P.damp = own.damp;
      const pel = P.pelvis, c = cos(this.yaw), s = sin(this.yaw), hx = x[n.hx] * m, hz = x[n.hz] * m; this.mx = this.mx === undefined ? cx : this.mx + (cx - this.mx) * (1 - exp(-10 * dt)); this.mz = this.mz === undefined ? cz : this.mz + (cz - this.mz) * (1 - exp(-10 * dt)); pel[0] = this.mx + hx * c + hz * s; pel[2] = this.mz + hz * c - hx * s; let y = 25 - max(-2, x[n.c]) - o.crouch * 14;
      if (!this.air) for (const F of [R, L]) { const side = F === R ? 1 : -1, a = pel[0] + side * this.f.legs[0][0] * c - F.x, b = pel[2] - side * this.f.legs[0][0] * s - F.z; y = min(y, F.y + sqrt(max(60, 484 - a * a - b * b)) + (F.t >= 0 ? .6 : 0)); } pel[1] = y + this.hop;
      // looking: the eyes first, the head after them, the rest of the body hardly
      if (this.seen > 0) this.seen -= dt; if ((this.peek -= dt) < 0) { this.you = !this.you; this.peek = this.you ? .9 + r() * 1.4 : 2.5 + r() * 5; } const eye = this.val(pose.eye, t), free = !eye && !(this.seen > 0), g = eye || (!free ? this.gaze : this.watch && (!this.you || this.scared !== null) ? this.watch : NOWHERE), G = this.g ||= [0, 0], far = own.head, k = 1 - exp(-7 * dt), gx = g[0] + (free ? o.look * .8 : 0), gy = g[1] - (free ? o.nod * .7 : 0); G[0] += (gx - G[0]) * k; G[1] += (gy - G[1]) * k;
      const yaw0 = P.ny; P.ny = this.yaw * .55 + G[0] * far * 1.05 + x[n.ny] + (P.cy + P.hy) * .3; P.np = -G[1] * far * .42 + x[n.np] + P.cp * .35 + this.stress(o); P.nr = x[n.nr] + P.cl * .3 - G[0] * .04;
      P.R = this.val(pose.R, t); P.L = this.val(pose.L, t); const sw = quiet * .5; this.drift(P, 'R', sw, 0); this.drift(P, 'L', sw, 2);
      P.aim[0] = x[n.ax]; P.aim[1] = x[n.ay]; P.aim[2] = x[n.az]; P.aimw = pose.aimw; P.off[0] = x[n.ox]; P.off[1] = x[n.oy]; P.off[2] = x[n.oz]; P.grip = pose.grip || 0; P.roll = x[n.roll]; P.take = pose.take; for (let i = 0; i < 6; i++) { P.x1[i] = x[n.u0 + i]; P.x2[i] = x[n.v0 + i]; } const wi = own.wind; if (wi) { const q = (sin(this.t * 1.1) + sin(this.t * 2.7) * .5) * .5 + .5; P.wind[0] = wi[0] * q; P.wind[1] = wi[1] * q; P.wind[2] = wi[2] * q; }
      if (this.whirl) { const q = this.whirl; q.t += dt; const k = min(1, q.t / q.d); if (q.over) this.over = q.by * ease(k); else this.spun = q.by * ease(k); if (k === 1) { this.whirl = null; this.spun = this.over = 0; } }
      this.body.solve(P, dt); if (this.over) this.body.tumble(this.over, 36 + this.hop); this.looks(dt, pose, t, g, (P.ny - yaw0) / max(dt, .001));
    }
    stress() { return this.fo.stress ? this.fo.stress * .07 : 0; }
    /** Hands that rest are never quite still. */
    drift(P, k, s, a) { const q = P[k], h = this['q' + k] ||= {}; Object.assign(h, q); if (q.at === 'c' && !q.firm) { h.x += sin(this.t * .7 + a) * .5 * s; h.z += sin(this.t * .53 + a + 1) * .7 * s; h.y += sin(this.t * .9 + a) * .3 * s; } P[k] = h; }
    enter(q, act) { if (q.jump && !calm) { this.vy = q.jump; this.air = true; this.hop = max(this.hop, .01); } if (q.m) this.face.feel(q.m, q.hold || 9, q.mm ?? 1); else if (act.i > 0) this.face.for = min(this.face.for, .25); if (q.say) this.speak(q.say); if (q.blink) this.face.blink(); if (!calm && (q.spin || q.over)) this.whirl = { t: 0, by: q.spin || q.over, d: q.for || .7, over: q.over }; }
    /** Feet are put down and stay there. If where they should be has moved too far away they take a step, one at a time. px pz: where one is put down, wx wz: where it would like to be, x y z: the ankle. */
    plant(now, pose = this.stand, dt = 0, t = 0) {
      const c = cos(this.yaw), s = sin(this.yaw); for (const k of SIDES) {
        const F = this.feet[k], q = pose['f' + k] || STAND, m = k === 'R' ? 1 : -1, lx = (this.f.legs[2][0] + (q[0] || 0)) * m, lz = q[1] || 0, X = lx * c + lz * s, Z = lz * c - lx * s - .7, Y = this.yaw + (q[2] ?? .16) * m; let lift = 0, tip = this.val(q[3] || 0, t); tip *= tip > 0 ? .75 : .5; F.wx = X; F.wz = Z;
        if (now) { F.px = X; F.pz = Z; F.yaw = Y; F.t = -1; F.pitch = 0; } else if (this.air) { const up = min(1, this.hop / 3); F.px += (X - F.px) * .3 * up; F.pz += (Z - F.pz) * .3 * up; F.yaw += (Y - F.yaw) * .3 * up; F.t = -1; tip = .55 * up; lift = this.hop * .96 + max(0, this.x[n.tk]) * up; }
        else if (F.t >= 0) { F.t = min(1, F.t + dt / (this.act && pose.w > 1.2 ? .17 : .27)); const e = ease(F.t); F.px = F.x0 + (X - F.x0) * e; F.pz = F.z0 + (Z - F.z0) * e; F.yaw = F.y0 + (Y - F.y0) * e; lift = sin(F.t * PI) * F.h; tip += sin(F.t * PI * 2) * .28; if (F.t === 1) F.t = -1; }
        else { const O = this.feet[k === 'R' ? 'L' : 'R'], e = Math.hypot(X - F.px, Z - F.pz); if ((e > .8 || abs(Y - F.yaw) > .16) && O.t < 0 && !(this.lastFoot === k && Math.hypot(O.wx - O.px, O.wz - O.pz) > .8)) { F.t = 0; F.x0 = F.px; F.z0 = F.pz; F.y0 = F.yaw; F.h = 1.1 + min(2.4, e * .3); this.lastFoot = k; } }
        F.pitch += (tip - F.pitch) * (dt ? min(1, dt * 26) : 1); const a = sin(F.pitch), b = 1 - cos(F.pitch), far = a > 0 ? 4.6 : -3, z = far * b + 3 * a; F.x = F.px + z * sin(F.yaw); F.z = F.pz + z * cos(F.yaw); F.y = 3 - 3 * b + far * a + lift; // it turns about the toes, or about the heel, and those stay where they are
      }
    }
    looks(dt, pose, t, g, turning) {
      const { P, face, fo } = this, base = this.scared !== null ? this.acts.high : this.stand; face.mood(base.m || 'calm', base.mm ?? 1); let open; if (this.spoken) { const q = this.spoken; q.t += dt; open = 0; let last = 0; for (const [a, d, k = 1] of q.list) { last = max(last, a + d); if (q.t >= a && q.t < a + d) open = k * min(1, (q.t - a) / .05 + .4); } if (q.t > last + .05) this.spoken = null; }
      const s = this.fs ||= { eyes: [0, 0] }; s.open = open; s.turning = turning; s.eyes[0] = clamp((g[0] * 1.15 + this.yaw * .2 - (P.ny - this.yaw * .35)) / .62, -1, 1); s.eyes[1] = clamp((g[1] * .9 + P.np) / .5, -1, 1); face.tick(dt, s, fo);
      fo.eyes = this.val(pose.ey, t) || 0; fo.lips = open > .1 ? null : this.val(pose.lips, t); fo.wink = this.val(pose.wink, t) || 0; fo.blush = pose.blush; fo.star = pose.star; fo.off = this.val(pose.dead, t); fo.scan = this.val(pose.scan, t); fo.beat = this.val(pose.beat, t); fo.hot = pose.hot; const wet = pose.sweat; fo.sweat = wet ? (this.t * .8) % 1.5 : 0; if (fo.sweat > 1) fo.sweat = 0; fo.tear = pose.tear ? (this.t * 1.1) % 1.3 : 0; if (fo.tear > 1) fo.tear = 0; if (pose.lid !== undefined) fo.lid = max(fo.lid, this.val(pose.lid, t));
      const q = Faces.paint(this.f.face, fo, this.paint, this.seenAs); if (q !== this.seenAs) { this.seenAs = q; this.look = this.id + q; }
    }
  }
  const STAND = [.6, 0, .16], SIDES = ['R', 'L'], NOWHERE = [0, 0], HOME = { ay: -1 }, CODE = id => { let v = 7; for (const c of id) v = v * 31 + c.charCodeAt(0) | 0; return v; }, all = {};
  return { of: id => all[id] ||= new One(id), One };
})();

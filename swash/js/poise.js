'use strict';
// How people stand about and what their faces do, in numbers. This is the part of shared/motion/motion.js in async_games that this game needs (nobody walks or talks in sentences here),
// word for word, put into a plain script because the scripts here are not modules. See the README there. Angles in radians, seconds and metres.
const Motion = (() => {
const { sin, cos, abs, min, max, exp, PI, floor, sqrt } = Math, TAU = PI * 2, RAD = PI / 180, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), step = (v, a, b) => ease(clamp((v - a) / (b - a)));
/** Goes towards something at the same speed whatever the frame rate. */
const near = (v, to, rate, dt) => v + (to - v) * (1 - exp(-rate * dt));
/** Numbers of a person's own, so that no two of them do the same thing at the same time. */
const dice = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- standing about, setting off, stopping, turning, landing ----
/** A weight on a spring: follows, and swings past a little. */
class Spring { constructor(k, d) { this.k = k; this.d = d; this.x = 0; this.v = 0; } to(x, dt) { const n = max(1, Math.ceil(dt / .012)), h = min(dt, .1) / n; for (let i = 0; i < n; i++) { this.v += ((x - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; } return this.x; } hit(v) { this.v += v; } }
/** The part of moving that is not steps. One for each person. */
class Poise {
  constructor(seed = Math.random() * 1e9) { this.steady(seed); }
  /** Starts again from a number, so that a picture can be taken twice. */
  steady(seed) {
    const r = this.r = dice(seed | 0); this.t = r() * 50; this.w = this.wTo = r() < .5 ? .8 : -.8; this.wNext = 1 + r() * 5; this.puff = 0; this.was = 0; this.air = 0; this.fell = 0; this.yaw0 = null; this.push = new Spring(90, 11); this.bend = new Spring(210, 17); this.roll = new Spring(70, 14); this.glance = [0, 0]; this.glanceTo = [0, 0]; this.gNext = r() * 3; this.own = { elbow: [.16 + r() * .2, .16 + r() * .2], out: .02 + r() * .05, breath: 1.5 + r() * .4, foot: .04 + r() * .1, ahead: (r() - .5) * .16 };
    return this;
  }
  /**
   * s: { v: how fast, yaw: which way they face (to lean into bends), air: off the ground, vy: how fast up, still: must not shift about, say because they hold something steady, watch: somebody has their eye already }.
   * o: is filled in: idle (how much of this is standing, 0 to 1), weight (-1 on the right leg, 1 on the left), shift, list, tip, breath (-1 to 1), chest (forward), lean, roll (into a bend, to the left), look, nod, crouch (how far the knees give).
   */
  tick(dt, s, o = {}) {
    const { r, own } = this, v = s.v || 0; this.t += dt; const idle = 1 - step(v, .05, .7); this.puff = near(this.puff, clamp((v - 2.8) / 2.6), v > 2.8 ? .12 : .16, dt); const br = own.breath * (1 + this.puff * 1.6); this.bt = (this.bt || this.t) + dt * br; const b = sin(this.bt) * .75 + sin(this.bt * 2) * .14;
    // from one leg to the other, now and then
    if (idle > .5 && !s.air) { if ((this.wNext -= dt) < 0) { this.wNext = 4 + r() * 8; this.wTo = r() < .22 ? (r() - .5) * .4 : (this.w > 0 ? -1 : 1) * (.65 + r() * .35); this.own.ahead = (r() - .5) * .18; } } else this.wNext = max(this.wNext, 1.2); this.w = near(this.w, this.wTo, 2.3, dt); const w = this.w * (s.still ? .45 : 1), k = idle * (s.air ? 0 : 1), sway = sin(this.t * .83) * .3 + sin(this.t * .47 + 1) * .3;
    o.idle = idle; o.weight = w; o.shift = (w * .036 + sway * .007) * k; o.list = (w * .062 + sway * .01) * k; o.tip = -w * .035 * k; o.breath = b; o.chest = (b * (.013 + .02 * this.puff) + this.puff * .07 * idle);
    // setting off tips you forward, stopping lets the body run on for a moment
    const acc = clamp((v - this.was) / max(dt, .004), -14, 14); this.was = v; this.acc = near(this.acc || 0, acc, 14, dt); o.lean = clamp(this.push.to(this.acc * .034, dt), -.26, .34);
    let turn = 0; if (s.yaw !== undefined) { if (this.yaw0 !== null) { let d = s.yaw - this.yaw0; d -= TAU * Math.round(d / TAU); if (abs(d) < 1) turn = d / max(dt, .004); } this.yaw0 = s.yaw; } this.turn = near(this.turn || 0, clamp(turn, -5, 5), 9, dt); o.roll = clamp(this.roll.to(this.turn * v * .013, dt), -.24, .24); o.turn = this.turn;
    if (s.air) { this.air += dt; this.fell = min(this.fell, s.vy || 0); } else { if (this.air > .12) this.bend.hit(clamp(1.1 + abs(this.fell) * .55 + this.air * .8, 1.2, 6)); this.air = 0; this.fell = 0; } o.crouch = clamp(this.bend.to(0, dt), -.08, .6);
    // looking round
    if (!s.watch && idle > .5) { if ((this.gNext -= dt) < 0) { this.gNext = 1.4 + r() * 4.5; this.glanceTo = r() < .38 ? [0, 0] : [(r() - .5) * 1.1, (r() - .5) * .2]; } } else { this.glanceTo = [0, 0]; this.gNext = .8 + this.gNext * .5; } for (const i of [0, 1]) this.glance[i] = near(this.glance[i], this.glanceTo[i], 5.5, dt); o.look = this.glance[0]; o.nod = this.glance[1]; o.lookTo = this.glanceTo[0]; return o;
  }
}

// ---- faces ----
/** What a feeling does to a face: up: brows, mad: brows down and in, sad: brows up in the middle, smile (-1 to 1), squint (0 to 1), wide: eyes, open: mouth. */
const MOODS = {
  calm: {}, glad: { smile: .75, up: .18, squint: .12 }, joy: { smile: 1, up: .4, squint: .3, open: .28 }, angry: { mad: 1, smile: -.55, squint: .22 }, rage: { mad: 1, smile: -.3, open: .55, wide: .3 }, sad: { sad: 1, smile: -.8, squint: .2 }, scared: { sad: .75, up: .7, wide: 1, smile: -.35, open: .22 }, shock: { up: 1, wide: 1, open: .6 }, pain: { mad: .7, sad: .35, squint: .75, smile: -.7, open: .3 }, effort: { mad: .6, squint: .4, smile: -.25 }, smug: { smile: .55, squint: .32, up: .15, cock: .7 }, doubt: { squint: .25, smile: -.2, cock: 1 }, bored: { squint: .42, smile: -.18 }, focus: { mad: .3, squint: .16 }, asleep: { shut: 1 },
};
const KEYS = ['up', 'mad', 'sad', 'smile', 'squint', 'wide', 'open', 'cock', 'shut'];
/** The face of one person: blinks, looks at things, feels, talks. */
class Face {
  constructor(seed = Math.random() * 1e9) { this.steady(seed); }
  steady(seed) { const r = this.r = dice((seed | 0) + 77); this.base = 'calm'; this.lots = 1; this.now = Object.fromEntries(KEYS.map(k => [k, 0])); this.for = 0; this.kind = null; this.much = 1; this.next = .6 + r() * 3.5; this.lid = 0; this.b = -1; this.twice = false; this.g = [0, 0]; this.gTo = [0, 0]; this.gNext = r() * 2; this.syl = 0; this.sylT = 0; this.o = 0; this.oTo = 0; this.beat = 0; this.lastLook = 0; this.said = 0; this.own = { rate: .75 + r() * .6, rest: (r() - .45) * .3 }; return this; }
  /** How they feel for a while, then it goes back to what it was. much: from 0 to 1. */
  feel(kind, secs = 1.5, much = 1) { if (!MOODS[kind]) return; if (this.kind !== kind && ['shock', 'pain', 'scared'].includes(kind) && this.b < 0) this.next = min(this.next, .02); this.kind = kind; this.for = secs; this.much = much; }
  /** How they feel until told otherwise, and how strongly: people are not all the same when nothing happens. */
  mood(kind, much = 1) { this.base = MOODS[kind] ? kind : 'calm'; this.lots = much; }
  blink() { if (this.b < 0) this.b = 0; }
  /**
   * s: { talk: 0 or 1, open: how far a real voice opens the mouth (instead of talk), eyes: [left to right, down to up] of what they look at, seen from the head, each from -1 to 1, turning: how fast the head turns, in radians a second }.
   * o: is filled in: lid (0 open to 1 shut, both eyes), wide, x and y of the eyes (-1 to 1, right and up are positive), up, mad, sad, smile, cock (one brow), open, stress (a small nod with what they say).
   */
  tick(dt, s = {}, o = {}) {
    const { r, now } = this; if (this.for > 0) this.for -= dt; const M = MOODS[this.for > 0 ? this.kind : this.base], k = this.for > 0 ? this.much : this.lots, quick = this.for > 0 ? 15 : 5; for (const n of KEYS) now[n] = near(now[n], (M[n] || 0) * k + (n === 'smile' && !M.smile ? this.own.rest : 0), quick, dt);
    // blinking: shut in a twentieth of a second, open again in a sixth. Often again right after, and always when the head swings round or a sentence begins
    const turning = abs(s.turning || 0); if (turning > 3.2 && this.b < 0 && this.sinceTurn > .6) { this.next = min(this.next, .03); this.sinceTurn = 0; } this.sinceTurn = (this.sinceTurn ?? 1) + dt; if (this.b < 0 && (this.next -= dt) < 0) { this.b = 0; this.twice = !this.twice && r() < .17; this.next = this.twice ? .22 : (2 + r() * r() * 7) / this.own.rate; }
    let shut = 0; if (this.b >= 0) { this.b += dt; shut = this.b < .055 ? this.b / .055 : this.b < .1 ? 1 : 1 - (this.b - .1) / .16; if (this.b >= .26) { this.b = -1; shut = 0; } }
    o.lid = clamp(max(shut, now.squint * .55, now.shut) - now.wide * .2 * (1 - shut)); o.wide = now.wide;
    // eyes do not glide: they jump, and then rest on something. They get there before the head does
    const at = s.eyes || null; if ((this.gNext -= dt) < 0) { const far = r() < (at || s.talk ? .16 : .34); this.gNext = far ? .5 + r() * 1.3 : .7 + r() * 2.6; this.gTo = far ? [(r() - .5) * 1.9, (r() - .5) * .9] : [(r() - .5) * .3, (r() - .5) * .2]; } const tx = clamp((at ? at[0] : 0) + this.gTo[0] * (at ? .45 : 1), -1, 1), ty = clamp((at ? at[1] : 0) + this.gTo[1] * (at ? .45 : 1), -1, 1); if (abs(tx - this.g[0]) > 1.2 && this.b < 0 && r() < dt * 9) this.b = 0; this.g[0] = near(this.g[0], tx, 38, dt); this.g[1] = near(this.g[1], ty, 38, dt); o.x = this.g[0]; o.y = this.g[1];
    // talking comes in syllables of different sizes, with gaps between the words, and some of them are leaned on
    let open = 0; o.stress = this.beat = near(this.beat, 0, 7, dt); if (s.open !== undefined) { open = s.open; if (open > .5 && this.o < .3) this.beat = open * .7; } else if (s.talk) { if (!this.said) { this.said = 1; this.next = min(this.next, .1); } if ((this.sylT -= dt) < 0) { const gap = r() < .17; this.sylT = gap ? .09 + r() * .2 : .085 + r() * .1; this.oTo = gap ? 0 : this.oTo > .35 && r() < .6 ? r() * .25 : .35 + r() * .65; if (!gap && this.oTo > .82) this.beat = .5 + r() * .5; } open = this.oTo; } else this.said = this.oTo = 0;
    this.o = near(this.o, open, open > this.o ? 34 : 24, dt); o.talk = this.o; o.open = max(this.o, now.open); for (const n of ['mad', 'sad', 'smile', 'cock']) o[n] = now[n]; o.up = now.up + this.beat * .5; o.smile *= 1 - this.o * .5; return o;
  }
}
return { Poise, Face, MOODS, near, clamp, mix };
})();

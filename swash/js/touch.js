// Fingers on the screen, for every game here. No game in it: a stick under the left thumb, round buttons under the right one, a finger
// anywhere else looks around, and a phone or tablet that is held upright is asked to lie on its side. See README.md for how a game uses it.
const { abs, hypot, max, min } = Math, UA = navigator.userAgent || '';
/** A phone or a tablet. An iPad says it is a Mac, but no Mac has a screen for fingers. */
export const HANDHELD = /iPhone|iPad|iPod|Android/i.test(UA) || /Mac/.test(UA) && navigator.maxTouchPoints > 1 || !!globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
/** Is this a finger or a pen, and not the mouse? */
export const finger = e => e.pointerType === 'touch' || e.pointerType === 'pen';
/** How far the stick goes, when it means running, and how much a finger may tremble and still be tapping. */
const REACH = 50, RUN = 1.3, TREMBLE = 10;

// ---- pictures ----
/** #: the colour of the button, +: fainter. Twelve by twelve. */
const DRAWN = {
  hand: '......#...../....#.#.#.../....#.#.#.#./....#.#.#.#./....#.#.#.#./....#######./.#..#######./.##.#######./..#########./...#######../....#####.../....#####...',
  fist: '............/............/..#.##.##.../.##.##.##.#./.##.##.##.#./.##.##.##.#./.##.......#./.####.#####./.##########./..########../...######.../............',
  shove: '............/..#.#.#...../..#.#.#..#../..#.#.#...#./..#####..###/#.#####...#./#######..#../.######...../..#####..#../..#####...#./...###...###/...###....#.',
  block: '............/.##########./.#++++++++#./.#++++++++#./.#++++++++#./.#++++++++#./..#++++++#../..#++++++#../...#++++#.../....#++#..../.....##...../............',
  roll: '............/....####.#../..##....###./..#....####./.#........../.#........#./.#........#./.#........#./..#......#../..##....##../....####..../............',
  jump: '.....##...../....####..../...######.../..########../.....##...../.....##...../.....##...../.....##...../............/..########../............/............',
  heavy: '.....##...../.#...##...#./..#..##..#../...#.##.#.../....####..../.####++####./.####++####./....####..../...#.##.#.../..#..##..#../.#...##...#./.....##.....',
  sneak: '............/............/......###.../......###.../.....##...../..######..../.##.####..../.#..####..../....#..###../..###....#../..#......##./............',
  run: '............/......##..../......##..../...####...../..#.###.#.../....####..../....##....../...####...../..##..##..../.#.....#..../........#.../............',
  aim: '.....##...../...######.../..##.##.##../.##..##..##./.#........#./###..##..###/###..##..###/.#........#./.##..##..##./..##.##.##../...######.../.....##.....',
  reload: '....###...../...#####..../...#####..../............/...#####..../...#+++#..../...#+++#..../...#+++#..../...#+++#..../...#+++#..../...#####..../............',
  light: '............/...######.../...#++++#.../...######.../....####..../.....##...../.....##...../.....##...../.....##...../.....##...../.....##...../............',
  build: '............/.########.../.########.../.########.../....##....../....##....../....##....../....##....../....##....../....##....../....##....../............',
  wreck: '............/..##...###../.####.##.##./.##.###...#./..#..##...../......##..../.......##.../........##../.........##./..........#./............/............',
  pack: '....####..../...#....#.../..########../.##########./.#++++++++#./.##########./.###....###./.###.##.###./.###....###./.##########./.##########./............',
  map: '............/.###....###./.#++####++#./.#++#++#++#./.#++#++#++#./.#++#++#++#./.#++#++#++#./.#++#++#++#./.#++####++#./.###....###./............/............',
  menu: '............/............/.##########./.##########./............/.##########./.##########./............/.##########./.##########./............/............',
  book: '............/.####..####./.#++#..#++#./.#+++##+++#./.#+++##+++#./.#+++##+++#./.#+++##+++#./.#+++##+++#./.#++#..#++#./.####..####./............/............',
  chat: '............/.##########./#++++++++++#/#++++++++++#/#++#+##+#++#/#++++++++++#/#++++++++++#/.###+######./...#+#....../...##......./...#......../............',
  radio: '..#........./..#........./..#........./..######..../..#++++#..../..#++++#..../..######..../..#.#.##..../..##.#.#..../..#.#.##..../..######..../............',
  mic: '....####..../...######.../...######.../...######.../.#.######.#./.#.######.#./.#..####..#./..#......#../...######.../.....##...../...######.../............',
  gas: '............/.....##...../....####..../...##..##.../..##....##../.....##...../....####..../...##..##.../..##....##../............/............/............',
  brake: '............/............/............/..##....##../...##..##.../....####..../.....##...../..##....##../...##..##.../....####..../.....##...../............',
  horn: '............/.........#../.......###../.####+++##../.####+++##../.####+++##../.####+++##../.......###../..##.....#../..##......../............/............',
  key: '............/............/...###....../..#...#...../..#...#####./..#...#####./..#...#..#../...###...#../............/............/............/............',
  out: '............/.#####....../.#...#....../.#...#...#../.#...#...##./.#.######.##/.#.######.##/.#...#...##./.#...#...#../.#...#....../.#####....../............',
  up: '............/............/.....##...../....####..../...##..##.../..##....##../.##......##./............/............/............/............/............',
  down: '............/............/............/............/............/.##......##./..##....##../...##..##.../....####..../.....##...../............/............',
  left: '............/...#......../..##......../.########.../..##....##../...#.....##./..........#./..........#./.........##./....#####.../............/............',
  right: '............/........#.../........##../...########./..##....##../.##.....#.../.#........../.#........../.##........./...#####..../............/............',
  heal: '............/....####..../....#++#..../....#++#..../.####++####./.#++++++++#./.#++++++++#./.####++####./....#++#..../....#++#..../....####..../............',
  eat: '......#...../.....##...../...##.##..../..#+####+#../.#+########./.##########./.##########./.##########./..########../..########../...##..##.../............',
  drink: '............/.......##.../......#...../..########../..#++++++#../..#++++++#../..########../..########../...######.../...######.../...######.../............',
  eye: '............/............/............/...######.../..#++++++#../.#++####++#./.#++####++#./..#++++++#../...######.../............/............/............',
  star: '.....##...../.....##...../....####..../....####..../############/.##########./..########../...######.../..########../..###..###../.##......##./............',
  swap: '............/.......#..../.......##.../.#########../.#########../.......##.../....#..#..../...##......./..#########./..#########./...##......./....#.......',
  spark: '......##..../.....##...../....##....../...######.../..######..../......##..../.....##...../....##....../...##......./..##......../..#........./............',
  x: '............/.##......##./.###....###./..###..###../...######.../....####..../....####..../...######.../..###..###../.###....###./.##......##./............',
  ok: '............/............/..........##/.........###/........###./.##....###../.###..###.../..######..../...####...../....##....../............/............',
  stick: '....####..../..##....##../.#........#./.#...##...#./#...####...#/#..######..#/#..######..#/#...####...#/.#...##...#./.#........#./..##....##../....####....',
};
const drawn = {};
/** A picture as it goes on a button, or into a sentence. Games can add their own: art.boat = '…'. */
export const art = DRAWN, glyph = k => drawn[k] ||= `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${(DRAWN[k] || DRAWN.star).split('/').map((r, y) => r.replace(/([#+])\1*|\.+/g, (m, c, x) => c ? `<path fill="currentColor"${c === '+' ? ' opacity=".38"' : ''} d="M${x} ${y}h${m.length}v1h-${m.length}z"/>` : '')).join('')}</svg>`;

// ---- what it looks like. A game changes the colours and the corners with the variables in the first line ----
const CSS = `:root{--th-ink:#efe2c0;--th-back:rgba(28,18,32,.5);--th-line:rgba(239,226,192,.62);--th-on:rgba(239,226,192,.92);--th-dark:#1c1220;--th-mark:#ffd23a;--th-r:50%;--th-z:3;--th-font:inherit;
--th-t:1;--th-s:calc(var(--th-t)*1px);--th-l:max(env(safe-area-inset-left,0px),calc(12*var(--th-s)));--th-e:max(env(safe-area-inset-right,0px),calc(12*var(--th-s)));--th-b:max(env(safe-area-inset-bottom,0px),calc(12*var(--th-s)));--th-top:max(env(safe-area-inset-top,0px),calc(10*var(--th-s)));--th-up:0px}
.handheld{touch-action:manipulation;overscroll-behavior:none;-webkit-text-size-adjust:100%;text-size-adjust:100%}.handheld body{-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#thumbs{position:fixed;inset:0;z-index:var(--th-z);touch-action:none;color:var(--th-ink);-webkit-user-select:none;user-select:none}#thumbs[hidden],#thumbs [hidden]{display:none!important}
#thumbs button{position:absolute;display:grid;place-items:center;margin:0;padding:0;min-width:0;min-height:0;border:0;border-radius:var(--th-r);color:var(--th-ink);background:var(--th-back);box-shadow:inset 0 0 0 2px var(--th-line);width:calc(var(--d)*var(--th-s));height:calc(var(--d)*var(--th-s));font:700 calc(15*var(--th-s))/1 var(--th-font);touch-action:none;outline:none}
#thumbs .r{right:calc(var(--th-e) + (var(--x) - var(--d)/2)*var(--th-s));bottom:calc(var(--th-b) + var(--th-up) + (var(--y) - var(--d)/2)*var(--th-s))}#thumbs .l{left:calc(var(--th-l) + (var(--x) - var(--d)/2)*var(--th-s));bottom:calc(var(--th-b) + var(--th-up) + (var(--y) - var(--d)/2)*var(--th-s))}
#thumbs button>*{pointer-events:none}#thumbs button>svg{width:52%;height:52%}#thumbs button>img{width:74%;height:74%;object-fit:contain}#thumbs button.lit{box-shadow:inset 0 0 0 3px var(--th-mark);color:var(--th-mark)}#thumbs button.on{background:var(--th-on);color:var(--th-dark)}#thumbs button.off{opacity:.4}
#thumbs .tops{position:absolute;top:var(--th-top);right:var(--th-e);display:flex;gap:calc(8*var(--th-s))}#thumbs .tops button{position:static;--d:44}
#thumbs .ring{position:absolute;left:var(--th-l);bottom:calc(var(--th-b) + var(--th-up));width:calc(100*var(--th-s));height:calc(100*var(--th-s));margin:calc(8*var(--th-s));border-radius:50%;background:rgba(28,18,32,.26);box-shadow:inset 0 0 0 2px var(--th-line);opacity:.75;pointer-events:none}#thumbs .ring.on{opacity:1}#thumbs .ring.run{box-shadow:inset 0 0 0 3px var(--th-mark)}
#thumbs .ring i{position:absolute;left:27%;top:27%;width:46%;height:46%;border-radius:50%;background:var(--th-ink);opacity:.55}#thumbs .ring.on i{opacity:.95}`, LIE = `:root{--th-ink:#efe2c0;--th-dark:#1c1220;--th-font:inherit}
#upright{position:fixed;inset:0;z-index:2147483000;display:none;place-content:center;justify-items:center;gap:26px;padding:30px;background:var(--th-dark);color:var(--th-ink);font:700 clamp(20px,5.4vmin,34px)/1.25 var(--th-font);text-align:center;touch-action:none}.handheld.upright #upright{display:grid}
#upright i{width:min(30vw,150px);aspect-ratio:10/16;border:6px solid currentColor;border-radius:12px;position:relative;animation:th-turn 2.6s ease-in-out infinite}#upright i::after{content:"";position:absolute;left:50%;bottom:7px;width:26%;height:5px;margin-left:-13%;border-radius:3px;background:currentColor}#upright p{margin:0}
@keyframes th-turn{0%,18%{transform:none}48%,86%{transform:rotate(-90deg)}100%{transform:rotate(-90deg)}}@media(prefers-reduced-motion:reduce){#upright i{animation:none;transform:rotate(-90deg)}}`;

/**
 * The screen for a phone or a tablet that is held upright: a device that turns, and one line. turned(yes): nothing of the game can be seen now, or it can again. A game with controls of its own needs only this.
 * Returns { upright, check(), words(text) }.
 */
export function sideways({ say = 'Rotate your device', turned = () => {} } = {}) {
  const D = document, R = D.documentElement, css = D.createElement('style'), e = D.createElement('div'); css.textContent = LIE; D.head.prepend(css); e.id = 'upright'; e.innerHTML = '<i></i><p role="status"></p>'; e.lastChild.textContent = say; D.body.append(e); R.classList.toggle('handheld', HANDHELD);
  const S = { upright: false, words(t) { e.lastChild.textContent = t; }, check() { const up = HANDHELD && innerHeight > innerWidth * 1.02; if (up === S.upright) return; S.upright = up; R.classList.toggle('upright', up); turned(up); } }; for (const t of ['resize', 'orientationchange']) addEventListener(t, S.check); queueMicrotask(S.check); return S;
}
export class Touch {
  /**
   * used(yes): the player has picked the screen, or gone back to a mouse, keys or a controller. look(dx, dy): a finger was dragged over the picture. tap(x, y): one was put down and lifted again.
   * pinch(v): two of them, above 0 is closer. turned(yes): it is held upright and nothing can be seen, or not any more: stop the game meanwhile. wake(): somebody touched something, so sound may start.
   * walk: how much of the screen, from the left, belongs to the stick; 0 for none. say: what the screen for a device held upright says.
   */
  constructor(o = {}) {
    Object.assign(this, { used() {}, look() {}, tap() {}, pinch: null, turned() {}, wake() {}, walk: .42, say: 'Rotate your device' }, o); this.active = HANDHELD; this.down = new Map(); this.x = this.y = 0; this.far = false; this.k = 1; this.b = {}; this.l = []; this.outside = [];
    const D = document, css = D.createElement('style'); css.textContent = CSS; D.head.prepend(css); this.box = D.createElement('div'); this.box.id = 'thumbs'; this.box.hidden = true; this.box.innerHTML = '<div class="ring"><i></i></div><div class="tops"></div>'; D.body.append(this.box); this.ring = this.box.firstChild; this.knob = this.ring.firstChild; this.tops = this.box.lastChild; if (!this.walk) this.ring.hidden = true;
    D.body.classList.toggle('touch', this.active);
    addEventListener('pointerdown', e => { if (e.isTrusted && finger(e)) this.use(true); }, { capture: true, passive: true }); let far = 0; addEventListener('pointermove', e => { if (!this.active || e.pointerType !== 'mouse' || !e.isTrusted) return; far += abs(e.movementX || 0) + abs(e.movementY || 0); if (far > 40) { far = 0; this.use(false); } }, { capture: true, passive: true });
    this.box.addEventListener('pointerdown', e => this.press(e)); addEventListener('pointerdown', e => this.other(e)); addEventListener('pointermove', e => this.move(e)); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => this.lift(e));
    const quiet = e => { if (e.cancelable && !e.target.closest?.('input, select, textarea, label')) e.preventDefault(); }; this.box.addEventListener('touchstart', quiet, { passive: false }); addEventListener('touchstart', e => { if (this.active && this.outside.some(o => e.target.closest?.(o[0]))) quiet(e); }, { passive: false }); // or the browser makes clicks, magnifiers and zooming out of it
    for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { this.wake(); if (!e.touches.length && this.down.size) setTimeout(() => { if (!this.touching) this.drop(); }, 60); }, { passive: true }); for (const [t, n] of [['touchstart', 1], ['touchend', 0], ['touchcancel', 0]]) addEventListener(t, e => { this.touching = n || e.touches.length; }, { capture: true, passive: true }); // a finger whose end nobody heard of
    addEventListener('click', () => { if (this.active) this.wake(); }, { passive: true }); for (const t of ['gesturestart', 'gesturechange']) addEventListener(t, e => e.preventDefault(), { passive: false }); addEventListener('contextmenu', e => { if (this.active && !e.target.closest?.('input, textarea')) e.preventDefault(); });
    addEventListener('blur', () => this.drop()); D.addEventListener('visibilitychange', () => { this.stays = false; if (D.hidden) this.drop(); }); for (const t of ['resize', 'orientationchange']) addEventListener(t, () => this.size()); this.size();
  }
  /** Everything gets bigger on a tablet, and sits higher, where the thumbs of two hands that hold it are. */
  size() {
    const w = innerWidth, h = innerHeight, s = min(w, h), R = document.documentElement; this.k = s >= 700 ? 1.3 : s >= 560 ? 1.15 : s < 350 ? .9 : 1; R.style.setProperty('--th-t', this.k); R.style.setProperty('--th-up', s >= 700 ? Math.round(h * .07) + 'px' : '0px');
    this.lie ||= sideways({ say: this.say, turned: yes => { this.drop(); this.turned(yes); } });
  }
  get upright() { return !!this.lie?.upright; }
  use(yes) { if (yes === this.active) return; this.active = yes; document.body.classList.toggle('touch', yes); this.drop(); if (!yes) this.box.hidden = true; this.used(yes); }

  // ---- what is on the screen ----
  /**
   * A button. say: what it is called for somebody who cannot see it. icon: the name of a picture, or html. x, y: where its middle is, in steps from the lower right corner (side: 'l' for the left one), and d: how big. top: in the row at the upper right.
   * down() and up() run when it is pressed and let go. A finger that slides off it looks around, so one can shoot and aim with the same thumb; still: true for one that must not.
   */
  add(id, o) { const e = document.createElement('button'); e.type = 'button'; e.dataset.b = id; e.setAttribute('aria-label', o.say || id); e.tabIndex = -1; e.hidden = true; this.b[id] = { ...o, id, e }; if (!o.top) { e.className = o.side || 'r'; for (const k of ['x', 'y', 'd']) e.style.setProperty('--' + k, o[k]); } (o.top ? this.tops : this.box).append(e); this.icon(id, o.icon || 'star'); return this; }
  icon(id, h) { const b = this.b[id]; if (!b || b.shows === h) return; b.shows = h; b.e.innerHTML = h[0] === '<' ? h : DRAWN[h] ? glyph(h) : h; }
  /** Which buttons there are at the moment, and whether there is somewhere to walk. null: none, and no stick either, because a menu is open. */
  show(l, walks = true) {
    const on = this.active && !!l && !this.upright; if (this.walks !== walks) { this.walks = walks; this.ring.hidden = !walks || !this.walk; if (!walks) this.drop(); } if (this.box.hidden === on) { this.box.hidden = !on; if (!on) this.drop(); } if (!on) { this.key = ''; return false; } const k = l.join(); if (k === this.key) return true; this.key = k; this.l = l;
    for (const id in this.b) { const b = this.b[id], no = !l.includes(id); if (b.e.hidden === no) continue; b.e.hidden = no; if (no) for (const f of this.down.values()) if (f.b === id) { this.let(id, true); f.b = null; f.k = 'look'; } } return true;
  }
  lit(id, on) { const b = this.b[id]; if (b && b.lit !== !!on) { b.lit = !!on; b.e.classList.toggle('lit', !!on); } }
  /** Things of the game's own that can be pressed while playing, such as a line that says what there is to do here: as soon as the finger is on it, and until it is lifted. */
  taps(sel, down, up) { this.outside.push([sel, down, up]); return this; }
  held(id) { for (const f of this.down.values()) if (f.b === id) return true; return false; }

  // ---- fingers ----
  other(e) { if (!this.active || !finger(e) || this.box.contains(e.target)) return; for (const [sel, down, up] of this.outside) { const t = e.target.closest?.(sel); if (!t) continue; this.wake(); if (down(t, e) === false) return; this.down.set(e.pointerId, { k: 'out', up, t }); return; } }
  press(e) {
    if (!finger(e)) return; e.preventDefault(); this.wake(); const t = e.target.closest?.('button'), f = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, sx: e.clientX, sy: e.clientY, k: 'look', at: e.timeStamp }, l = [...this.down.values()];
    if (t) { f.k = 'act'; f.b = t.dataset.b; } else { const near = this.pinch && l.find(q => (q.k === 'look' || q.k === 'walk' && !q.ring) && e.timeStamp - q.at < 160 && hypot(q.x - q.sx, q.y - q.sy) < 12); // two at once are for coming closer, wherever they are
      if (near) { if (near.k === 'walk') { near.k = 'look'; this.still(); } } else if (this.walk && this.walks && e.clientX < innerWidth * this.walk && !l.some(q => q.k === 'walk')) { f.k = 'walk'; const r = this.home(), m = REACH * this.k; if (hypot(f.x - r[0], f.y - r[1]) < m * 1.5) { [f.x0, f.y0] = r; f.ring = 1; } else { f.x0 = max(m * .7, f.x); f.y0 = min(innerHeight - m * .7, f.y); } } }
    this.down.set(e.pointerId, f); if (f.b) this.push(f.b); if (f.k === 'walk') this.step(f);
  }
  /** Where the stick rests. */
  home() { this.ring.style.transform = ''; const r = this.ring.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  move(e) {
    const f = this.down.get(e.pointerId); if (!f || f.k === 'out') return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (f.k === 'walk') return this.step(f);
    if (f.k === 'act') { const b = this.b[f.b]; if (b.drag) { b.drag(f.x - f.x0, f.y - f.y0); return; } if (b.still) return; if (!f.free) { if (hypot(f.x - f.x0, f.y - f.y0) >= TREMBLE) f.free = 1; return; } }
    const l = f.k === 'look' && this.pinch ? [...this.down.values()].filter(q => q.k === 'look') : []; if (l.length > 1) { const d = max(20, hypot(l[0].x - l[1].x, l[0].y - l[1].y)); if (this.apart) this.pinch(Math.log(d / this.apart)); this.apart = d; f.two = l[0].two = l[1].two = 1; return; } if (dx || dy) this.look(dx, dy);
  }
  step(f) {
    const R = REACH * this.k; let x = f.x - f.x0, y = f.y - f.y0, l = hypot(x, y); if (l > R * 1.75) { const m = 1 - R * 1.75 / l; f.x0 += x * m; f.y0 += y * m; x -= x * m; y -= y * m; l = R * 1.75; } // the stick comes along, so turning round is never far
    const v = l / R, n = v < .14 ? 0 : min(1, (v - .14) / .72) / l; this.x = x * n; this.y = y * n; this.far = v > (this.far ? RUN - .12 : RUN); const [a, b] = this.home(); this.ring.style.transform = `translate(${f.x0 - a}px, ${f.y0 - b}px)`; const q = l > R ? R / l : 1; this.knob.style.transform = `translate(${x * q}px, ${y * q}px)`; this.ring.className = `ring on${this.far ? ' run' : ''}`;
  }
  lift(e) { const f = this.down.get(e.pointerId); if (!f) return; this.down.delete(e.pointerId); this.apart = 0; if (f.k === 'out') return f.up?.(f.t, e.type === 'pointercancel'); if (f.b) this.let(f.b, e.type === 'pointercancel'); if (f.k === 'walk') this.still(); if (f.k === 'look' && !f.two && e.type === 'pointerup' && e.timeStamp - f.at < 260 && hypot(f.x - f.sx, f.y - f.sy) < TREMBLE) this.tap(f.x, f.y); }
  still() { this.x = this.y = 0; this.far = false; this.ring.className = 'ring'; this.ring.style.transform = this.knob.style.transform = ''; }
  push(id) { const b = this.b[id]; b.e.classList.add('on'); b.at = performance.now(); b.down?.(); }
  let(id, dropped) { const b = this.b[id]; b.e.classList.remove('on'); b.up?.(performance.now() - b.at, !!dropped); }
  /** Everything is let go, because a menu opened or the page went away. */
  drop() { const l = [...this.down.values()]; this.down.clear(); this.apart = 0; for (const f of l) if (f.k === 'out') f.up?.(f.t, true); else if (f.b) this.let(f.b, true); this.still(); }

  // ---- the device ----
  /** Nobody touches the screen during a film or a long look at the sea. It stays on all the same. */
  stay(on) { on = !!on && this.active; if (on === !!this.stays) return; this.stays = on; if (on) navigator.wakeLock?.request('screen').then(l => { this.lock?.release().catch(() => {}); this.lock = l; }, () => { /* the battery is low, or the browser does not do this */ }); else { this.lock?.release().catch(() => {}); this.lock = null; } }
  /** On Android the browser can step aside and hold the picture sideways. Call it from a tap, such as the one that starts the game. */
  full() { if (!this.active || !/Android/.test(UA) || document.fullscreenElement) return; document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => { /* it is up to the player, then */ }), () => { /* it would rather not */ }); }
}

/** Watches how fast the pictures come, and asks for less to draw when they are too slow: within two seconds, and for two steps at once if it is really bad. slower(steps) does something about it, and says false once there is nothing left to give. */
export class Pace {
  constructor(slower, { slow = 1 / 27, bad = 1 / 15 } = {}) { Object.assign(this, { slower, slow, bad, t: 0, n: 0, rest: 2, long: 0, done: false }); }
  /** real: the seconds since the last picture, not shortened. Call it every frame while somebody plays. */
  tick(real) {
    if (this.done || document.hidden) { this.t = this.n = 0; return; } if (real > 1.2) { this.t = this.n = 0; return; } if (this.rest > 0) { this.rest -= real; this.t = this.n = 0; return; } this.t += real; this.n++; if (this.t < 1.5) return;
    const a = this.t / this.n; this.t = this.n = 0; if (a < this.slow) { this.long = 0; return; } this.rest = 1.2; if (this.slower(a > this.bad ? 2 : 1) === false) this.done = true;
  }
}

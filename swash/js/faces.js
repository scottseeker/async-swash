'use strict';
// The faces of the cast, painted a voxel at a time onto the front of the head each time they change: which way the eyes look, how far the lids are down, brows, a mouth that opens.
// Two layers of 32 by 32: one on the skin, under the hair, and one on whatever is in front, for brows and sweat. A colour ending in ! glows.
const Faces = (() => {
  const { round, abs, max, min } = Math, INK = '#1d1238', hex = new Map(), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rgba = s => { let v = hex.get(s); if (!v) { const q = s.replace('!', ''), n = parseInt(q.length === 4 ? q[1] + q[1] + q[2] + q[2] + q[3] + q[3] : q.slice(1), 16); hex.set(s, v = [n >> 16, n >> 8 & 255, n & 255, s.endsWith('!') ? 255 : 128]); } return v; };
  let buf; const put = (top, x, y, c) => { x += 16 + top * 32; y += 6; if (y < 0 || y > 31 || x < top * 32 || x > 31 + top * 32) return; const i = (y * 64 + x) * 4, v = rgba(c); buf[i] = v[0]; buf[i + 1] = v[1]; buf[i + 2] = v[2]; buf[i + 3] = v[3]; }; // y counts from the chin
  const stamp = (rows, x, y, pal, flip, top = 0) => { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const c = pal[rows[j][i]]; if (c) put(top, flip ? -1 - x - i : x + i, y - j, c); } };

  // ---- Shapes for shut eyes, and mouths. D M lips and the line of a man's mouth, K the dark inside, W teeth, R tongue, P the lower lip, n shade ----
  const JOY = ['..LLL...', '.L...L..', 'L.....L.'], WINCE = ['.LL.....', '..LLL...', '....LLL.', '.....LL.', '..LLLL..', '.LL.....'];
  const LIPS = { // from the top row, which is at y
    her: { rest: [3, 'n....n', '.DDDD.', '..PP..'], smile: [3, 'D....D', '.DDDD.', '..PP..'], frown: [3, '.DDDD.', 'D....D', '..PP..'], part: [3, '.DDDD.', '.KKKK.', '..DD..'], oh: [4, '..DD..', '.DKKD.', '.DRRD.', '..DD..'], shout: [4, '.DDDD.', 'DWWWWD', 'DKKKKD', 'DKRRKD', '.DDDD.'], laugh: [4, 'DDDDDD', 'DWWWWD', 'DKRRKD', '.DDDD.'], grin: [4, 'n....n', 'DDDDDD', '.WWWW.', '..DD..'], smirk: [3, '.....D', '.DDDD.', '..PP..'], kiss: [3, '..DD..', '.DRRD.', '..DD..'], wobble: [3, '.D..D.', 'D.DD.D', '..PP..'], grit: [3, 'DDDDDD', 'WDWDWD', '.DDDD.'] },
    him: { rest: [3, '.....M.', 'MMMMM..', '..nn...'], smile: [3, 'M....M.', '.MMMM..', '..nn...'], frown: [3, '.MMMM..', 'M....M.', '..nn...'], part: [3, '.MMMM..', '.KKKK..', '..MM...'], oh: [4, '..MM...', '.MKKM..', '.MKKM..', '..MM...'], shout: [4, '.MMMM..', 'MWWWWM.', 'MKKKKM.', 'MKRRKM.', '.MMMM..'], laugh: [4, 'MMMMMMM', 'MWWWWWM', 'MKRRRKM', '.MMMMM.'], grin: [4, 'M.....M', 'MWWWWWM', '.MWWWWM', '...MMM.'], smirk: [4, '.....M.', '....MM.', 'MMMM...', '..nn...'], kiss: [3, '..MM...', '..MM...'], wobble: [3, '.MM..M.', 'M..MM..', '..nn...'], grit: [3, 'MMMMMM.', 'WMWMWM.', 'MMMMMM.'] },
    gristle: { rest: [2, '.KKKKKKKKKKKK.'], smile: [3, 'K............K', '.KKKKKKKKKKKK.'], frown: [3, '.KKKKKKKKKKKK.', 'K............K'], part: [3, '...KKKKKKKK...', '..KRRRRRRRRK..', '...KKKKKKKK...'], oh: [4, '....KKKKKK....', '...KRRRRRRK...', '...KRRRRRRK...', '....KKKKKK....'], shout: [5, '.KKKKKKKKKKKK.', 'KWWRRRRRRRRWWK', 'KRRRRRRRRRRRRK', 'KRRRRRRRRRRRRK', '.KKKKKKKKKKKK.'], laugh: [4, 'KKKKKKKKKKKKKK', 'WWWWWGGWWWWWWW', 'KRRRRRRRRRRRRK', '.KKKKKKKKKKKK.'], grin: [4, 'KKKKKKKKKKKKKK', 'WWWWWGGWWWWWWW', '.KKKKKKKKKKKK.'], smirk: [3, '...........KKK', '.KKKKKKKKKKK..'], kiss: [3, '.....KKKK.....', '.....KKKK.....'], wobble: [3, '.KKK..KKKK..K.', 'K...KK....KK..'], grit: [3, '..KKKKKKKKKK..', 'KKWKWKWKWKWKKK', '..KKKKKKKKKK..'] },
  };
  const mouthOf = f => f.lips || (f.open > .62 ? f.smile > .1 ? 'laugh' : 'shout' : f.open > .3 ? f.smile > .55 ? 'laugh' : 'oh' : f.open > .1 ? 'part' : f.smile > .72 ? 'grin' : f.smile > .26 ? f.cock > .4 ? 'smirk' : 'smile' : f.sad > .5 && f.smile < -.2 ? 'wobble' : f.mad > .5 && f.smile < -.5 ? 'grit' : f.smile < -.28 ? 'frown' : 'rest');

  // ---- One for each kind of head. q: eyes 0 open 1 glad 2 screwed up; lid 0 to 4 for each eye; x y where they look; b s the brows' height and slant; wide, tiny (frightened), cheek, one (a single brow up) ----
  const KIND = {
    her(o, q) {
      const pal = o.pal ||= { L: INK, D: o.lip, P: o.lip2, K: '#6b1f4a', W: '#fff', R: '#ff5b7f', n: o.shade, b: o.blush, B: o.brow, l: o.shade };
      for (const f of [false, true]) {
        const X = i => f ? 8 - i : -9 + i, lid = q.lid[+f]; stamp(q.blush ? ['bbbb', '.bb.'] : ['bbb'], -8, 4, pal, f);
        if (q.eyes === 1) stamp(JOY, -9, 8, pal, f); else if (q.eyes === 2) stamp(WINCE, -9, 11, pal, f); else if (lid > 3) stamp(['L.....L.', '.LLLLL..', '..L.L...'], -9, 7, pal, f); else {
          const T = 10 + q.wide - lid, low = q.cheek ? 7 : 6; for (let i = 1; i < 7; i++) put(0, X(i), T, INK); put(0, X(0), T + 1, INK); for (let i = 2; i < 6; i++) put(0, X(i), T + 1, o.lid);
          const i0 = 2 + (f ? -q.x : q.x), top = 9 + q.y; for (let y = T - 1; y >= low; y--) for (let i = y === 6 ? 2 : 1; i < (y === 6 ? 6 : 7); i++) { const k = i - i0, r = top - y; put(0, X(i), y, i === 1 && y === T - 1 ? INK : q.tiny ? (k === 1 || k === 2) && (r === 1 || r === 2) ? r === 1 ? INK : o.iris[0] : '#fff' : k >= 0 && k < 4 && r >= 0 && r < 4 ? k === 0 || k === 3 ? o.iris[0] : r < 3 ? INK : o.iris[1] : '#fff'); }
          const lit = (i, y) => { if (y < T && y >= low && i > 0 && i < 7) put(0, X(i), y, '#fff'); }; if (!q.tiny) { lit(i0 + (f ? 2 : 1), top); lit(i0 + (f ? 0 : 3), top - 2); if (q.star) { lit(i0 + (f ? 1 : 2), top); lit(i0 + (f ? 2 : 1), top - 1); } } for (const i of q.cheek ? [2, 3, 4, 5] : [3, 4]) put(0, X(i), low - 1, o.shade);
        }
        if (!(q.one && !f)) stamp(BROW.her[q.s + 1], -8, 14 + q.b + (q.one && f ? 1 : 0), pal, f, 1); else stamp(BROW.her[q.s > 0 ? 2 : 1], -8, 14 + min(0, q.b), pal, f, 1);
      }
      const [y, ...rows] = LIPS.her[q.lips]; stamp(rows, -3, y, pal); if (o.fang) { const k = { rest: [-1, 1], smile: [-1, 1], smirk: [1, 1], grin: [-2, 1], laugh: [-2, 2], frown: [-1, 2] }[q.lips]; if (k) { put(0, k[0], k[1], '#fff'); if (q.lips === 'laugh' || q.lips === 'grin') put(0, -1 - k[0], k[1], '#fff'); } }
    },
    him(o, q) {
      const pal = o.pal ||= { L: INK, M: o.mouth, K: '#4a1424', W: '#fff', R: '#e8566f', n: o.shade, B: o.brow };
      for (const f of o.patch ? [false] : [false, true]) {
        const X = i => f ? 8 - i : -9 + i, lid = q.lid[+f];
        if (q.eyes === 1) stamp(JOY, -9, 10, pal, f); else if (q.eyes === 2) stamp(['.LL.....', '..LLL...', '....LLL.', '..LLL...', '.LL.....'], -9, 11, pal, f); else if (lid > 2) stamp(['.LLLLLL.', '...LLL..'], -9, 9, pal, f); else {
          const T = 10 + q.wide - lid; for (let i = 2; i < 7; i++) put(0, X(i), T, INK); for (let i = 1; i < (lid ? 3 : 5); i++) put(0, X(i), T + 1, INK); if (!lid && !q.wide) for (const i of [0, 1]) put(0, X(i), T + 2, INK);
          const i0 = 3 + (f ? -q.x : q.x), top = 9 + q.y; for (let y = T - 1; y > 6; y--) for (let i = y === 7 ? 3 : 2; i < (y === 7 ? 6 : 7); i++) { const k = i - i0, r = top - y; put(0, X(i), y, q.tiny ? k === 1 && (r === 0 || r === 1) ? INK : '#fff' : k >= 0 && k < 3 && r >= 0 && r < 3 ? r === 2 ? o.iris[1] : k === 1 ? r && !q.wide ? o.iris[1] : INK : o.iris[0] : y === 7 ? o.shade : '#fff'); }
          const l = i0 + (f ? 2 : 0); if (top < T && l > 1 && l < 7) put(0, X(l), top, '#fff'); if (q.cheek) for (let i = 2; i < 7; i++) put(0, X(i), 7, o.shade);
        }
        stamp(BROW.him[q.s + 1], -8, 14 + q.b + (q.one && (f || o.patch) ? 1 : 0), pal, f, 1);
      }
      const [y, ...rows] = LIPS.him[q.lips]; stamp(rows, -3, y, pal);
    },
    rook(o, q) { // light behind two round panes, under lids of brass
      const G = q.tiny || q.eyes === 2 ? '#ff3d5e!' : o.glow, lids = f => clamp(3 + q.wide + (q.b > 0 ? 1 : 0) - q.lid[f], 1, 5);
      for (const f of [0, 1]) for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { if ((i === 1 || i === 5) && (j === 1 || j === 5)) continue; const h = abs(i - 3), dx = f ? -q.x : q.x, on = q.eyes === 1 ? j === 4 - h || j === 3 - h : q.eyes === 2 ? abs(j - 3) === h || i === j : j <= lids(f) + (i > 3 ? q.s : i < 3 ? -q.s : 0), pupil = !q.eyes && q.lid[f] < 3 && i === 3 + dx && (j === 2 + q.y || j === 3 + q.y && !q.tiny); put(0, f ? -3 - i : 2 + i, 7 + j, !on || pupil ? INK : i + j === 4 && !q.tiny ? '#fff6c8!' : G); }
    },
    sable(o, q) { // two lamps in two holes; when there is something to dance to they dance as well
      const G = q.tiny ? '#ffffff!' : o.glow; for (const f of [0, 1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
        if (Math.hypot(i - 3, (j - 3) * .95) > 3.4) continue; const k = i - 3 - (f ? -q.x : q.x), h = abs(k), l = q.lid[f], top = 3 + q.wide + (q.b > 0 ? 1 : 0) - min(2, l) + (k > 1 ? q.s : k < -1 ? -q.s : 0);
        const on = q.beat ? h < 3 && j > 0 && j <= 1 + (q.beat * 7 + (k + 3) * 5 + f * 3) % 5 : q.eyes === 1 ? h < 3 && (j === 4 - h || j === 5 - h) : q.eyes === 2 ? h < 3 && (j === 3 + (f ? k : k) * 1 || j === 3 - k) : l > 3 ? j === 3 && h < 3 : q.tiny ? h < 1 && j > 2 + q.y && j < 5 + q.y : h < 3 && j > q.y && j <= top + q.y; put(0, f ? -2 - i : 1 + i, 6 + j, on ? G : INK); }
    },
    gristle(o, q) {
      const pal = o.pal ||= { K: INK, Y: '#ffd21f!', W: '#fff', G: '#ffc800', R: '#ff5b7f' };
      for (const f of [false, true]) { const lid = q.lid[+f], X = i => f ? 7 - i : -8 + i; if (q.eyes === 1) stamp(['.KKKK.', 'KK..KK'], -8, 11, pal, f); else if (q.eyes === 2) stamp(['KK....', '..KK..', '....KK', '..KK..', 'KK....'], -8, 12, pal, f); else if (lid > 2) stamp(['KKKKKK', '..KK..'], -8, 10, pal, f); else {
        const T = 11 + q.wide - min(1, lid); for (let i = 1; i < 5; i++) put(0, X(i), T, INK); for (let y = T - 1; y > 8 - q.wide; y--) for (let i = 0; i < 6; i++) { const e = i === 0 || i === 5; if (e && y < 10) continue; const p = 3 + (f ? -q.x : q.x); put(0, X(i), y, e || i === p && (!q.tiny || y === 10) || !q.tiny && i === p - 1 && y === T - 1 && q.wide ? INK : '#ffd21f!'); } } }
      for (let x = -8; x < 8; x++) { const a = abs(x + .5), up = q.b + (q.s > 0 ? round(a * .3) : q.s < 0 ? 2 - round(a * .3) : 0) + (q.one && x > 0 ? 1 : 0); for (const y of [12, 13]) put(1, x, y + up, a < 1 ? '#236fbf' : INK); }
      const [y, ...rows] = LIPS.gristle[q.lips]; stamp(rows, -7, y, pal);
    },
    ion(o, q) { // lamps behind a visor, and a voice that shows in the grille
      const G = q.hot || q.tiny || q.eyes === 2 ? '#ff5a6e!' : o.glow, pal = { G };
      if (q.off) return; if (q.scan) { const x = -8 + (q.scan - 1); for (let i = 0; i < 4; i++) for (const y of [9, 10]) if (x + i < 8) put(0, x + i, y, G); } else for (const f of [false, true]) { const lid = q.lid[+f], x = -8 + (f ? -q.x : q.x); if (q.eyes === 1) stamp(['..GGG..', '.GG.GG.', 'GG...GG'], x, 11, pal, f); else if (q.eyes === 2) stamp(['GG...GG', '..GGG..', 'GG...GG'], x, 11, pal, f); else if (lid > 2) stamp(['GGGGGG.'], x, 9, pal, f); else if (q.tiny) stamp(['..GG...', '..GG...'], x, 10 + q.y, pal, f); else stamp(q.wide ? ['.GGGGG.', 'GGG.GGG', 'GGGGGGG', '.GGGGG.'] : q.s > 0 ? ['GG.....', 'GGGGG..', '.GGGGG.', '...GG..'] : q.s < 0 ? ['....GG.', '.GGGGG.', 'GGGGG..'] : lid > 0 ? ['.GGGGG.'] : ['GGGGG..', '.GGGGG.'], x, (q.wide ? 12 : q.s ? 11 : 10) + q.y, pal, f); }
      if (q.say) for (let x = -3; x < 3; x++) if (abs(x + .5) < q.say + .6) for (let y = 3 - (q.say > 1 ? 1 : 0); y <= 3 + (q.say > 1 ? 1 : 0); y++) put(0, x, y, G);
    },
    orin(o, q) { // what is left of a face is drawn in light on the glass
      const pal = { W: '#ffffff!' }; for (const f of [false, true]) { const lid = q.lid[+f], x = -9 + (f ? -q.x * 2 : q.x * 2), y = q.y; stamp(q.eyes === 1 ? ['..WWW..', '.WW.WW.', 'WW...WW'] : q.eyes === 2 ? ['WW.....', '..WWW..', '....WWW', '..WWW..', 'WW.....'] : lid > 2 ? ['WWWWWW.'] : q.tiny ? ['..WW...', '..WW...'] : q.wide ? ['..WWW..', '.WWWWW.', '.WWWWW.', '.WWWWW.', '..WWW..'] : q.s > 0 ? ['WW.....', 'WWWW...', 'WWWWWW.', '.WWWWWW', '..WWWW.'] : q.s < 0 ? ['....WW.', '..WWWW.', '.WWWWW.', '..WWW..'] : lid > 0 ? ['.WWWWW.', '..WWWWW'] : ['WWW....', '.WWWWW.', '..WWWWW', '...WWW.'], x, (lid > 2 ? 13 : q.wide || q.s > 0 ? 16 : 15) + y, pal, f); }
      const m = { smile: ['W....W', '.WWWW.'], grin: ['WWWWWW', '.WWWW.'], laugh: ['WWWWWW', 'WWWWWW', '.WWWW.'], oh: ['..WW..', '.W..W.', '..WW..'], shout: ['.WWWW.', '.W..W.', '.W..W.', '.WWWW.'], wobble: ['.W..W.', 'W.WW.W'], grit: ['.W..W.', 'W.WW.W'] }[q.lips]; if (m) stamp(m, -3 + q.x, 9, pal);
    }
  };
  const BROW = { her: [['...BBB.', '.BBB...'], ['.BBBB..', 'B....B.'], ['.BBB...', 'B..BBB.', '.....B.']], him: [['...BBB', '.BBBB.', 'BBB...'], ['BB....', '.BBBBB', '...BBB'], ['BBB...', '.BBBBB', '...BBB', '.....B']] };

  const LIP = Object.keys(LIPS.her);
  /** Paints a face into `into` if it differs from the one before (`was`, a number for each look). f: lid, wide, x, y, up, mad, sad, smile, open, cock (see poise.js), and what is special here. Gives back the number of what it looks like now. */
  function paint(o, f, into, was) {
    const lid = e => { const v = max(f.lid, f.wink === e ? 1 : 0); return v > .82 ? 4 : v > .62 ? 3 : v > .42 ? 2 : v > .18 ? 1 : 0; }, step = (v, a) => v > a ? 1 : v < -a ? -1 : 0, plain = f.eyes ? 0 : 1;
    const q = Q; q.eyes = f.eyes || 0; q.lid[0] = lid(-1); q.lid[1] = lid(1); q.x = step(f.x, .34) * plain; q.y = step(f.y, .45) * plain; q.wide = f.wide > .4 || f.up > .75 ? 1 : 0; q.tiny = f.wide > .75 && f.sad > .3 ? 1 : 0; q.s = f.mad > .4 ? 1 : f.sad > .4 ? -1 : 0; q.b = clamp(round(f.up * 1.6 - f.mad * .8 - (f.lid > .4 && !f.up ? .3 : 0)), -1, 2); q.one = f.cock > .45 ? 1 : 0; q.cheek = f.smile > .7 && !q.wide ? 1 : 0; q.lips = mouthOf(f); q.say = f.open > .5 ? 3 : f.open > .3 ? 2 : f.open > .1 ? 1 : 0;
    q.blush = f.blush ? 1 : 0; q.star = f.star ? 1 : 0; q.off = f.off ? 1 : 0; q.scan = f.scan | 0; q.beat = f.beat | 0; q.hot = f.hot ? 1 : 0; const sweat = f.sweat > 0 ? 1 + (f.sweat * 9 | 0) : 0, tear = f.tear > 0 ? 1 + (f.tear * 5 | 0) : 0;
    let now = 0; now = now * 3 + q.eyes; now = now * 5 + q.lid[0]; now = now * 5 + q.lid[1]; now = now * 3 + q.x + 1; now = now * 3 + q.y + 1; now = now * 4 + q.wide * 2 + q.tiny; now = now * 3 + q.s + 1; now = now * 4 + q.b + 1; now = now * 4 + q.one * 2 + q.cheek; now = now * 12 + LIP.indexOf(q.lips); now = now * 4 + q.say; now = now * 16 + q.blush * 8 + q.star * 4 + q.off * 2 + q.hot; now = now * 11 + sweat; now = now * 7 + tear; now = now * 16 + max(q.scan, q.beat % 16); if (now === was) return was;
    buf = into; buf.fill(0); KIND[o.kind](o, q); if (sweat) { const y = 17 - sweat; put(1, 8, y + 1, '#c8f4ff!'); for (const x of [7, 8]) put(1, x, y, '#5fd0ff!'); put(1, 8, y - 1, '#5fd0ff!'); } if (tear) for (const x of [-7, 6]) { put(0, x, 5 - tear, '#7fdcff!'); if (tear > 1) put(0, x, 6 - tear, '#c8f4ff!'); } return now;
  }
  const Q = { lid: [0, 0] };
  return { paint };
})();

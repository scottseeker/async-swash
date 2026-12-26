'use strict';
// All artwork is drawn here in code: the emblems in the stack, the cast and their worlds.
const Art = (() => {
  const TAU = Math.PI * 2, INK = '#1d1238', paths = new Map();
  const path = d => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
  const P = (c, d, f, s, w) => { const p = path(d); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = w || 3; c.stroke(p); } };
  const O = (c, x, y, rx, ry, f, a, s, w) => { c.beginPath(); c.ellipse(x, y, rx, ry ?? rx, a || 0, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w || 3; c.stroke(); } };
  const RR = (c, x, y, w, h, r, f, s, lw) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 3; c.stroke(); } };
  const line = (c, pts, s, w) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
  const F = (c, d, f, w = 2.8) => P(c, d, f, INK, w);
  const inside = (c, d, f) => { c.save(); c.clip(path(d)); f(); c.restore(); };
  const form = (c, d, base, shade, w = 2.8, more) => { P(c, d, base); inside(c, d, () => { shade && P(c, shade[0], shade[1]); more && more(); }); P(c, d, null, INK, w); }; // base, hard shadow, outline

  // ---- The six emblems: plate, plate shadow, plate shine ----
  const KIND = [['#ff3d8b', '#c4145f', '#ff8fbd'], ['#ffc800', '#e08600', '#fff07a'], ['#2fd46a', '#0c9a52', '#a5f78f'], ['#8a4dff', '#5a1fd1', '#c3a0ff'], ['#16b4ff', '#0077d6', '#8ce6ff'], ['#ff6a1f', '#cc3d06', '#ffb27a']];
  const PLATE = 'M20 3H80Q84 3 87 6L94 13Q97 16 97 20V80Q97 84 94 87L87 94Q84 97 80 97H20Q16 97 13 94L6 87Q3 84 3 80V20Q3 16 6 13L13 6Q16 3 20 3Z', W1 = '#fff8e8';
  const MARK = [
    c => { F(c, 'M50 17Q80 17 80 45Q80 57 70 62L68 78Q67 82 62 82H38Q33 82 32 78L30 62Q20 57 20 45Q20 17 50 17Z', W1, 5); O(c, 38, 48, 8.5, 9.5, INK); O(c, 62, 48, 8.5, 9.5, INK); P(c, 'M50 57L45 65H55Z', INK); line(c, [[43, 72], [43, 81]], INK, 4); line(c, [[50, 72], [50, 81]], INK, 4); line(c, [[57, 72], [57, 81]], INK, 4); },
    c => F(c, 'M60 12L24 55H45L37 88L77 41H54Z', W1, 5),
    c => { F(c, 'M39 15H61V22H57V38L77 72Q82 84 69 84H31Q18 84 23 72L43 38V22H39Z', W1, 5); inside(c, 'M39 15H61V22H57V38L77 72Q82 84 69 84H31Q18 84 23 72L43 38V22H39Z', () => P(c, 'M10 62Q30 54 50 62T90 62V90H10Z', '#ff3d8b')); P(c, 'M39 15H61V22H57V38L77 72Q82 84 69 84H31Q18 84 23 72L43 38V22H39Z', null, INK, 5); O(c, 43, 72, 4, 4, '#fff'); O(c, 57, 67, 3, 3, '#fff'); },
    c => { F(c, 'M10 50Q30 21 50 21Q70 21 90 50Q70 79 50 79Q30 79 10 50Z', W1, 5); O(c, 50, 50, 18, 18, '#ffc800', 0, INK, 4.5); O(c, 50, 50, 6, 14, INK); O(c, 57, 42, 4, 4, '#fff'); },
    c => { F(c, 'M62 14Q34 20 34 50Q34 80 66 86Q46 92 30 78Q14 62 17 44Q22 14 62 14Z', W1, 5); P(c, 'M69 32L73 44L85 48L73 52L69 64L65 52L53 48L65 44Z', W1, INK, 4.5); },
    c => { F(c, 'M52 11Q52 28 66 38Q80 50 78 66Q74 88 50 88Q26 88 22 66Q21 50 33 40Q34 50 41 51Q38 26 52 11Z', W1, 5); P(c, 'M51 51Q52 60 60 65Q66 80 50 81Q35 80 40 66Q46 62 51 51Z', '#ffc800', INK, 4); }
  ];
  function tile(c, k, lit, edge = INK) {
    const [b, d, l] = KIND[k]; c.lineJoin = c.lineCap = 'round'; P(c, PLATE, lit ? l : d); inside(c, PLATE, () => { c.fillStyle = lit ? '#fff' : b; c.fillRect(0, 0, 100, 88); if (!lit) { c.fillStyle = l; c.fillRect(0, 0, 100, 8); c.globalAlpha = .2; P(c, 'M0 60L60 0H92L0 92Z', '#fff'); c.globalAlpha = 1; } else P(c, 'M0 60L60 0H92L0 92Z', l); }); P(c, PLATE, null, edge, edge === INK ? 5 : 8);
    c.save(); c.translate(50, 48); c.scale(.84, .84); c.translate(-50, -50); MARK[k](c); c.restore();
  }
  const canvas = (w, h) => { const e = document.createElement('canvas'); e.width = Math.max(1, Math.ceil(w)); e.height = Math.max(1, Math.ceil(h)); return e; };
  function sprites(px) { // [kind][normal, lit, alarmed, white, waiting under the floor]
    return KIND.map((_, k) => [0, 1, 2, 3, 4].map(m => {
      const e = canvas(px, px), c = e.getContext('2d'); c.scale(px / 100, px / 100); tile(c, k, m === 1, m === 2 ? '#e8002f' : INK); // alarmed keeps its colour and gets a red edge
      if (m > 2) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = m === 3 ? 'rgba(255,255,255,.9)' : 'rgba(29,18,56,.6)'; c.fillRect(0, 0, 100, 100); } return e;
    }));
  }

  // ---- The cast: head and shoulders in a box from -50 to 50, cut off at the bottom edge ----
  // mood: 0 cool, 1 fired up, 2 rattled
  const blink = (t, o) => (t + o) % 4.3 < .12;
  function eye(c, x, y, s, r, mood, t, iris, o = 0) { // a narrow, lidded eye; s is -1 left, 1 right
    c.save(); c.translate(x, y); c.scale(s * r, r); c.lineCap = 'round';
    if (mood === 2) { line(c, [[-.8, -.5], [.6, .05], [-.8, .6]], INK, .34); c.restore(); return; } if (blink(t, o)) { line(c, [[-.9, .1], [1, .1]], INK, .36); c.restore(); return; }
    const k = mood === 1 ? 'M-1 .1Q-.5 -.85 .3 -.8Q.95 -.6 1.15 -.15Q.6 .65 -.2 .6Q-.7 .5 -1 .1Z' : 'M-1 .1Q-.6 -.35 .2 -.42Q.9 -.4 1.15 -.2Q.6 .55 -.2 .52Q-.7 .45 -1 .1Z'; P(c, k, '#fff'); inside(c, k, () => { O(c, 0, 0, .46, .52, iris); O(c, 0, 0, .22, .26, INK); }); c.restore();
    c.save(); c.translate(x, y); c.scale(s * r, r); line(c, mood === 1 ? [[-1, .1], [-.4, -.68], [.3, -.8], [1.25, -.2]] : [[-1.05, .1], [-.5, -.3], [.2, -.42], [1.3, -.22]], INK, .3); c.restore();
  }
  const brow = (c, x, y, s, r, mood, f = INK) => line(c, mood === 2 ? [[x - s * r, y - r * .5], [x + s * r, y + r * .2]] : [[x - s * r, y + r * (mood ? .5 : .28)], [x + s * r * 1.1, y - r * (mood ? .5 : .22)]], f, r * .42);
  function mouth(c, x, y, w, mood, gold) {
    c.lineCap = 'round'; if (mood === 1) { const d = `M${x - w} ${y - 1}Q${x} ${y + w * .3} ${x + w * 1.15} ${y - 3}Q${x + w * .9} ${y + w} ${x} ${y + w}Q${x - w * .8} ${y + w * .8} ${x - w} ${y - 1}Z`; P(c, d, INK); inside(c, d, () => { c.fillStyle = '#fff'; c.fillRect(x - w * 1.3, y - w, w * 3, w * 1.38); if (gold) { c.fillStyle = '#ffc800'; c.fillRect(x + w * .3, y - w, w * .34, w * 1.38); } }); P(c, d, null, INK, 2.2); }
    else if (mood === 2) { RR(c, x - w * .8, y - 2, w * 1.6, w * .7, 2, '#fff', INK, 2.2); for (const i of [-.3, .2]) line(c, [[x + w * i, y - 1], [x + w * i, y + w * .6]], INK, 1.5); } else P(c, `M${x - w * .7} ${y + 1}Q${x + w * .2} ${y + 2.500} ${x + w} ${y - 2.500}`, null, INK, 2.6);
  }
  const fist = (c, m, t, sleeve, hand, s = 1) => { if (m !== 1) return; const y = Math.sin(t * 13) * 3; c.save(); c.scale(s, 1); c.lineCap = c.lineJoin = 'round'; line(c, [[34, 46], [44, 30 + y], [40, 8 + y]], INK, 17); line(c, [[34, 46], [44, 30 + y], [40, 12 + y]], sleeve, 11.5); RR(c, 30, -8 + y, 20, 17, 5, hand, INK, 2.8); for (const i of [0, 1, 2]) line(c, [[35 + i * 5, -7 + y], [35 + i * 5, -1 + y]], INK, 1.8); c.restore(); };

  const WHO = {
    vex(c, m, t) { // courier, never late
      F(c, 'M-23 16Q-33 -38 2 -43Q34 -40 28 22L10 26H-14Z', '#c4145f'); form(c, 'M-46 52Q-43 28 -17 22L0 30L17 22Q43 28 46 52Z', '#8a4dff', ['M4 28L18 20Q46 26 50 54H12Z', '#5a1fd1'], 2.8, () => { P(c, 'M-40 30L-30 54H-24L-34 27ZM40 30L30 54H24L34 27Z', '#ffc800'); }); F(c, 'M-9 10H9V24L0 33L-9 24Z', '#d98a68'); F(c, 'M-19 20L-8 15L-2 32L-14 34ZM19 20L8 15L2 32L14 34Z', '#ff6a1f', 2.4);
      form(c, 'M-18 -20Q-19 1 -10 11L0 18L10 11Q19 1 18 -20Q0 -34 -18 -20Z', '#f7b592', ['M6 -30Q8 0 0 20L14 12L24 -20Z', '#e08f6c']); eye(c, -8, -5, -1, 6.4, m, t, '#16b4ff'); eye(c, 8, -5, 1, 6.4, m, t, '#16b4ff'); brow(c, -8, -12, -1, 6, m); brow(c, 8, -12, 1, 6, m); P(c, 'M1 -1L3 4L-1 4', null, INK, 1.8); mouth(c, 0, 9, 6, m); line(c, [[-12, 2], [-7, 3]], '#fff8e8', 2.6);
      form(c, 'M-26 12Q-32 -38 2 -43Q36 -40 29 20Q24 24 19 20Q23 -4 14 -17Q0 -10 -15 -20Q-15 -4 -19 14Q-23 17 -26 12Z', '#ff3d8b', ['M6 -44Q40 -40 32 24L18 24Q26 -12 6 -30Z', '#d91e6e'], 2.8, () => P(c, 'M-22 -14Q-18 -32 0 -37', null, '#ff9cc6', 3.5)); form(c, 'M-25 -31Q0 -45 27 -29L25 -19Q0 -33 -23 -21Z', '#16b4ff', ['M-20 -30L-8 -38L-14 -22ZM2 -40L10 -38L4 -26Z', '#a8f0ff']); O(c, 25, 12, 3, 3, '#ffc800', 0, INK, 1.8); fist(c, m, t, '#8a4dff', '#ff6a1f');
    },
    rook(c, m, t) { // duelist in a beaked mask
      form(c, 'M-48 52Q-46 22 -22 14Q0 24 22 14Q46 22 48 52Z', '#0a8f8a', ['M8 22L22 14Q48 22 52 54H20Z', '#06605f'], 2.8, () => { for (let i = 0; i < 4; i++) P(c, `M${-44 + i * 5} ${30 + i * 7}l9 9l-12 -1Z`, '#2fd4c0'); }); F(c, 'M-26 20Q-30 -2 -20 -10L-12 22L0 30L12 22L20 -10Q30 -2 26 20L10 40H-10Z', '#06605f'); P(c, 'M-19 -4L-10 22M19 -4L10 22', null, '#2fd4c0', 2.2);
      form(c, 'M-17 -16Q0 -28 18 -16Q23 2 10 12Q2 15 -8 18Q-26 23 -39 40Q-41 17 -21 3Q-20 -8 -17 -16Z', '#fff3d6', ['M-39 40Q-30 22 -8 16Q12 14 20 -8L26 18L-20 44Z', '#e0c59a']); line(c, [[-37, 32], [-18, 14], [-6, 10]], INK, 2); for (const [x, y] of [[-14, 5], [-20, 9]]) O(c, x, y, 1.3, 1.3, INK);
      for (const [x, r] of [[-8, 6.8], [9, 7.6]]) { O(c, x, -7, r, r, INK); O(c, x, -7, r - 2.2, r - 2.2, m === 2 ? '#ff3d5e' : '#ffc800'); if (m === 1) P(c, `M${x - r} -9L${x + r} ${x < 0 ? -5 : -13}V-16H${x - r}Z`, INK); else if (m === 0) P(c, `M${x - r} -10H${x + r}V-16H${x - r}Z`, INK); else O(c, x, -7, 1.6, 1.6, INK); }
      form(c, 'M-23 -17Q-19 -46 4 -45Q24 -45 25 -18Z', '#2b1a5c', ['M8 -48Q30 -44 28 -14H12Z', '#1d1238']); P(c, 'M-22 -23Q0 -31 25 -23V-17Q0 -25 -23 -17Z', '#ff3d8b', INK, 2.4); form(c, 'M-49 -12Q-20 -25 0 -24Q26 -24 49 -15Q28 -11 0 -15Q-28 -14 -49 -12Z', '#2b1a5c', ['M0 -18Q30 -18 49 -15L20 -8H-20Z', '#1d1238']); c.save(); c.translate(20, -27); c.rotate(Math.sin(t * 2) * .06); F(c, 'M0 4Q6 -20 28 -23Q26 -6 0 4Z', '#ff6a1f'); line(c, [[2, 2], [21, -17]], INK, 1.6); c.restore(); fist(c, m, t, '#0a8f8a', '#2b1a5c');
    },
    sable(c, m, t) { // the late-night DJ, very late
      form(c, 'M-46 52Q-44 28 -18 22L0 27L18 22Q44 28 46 52Z', '#ff6a1f', ['M8 26L18 22Q46 28 50 54H18Z', '#cc3d06'], 2.8, () => P(c, 'M-14 22H14L10 54H-10Z', INK)); for (const y of [32, 39, 46]) line(c, [[-6, y], [6, y]], '#fff8e8', 2.6); line(c, [[0, 26], [0, 50]], '#fff8e8', 2.4); F(c, 'M-6 12H6V25H-6Z', '#e6d6b2'); const j = m === 1 ? 6 + Math.sin(t * 16) * 2 : m === 2 ? 3 : 0;
      F(c, `M-13 ${6 + j}H13L10 ${20 + j}Q0 ${24 + j} -10 ${20 + j}Z`, '#e6d6b2'); if (j) P(c, `M-12 8H12V${11 + j}H-12Z`, INK); form(c, 'M-23 -14Q-24 -42 0 -42Q24 -42 23 -14Q23 -4 15 1L14 13H-14L-15 1Q-23 -4 -23 -14Z', '#fff8e8', ['M6 -46Q18 -20 8 16H18L30 -14V-46Z', '#e6d6b2']);
      for (const s of [-1, 1]) { P(c, s < 0 ? 'M-17 -15L-5 -11Q-3 -2 -9 -1Q-18 0 -17 -15Z' : 'M17 -15L5 -11Q3 -2 9 -1Q18 0 17 -15Z', INK); O(c, s * 10, -7, m === 2 ? 1.5 : m ? 3.6 : 2.8, m === 2 ? 1.5 : m ? 3.6 : 2.8, m === 2 ? '#fff' : '#ff3d8b'); } P(c, 'M0 -2L-3 4H3Z', INK); for (const x of [-8, -4, 0, 4, 8]) line(c, [[x, 7], [x, 13]], INK, 1.8); P(c, 'M8 -40L5 -33L9 -29L6 -24', null, INK, 2);
      c.beginPath(); c.arc(0, -14, 29, Math.PI * 1.04, Math.PI * 1.96); c.strokeStyle = INK; c.lineWidth = 9.5; c.stroke(); c.strokeStyle = '#16b4ff'; c.lineWidth = 4.6; c.stroke(); for (const s of [-1, 1]) { RR(c, s * 28 - 6.5, -22, 13, 22, 5, '#ffc800', INK, 2.8); RR(c, s * 30 - 2.5, -17, 5, 12, 2, '#8a4dff'); } fist(c, m, t, '#ff6a1f', '#fff8e8');
    },
    gristle(c, m, t) { // runs the biggest scrapyard there is
      form(c, 'M-50 52Q-50 20 -26 14H26Q50 20 50 52Z', '#2f86d8', ['M16 14H28Q50 20 54 54H26Z', '#1b5ba6']); form(c, 'M-44 52Q-42 26 -24 16L-8 52ZM44 52Q42 26 24 16L8 52Z', '#4a2a86', ['M30 20L50 54H22Z', '#2f1763']); for (const s of [-1, 1]) for (const [x, y] of [[33, 21], [41, 29]]) F(c, `M${s * x - 4} ${y + 3}L${s * (x + 4)} ${y - 9}L${s * x + 4} ${y + 3}Z`, '#fff8e8', 2);
      F(c, 'M-10 -30Q-14 -48 -2 -50L1 -44L8 -51Q15 -42 11 -30Z', '#ff6a1f'); for (const s of [-1, 1]) F(c, s < 0 ? 'M-25 -10L-40 -18Q-39 -3 -26 1Z' : 'M25 -10L40 -18Q39 -3 26 1Z', '#2f86d8'); O(c, -36, -5, 3.6, 3.6, null, 0, '#ffc800', 2.2); form(c, 'M-26 -16Q-24 -34 0 -34Q24 -34 26 -16Q27 4 33 12Q30 29 0 30Q-30 29 -33 12Q-27 4 -26 -16Z', '#4aa3ee', ['M10 -36Q18 0 6 32L40 28L30 -36Z', '#2f86d8']);
      eye(c, -11, -7, -1, 6, m, t, '#ffc800', 1); eye(c, 11, -7, 1, 6, m, t, '#ffc800', 1); P(c, m === 2 ? 'M-22 -14L-4 -18V-23L-22 -20ZM22 -14L4 -18V-23L22 -20Z' : 'M-22 -19L-3 -11V-17L-20 -25ZM22 -19L3 -11V-17L20 -25Z', INK); P(c, 'M-7 4Q-8 -3 0 -3Q8 -3 7 4Q0 8 -7 4Z', '#2f86d8', INK, 2.2); O(c, 0, 8, 3.4, 3.4, null, 0, '#ffc800', 2.2); if (m === 1) mouth(c, 0, 14, 13, 1, 1); else line(c, [[-18, 18], [-6, m ? 14 : 17], [8, m ? 17 : 16], [18, m ? 13 : 14]], INK, 3); for (const s of [-1, 1]) F(c, `M${s * 12} 20L${s * 17} 3L${s * 21} 18Z`, '#fff8e8', 2.2); fist(c, m, t, '#4aa3ee', '#4aa3ee');
    },
    ion(c, m, t) { // sword machine, retired twice
      form(c, 'M-26 52L-22 20H22L26 52Z', '#e8ecff', ['M6 20H24L30 54H12Z', '#a9b2e6']); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); form(c, 'M18 22L44 24L50 50L22 52Z', '#ff3d5e', ['M34 22L54 22V54H42Z', '#b81540'], 2.8, () => { line(c, [[16, 32], [50, 34]], INK, 2.4); line(c, [[16, 42], [54, 43]], INK, 2.4); }); c.restore(); } O(c, 0, 37, 6, 6, '#2fd46a', 0, INK, 2.6);
      F(c, 'M-28 10L-38 14L-31 -14H31L38 14L28 10Z', '#b81540'); form(c, 'M-20 -18H20L18 8L9 20H-9L-18 8Z', '#e8ecff', ['M6 -20H22V10L8 22Z', '#a9b2e6']); P(c, 'M-20 -12L20 -12L18 0H-18Z', INK); const g = m === 2 ? '#ff3d5e' : '#5dffa0';
      if (m === 0) { const k = Math.sin(t * 1.6) * 5; line(c, [[-14, -6], [14, -6]], '#1f7a55', 4); line(c, [[k - 6, -6], [k + 6, -6]], g, 4.4); } else if (m === 1) for (const s of [-1, 1]) line(c, [[s * 5, -4], [s * 9, -9], [s * 13, -4]], g, 3); else for (const s of [-1, 1]) { line(c, [[s * 6, -9], [s * 12, -3]], g, 2.8); line(c, [[s * 12, -9], [s * 6, -3]], g, 2.8); } for (const y of [6, 10, 14]) line(c, [[-6 + (y - 6) * .2, y], [6 - (y - 6) * .2, y]], INK, 1.8);
      form(c, 'M-31 -14Q-28 -40 0 -40Q28 -40 31 -14Q0 -22 -31 -14Z', '#ff3d5e', ['M8 -42Q34 -38 34 -12L16 -16Z', '#b81540']); F(c, 'M-4 -20L-10 -30Q-30 -34 -29 -51Q-14 -42 0 -36Q14 -42 29 -51Q30 -34 10 -30L4 -20Z', '#ffc800'); O(c, 0, -29, 4, 4, '#fff8e8', 0, INK, 2.2); fist(c, m, t, '#a9b2e6', '#e8ecff');
    },
    calyx(c, m, t) { // hexes, herbs, bites
      const o = m === 1 ? .16 : Math.sin(t * 1.5) * .03; for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(6, 18); c.rotate(o); for (let i = 0; i < 6; i++) { const a = -1.45 + i * .3, x = 20 + Math.cos(a) * 25, y = -26 + Math.sin(a) * 34; F(c, `M${x - 3} ${y + 2}L${x + Math.cos(a) * 12} ${y + Math.sin(a) * 12}L${x + 3} ${y + 4}Z`, '#fff8e8', 2); } form(c, 'M-6 -58Q42 -60 44 -20Q42 6 8 12Z', '#0c9a52', ['M-6 -48Q30 -48 33 -20Q30 -2 4 4Z', '#ff3d8b']); c.restore(); }
      form(c, 'M-42 52Q-38 30 -14 24L0 30L14 24Q38 30 42 52Z', '#5a1fd1', ['M6 28L14 24Q40 30 46 54H14Z', '#3a0f9a']); for (const s of [-1, 1]) F(c, `M${s * 8} 22L${s * 40} 24L${s * 26} 33L${s * 34} 44L${s * 12} 38Z`, '#2fd46a', 2.6); F(c, 'M-7 10H7V26L0 31L-7 26Z', '#58b56a'); line(c, [[-7, 21], [7, 21]], INK, 4.5); O(c, 0, 23, 3.4, 3.4, '#ff3d5e', 0, INK, 1.8);
      F(c, 'M-19 12Q-26 -30 0 -34Q26 -30 19 12Q24 22 17 26L12 6H-12L-17 26Q-24 22 -19 12Z', '#5a1fd1'); form(c, 'M-16 -14Q-17 4 -8 13L0 18L8 13Q17 4 16 -14Q0 -28 -16 -14Z', '#9df0a2', ['M5 -26Q8 2 0 20L18 8V-20Z', '#58c878']); eye(c, -7.500, -3, -1, 6.6, m, t, '#ff6a1f', 2); eye(c, 7.500, -3, 1, 6.6, m, t, '#ff6a1f', 2); brow(c, -8, -10, -1, 5.4, m); brow(c, 8, -10, 1, 5.4, m); P(c, 'M-14 -1L-19 -4M14 -1L19 -4', null, INK, 1.8); if (m) mouth(c, 0, 9, 5.4, m); else P(c, 'M-5 9Q-2 7 0 8.500Q2 7 6 8Q1 14 -5 9Z', '#5a1fd1', INK, 1.6);
      form(c, 'M-20 4Q-22 -32 0 -34Q22 -32 20 4Q12 -8 7 -20Q-6 -8 -15 -10Q-16 -2 -20 4Z', '#7b38f0', ['M4 -36Q26 -30 22 6L6 -20Z', '#5a1fd1']); fist(c, m, t, '#5a1fd1', '#58c878');
    },
    orin(c, m, t) { // went to space, came back as some of it
      form(c, 'M-48 52Q-46 26 -22 20H22Q46 26 48 52Z', '#ff8a00', ['M12 20H24Q48 26 52 54H22Z', '#d65f00'], 2.8, () => { c.fillStyle = '#fff8e8'; c.fillRect(-50, 40, 20, 5); c.fillRect(30, 40, 24, 5); }); RR(c, -12, 34, 24, 14, 3, '#2b1a5c', INK, 2.4); for (const [x, f] of [[-6, '#ff3d8b'], [0, '#2fd46a'], [6, '#16b4ff']]) O(c, x, 41, 2.2, 2.2, f); line(c, [[24, 26], [34, 32], [30, 44]], INK, 7); line(c, [[24, 26], [34, 32], [30, 44]], '#16b4ff', 3);
      F(c, 'M-28 14H28L24 26H-24Z', '#fff8e8'); O(c, 0, -10, 34, 32, '#fff8e8', 0, INK, 2.8); const V = 'M-26 -10Q-26 -34 0 -34Q26 -34 26 -10Q26 14 0 14Q-26 14 -26 -10Z'; P(c, V, '#2b1a5c'); inside(c, V, () => { O(c, -8, -2, 34, 12, '#5a1fd1', -.5); O(c, -4, -6, 26, 7, '#ff3d8b', -.5); O(c, 0, -8, 16, 3, '#ffc800', -.5); for (let i = 0; i < 18; i++) { const x = (i * 23.7 + t * 1.5) % 56 - 28, y = i * 17.3 % 50 - 35; O(c, x, y, .8 + i % 3 * .5, .8 + i % 3 * .5, '#fff'); } }); P(c, V, null, INK, 2.8);
      for (const s of [-1, 1]) { c.save(); c.translate(s * 10, -9); c.scale(s, 1); if (m === 2) { line(c, [[-5, -5], [4, 0], [-5, 5]], INK, 7); line(c, [[-5, -5], [4, 0], [-5, 5]], '#fff', 3.4); } else if (blink(t, 1.7)) line(c, [[-5, 1], [6, 1]], '#fff', 3); else P(c, m ? 'M-6 4Q-3 -10 7 -8Q8 4 -6 4Z' : 'M-6 3Q-3 -5 7 -4Q7 4 -6 3Z', '#fff', INK, 2); c.restore(); } P(c, 'M-20 -20Q-14 -30 -4 -31', null, 'rgba(255,255,255,.75)', 3.6); for (const s of [-1, 1]) RR(c, s * 33 - 5, -18, 10, 17, 4, '#ff3d8b', INK, 2.8); line(c, [[33, -18], [38, -36]], INK, 3); O(c, 38, -38, 3.4, 3.4, '#ffc800', 0, INK, 2); fist(c, m, t, '#ff8a00', '#fff8e8');
    },
    kestrel(c, m, t) { // sky captain, one good eye, one great coat
      for (const [x, y, a] of [[-25, -6, .3], [-22, 6, .2], [25, -6, -.3], [22, 6, -.2], [-18, 14, .1], [18, 14, -.1]]) { c.save(); c.translate(x, y); c.rotate(a + Math.sin(t * 1.8 + x) * .05); RR(c, -4.500, -14, 9, 32, 4.500, '#0fc2b8', INK, 2.6); line(c, [[-3, 4], [3, 4]], '#ffc800', 3); c.restore(); }
      form(c, 'M-46 52Q-44 30 -20 24H20Q44 30 46 52Z', '#26379e', ['M10 24H22Q44 30 50 54H20Z', '#172265']); F(c, 'M-10 24L0 40L10 24V54H-10Z', '#fff8e8', 2.4); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); form(c, 'M9 22L22 12L27 19L36 15L37 24L47 24L43 33L50 40L38 42L34 50L25 43L15 47Z', '#ff3d8b', ['M14 34L48 38L36 52L14 50Z', '#c4145f']); c.restore(); } F(c, 'M-8 10H8V25L0 32L-8 25Z', '#6e3d26');
      form(c, 'M-19 -20Q-20 2 -12 13L0 20L12 13Q20 2 19 -20Q0 -36 -19 -20Z', '#9a5a38', ['M6 -34Q10 0 0 22L16 12L26 -20Z', '#75402a']); P(c, 'M-8 14Q0 10 8 14L4 20L0 23L-4 20Z', INK); eye(c, -8.500, -5, -1, 6.4, m, t, '#2fd46a', 3); brow(c, -8.500, -12, -1, 6, m); line(c, [[-19, -17], [19, -9]], INK, 3); P(c, 'M2 -10L17 -8Q17 4 9 4Q2 3 2 -10Z', INK); P(c, 'M8 -4L11 -1M11 -4L8 -1', null, '#ff3d5e', 1.6); P(c, 'M-1 -2L-4 4L0 5', null, INK, 1.8); mouth(c, 0, 9, 6.4, m, 1);
      form(c, 'M-24 -10Q-28 -42 2 -44Q32 -42 24 -10Q18 -14 16 -22Q2 -18 -8 -26Q-14 -16 -24 -10Z', '#0fc2b8', ['M6 -46Q34 -40 28 -8L10 -24Z', '#078a8c']); P(c, 'M-22 -22Q0 -34 23 -21L22 -14Q0 -27 -21 -15Z', '#ffc800', INK, 2.4); O(c, -23, 6, 4, 4, null, 0, INK, 4.4); O(c, -23, 6, 4, 4, null, 0, '#ffc800', 2); fist(c, m, t, '#26379e', '#9a5a38');
    }
  };
  function who(c, id, x, y, size, mood, t) { c.save(); c.translate(x, y); c.scale(size / 100, size / 100); c.lineJoin = c.lineCap = 'round'; WHO[id](c, mood, t); c.restore(); }

  // ---- Their worlds. Colours: sky top, sky low; sun; far, middle and near land; soda = the sea that lifts the stack there; well = behind the stack ----
  const WORLD = {
    vex: { sky: ['#ff4fa3', '#ffd36b'], sun: '#fff3a0', land: ['#c65cff', '#7a35e8', '#3c1a9e'], soda: ['#27e0e6', '#0aa7d6'], well: ['#fff4e0', '#ffd9ec'] },
    rook: { sky: ['#13c2b5', '#e9f77a'], sun: '#fffbd0', land: ['#5fd6a4', '#1f9f8e', '#0b5f69'], soda: ['#ff9b3d', '#ff5e1f'], well: ['#fbffe6', '#cdf5e6'] },
    sable: { sky: ['#ff7a2f', '#ffe066'], sun: '#fff', land: ['#ff9fb4', '#f0508f', '#8f2a86'], soda: ['#9a63ff', '#6a2cf0'], well: ['#fff8e0', '#ffe1cc'] },
    gristle: { sky: ['#ffc400', '#fff2a8'], sun: '#ff5a5f', land: ['#ff9a3d', '#e0503f', '#7c2a56'], soda: ['#7df05a', '#2fbf4c'], well: ['#fffbe2', '#ffe9b0'] },
    ion: { sky: ['#ff5a6e', '#ffd9c2'], sun: '#fff', land: ['#ffb0c0', '#5f7dff', '#2b3aa8'], soda: ['#ffd23d', '#ffa000'], well: ['#fff7f2', '#dfe6ff'] },
    calyx: { sky: ['#8a4dff', '#ff9ad5'], sun: '#ffe95c', land: ['#5fe08a', '#17a566', '#0b5f54'], soda: ['#ff6fb8', '#f0307f'], well: ['#fbf2ff', '#dcffe6'] },
    orin: { sky: ['#3420b8', '#ff6fb1'], sun: '#ffd23d', land: ['#ff8a5c', '#d9418e', '#5b2399'], soda: ['#5fe6ff', '#1c9dff'], well: ['#f3f0ff', '#ffdff0'] },
    kestrel: { sky: ['#1597ff', '#b9f3ff'], sun: '#fff6a8', land: ['#8fe8d0', '#2fb6b0', '#26579e'], soda: ['#ff8ac4', '#ff4f8f'], well: ['#f2fcff', '#d3ecff'] }
  };
  const PROP = { // each stands on y=0, about 100 tall; l = land colours
    vex(c, l) { for (const [x, w, h, f] of [[-40, 26, 70, l[1]], [-12, 30, 108, l[2]], [20, 24, 84, l[1]]]) { P(c, `M${x} 6V${-h}L${x + w} ${-h - 12}V6Z`, f, INK, 3.4); for (let y = -h + 12; y < -8; y += 13) for (let i = 0; i < 2; i++) if ((x + y * 3 + i * 7 | 0) % 4) { c.fillStyle = (y + i) % 3 ? '#ffe45c' : '#27e0e6'; c.fillRect(x + 5 + i * (w / 2 - 2), y, w / 2 - 7, 5); } } },
    rook(c, l) { P(c, 'M-8 4Q-4 -30 -10 -52L-34 -74L-9 -62L-14 -96L0 -64L22 -92L8 -54L36 -62L7 -40Q4 -18 12 4Z', l[2], INK, 3.4); O(c, 24, -70, 3, 3, '#ffe45c'); O(c, 31, -70, 3, 3, '#ffe45c'); },
    sable(c) { for (const [x, h] of [[-34, 60], [-8, 88], [18, 78], [42, 52]]) P(c, `M${x - 7} 5Q${x - 22} ${-h * .6} ${x + 12} ${-h}Q${x - 4} ${-h * .5} ${x + 7} 5Z`, '#fff8e8', INK, 3.4); },
    gristle(c, l) { P(c, 'M-46 5V-40H-6V5Z', l[2], INK, 3.4); for (const [x, h] of [[-38, 86], [-20, 104]]) { P(c, `M${x - 6} -38L${x - 4} ${-h}H${x + 4}L${x + 6} -38Z`, l[1], INK, 3.4); P(c, `M${x - 4} ${-h + 10}H${x + 4}V${-h + 18}H${x - 4}Z`, '#fff8e8'); } P(c, 'M14 5L20 -92H26L32 5Z', l[2], INK, 3.4); line(c, [[0, -84], [62, -92]], INK, 7); line(c, [[54, -90], [54, -56]], INK, 2.6); P(c, 'M46 -56H62L58 -44H50Z', '#ffe45c', INK, 3); },
    ion(c, l) { for (const s of [-1, 1]) P(c, `M${s * 34 - 6} 5L${s * 30 - 5} -84H${s * 30 + 5}L${s * 34 + 6} 5Z`, '#ff3d5e', INK, 3.4); P(c, 'M-54 -96Q0 -82 54 -96L50 -80Q0 -70 -50 -80Z', '#ff3d5e', INK, 3.4); P(c, 'M-40 -64H40V-55H-40Z', l[2], INK, 3.4); O(c, 0, -73, 7, 7, '#ffe45c', 0, INK, 3); },
    calyx(c, l) { P(c, 'M-10 5Q-34 -40 -6 -66Q4 -76 2 -84L12 -80Q12 -62 2 -54Q-14 -36 8 5Z', l[1], INK, 3.4); for (const [x, y, s] of [[-20, -34, -1], [-12, -14, -1], [2, -44, 1]]) P(c, `M${x} ${y}l${s * 15} -7l${-s * 4} 12Z`, l[2], INK, 2.6); P(c, 'M-22 -86Q-16 -122 20 -112L6 -84Z', '#ff3d8b', INK, 3.4); P(c, 'M6 -82Q30 -108 46 -86Q38 -62 8 -76Z', '#ff3d8b', INK, 3.4); for (const [x, y, a, b] of [[-4, -108, 6, 10], [8, -105, 7, 9], [28, -96, -8, -7], [18, -92, -8, -6]]) P(c, `M${x - 3} ${y}L${x + a} ${y + b}L${x + 4} ${y + 1}Z`, '#fff8e8', INK, 1.8); },
    orin(c, l) { P(c, 'M-40 -50L-20 -70L20 -66L44 -50L16 -20L-6 -4L-24 -26Z', l[1], INK, 3.4); P(c, 'M-40 -50L-20 -70L20 -66L44 -50Z', l[0], INK, 3.4); P(c, 'M-10 -66L-4 -108L4 -108L8 -64Z', '#27e0e6', INK, 3.4); P(c, 'M12 -62L20 -90L27 -60Z', '#ff3d8b', INK, 3.4); },
    kestrel(c, l) { P(c, 'M-40 -30Q0 -14 44 -34Q36 -2 0 0Q-30 0 -40 -30Z', l[2], INK, 3.4); line(c, [[0, -24], [0, -112]], INK, 5); P(c, 'M4 -106Q42 -84 38 -44Q20 -52 4 -46Z', '#fff8e8', INK, 3.4); P(c, 'M-4 -98Q-32 -78 -32 -44Q-18 -52 -4 -48Z', '#ff3d5e', INK, 3.4); P(c, 'M0 -112L20 -119L0 -125Z', '#ffe45c', INK, 2.6); }
  };
  function scene(w, h, dpr, id, horizon) {
    const W = WORLD[id], l = W.land, e = canvas(w * dpr, h * dpr), c = e.getContext('2d'); c.scale(dpr, dpr); c.lineJoin = c.lineCap = 'round'; const u = Math.min(w, h * .7) / 100, hz = h * horizon;
    const g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, W.sky[0]); g.addColorStop(1, W.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sx = w * .76, sy = hz - 34 * u; c.fillStyle = 'rgba(255,255,255,.2)'; for (let y = 0; y < 13; y++) for (let x = 0; x < w / (5 * u) + 1; x++) O(c, (x + y % 2 / 2) * 5 * u, y * 4.4 * u, (1.5 - y * .11) * u, (1.5 - y * .11) * u, 'rgba(255,255,255,.2)'); // printed dots
    if (id === 'orin' || id === 'calyx') for (let i = 0; i < 40; i++) O(c, i * 97.3 % 100 / 100 * w, i * 53.7 % 62 / 100 * hz, (.35 + i % 3 * .25) * u, (.35 + i % 3 * .25) * u, '#fff');
    O(c, sx, sy, 25 * u, 25 * u, W.sun); c.fillStyle = W.sky[1]; for (let i = 0; i < 4; i++) c.fillRect(sx - 26 * u, sy + (4 + i * 5.4) * u, 52 * u, (1 + i * .7) * u); if (id === 'orin') { c.save(); c.translate(w * .22, h * .17); c.rotate(-.35); O(c, 0, 0, 12 * u, 12 * u, '#27e0e6', 0, INK, .9 * u); O(c, 0, 0, 21 * u, 4.6 * u, null, 0, INK, 2.8 * u); O(c, 0, 0, 21 * u, 4.6 * u, null, 0, '#ffd23d', 1.3 * u); c.restore(); }
    for (const [x, y, k] of [[.1, .2, 1], [.66, .1, .8], [.95, .33, .9], [.36, .42, .6]]) for (const [a, b, q] of [[0, 0, 1], [9, 3.2, .7], [-8, 6.4, .55]]) { c.fillStyle = 'rgba(255,255,255,.82)'; c.beginPath(); c.roundRect(w * x + (a - 15 * q) * k * u, hz * y + b * k * u, 30 * q * k * u, 2 * k * u, u); c.fill(); } // speed-line clouds
    const ridge = (y, a, n, ph, f, edge) => { const at = x => { const q = x / w * n + ph, i = Math.floor(q), r = j => (Math.sin(j * 127.1) * 43758.5 % 1 + 1) % 1; return y - (r(i) + (r(i + 1) - r(i)) * (q - i)) * a; }; c.beginPath(); c.moveTo(-4, h + 4); const step = w / n / 6; for (let x = -4; x <= w + step; x += step) c.lineTo(x, at(x)); c.lineTo(w + 4, h + 4); c.fillStyle = f; c.fill(); if (edge) { c.strokeStyle = INK; c.lineWidth = edge * u; c.stroke(); } return at; };
    const put = (x, at, k) => { c.save(); c.translate(w * x, at(w * x) + 1.5 * u); c.scale(k * u * .42, k * u * .42); PROP[id](c, l); c.restore(); };
    const a = ridge(hz + 4 * u, 22 * u, 5, 3 + id.length, l[0]); put(.34, a, .55); put(.64, a, .45); const b = ridge(hz + 14 * u, 13 * u, 4, 8 + id.length, l[1], .7); put(.09, b, 1.05); put(.91, b, .9); ridge(hz + 34 * u, 12 * u, 3, 21, l[2], .7);
    c.globalAlpha = .16; for (let i = 0; i < 9; i++) { const y = hz + (40 + i * 11) * u; c.fillStyle = '#fff'; c.beginPath(); c.roundRect((i * 37 % 100 / 100 - .1) * w, y, (24 + i * 19 % 30) * u, 1.6 * u, u); c.fill(); } c.globalAlpha = 1; return e;
  }

  function hand(c, x, y, s, down) {
    c.save(); c.translate(x, y); c.scale(s / 60, s / 60); c.rotate(-.25); c.lineJoin = 'round'; if (down) { O(c, 0, 0, 18, 18, null, 0, INK, 8); O(c, 0, 0, 18, 18, null, 0, '#fff', 4); }
    P(c, 'M-7 4Q-8 -6 0 -7Q8 -6 7 4V24L11 21Q18 18 22 24Q28 20 32 27Q39 26 39 35V48Q38 62 24 64H8Q-2 63 -8 52L-19 36Q-21 28 -13 29L-7 35Z', '#fff', INK, 4.5); c.restore();
  }
  return { INK, KIND, WORLD, P, O, RR, sprites, who, scene, hand, canvas };
})();

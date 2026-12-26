'use strict';
// All artwork is drawn here in code: creatures, characters, driftwood and the seaside.
const Art = (() => {
  const TAU = Math.PI * 2, paths = new Map();
  const path = d => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
  const P = (c, d, f, s, w) => { const p = path(d); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = w || 3; c.stroke(p); } };
  const O = (c, x, y, rx, ry, f, a) => { c.beginPath(); c.ellipse(x, y, rx, ry ?? rx, a || 0, 0, TAU); c.fillStyle = f; c.fill(); };
  const RR = (c, x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } };
  const line = (c, pts, s, w) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };

  // base, light, dark, creature, creature detail
  const KIND = [
    ['#ee4654', '#ff8f88', '#b01f37', '#fff1e6', '#f0868a'],
    ['#f7b11b', '#ffdb70', '#bf7603', '#fffbe9', '#e79a12'],
    ['#3da64c', '#8bd97f', '#1c6d33', '#effbdc', '#7cc476'],
    ['#8a55d7', '#bd97f5', '#552a9b', '#f4ebff', '#b08be6'],
    ['#2b9de0', '#86d4f9', '#10609b', '#edf9ff', '#7cc3ec'],
    ['#f3dfbd', '#fffaf0', '#b98f58', '#a4552b', '#d98a52']
  ];

  function face(c, x, y, g, mood, ink) { // the small faces on the tiles
    c.strokeStyle = c.fillStyle = ink; c.lineWidth = 4; c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.beginPath();
      if (mood === 1) { c.arc(x + s * g, y + 2, 5, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
      else { c.ellipse(x + s * g, y, mood === 2 ? 4.4 : 3.8, mood === 2 ? 6 : 5, 0, 0, TAU); c.fill(); }
    }
    c.beginPath();
    if (mood === 1) { c.arc(x, y + 6, 6, 0, Math.PI); c.fill(); }
    else if (mood === 2) { c.ellipse(x, y + 11, 3.5, 4.5, 0, 0, TAU); c.fill(); }
    else { c.lineWidth = 3; c.arc(x, y + 6, 4, .25, Math.PI - .25); c.stroke(); }
  }

  function creature(c, k, mood) {
    const [, , dk, hi, dt] = KIND[k]; c.lineJoin = c.lineCap = 'round';
    if (k === 0) { // scallop
      P(c, 'M50 84L38 76Q12 58 16 40Q18 30 27 31Q30 18 40 21Q50 11 60 21Q70 18 73 31Q82 30 84 40Q88 58 62 76Z', hi);
      P(c, 'M46 70L28 38M50 70V28M54 70L72 38', null, dt, 4); P(c, 'M38 76L34 86H66L62 76Z', hi); face(c, 50, 54, 12, mood, dk);
    } else if (k === 1) { // fish
      P(c, 'M66 50L90 30Q84 50 90 70Z', hi); P(c, 'M12 52Q24 24 48 25Q68 28 76 51Q66 76 46 77Q22 76 12 52Z', hi);
      P(c, 'M40 26Q50 12 62 32Z', hi); P(c, 'M60 40Q66 51 60 62M68 45Q72 51 68 57', null, dt, 4); face(c, 34, 48, 9, mood, dk);
    } else if (k === 2) { // kelp blade with ruffled edges
      P(c, 'M46 92Q48 84 43 79Q20 78 26 62Q12 53 25 42Q17 27 34 24Q37 9 54 7Q58 17 70 21Q84 28 75 42Q88 53 74 62Q79 78 57 79Q54 85 57 92Z', hi);
      P(c, 'M51 82V72M53 20Q50 28 51 36M40 34L51 42L63 33', null, dt, 4); face(c, 50, 56, 11, mood, dk);
    } else if (k === 3) { // urchin
      c.fillStyle = hi; c.beginPath();
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU - Math.PI / 2, r = i % 2 ? 27 : 42; c.lineTo(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); }
      c.closePath(); c.fill(); O(c, 50, 50, 24, 24, dt); O(c, 50, 51, 21, 20, hi); face(c, 50, 49, 9, mood, dk);
    } else if (k === 4) { // moon jelly
      P(c, 'M28 54Q22 68 30 76T28 90M43 56Q38 70 45 78T43 92M57 56Q52 70 59 78T57 92M72 54Q66 68 74 76T72 90', null, hi, 6);
      P(c, 'M14 56Q14 14 50 12Q86 14 86 56Q80 64 74 56Q68 64 62 56Q56 64 50 56Q44 64 38 56Q32 64 26 56Q20 64 14 56Z', hi);
      P(c, 'M26 40Q30 24 44 21', null, dt, 4); face(c, 50, 42, 12, mood, dk);
    } else { // snail
      P(c, 'M12 78Q8 62 18 52L14 38M20 52L24 37M18 52Q30 54 32 66H84Q94 72 88 80H18Q13 80 12 78Z', hi, hi, 5);
      O(c, 58, 47, 30, 29, hi); O(c, 58, 47, 24, 23, dt);
      P(c, 'M76 52Q70 66 56 62Q42 58 45 44Q49 32 62 35Q72 39 69 49Q65 56 58 51', null, hi, 6);
      face(c, 21, 62, 5, mood === 2 ? 0 : mood, '#fff3dc');
    }
  }

  function tile(c, k, mood) {
    const [b, l, d] = KIND[k];
    RR(c, 3, 4, 94, 94, 22, d);
    const g = c.createLinearGradient(0, 3, 0, 92); g.addColorStop(0, l); g.addColorStop(.42, b); g.addColorStop(1, b);
    RR(c, 3, 2, 94, 89, 22, g);
    c.save(); c.globalAlpha = .4; P(c, 'M12 26Q13 10 28 9H62Q30 14 16 38Z', '#fff'); c.restore();
    c.save(); c.globalAlpha = .28; c.translate(2, 4); c.translate(50, 47); c.scale(.8, .8); c.translate(-50, -50); shade(c, k, d); c.restore();
    c.save(); c.translate(50, 47); c.scale(.8, .8); c.translate(-50, -50); creature(c, k, mood); c.restore();
  }
  const shade = (c, k, d) => { O(c, 50, 56, 36, 34, d); };

  const canvas = (w, h) => { const e = document.createElement('canvas'); e.width = Math.max(1, Math.ceil(w)); e.height = Math.max(1, Math.ceil(h)); return e; };
  function sprites(px) { // [kind][normal, happy, worried, white, dim]
    return KIND.map((_, k) => [0, 1, 2, 3, 4].map(m => {
      const e = canvas(px, px), c = e.getContext('2d'); c.scale(px / 100, px / 100); tile(c, k, m < 3 ? m : 0);
      if (m > 2) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = m === 3 ? 'rgba(255,255,255,.88)' : 'rgba(6,40,48,.62)'; c.fillRect(0, 0, 100, 100); }
      return e;
    }));
  }

  function wood(c, w, h, C, hot) { // a driftwood plank, w by h pixels
    const u = C / 50; c.save();
    RR(c, 1, 2, w - 2, h - 3, 13 * u, '#6b4124');
    RR(c, 1, 1, w - 2, h - 7 * u, 13 * u, '#c08a52'); c.save(); c.clip();
    c.fillStyle = '#d9a86c'; c.fillRect(0, 0, w, 6 * u);
    c.strokeStyle = '#9b6636'; c.lineWidth = 2 * u; c.lineCap = 'round';
    for (let y = 14 * u, i = 0; y < h - 8 * u; y += 11 * u, i++) {
      c.beginPath(); c.moveTo(8 * u + (i * 37 % 40) * u, y); c.bezierCurveTo(w * .3, y - 5 * u, w * .55, y + 6 * u, w - (10 + i * 53 % 50) * u, y - 1 * u); c.stroke();
    }
    c.beginPath(); c.ellipse(w * .66, h * .46, 9 * u, 5.5 * u, 0, 0, TAU); c.stroke(); O(c, w * .66, h * .46, 4 * u, 2.5 * u, '#9b6636');
    if (hot) { c.globalAlpha = hot; c.fillStyle = '#fff6df'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    c.restore();
    for (const x of [12 * u, w - 12 * u]) { O(c, x, h * .5 - 2 * u, 3.6 * u, 3.6 * u, '#5b3a2a'); O(c, x - u, h * .5 - 3 * u, 1.3 * u, 1.3 * u, '#e8d2b0'); }
    c.restore();
  }

  // ---- Characters, in a box from -50 to 50 ----
  function eyes(c, x, y, g, r, mood, t, o = {}) {
    const ink = o.ink || '#17262e', blink = (t + (o.off || 0)) % 3.9 < .13;
    c.lineCap = c.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const X = x + s * g;
      if (mood === 2) { c.strokeStyle = ink; c.lineWidth = r * .42; c.beginPath(); c.moveTo(X + s * r * .7, y - r * .7); c.lineTo(X - s * r * .5, y); c.lineTo(X + s * r * .7, y + r * .7); c.stroke(); continue; }
      if (mood === 1 || blink) { c.strokeStyle = ink; c.lineWidth = r * .42; c.beginPath(); if (mood === 1) c.arc(X, y + r * .35, r * .8, Math.PI * 1.08, Math.PI * 1.92); else { c.moveTo(X - r * .7, y); c.lineTo(X + r * .7, y); } c.stroke(); continue; }
      O(c, X, y, r, r * 1.08, '#fffdf6'); O(c, X + (o.look || 0) * r * .3, y + r * .1, r * .55, r * .64, ink); O(c, X + (o.look || 0) * r * .3 - r * .2, y - r * .18, r * .2, r * .2, '#fff');
      if (o.lid) { c.save(); c.beginPath(); c.ellipse(X, y, r * 1.08, r * 1.16, 0, 0, TAU); c.clip(); c.fillStyle = o.lid; c.fillRect(X - r * 2, y - r * 2, r * 4, r * (1.3 + .5 * (o.low || 1))); c.restore(); }
      if (o.brow) { c.strokeStyle = o.brow; c.lineWidth = r * .5; c.beginPath(); c.moveTo(X + s * r * 1.1, y - r * 1.75); c.lineTo(X - s * r * .8, y - r * 1.15); c.stroke(); }
    }
  }
  const mouth = (c, x, y, w, mood, ink = '#17262e') => {
    c.strokeStyle = c.fillStyle = ink; c.lineWidth = w * .24; c.lineCap = 'round'; c.beginPath();
    if (mood === 1) { c.arc(x, y - w * .1, w * .75, 0, Math.PI); c.closePath(); c.fill(); }
    else if (mood === 2) { c.ellipse(x, y + w * .3, w * .4, w * .5, 0, 0, TAU); c.fill(); }
    else { c.arc(x, y - w * .5, w * .8, .5, Math.PI - .5); c.stroke(); }
  };

  const WHO = {
    nib(c, m, t) { // hermit crab in a sand bucket
      const up = m === 1 ? -16 : m === 2 ? 8 : Math.sin(t * 2.2) * 2;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, [[s * 18, 26], [s * (32 + i * 4), 24 + i * 6], [s * (34 + i * 3), 40 + i * 2]], '#d9742f', 5);
      P(c, 'M-34 4L-25 -40Q0 -50 25 -40L34 4Z', '#ee4654'); P(c, 'M12 -45Q20 -43 25 -40L34 4H16Z', '#b9283f');
      P(c, 'M-31 -10L-28 -25Q0 -33 28 -25L31 -10Q0 -18 -31 -10Z', '#fff1d8'); P(c, 'M-20 -36Q-22 -20 -25 -4', null, 'rgba(255,255,255,.45)', 5);
      RR(c, -38, 0, 76, 10, 5, '#c22c42'); RR(c, -38, -2, 76, 8, 4, '#ff7a78');
      O(c, 0, 22, 27, 19, '#f7974a'); O(c, 0, 27, 19, 11, '#ffc78a');
      line(c, [[-9, 12], [-11, -6]], '#f7974a', 7); line(c, [[9, 12], [11, -6]], '#f7974a', 7);
      eyes(c, 0, -9, 12, 9, m, t); mouth(c, 0, 25, 9, m, '#7a2f14');
      for (const s of [-1, 1]) {
        c.save(); c.translate(s * 37, 14 + up); c.scale(s * (s > 0 ? 1.15 : .9), s > 0 ? 1.15 : .9);
        line(c, [[-12, 10 - up * .6], [0, 4]], '#e07d34', 8); P(c, 'M-9 6Q-14 -14 2 -19Q-1 -9 5 -7Q9 -14 13 -15Q17 4 4 10Q-5 12 -9 6Z', '#ff8a4a'); P(c, 'M-4 -2Q-5 -10 -1 -13', null, '#ffc78a', 3); c.restore();
      }
    },
    moss(c, m, t) { // sleepy leaf slug
      for (const [x, y, r] of [[-38, 6, -1.1], [-34, -14, -.7], [-20, -30, -.35], [0, -36, 0], [20, -30, .35], [34, -14, .7], [38, 6, 1.1]]) {
        c.save(); c.translate(x, y); c.rotate(r + Math.sin(t * 1.4 + x) * .07); P(c, 'M0 16Q-16 2 0 -20Q16 2 0 16Z', x % 20 ? '#2f8f45' : '#48ad54'); P(c, 'M0 12V-12', null, '#a9e08c', 2.5); c.restore();
      }
      P(c, 'M-36 42Q-40 -20 0 -22Q40 -20 36 42Q0 50 -36 42Z', '#a8d66a'); P(c, 'M-26 44Q0 20 26 44Q0 49 -26 44Z', '#d8f0a0');
      for (const s of [-1, 1]) { line(c, [[s * 12, -18], [s * 17, -38]], '#7fb84d', 6); O(c, s * 17, -39, 5, 6, '#ff8f9c'); O(c, s * 23, 16, 6, 4, '#f7a58f'); }
      eyes(c, 0, 4, 14, 9, m, t, { lid: '#8cc056', low: 1.2 }); mouth(c, 0, 20, 8, m);
    },
    dot(c, m, t) { // puffer
      const p = m === 2 ? 1.12 : 1 + Math.sin(t * 2.4) * .015; c.save(); c.scale(p, p);
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; c.save(); c.rotate(a); P(c, 'M-5 -34L0 -46L5 -34Z', '#e39a13'); c.restore(); }
      for (const s of [-1, 1]) { c.save(); c.translate(s * 36, 6); c.scale(s, 1); c.rotate(Math.sin(t * 7) * .25); P(c, 'M0 -8Q16 -14 14 0Q16 12 0 8Z', '#ff9d57'); c.restore(); }
      O(c, 0, 0, 37, 36, '#ffcc3d'); P(c, 'M-34 12Q0 2 34 12Q24 36 0 36Q-24 36 -34 12Z', '#fff4d4');
      for (const [x, y, r] of [[-20, -22, 5], [-4, -28, 4], [16, -24, 6], [27, -10, 3.5], [-29, -8, 3.5]]) O(c, x, y, r, r, '#d98a17');
      eyes(c, 0, -4, 16, 11, m, t, { off: 1 }); if (m) mouth(c, 0, 15, 9, m); else { O(c, 0, 14, 6, 5, '#ee7a52'); O(c, 0, 14, 3, 2.4, '#7a2418'); } c.restore();
    },
    crumb(c, m, t) { // gull in a paper hat
      P(c, 'M-40 50Q-40 14 0 14Q40 14 40 50Z', '#dfe6e8'); P(c, 'M10 50Q12 24 40 34L42 50Z', '#8fa3ad'); O(c, 0, -2, 32, 30, '#fbfbf6'); P(c, 'M14 24Q34 14 31 -8Q24 18 6 27Z', '#d3dcde');
      c.save(); c.rotate(Math.sin(t * 1.7) * .04); P(c, 'M-34 -24L-6 -26L0 -48L8 -26L34 -24L22 -10H-22Z', '#fff6dd'); P(c, 'M0 -48L8 -26L34 -24L22 -10H2Z', '#e8d7ae'); P(c, 'M-34 -24L-6 -26L0 -48L8 -26L34 -24', null, '#c9b27c', 2); c.restore();
      eyes(c, 0, -1, 15, 8, m, t, { brow: '#5b6d77', off: 2, look: -.4 });
      P(c, m ? 'M-13 9Q0 2 13 9L0 20Z' : 'M-14 9Q0 0 14 9Q6 18 0 26Q-6 18 -14 9Z', '#ff9a2e'); if (m) P(c, 'M-10 14L0 34L10 14L0 20Z', '#d8651a'); else P(c, 'M-12 11Q0 14 12 11', null, '#c95d14', 2.5);
    },
    velvet(c, m, t) { // octopus in a scarf
      for (const [x, s] of [[-30, -1], [-12, -1], [12, 1], [30, 1]]) { c.save(); c.translate(x, 26); c.rotate(Math.sin(t * 1.8 + x) * .08); P(c, s < 0 ? 'M8 -8Q6 18 -8 20Q-18 18 -13 10' : 'M-8 -8Q-6 18 8 20Q18 18 13 10', null, '#8b3b86', 12); c.restore(); }
      P(c, 'M-33 -8Q-34 -46 0 -47Q34 -46 33 -8Q32 24 0 26Q-32 24 -33 -8Z', '#b0529f'); P(c, 'M14 -44Q34 -38 33 -8Q32 20 8 26Q26 0 14 -44Z', '#8b3b86');
      O(c, -14, -34, 5, 4, '#d98bc8'); O(c, -3, -39, 3, 2.4, '#d98bc8');
      P(c, 'M-34 12Q0 26 34 12L33 26Q0 40 -33 26Z', '#ffcf4a'); for (const x of [-22, -4, 14]) P(c, `M${x} 17L${x + 8} 18L${x + 8} 33L${x} 32Z`, '#fff3dc'); P(c, 'M20 24L36 26L33 46L22 44Z', '#f2b72e');
      eyes(c, 0, -10, 13, 10, m, t, { lid: '#9a4390', low: .5, look: .4 }); mouth(c, 0, 7, 8, m);
    },
    lantern(c, m, t) { // old anglerfish with reading glasses
      P(c, 'M6 -30Q4 -52 26 -46', null, '#35546b', 5); O(c, 30, -40, 13, 13, 'rgba(255,226,120,.35)'); O(c, 30, -40, 7.5, 7.5, m === 2 ? '#c7a85a' : '#ffe98a');
      P(c, 'M36 0L50 -16Q46 4 50 22Z', '#35546b'); P(c, 'M-44 6Q-42 -34 0 -34Q40 -32 42 4Q40 42 0 43Q-40 42 -44 6Z', '#4f7a90'); P(c, 'M-40 16Q0 0 40 14Q34 43 0 43Q-34 42 -40 16Z', '#35546b');
      P(c, m === 1 ? 'M-34 10Q0 22 34 10Q28 40 0 40Q-28 40 -34 10Z' : 'M-34 14Q0 24 34 14Q26 34 0 34Q-26 34 -34 14Z', '#1d2f3f');
      for (const [x, h] of [[-25, 9], [-14, 7], [0, 10], [13, 7], [24, 9]]) P(c, `M${x - 4} ${17 - Math.abs(x) * .12}L${x} ${17 + h}L${x + 4} ${17 - Math.abs(x) * .12}Z`, '#fff3dc');
      eyes(c, 0, -8, 14, 7.5, m, t, { off: 3 }); c.strokeStyle = '#ffcf4a'; c.lineWidth = 3; for (const x of [-14, 14]) { c.beginPath(); c.arc(x, -8, 12, 0, TAU); c.stroke(); } line(c, [[-3, -9], [3, -9]], '#ffcf4a', 3); line(c, [[-22, -26], [-9, -23]], '#c9dbe0', 4); line(c, [[22, -26], [9, -23]], '#c9dbe0', 4);
    },
    brine(c, m, t) { // queen of the moon jellies
      for (let i = -3; i < 4; i++) { const w = Math.sin(t * 2 + i) * 4; c.beginPath(); c.moveTo(i * 10, 12); c.bezierCurveTo(i * 11 + w, 26, i * 10 - w, 34, i * 12 + w, 50); c.strokeStyle = i % 2 ? '#ff9fb4' : '#ffd3da'; c.lineWidth = i % 2 ? 4 : 7; c.lineCap = 'round'; c.stroke(); }
      P(c, 'M-20 -30L-27 -47L-12 -38L-7 -50L0 -39L7 -50L12 -38L27 -47L20 -30Z', '#ffc53a'); P(c, 'M0 -39L7 -50L12 -38L27 -47L20 -30H4Z', '#dc9512');
      P(c, 'M-44 14Q-46 -34 0 -35Q46 -34 44 14Q36 24 29 14Q22 24 15 14Q8 24 0 14Q-8 24 -15 14Q-22 24 -29 14Q-36 24 -44 14Z', '#ff7f9b'); P(c, 'M18 -31Q46 -22 44 14Q36 24 29 14Q32 -10 18 -31Z', '#db4f78'); P(c, 'M-32 -4Q-30 -22 -14 -27', null, '#ffc3cf', 5);
      eyes(c, 0, -5, 15, 9.5, m, t, { lid: '#e0628a', low: .8, off: 1.5 }); if (!m) for (const s of [-1, 1]) line(c, [[s * 24, -9], [s * 31, -14]], '#7d1f45', 3); mouth(c, 0, 9, 7, m, '#7d1f45');
    }
  };
  function who(c, id, x, y, size, mood, t) { c.save(); c.translate(x, y); c.scale(size / 100, size / 100); WHO[id](c, mood, t); c.restore(); }

  // ---- The beach. sky = [top, bottom, sun, cloud, far sea, near sea, sand] ----
  function scene(w, h, dpr, sky, horizon) {
    const e = canvas(w * dpr, h * dpr), c = e.getContext('2d'); c.scale(dpr, dpr);
    const hz = h * horizon, u = Math.min(w, h) / 100; let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, hz + 2);
    const sx = w * .72, sy = hz - 20 * u; c.globalAlpha = .22; O(c, sx, sy, 33 * u, 33 * u, sky[2]); c.globalAlpha = .35; O(c, sx, sy, 25 * u, 25 * u, sky[2]); c.globalAlpha = 1; O(c, sx, sy, 17 * u, 17 * u, sky[2]);
    c.fillStyle = sky[3];
    for (const [x, y, s] of [[.1, .3, 1], [.86, .2, .8], [.44, .52, .6], [-.02, .7, .7]]) { const X = w * x, Y = hz * y, k = s * 13 * u; c.beginPath(); c.roundRect(X - k * 1.8, Y, k * 3.6, k * .62, k); c.roundRect(X - k, Y - k * .42, k * 1.9, k * .8, k); c.fill(); }
    // sea stacks
    c.fillStyle = sky[7] || '#d98a6e'; c.beginPath(); c.moveTo(w * .02, hz + 1); c.bezierCurveTo(w * .04, hz - 24 * u, w * .07, hz - 32 * u, w * .12, hz - 31 * u); c.bezierCurveTo(w * .19, hz - 31 * u, w * .18, hz - 12 * u, w * .25, hz + 1); c.fill();
    c.beginPath(); c.moveTo(w * .27, hz + 1); c.bezierCurveTo(w * .29, hz - 13 * u, w * .33, hz - 14 * u, w * .36, hz + 1); c.fill();
    g = c.createLinearGradient(0, hz, 0, h); g.addColorStop(0, sky[4]); g.addColorStop(.75, sky[5]); c.fillStyle = g; c.fillRect(0, hz, w, h - hz);
    c.fillStyle = sky[2]; c.globalAlpha = .7; for (let i = 0; i < 9; i++) { const y = hz + (2 + i * i * .8) * u, k = (15 - i) * u * (.6 + (i * 7 % 5) / 8); c.beginPath(); c.roundRect(sx - k + (i % 2 ? 3 : -3) * u, y, k * 2, (.7 + i * .12) * u, u); c.fill(); } c.globalAlpha = 1;
    const wave = (y, a, l, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); for (let x = 0; x <= w + l; x += l) c.quadraticCurveTo(x + l / 2, y - a, x + l, y); c.lineTo(w, h); c.fill(); };
    wave(hz + (h - hz) * .34, 4 * u, 34 * u, 'rgba(255,255,255,.16)'); wave(hz + (h - hz) * .36, 4 * u, 34 * u, sky[5]);
    const s0 = h - Math.max(26, h * .07); wave(s0 - 8, 7 * u, 60 * u, 'rgba(255,255,255,.85)'); wave(s0, 7 * u, 60 * u, sky[6]);
    return e;
  }
  const SKY = ['#ff9d6c', '#ffe2ad', '#fff6d6', '#ffc99a', '#35b3ab', '#0f7c84', '#f7d9a2', '#dd8468'];

  function hand(c, x, y, s, down) {
    c.save(); c.translate(x, y); c.scale(s / 60, s / 60); c.rotate(-.25); c.lineJoin = 'round';
    if (down) { c.globalAlpha *= .9; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.stroke(); }
    P(c, 'M-7 4Q-8 -6 0 -7Q8 -6 7 4V24L11 21Q18 18 22 24Q28 20 32 27Q39 26 39 35V48Q38 62 24 64H8Q-2 63 -8 52L-19 36Q-21 28 -13 29L-7 35Z', '#fff8ea', '#123c44', 4); c.restore();
  }
  return { KIND, P, O, RR, sprites, wood, who, scene, SKY, hand, tile, canvas };
})();

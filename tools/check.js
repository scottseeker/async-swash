'use strict';
// node tools/check.js : plays every Chain School lesson through the real engine, then long random games looking for a broken board.
const path = require('path'), dir = path.join(__dirname, '../swash/js/'), E = require(dir + 'engine.js'), SCHOOL = require(dir + 'school.js');
let bad = 0;
const run = S => { let n = 0; do { E.step(S); S.ev.length = 0; } while ((!E.settled(S) || n++ < 20) && S.tick < 9000); };
const all = SCHOOL.flatMap(g => g.list);
all.forEach((p, i) => { const S = E.create({ map: p.m, still: true, kinds: 6, moves: p.s.length }); run(S); for (const [x, y] of p.s) { E.swap(S, x, y, 1); run(S); } if (!E.empty(S) || S.best < p.link) { bad++; console.error(`Lesson ${i + 1} does not clear`); } });
console.log(`${all.length - bad} of ${all.length} lessons clear`);
// A tile dragged fast through a spot where it makes a line has to stop there: down a column, along a row, and from either side
for (const [name, m, x, y, tx, stop] of [['column', ['105544', '231232', '231232'], 0, 3, 5, 2], ['column, from the right', ['445501', '232132', '232132'], 5, 3, 0, 3], ['row', ['105114', '232323'], 0, 2, 5, 2]]) {
  const S = E.create({ map: m, still: true, kinds: 6 }), id = S.g[y][x].id; let at = x, far = x, hit = false;
  for (let t = 0; t < 40; t++) { S.holds = hit ? [] : [{ id, tx }]; E.step(S); const f = E.find(S, id); at = f.x; far = tx > x ? Math.max(far, at) : Math.min(far, at); if (f.c.s === 'm') hit = true; }
  if (!hit || far !== stop) { bad++; console.error(`A dragged tile went past its line (${name})`); }
}
for (let g = 0; g < 12; g++) {
  const S = E.create({ seed: 100 + g, rt: 200 });
  for (let t = 0; t < 12000 && !S.over; t++) {
    if (t % 20 === 0) { const m = E.think(S, { wit: 1, deep: 2, hold: 6 }); if (m) E.swap(S, m.x, m.y, 1); }
    if (t % 500 === 499) E.send(S, 3 + g % 4, 1 + g % 3);
    E.step(S); S.ev.length = 0;
    const ids = new Set(), wood = {};
    for (let y = 0; y < E.TOP; y++) for (let x = 0; x < E.W; x++) { const c = S.g[y][x]; if (!c) continue; if (c.k < 0) { const b = S.slabs[c.b]; wood[c.b] = (wood[c.b] || 0) + 1; if (!b || x < b.x || x >= b.x + b.w || y < b.y || y >= b.y + b.h) throw Error(`game ${g}: block out of place at tick ${t}`); } else { if (ids.has(c.id) || !(c.k < S.kinds)) throw Error(`game ${g}: bad tile at tick ${t}`); ids.add(c.id); } }
    for (const id in S.slabs) if (wood[id] !== S.slabs[id].w * S.slabs[id].h) throw Error(`game ${g}: block ${id} lost a cell at tick ${t}`);
  }
}
console.log('12 long games kept a sound board'); process.exit(bad ? 1 : 0);

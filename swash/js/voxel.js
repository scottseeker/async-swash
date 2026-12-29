'use strict';
// A small WebGL2 renderer for voxel models: flat cel shading, soft corner shadow, a rim light and an ink outline.
// Blocks are drawn with their front faces exactly on the board's flat grid; only the depth behind it is in perspective, so a finger lands where it always did.
const Vox = (() => {
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec3 o; layout(location=3) in vec4 c;
  layout(location=4) in vec4 a; layout(location=5) in vec4 b; layout(location=6) in vec4 e; layout(location=7) in vec4 tint;
  uniform mat4 P, M; uniform vec2 px; uniform float line, bias; out vec3 N; out vec4 C; out float A; out vec2 E;
  vec3 turn(vec3 v) { float s = sin(e.w), k = cos(e.w); v.xy = vec2(v.x*k - v.y*s, v.x*s + v.y*k); s = sin(b.w); k = cos(b.w); v.yz = vec2(v.y*k - v.z*s, v.y*s + v.z*k); s = sin(b.z); k = cos(b.z); v.xz = vec2(v.x*k + v.z*s, v.z*k - v.x*s); return v; }
  void main() {
    vec4 w = M * vec4(turn(p * vec3(b.xy, b.x) * a.w) + a.xyz, 1.); gl_Position = P * w; N = mat3(M) * turn(n.xyz); A = n.w; C = vec4(mix(c.rgb, tint.rgb, tint.a), c.a); E = e.xy;
    if (line > 0.) { vec4 q = P * vec4(mat3(M) * turn(o), 0.); vec2 d = (q.xy - gl_Position.xy / gl_Position.w * q.w) * px; d = d / (length(d) + 1e-4); gl_Position.xy += d / px * 2. * line * gl_Position.w; gl_Position.z += bias * gl_Position.w; C.rgb = e.z > 1.5 ? vec3(1.) : e.z > .5 ? vec3(.93, 0., .2) : vec3(.114, .07, .22); }
  }`, FS = `#version 300 es
  precision highp float; in vec3 N; in vec4 C; in float A; in vec2 E; uniform float line; uniform vec4 rim; uniform vec3 sun; out vec4 f;
  void main() {
    vec3 k = C.rgb; if (line <= 0. && C.a < .5) {
      vec3 n = normalize(N); float d = dot(n, sun), t = d > .5 ? 1. : d > -.05 ? .5 : 0.; k = mix(C.rgb * vec3(.66, .52, .84), C.rgb, t); if (n.y > .6) k = mix(k, vec3(1.), .2); k = mix(k * vec3(.64, .5, .78), k, A);
      k = mix(k, rim.rgb, step(.5, dot(n, normalize(vec3(.86, .3, -.42)))) * rim.a);
    }
    k = mix(k, vec3(.114, .07, .22), E.y); f = vec4(mix(k, vec3(1.), E.x), 1.);
  }`;
  // The figures have a program of their own: every corner hangs on up to four bones (see rig.js), and the front of a head carries the face, one texel to a voxel.
  const VF = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec3 o; layout(location=3) in vec4 c; layout(location=4) in uvec4 b; layout(location=5) in vec4 w;
  uniform mat4 P, M; uniform vec4 B[${Rig.N * 3}]; uniform vec2 px; uniform float line, bias; out vec3 N; out vec4 C; out float A, Z; centroid out vec3 Q;
  void main() {
    ivec4 i = ivec4(b) * 3; vec4 x = B[i.x] * w.x + B[i.y] * w.y, y = B[i.x + 1] * w.x + B[i.y + 1] * w.y, z = B[i.x + 2] * w.x + B[i.y + 2] * w.y; if (w.z > 0.) { x += B[i.z] * w.z + B[i.w] * w.w; y += B[i.z + 1] * w.z + B[i.w + 1] * w.w; z += B[i.z + 2] * w.z + B[i.w + 2] * w.w; }
    vec4 v = vec4(p, 1.); gl_Position = P * M * vec4(dot(x, v), dot(y, v), dot(z, v), 1.); vec3 k = vec3(dot(x.xyz, n.xyz), dot(y.xyz, n.xyz), dot(z.xyz, n.xyz)); Z = (mat3(M) * k).z; A = n.w; if (b.x == 2u && n.y < -.5) { k.z += 1.5; A = 1.; } N = mat3(M) * (b.x > 2u && b.x < 15u ? normalize(k + 1e-4) + vec3(0., .1, .35) : mix(n.xyz, k, .4)); C = c; Q = p; // lit for the most part as if standing straight: a face that looks down is still a face, and a chin that comes up has no beard. Arms turn too far for that
    if (line > 0.) { vec4 q = P * vec4(mat3(M) * vec3(dot(x.xyz, o), dot(y.xyz, o), dot(z.xyz, o)), 0.); vec2 d = (q.xy - gl_Position.xy / gl_Position.w * q.w) * px; d = d / (length(d) + 1e-4); gl_Position.xy += d / px * 2. * line * gl_Position.w; gl_Position.z += bias * gl_Position.w; }
  }`, FF = `#version 300 es
  precision highp float; in vec3 N; in vec4 C; in float A, Z; centroid in vec3 Q; uniform float line, dark; uniform vec4 rim; uniform vec3 sun; uniform sampler2D face; out vec4 f;
  void main() {
    vec3 k = vec3(.114, .07, .22); if (line <= 0.) {
      k = C.rgb; int on = int(C.a * 255. + .5); float glow = float(on == 255 || (on & 8) > 0); if (on > 0 && on < 255) { ivec2 q = ivec2(floor(Q.xy - vec2(-16., 40.))); vec4 e = (on & 64) > 0 ? texelFetch(face, q, 0) : vec4(0.), t = (on & 128) > 0 ? texelFetch(face, q + ivec2(32, 0), 0) : vec4(0.); if (t.a > 0.) e = t; if (e.a > 0.) { k = e.rgb; glow = step(.9, e.a); } }
      if (glow < .5) {
        vec3 n = normalize(N), c = k; float d = dot(n, sun), t = smoothstep(.44, .52, d) * .5 + smoothstep(-.09, -.01, d) * .5; k = mix(c * vec3(.66, .52, .84), c, t); if (n.y > .6) k = mix(k, vec3(1.), .2); k = mix(k * vec3(.64, .5, .78), k, A);
        k = mix(k, rim.rgb, step(.5, dot(n, normalize(vec3(.86, .3, -.42)))) * smoothstep(.12, .0, Z) * rim.a);
      }
      k = mix(k, vec3(.114, .07, .22), dark);
    }
    f = vec4(k, 1.);
  }`;
  // ---- Matrices, column by column ----
  const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; return r; };
  const mv = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], rx = a => { const s = Math.sin(a), c = Math.cos(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }, ry = a => { const s = Math.sin(a), c = Math.cos(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const ID = mv(0, 0, 0), chain = (...m) => m.reduce(mul);

  // ---- Voxels to triangles: only faces you can see, flat runs merged ----
  const FACE = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]], hex = new Map();
  const rgb = s => { let v = hex.get(s); if (!v) { const q = s.replace('!', ''), n = parseInt(q.length === 4 ? q[1] + q[1] + q[2] + q[2] + q[3] + q[3] : q.slice(1), 16); hex.set(s, v = [n >> 16, n >> 8 & 255, n & 255, s.endsWith('!') ? 255 : 0]); } return v; };
  const full = new Uint8Array(1 << 21), STEP = [1, 128, 16384]; // which cells are filled while a model is being built: far quicker to ask than the map
  function mesh(grid, scale = 1, shift = [0, 0, 0], skin) { // skin: see Rig.skin. It says which bones hold a corner, and which cells may be merged because they move as one
    const m = grid.m, out = [], idx = [], sk = [], face = grid.face, paint = (x, y, z) => face && x > -17 && x < 16 && y > 39 && y < 72 ? (face[x + 16 + (y - 40) * 32] === z ? 64 : 0) + (grid.front(x, y) === z ? 128 : 0) : 0, KEY = (x, y, z) => x + 64 | y + 32 << 7 | z + 64 << 14, soft = new Map(); for (const k of m.keys()) full[k] = 1;
    const bend = p => { const id = KEY(p[0], p[1], p[2]); let v = soft.get(id); if (v) return v; v = [0, 0, 0]; for (let a = -1; a < 1; a++) for (let b = -1; b < 1; b++) for (let c = -1; c < 1; c++) if (full[id + a + b * 128 + c * 16384]) { v[0] -= a + .5; v[1] -= b + .5; v[2] -= c + .5; } const l = Math.hypot(...v) || 1; v = v.map(q => q / l); soft.set(id, v); return v; }; // which way the outline swells at a corner
    for (const [d, s] of FACE) {
      const u = (d + 1) % 3, v = (d + 2) % 3, planes = new Map(), U = STEP[u], V = STEP[v], out1 = s * STEP[d], ring = [[-U, -V], [U, -V], [U, V], [-U, V]];
      for (const [k, c] of m) { const q = k + out1; if (full[q]) continue; const p = [(k & 127) - 64, (k >> 7 & 127) - 32, (k >> 14) - 64], ao = ring.map(([a, b]) => { const A = full[q + a], B = full[q + b]; return A && B ? 0 : 3 - A - B - full[q + a + b]; }); let pl = planes.get(p[d]); if (!pl) planes.set(p[d], pl = new Map()); pl.set(p[u] + 64 + (p[v] + 64) * 128, { c, ao, z: skin ? skin.zone(p[0], p[1], p[2]) : 0, on: d === 2 && s > 0 ? paint(p[0], p[1], p[2]) : 0, flat: ao[0] === ao[1] && ao[1] === ao[2] && ao[2] === ao[3], u: p[u], v: p[v] }); }
      for (const [w, pl] of planes) for (const key of [...pl.keys()].sort((a, b) => a - b)) {
        const f = pl.get(key); if (!f) continue; let W = 1, H = 1; const same = (a, b) => { const g = pl.get(a + 64 + (b + 64) * 128); return g && g.flat && g.c === f.c && g.ao[0] === f.ao[0] && g.z === f.z && g.on === f.on; };
        if (f.flat) { while (same(f.u + W, f.v)) W++; grow: for (;;) { for (let i = 0; i < W; i++) if (!same(f.u + i, f.v + H)) break grow; H++; } for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) pl.delete(f.u + i + 64 + (f.v + j + 64) * 128); } else pl.delete(key);
        const base = out.length / 11, rgba = rgb(f.c), col = f.on ? [rgba[0], rgba[1], rgba[2], f.on + (rgba[3] ? 8 : 0)] : rgba, n = [0, 0, 0], cell = [0, 0, 0]; n[d] = s; cell[d] = w; cell[u] = f.u; cell[v] = f.v; [[0, 0], [W, 0], [W, H], [0, H]].forEach(([a, b], i) => { const p = [0, 0, 0]; p[d] = w + (s > 0 ? 1 : 0); p[u] = f.u + a; p[v] = f.v + b; out.push((p[0] + shift[0]) * scale, (p[1] + shift[1]) * scale, (p[2] + shift[2]) * scale, ...n, [.35, .6, .82, 1][f.ao[i]], ...bend(p), col); if (skin) skin.hold(p[0], p[1], p[2], cell, sk); });
        const [A, B, C, D] = f.ao[0] + f.ao[2] >= f.ao[1] + f.ao[3] ? [0, 1, 2, 3] : [1, 2, 3, 0]; idx.push(...(s > 0 ? [A, B, C, A, C, D] : [A, C, B, A, D, C]).map(i => base + i));
      }
    }
    for (const k of m.keys()) full[k] = 0; const nV = out.length / 11, buf = new ArrayBuffer(nV * 44), F = new Float32Array(buf), U = new Uint8Array(buf); for (let i = 0; i < nV; i++) { for (let j = 0; j < 10; j++) F[i * 11 + j] = out[i * 11 + j]; U.set(out[i * 11 + 10], i * 44 + 40); } return { buf, idx: new Uint32Array(idx), sk: new Uint8Array(sk) };
  }

  let gl, cv, loc = {}, fig = {}, skinned, plain, paper, painted, ibuf, dpr = 1, vw = 0, vh = 0, ready = false, blocks = [], cube, figs = {}, colours;
  function upload(m, inst) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.buf, gl.STATIC_DRAW); for (const [i, n, t, o] of [[0, 3, gl.FLOAT, 0], [1, 4, gl.FLOAT, 12], [2, 3, gl.FLOAT, 28], [3, 4, gl.UNSIGNED_BYTE, 40]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, t !== gl.FLOAT, 44, o); } if (m.sk) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.sk, gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 8, 0); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 8, 4); } if (inst) for (let i = 4; i < 8; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: m.idx.length }; }
  function setup() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o)); return o; };
    const program = (vs, fs, at, names) => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(pr)); for (const u of names) at[u] = gl.getUniformLocation(pr, u); return pr; };
    skinned = program(VF, FF, fig, ['P', 'M', 'B', 'px', 'line', 'bias', 'rim', 'sun', 'dark', 'face']); plain = program(VS, FS, loc, ['P', 'M', 'px', 'line', 'bias', 'rim', 'sun']); paper = gl.createTexture(); painted = ''; gl.bindTexture(gl.TEXTURE_2D, paper); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 64, 32); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
    const L = [-.3, .62, .72], l = Math.hypot(...L); for (const [pr, at] of [[skinned, fig], [plain, loc]]) { gl.useProgram(pr); gl.uniform3f(at.sun, ...L.map(v => v / l)); } gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); ibuf = gl.createBuffer(); figs = {}; blocks = colours.map((c, k) => upload(mesh(Models.block(k, c), 1 / 14.6, [0, 0, 0]), true)); const g = new Models.Grid(); g.set(0, 0, 0, '#ffffff'); cube = upload(mesh(g, 1, [-.5, -.5, -.5]), true); ready = true;
  }
  function init(canvas, kinds) {
    cv = canvas; colours = kinds; try { gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return false; setup(); } catch (e) { console.warn('3D is not available:', e.message); return false; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; }); cv.addEventListener('webglcontextrestored', () => { try { setup(); } catch {} }); return true;
  }
  const size = (w, h, d) => { vw = w; vh = h; dpr = d; const W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } };
  const clear = () => { gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };

  // ---- Blocks. X, Y count cells from the board's bottom left; Z is depth in cells, 0 at the front ----
  const LEAN = .026, LIFT = .07;
  const at = (B, X, Y, Z) => { const w = 1 - LEAN * Z; return [B.cx + (B.bx + X * B.C - B.cx) / w, B.cy + (B.by - Y * B.C - B.cy + LIFT * B.C * Z) / w]; };
  const lens = B => { const a = 2 / vw, b = 2 / vh, k = 2 * B.cx / vw - 1, C = B.C; return [a * C, 0, 0, 0, 0, b * C, 0, 0, -LEAN * k, -LEAN - b * (LIFT * C - B.cy * LEAN), -.05, -LEAN, a * (B.bx - B.cx) + k, 1 - b * B.by, 0, 1]; }; // by is the board's bottom edge
  function instanced(m, list, line) {
    if (!list.length) return; const F = new Float32Array(list.length * 16); list.forEach((q, i) => F.set(q, i * 16)); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STREAM_DRAW); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, i * 16);
    gl.uniform1f(loc.line, 0); gl.cullFace(gl.BACK); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, list.length); if (line) { gl.uniform1f(loc.line, line); gl.cullFace(gl.FRONT); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, list.length); }
  }
  function pile(B, list, bits = [], clip) { // list: {k,x,y,z,s,sx,sy,ry,rx,rz,flash,dim,edge}; x,y is the middle of the cell
    gl.viewport(0, 0, cv.width, cv.height); if (clip) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round(clip[0] * dpr), Math.round((vh - clip[1] - clip[3]) * dpr), Math.round(clip[2] * dpr), Math.round(clip[3] * dpr)); } else gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(loc.P, false, lens(B)); gl.uniformMatrix4fv(loc.M, false, ID); gl.uniform2f(loc.px, cv.width, cv.height); gl.uniform1f(loc.bias, .0004); gl.uniform4f(loc.rim, 1, 1, 1, 0); const by = blocks.map(() => []);
    for (const q of list) by[q.k].push([q.x, q.y, (q.z || 0) - 5 / 14.6, q.s ?? 1, q.sx ?? 1, q.sy ?? 1, q.ry || 0, q.rx || 0, q.flash || 0, q.dim || 0, q.edge || 0, q.rz || 0, 0, 0, 0, 0]); by.forEach((l, k) => instanced(blocks[k], l, 1.1 * dpr)); gl.disable(gl.SCISSOR_TEST);
    if (bits.length) instanced(cube, bits.map(q => [q.x, q.y, q.z, q.s, 1, 1, q.a, q.a * .7, 0, 0, 0, 0, q.c[0] / 255, q.c[1] / 255, q.c[2] / 255, 1]), .8 * dpr);
  }

  // ---- Figures: one mesh each, held by the bones of rig.js ----
  const PIECES = ['body', 'legs', 'head', 'armR', 'armL', 'hands', 'tail', 'x1', 'x2', 'prop'];
  function make(id) { // one piece of somebody at a time, as they take a moment; true as long as there was something to do
    const f = figs[id] ||= { m: Models.make(id), todo: null, got: [] }; if (f.vao) return false; f.todo ||= PIECES.filter(n => n === 'legs' ? f.m.body().legs : n === 'hands' || f.m[n]);
    const n = f.todo.shift(), add = (g, part) => { if (g.m.size) f.got.push(mesh(g, (g.scale ?? f.m.scale) / f.m.scale, [0, -g.up, 0], Rig.skin(f.m, part))); }; if (n === 'hands') { for (const k of [0, 1, 2, 3]) { add(f.m.handR(k), 'hR' + k); add(f.m.handL(k), 'hL' + k); } } else add(n === 'legs' ? f.m.body().legs : f.m[n](), n);
    if (!f.todo.length) { const all = f.got, join = (T, k, w) => { const o = new T(all.reduce((a, m) => a + m[k].length, 0)); let at = 0, v = 0; for (const m of all) { if (w) for (let i = 0; i < m[k].length; i++) o[at + i] = m[k][i] + v; else o.set(m[k], at); at += m[k].length; v += m.sk.length / 8; } return o; }; for (const m of all) m.raw = new Uint8Array(m.buf); Object.assign(f, upload({ buf: join(Uint8Array, 'raw'), sk: join(Uint8Array, 'sk'), idx: join(Uint32Array, 'idx', true) })); f.got = []; }
    return true;
  }
  // me: who is there, see life.js: their bones and their face. box: where on screen, in CSS pixels. from/to: which heights of the figure fill it (0 feet, 48 crown), at: what is in the middle from left to right
  function figure(me, box, o = {}) {
    const { from = -2, to = 56, pitch = -.07, rimc = '#ffffff', line = 1.6 } = o, id = me.id; while (make(id)); const f = figs[id];
    const d = dpr, X = Math.round(box.x * d), Yy = Math.round((vh - box.y - box.h) * d), W = Math.round(box.w * d), H = Math.round(box.h * d); if (W < 2 || H < 2) return; gl.viewport(X, Yy, W, H); gl.enable(gl.SCISSOR_TEST); const cl = o.clip || box; gl.scissor(Math.round(cl.x * d), Math.round((vh - cl.y - cl.h) * d), Math.round(cl.w * d), Math.round(cl.h * d)); gl.clear(gl.DEPTH_BUFFER_BIT);
    const mid = (from + to) / 2, half = Math.max((to - from) / 2, (o.wide ?? 23) * H / W), dist = Math.max(75, half / Math.tan(.36)), n = dist - 40, F = dist + 60, g = dist / half, P = mul([g * H / W, 0, 0, 0, 0, g, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0], chain(mv(0, 0, -dist), rx(pitch), mv(-(o.at || 0), -mid, 0))), s = f.m.scale, M = ry((o.spin || 0) + (me.spun || 0)); for (let i = 0; i < 12; i++) M[i] *= s;
    gl.useProgram(skinned); gl.uniformMatrix4fv(fig.P, false, P); gl.uniformMatrix4fv(fig.M, false, M); gl.uniform4fv(fig.B, me.bones); gl.uniform2f(fig.px, W, H); gl.uniform1f(fig.bias, .03); const R = rgb(rimc); gl.uniform4f(fig.rim, R[0] / 255, R[1] / 255, R[2] / 255, .62); gl.uniform1f(fig.dark, o.dark ? .9 : 0);
    if (painted !== me.look) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 32, gl.RGBA, gl.UNSIGNED_BYTE, me.paint); painted = me.look; } gl.bindVertexArray(f.vao);
    for (const pass of [0, 1]) { gl.uniform1f(fig.line, pass ? line * d : 0); gl.cullFace(pass ? gl.FRONT : gl.BACK); gl.drawElements(gl.TRIANGLES, f.n, gl.UNSIGNED_INT, 0); } gl.disable(gl.SCISSOR_TEST); gl.useProgram(plain);
  }
  function snap(c, x, y, w, h, me, o) { // draw a figure into an ordinary 2D canvas; do this before the main picture is drawn
    const k = Math.min(1, vw / w, vh / h), W = w * k, H = h * k; clear(); figure(me, { x: 0, y: 0, w: W, h: H }, o); c.drawImage(cv, 0, 0, Math.round(W * dpr), Math.round(H * dpr), x, y, w, h);
  }
  function snapPile(c, w, h, B, list) { if (w > vw || h > vh) return; clear(); pile(B, list); c.drawImage(cv, 0, 0, Math.round(w * dpr), Math.round(h * dpr), 0, 0, w, h); }
  return { init, size, clear, pile, figure, snap, snapPile, at, mesh, get ok() { return ready && !gl.isContextLost(); }, warm(id) { return ready && make(id); } };
})();

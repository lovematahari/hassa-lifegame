/* Dunia Selancar Nusantara: alat pembuat bentuk + sembilan wilayah.
   Semua bentuk dibuat dari kode; tidak ada gambar atau model luar.
   Sumbu: maju = -z, sungai selebar |x| < 12, permukaan air y = 0. */
const World = (() => {
const T = THREE, V3 = T.Vector3, PI = Math.PI, CH = 160;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const cols = {}; const C = h => cols[h] || (cols[h] = new T.Color(h));
const tmp = new T.Color(); const mix = (a, b, t) => tmp.copy(C(a)).lerp(C(b), clamp(t, 0, 1));

/* ---- noise ---- */
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
function n3(x, y, z, pz) { // pz: periode z (untuk medan yang bersambung)
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = sm(x - X), b = sm(y - Y), c = sm(z - Z);
  const w = k => pz ? ((k % pz) + pz) % pz : k, z0 = w(Z), z1 = w(Z + 1);
  const p = (yy, zz) => lerp(h3(X, yy, zz), h3(X + 1, yy, zz), a);
  return lerp(lerp(p(Y, z0), p(Y + 1, z0), b), lerp(p(Y, z1), p(Y + 1, z1), b), c);
}
const tn = (x, z, cell, sd = 0) => n3(x / cell + sd * 17, sd, z / cell, Math.round(CH / cell));
const fbm = (x, z, sd = 0) => tn(x, z, 40, sd) * .55 + tn(x, z, 20, sd + 1) * .3 + tn(x, z, 8, sd + 2) * .15;

function noiseTex(N = 256) {
  const f = new Float32Array(N * N), g = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  const per = (x, y, p, s) => { const X = Math.floor(x), Y = Math.floor(y), a = sm(x - X), b = sm(y - Y), q = (i, j) => h3((i % p + p) % p, (j % p + p) % p, s); return lerp(lerp(q(X, Y), q(X + 1, Y), a), lerp(q(X, Y + 1), q(X + 1, Y + 1), a), b); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0, b = 0, m = .5; for (let o = 0, p = 6; o < 5; o++, p *= 2, m *= .5) { a += m * per(x / N * p, y / N * p, p, o); b += m * per(x / N * p, y / N * p, p, o + 9); } f[y * N + x] = a; g[y * N + x] = b; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = f[y * N + (x + 1) % N] - f[y * N + (x + N - 1) % N], dy = f[(y + 1) % N * N + x] - f[(y + N - 1) % N * N + x];
    d[i * 4] = clamp((f[i] - .2) / .58, 0, 1) * 255; d[i * 4 + 1] = clamp(.5 + dx * 5, 0, 1) * 255; d[i * 4 + 2] = clamp(.5 + dy * 5, 0, 1) * 255; d[i * 4 + 3] = clamp((g[i] - .2) / .58, 0, 1) * 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---- penggabung geometri dengan warna per titik ---- */
const M = new T.Matrix4(), NM = new T.Matrix3(), Q = new T.Quaternion(), E = new T.Euler(), v = new V3(), nn = new V3();
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.l = []; this.o = [0, 0, 0]; this.lay = -1; }
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    M.compose(new V3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new V3(sx, sy, sz)); NM.getNormalMatrix(M);
    if (g.index) g = g.toNonIndexed();
    const P = g.attributes.position, N = g.attributes.normal, f = typeof col === 'function' ? col : null, c0 = f ? null : C(col), ly = f && f.lay != null ? f.lay : this.lay;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); nn.fromBufferAttribute(N, i).applyMatrix3(NM).normalize();
      const c = f ? f(v.x, v.y, v.z, nn.x, nn.y, nn.z) : c0;
      this.p.push(v.x + this.o[0], v.y + this.o[1], v.z + this.o[2]); this.n.push(nn.x, nn.y, nn.z); this.c.push(c.r, c.g, c.b); this.u.push(0, 0); this.l.push(ly);
    } return this;
  }
  tri(a, b, c, col, n, uv, lay) { // segitiga lepas, normal boleh ditentukan
    if (!n) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(k => k / l); if (n[1] < 0) n = n.map(k => -k); }
    const cc = typeof col === 'string' ? C(col) : col;
    [a, b, c].forEach((q, i) => { this.p.push(q[0] + this.o[0], q[1] + this.o[1], q[2] + this.o[2]); this.n.push(...n); this.c.push(cc.r, cc.g, cc.b); this.u.push(uv ? uv[i * 2] : 0, uv ? uv[i * 2 + 1] : 0); this.l.push(lay != null ? lay : this.lay); });
  }
  quad(a, b, c, d, col, n, lay, v0 = 0, v1 = 1, u0 = 0, u1 = 1) { this.tri(a, b, c, col, n, [u0, v0, u1, v0, u1, v1], lay); this.tri(a, c, d, col, n, [u0, v0, u1, v1, u0, v1], lay); }
  done() { const g = new T.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); while (this.l.length < this.p.length / 3) { this.l.push(-1); this.u.push(0, 0); } g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('lay', new T.Float32BufferAttribute(this.l, 1)); g.computeBoundingSphere(); return g; }
}
const cache = {}, memo = (k, f) => cache[k] || (cache[k] = f());
const box = () => memo('b', () => new T.BoxGeometry(1, 1, 1));
const cyl = (a, b, s = 10) => memo('c' + a + ',' + b + ',' + s, () => new T.CylinderGeometry(a, b, 1, s, 1));
const sph = (s = 14) => memo('s' + s, () => new T.SphereGeometry(1, s, Math.ceil(s * .7)));
const lathe = (pts, s = 20) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), s);
function warp(g, f) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); f(v); P.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
function rockGeo(seed, det = 2, amp = .5) { const g = new T.IcosahedronGeometry(1, det); return warp(g, p => { const k = 1 - amp / 2 + amp * n3(p.x * 1.7 + seed * 9, p.y * 1.7 + 5, p.z * 1.7 + 7); p.multiplyScalar(k); }); }
function tube(pts, rf, seg = 14, rad = 7) { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new V3(...p))), seg, 1, rad, false), P = g.attributes.position, cv = g.parameters.path, f = typeof rf === 'function' ? rf : typeof rf === 'number' ? () => rf : t => lerp(rf[0], rf[1], t);
  for (let i = 0; i <= seg; i++) { const c = cv.getPointAt(i / seg), r = f(i / seg); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(P, k).sub(c).multiplyScalar(r).add(c); P.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; }
function surf(nu, nv, f) { const g = new T.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); P.setXYZ(j * (nu + 1) + i, q[0], q[1], q[2]); } g.computeVertexNormals(); return g; }
const jit = (c, r, a = .12) => tmp.copy(C(c)).multiplyScalar(1 - a + r() * 2 * a);

/* ---- tumbuhan ---- */
/* lapisan tekstur: 0 kapur 1 batu 2 rumput 3 lumut-batu 4 kulit pohon 5 ijuk 6 papan 7 susunan batu 8 tebing | 9 daun 10 pelepah 11 rumput 12 cemara
   20 tanah wilayah | 21 aspal 22 trotoar 23 plester 24 genteng 25 ubin (kota) */
const bhn = (l, f) => { const g = typeof f == 'string' ? () => C(f) : f; g.lay = l; return g; };
function fol(G, x, y, z, r, n, lo, hi, R, flat = .8) {
  G.add(memo('ic', () => new T.IcosahedronGeometry(1, 1)), (a, b) => mix(lo, hi, (b - y) / r * .1).multiplyScalar(.45), x, y, z, 0, 0, 0, r * .62, r * .62 * flat, r * .62);
  n = Math.ceil(n * .5); for (let i = 0; i < n; i++) { const a = R() * PI * 2, u = 1 - (i + R()) / n * 1.55, s = Math.sqrt(Math.max(0, 1 - u * u)), d = [Math.cos(a) * s, u, Math.sin(a) * s], q = r * (.5 + R() * .38), l = r * (.36 + R() * .24), k = R() * 6.28;
    const A = [-Math.sin(a), 0, Math.cos(a)], B = [-u * Math.cos(a) * .8 + d[0] * .5, s * .8 + .25, -u * Math.sin(a) * .8 + d[2] * .5], c = Math.cos(k) * l, e = Math.sin(k) * l, X = A.map((m, j) => m * c + B[j] * e), Y = A.map((m, j) => -m * e + B[j] * c), P = [x + d[0] * q, y + d[1] * q * flat, z + d[2] * q];
    const f = (g, h) => P.map((m, j) => m + X[j] * g + Y[j] * h); G.quad(f(-1, -1), f(1, -1), f(1, 1), f(-1, 1), mix(lo, hi, u * .4 + .32 + R() * .34).clone(), [d[0] * .8, d[1] * .8 + .3, d[2] * .8], 9); }
}
function frond(G, x, y, z, a, L, up, lo, hi, w = .26) {
  const ca = Math.cos(a), sa = Math.sin(a), n = L > 3 ? 6 : 4, W = L * w * .95, pt = t => { const o = L * t * (1 - .12 * t); return [x + ca * o, y + up * Math.sin(t * 1.9) * L * .3 - t * t * L * .5, z + sa * o]; };
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p = pt(t0), q = pt(t1), c = mix(lo, hi, t0 * .6 + .15).clone();
    for (const s of [-1, 1]) { const e = b => [b[0] - sa * W * s, b[1] - W * .42, b[2] + ca * W * s]; G.quad(p, e(p), e(q), q, c, [ca * .25 - sa * s * .35, .85, sa * .25 + ca * s * .35], 10, t0, t1, .5, s > 0 ? 1 : 0); } }
}
function palm(G, R, h = 11, lean = 3, x = 0, y = 0, z = 0) {
  const a = R() * 6.28, tx = Math.cos(a) * lean, tz = Math.sin(a) * lean;
  G.add(tube([[0, -1, 0], [tx * .15, h * .35, tz * .15], [tx * .5, h * .7, tz * .5], [tx, h, tz]], [.36, .2], 9, 6), bhn(4, (p, q) => mix('#6d5540', '#a08a6c', Math.sin(q * 5) * .4 + .5)), x, y, z);
  for (let i = 0; i < 11; i++) frond(G, x + tx, y + h, z + tz, i / 11 * 6.28 + R() * .4, 4.2 + R() * 1.2, .5 + R() * 1.1, '#27602a', '#8fc044');
  for (let i = 0; i < 4; i++) G.add(sph(6), '#8a7a2c', x + tx + Math.cos(i * 1.6) * .4, y + h - .35, z + tz + Math.sin(i * 1.6) * .4, 0, 0, 0, .28);
}
function vine(G, x, y, z, L, R, w = .1) { let px = x, py = y, pz = z; const c = mix('#2c3b1a', '#5e7a2e', R()).clone(); const n = Math.ceil(L / 1.3);
  for (let i = 0; i < n; i++) { const qx = px + (R() - .5) * .35, qy = py - 1.3, qz = pz + (R() - .5) * .2; G.tri([px - w, py, pz], [px + w, py, pz], [qx, qy, qz], c, [0, .5, .8]); G.tri([qx - w, qy, qz], [qx + w, qy, qz], [px, py, pz], c, [0, .5, .8]); if (R() < .8) { const s = R() < .5 ? -1 : 1; G.tri([px, py, pz], [px + s * .6, py - .25, pz + .2], [px + s * .2, py - .85, pz], mix('#3b6424', '#86a83e', R()).clone(), [0, .7, .6]); } px = qx; py = qy; pz = qz; } }
const bark = (lo, hi, moss) => bhn(4, (x, y, z, a, b) => b > .15 && moss ? mix(hi, moss, ss(.1, .6, b)) : mix(lo, hi, n3(x * 1.6, y * .7, z * 1.6)));
function jungle(G, R, h = 28) {
  const b = bark('#2b241b', '#6e5c44', '#5f7a35');
  G.add(tube([[0, -2, 0], [.5, h * .4, .3], [-.4, h * .75, 0], [0, h, 0]], t => 1.5 - t * .9 + Math.max(0, .16 - t) * 7, 14, 9), b);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + R() * .4, l = 4 + R() * 2.5; G.add(tube([[Math.cos(a) * .7, 5, Math.sin(a) * .7], [Math.cos(a) * 1.9, 2, Math.sin(a) * 1.9], [Math.cos(a) * l, -1, Math.sin(a) * l]], [.35, .5], 6, 5), b); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05, d = 3 + R() * 4; fol(G, Math.cos(a) * d, h - 4 + R() * 8, Math.sin(a) * d, 4 + R() * 2, 70, '#12301a', '#5f9438', R, .7); }
  for (let i = 0; i < 6; i++) vine(G, (R() - .5) * 11, h - 4, (R() - .5) * 8 + 1, 8 + R() * 10, R);
}
function arch(G, R) {
  const b = bark('#2a221a', '#66543d', '#6b8a36');
  const c1 = [[-30, -3, 4], [-21, 13, 2], [-7, 25, 0], [9, 28, -2], [24, 24, -5], [40, 26, -8]], c2 = [[29, -3, -4], [21, 11, 0], [12, 22, 3], [2, 30, 5], [-14, 37, 5]];
  G.add(tube(c1, t => 2.7 - 1.3 * t + n3(t * 14, 2, 1) * .5, 34, 10), b); G.add(tube(c2, t => 2.3 - 1.1 * t + n3(t * 12, 4, 1) * .5, 28, 10), b);
  for (const c of [c1, c2]) { const k = new T.CatmullRomCurve3(c.map(p => new V3(...p))); for (let i = 0; i < 15; i++) { const p = k.getPointAt(.12 + i / 15 * .86); if (R() < .75) vine(G, p.x + R() * 2, p.y - .8, p.z + 1.3, 2 + R() * 6, R, .12); if (R() < .6) fol(G, p.x, p.y + 1.4, p.z, 1.3 + R() * 1.5, 34, '#1b3d1c', '#7da63c', R, .6); if (i % 3 == 1) for (let j = 0; j < 7; j++) frond(G, p.x, p.y + 1.5, p.z + .8, j * .9, 2.4, 1, '#2f6326', '#a2c94e', .2, 6); } }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i * .6 - 1.2; G.add(tube([[s * 26, 6, 0], [s * 25 + Math.sin(a) * 5, 2, Math.cos(a) * 4], [s * 24 + Math.sin(a) * 11, -2, Math.cos(a) * 9]], [.8, .35], 8, 6), b); }
}
function pine(G, R, x = 0, y = 0, z = 0, h = 10) { G.add(cyl(.12, .3, 6), bhn(4, '#5b4632'), x, y + h * .45, z, 0, 0, 0, 1, h, 1); const N = 8; for (let i = 0; i < N; i++) { const t = i / N, l = (1 - t) * h * .27 + .5, yy = y + h * (.2 + t * .76), m = i > 5 ? 4 : 6; for (let k = 0; k < m; k++) { const a = k / m * 6.283 + i * .7 + R() * .3, ca = Math.cos(a), sa = Math.sin(a), w = l * .5, D = l * (.2 + R() * .25), c = mix('#1c4029', '#527f42', t * .35 + R() * .5).clone(); G.quad([x + sa * w, yy, z - ca * w], [x - sa * w, yy, z + ca * w], [x + ca * l - sa * w, yy - D, z + sa * l + ca * w], [x + ca * l + sa * w, yy - D, z + sa * l - ca * w], c, [ca * .55, .75, sa * .55], 12); } } G.quad([x - .5, y + h * .84, z], [x + .5, y + h * .84, z], [x + .5, y + h * 1.12, z], [x - .5, y + h * 1.12, z], '#3f6f38', [0, .7, .7], 12); }
function tuft(G, x, y, z, h, n, lo, hi, R) { for (let i = 0; i < 3; i++) { const a = i * 1.05 + R(), w = h * (.7 + R() * .4), l = h * (1 + R() * .6), dx = Math.cos(a) * w, dz = Math.sin(a) * w; G.quad([x - dx, y - .25, z - dz], [x + dx, y - .25, z + dz], [x + dx, y + l, z + dz], [x - dx, y + l, z - dz], mix(lo, hi, .2 + R() * .6).clone(), [0, .9, .4], 11); } }

/* ---- batu, karst, gunung ---- */
const stone = (lo, hi, moss, l = 1) => bhn(l, (x, y, z, a, b) => { const t = n3(x * .9, y * 1.8, z * .9) * .6 + b * .3 + .1; return moss && b > .45 ? mix(hi, moss, ss(.4, .8, b) * n3(x, 3, z) * 1.6) : mix(lo, hi, t); });
function karst(G, R, r, h, sd) {
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, y = -2 + t * (h + 2); let k = y < 2.2 ? lerp(.66, 1.02, ss(.2, 2.2, y)) : lerp(1.02, .5, ss(.1, .92, t)); if (t > .85) k *= Math.sqrt(Math.max(0, 1 - ((t - .85) / .15) ** 2)); pts.push([r * k + .001, y]); }
  G.add(warp(lathe(pts, 22), p => { const a = Math.atan2(p.z, p.x), k = .72 + .5 * n3(Math.cos(a) * 1.8 + sd, p.y * .14, Math.sin(a) * 1.8 + 3) + .12 * n3(Math.cos(a) * 7, p.y * .08, Math.sin(a) * 7 + sd); p.x *= k; p.z *= k; }),
    bhn(0, (x, y, z, a, b) => y < 1.8 ? mix('#35352d', '#8d8570', ss(.3, 1.8, y)) : mix('#77725f', '#cfc6ac', n3(x * .5, y * .16, z * .5) * 1.1 - b * .2)));
  const n = Math.round(9 + r * 1.7); for (let i = 0; i < n; i++) { const a = R() * 6.28, t = .45 + R() * .58, d = r * lerp(1, .15, ss(.45, 1.03, t)) * .78; fol(G, Math.cos(a) * d, h * t, Math.sin(a) * d, r * (.24 + R() * .17), 40, '#174a26', '#80b548', R, .8); }
  for (let i = 0; i < 3; i++) { const a = R() * 6.28; palm(G, R, 4 + R() * 3, 1.4, Math.cos(a) * r * .5, h * .85, Math.sin(a) * r * .5); }
}
/* gunung latar: warna sudah dicampur kabut karena dibuat tanpa fog */
function vol(G, x, z, r, h, o = {}) {
  const { crater = .08, ridges = 13, lo = '#46583a', hi = '#7c7468', haze = '#c9d6df', hz = .55, sun = [-.6, .5, .6], sd = 1, pw = 1.7 } = o, pts = [];
  for (let i = 0; i <= 22; i++) { const t = i / 22; pts.push([r * lerp(1, crater, t), h * Math.pow(t, pw)]); } pts.push([r * crater * .7, h * .93], [.01, h * .86]);
  const g = warp(lathe(pts, 90), p => { const a = Math.atan2(p.z, p.x), t = p.y / h, m = Math.sin(PI * clamp(t * .9 + .08, 0, 1)), k = 1 + m * (.15 * Math.abs(Math.sin(a * ridges / 2 + 2 * n3(Math.cos(a) * 2 + sd, t * 3, Math.sin(a) * 2))) - .06) + .16 * (n3(Math.cos(a) * 3 + sd, t * 4, Math.sin(a) * 3) - .5); p.x *= k; p.z *= k; p.y += (t > .8 ? 1 : 0) * h * .05 * (n3(Math.cos(a) * 3, sd, Math.sin(a) * 3) - .5); });
  const S = new V3(...sun).normalize();
  G.add(g, (X, Y, Z, a, b, c) => { const t = Y / h, l = clamp(a * S.x + b * S.y + c * S.z, 0, 1); const q = mix(lo, hi, ss(.25, .85, t + n3(X * .03, 1, Z * .03) * .3 - .15)).clone().multiplyScalar(.45 + l * .95); return q.lerp(C(haze), clamp(hz + (1 - t) * .5, 0, 1)); }, x, 0, z);
}
function ridge(G, z, h, w, col, haze, k, sd) { const N = 70; for (let i = 0; i < N; i++) { const f = j => { const x = (j / N - .5) * w; return [x, h * (.35 + .5 * n3(x * .012 + sd, 1, 2) + .22 * n3(x * .045 + sd, 3, 1) + .08 * n3(x * .16, sd, 1)), z]; }; const a = f(i), b = f(i + 1), c = mix(col, haze, k + .1 * n3(i * .4, sd, 2)).clone(), d = C(haze); const s = G.p.length; G.tri([a[0], -4, z], [b[0], -4, z], a, c, [0, 0, 1]); G.tri(a, [b[0], -4, z], b, c, [0, 0, 1]); [0, 1, 4].forEach(q => { const o = s + q * 3; G.c[o] = d.r; G.c[o + 1] = d.g; G.c[o + 2] = d.b; }); } }

/* ---- bangunan ---- */
function saddle(G, y, L, w, rise, drop, top, under, z = 0) { // atap pelana melengkung (Batak, Toraja)
  const f = o => surf(26, 8, (a, b) => { const u = a * 2 - 1, k = b * 2 - 1, e = Math.pow(Math.abs(u), 2.3); return [k * w * (1 - .35 * e), y - o + rise * e - drop * Math.pow(Math.abs(k), 1.15) * (1 - .3 * e), z + u * L * (1 + .16 * (1 - Math.abs(k)))]; });
  G.add(f(0), bhn(5, (a, b, c) => mix(top[0], top[1], n3(a * 3, b * 3, c * .8)))); G.add(f(.35), under);
}
function house(G, kind) { G.lay = 6;
  const tor = kind === 'toraja', L = tor ? 7 : 6.4, w = tor ? 3.6 : 4.4, wall = tor ? '#7a2618' : '#8c3a22';
  for (const x of [-2, 0, 2]) for (const z of [-3.4, -1.1, 1.1, 3.4]) G.add(cyl(.24, .28, 7), '#4b3524', x, 1.2, z, 0, 0, 0, 1, 3.6, 1);
  G.add(box(), '#3d2b1f', 0, 2.8, 0, 0, 0, 0, 5.2, .4, 8.4); G.add(box(), wall, 0, 4.3, 0, 0, 0, 0, 4.6, 2.8, 7.6);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { G.add(box(), ['#e8b93a', '#f2ead8', '#1c1513', '#e8b93a'][i], 0, 3.3 + i * .62, s * 3.84, 0, 0, 0, 4.7 - i * .1, .18, .08); for (let j = -3; j < 4; j++) G.add(box(), i % 2 ? '#1c1513' : '#f2ead8', j * .62, 3.62 + i * .6, s * 3.85, 0, 0, PI / 4, .24, .24, .06); } G.add(box(), '#17100c', 0, 4.2, s * 3.88, 0, 0, 0, .9, 1.4, .06);
    const e = s * (L - 2.2), H = tor ? 9.6 : 10; G.tri([-2.3, 5.7, s * 3.8], [2.3, 5.7, s * 3.8], [0, H - .6, e], wall, [0, 0, s]); for (let j = 1; j < 4; j++) G.add(box(), j % 2 ? '#e8b93a' : '#f2ead8', 0, 5.8 + j * .85, s * 3.9 + (e - s * 3.8) * (j * .23), 0, 0, 0, 3.8 - j * 1.05, .16, .1); }
  if (tor) { saddle(G, 9.4, L, w, 4.6, 4.2, ['#5a4636', '#8d6f52'], '#2a1d15'); for (const s of [-1, 1]) { G.add(cyl(.2, .26, 7), '#4b3524', 0, 5.2, s * (L + .4), 0, 0, 0, 1, 11, 1); for (let i = 0; i < 6; i++) G.add(tube([[-.8, .5, 0], [-.45, 0, .1], [0, -.12, .15], [.45, 0, .1], [.8, .5, 0]], t => .1 * Math.sin(PI * t) + .02, 8, 5), '#e9dfc7', 0, 2.2 + i * .75, s * (L + .7)); } }
  else saddle(G, 9.6, L, w, 3.4, 4.4, ['#3a332e', '#6f6258'], '#7e2c1a');
}
function meru(G, tiers = 9, s = 1) {
  G.add(box(), '#8d8579', 0, .8, 0, 0, 0, 0, 8 * s, 2.6, 8 * s); G.add(box(), '#b2502f', 0, 2.5, 0, 0, 0, 0, 6.6 * s, 1, 6.6 * s); G.add(box(), '#7c2f1c', 0, 4.2, 0, 0, 0, 0, 3.6 * s, 2.6, 3.6 * s);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) G.add(box(), '#d9a632', x * 2.4 * s, 4, z * 2.4 * s, 0, 0, 0, .28, 2.6, .28);
  let y = 5.6; for (let i = 0; i < tiers; i++) { const w = lerp(4.4, 1.5, i / (tiers - 1)) * s; G.add(cyl(.3, 1, 4), bhn(5, (a, b, c, d, e) => mix('#221f1e', '#544b45', n3(a * 5, b * 2, c * 5) * .8 + e * .2)), 0, y + .55, 0, 0, PI / 4, 0, w * 1.15, 1.25, w * 1.15); G.add(cyl(1.02, 1.02, 4), '#d9a632', 0, y - .1, 0, 0, PI / 4, 0, w * 1.13, .12, w * 1.13); G.add(box(), '#9c3a22', 0, y + 1.4, 0, 0, 0, 0, w * .55, .7, w * .55); y += 1.72 - i * .035; } G.add(cyl(.02, .3, 6), '#e6b63c', 0, y + .4, 0, 0, 0, 0, 1, 1.6, 1);
}
function bentar(G) { G.lay = 1; // setengah candi bentar, sisi dalam rata di x = 0
  const n = 9; let y = -1; for (let i = 0; i < n; i++) { const t = i / (n - 1), w = lerp(9.5, 1.5, Math.pow(t, .8)), h = i == 0 ? 5 : 2.5, d = lerp(6, 2, t);
    G.add(box(), bhn(7, (a, b, c) => mix('#8a4a32', '#b56a48', n3(a * 1.6, b * 4, c * 1.6))), w / 2, y + h / 2, 0, 0, 0, 0, w, h, d); G.add(box(), '#8f8a80', w / 2 + .2, y + h, 0, 0, 0, 0, w + .7, .4, d + .7); G.add(box(), '#6f6a62', w / 2 + .1, y + h - .5, 0, 0, 0, 0, w + .3, .25, d + .3);
    G.add(cyl(.02, .6, 4), '#a49d90', w + .3, y + h + .8, 0, 0, .7, -.25, .9, 1.9, .9); for (const s of [-1, 1]) { G.add(cyl(.02, .5, 4), '#a49d90', w * .7, y + h + .5, s * d * .5, 0, .7, 0, .7, 1.2, .7); G.add(sph(8), '#a49d90', w * .45, y + h * .5, s * d * .5, 0, 0, 0, w * .13, h * .28, .3); } y += h; }
}
function stupa(G, s = 1, x = 0, y = 0, z = 0, lat = true) {
  const f = stone('#5d5a53', '#989285', '#7d8a5a', 7);
  G.add(lathe([[2.5, 0], [2.5, .5], [2.2, .55], [2.3, .9], [1.95, 1], [1.9, 1.3], [1.85, 2.2], [1.6, 3], [1.1, 3.6], [.6, 3.85], [.6, 4], [.01, 4]], 22), f, x, y, z, 0, 0, 0, s); G.add(box(), f, x, y + 4.2 * s, z, 0, .4, 0, .85 * s, .6 * s, .85 * s); G.add(cyl(.12, .34, 8), f, x, y + 5.3 * s, z, 0, 0, 0, s, 1.7 * s, s);
  if (lat) for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) { const a = (i + r % 2 * .5) / 14 * 6.283, q = [1.9, 1.82, 1.52][r]; G.add(box(), '#2c2a27', x + Math.sin(a) * q * s, y + (1.55 + r * .68) * s, z + Math.cos(a) * q * s, 0, a, PI / 4, .34 * s, .34 * s, .08 * s); }
}
function borobudur(G) {
  const f = stone('#55524b', '#9a9384', '#76845a', 7); let y = -1; for (let i = 0; i < 6; i++) { const w = 52 - i * 6; G.add(box(), f, 0, y + 1.6, 0, 0, 0, 0, w, 3.2, w); G.add(box(), '#8b8475', 0, y + 3.1, 0, 0, 0, 0, w + .9, .45, w + .9); G.add(box(), f, 0, y + 1.6, 0, 0, 0, 0, w * .55, 3.4, w + 2.4);
    for (let j = 0; j <= 10; j++) for (const [a, b] of [[(j / 10 - .5) * w, w / 2], [w / 2, (j / 10 - .5) * w], [-w / 2, (j / 10 - .5) * w]]) G.add(cyl(.05, .7, 6), f, a, y + 4.1, b, 0, 0, 0, 1, 1.9, 1); G.add(box(), '#38352f', 0, y + 1.7, w / 2 + 1.2, 0, 0, 0, 3, 3, .3); y += 3.2; }
  for (let i = 0; i < 9; i++) G.add(box(), '#beb5a2', 0, i * 2.1 - .4, 28.6 - i * 2.05, 0, 0, 0, 3.4, 1, 2.3);
  [[11, 16], [8.3, 12], [5.6, 8]].forEach(([r, n], i) => { G.add(cyl(1, 1, 28), f, 0, y + .5, 0, 0, 0, 0, r + 1.6, 1.4, r + 1.6); for (let j = 0; j < n; j++) stupa(G, .52, Math.cos(j / n * 6.28) * r, y + 1.1, Math.sin(j / n * 6.28) * r, false); y += 1.3; }); stupa(G, 2, 0, y, 0, false);
}
function hull(G, L, B, H, col, rim, bow = 2.2) { G.lay = 6; G.add(surf(26, 10, (a, b) => { const u = a * 2 - 1, k = b * 2 - 1, w = B * Math.pow(1 - Math.pow(Math.abs(u), 2.6), .7), ang = k * PI / 2; return [Math.sin(ang) * w, H + bow * Math.pow(Math.abs(u), 3) - Math.cos(ang) * (H + .8), u * L]; }), (x, y, z) => y > H * .72 + bow * Math.pow(Math.abs(z / L), 3) ? C(rim) : mix(col, '#2a1b12', n3(x, y * 5, z * .4) * .5)); G.add(surf(20, 2, (a, b) => { const u = a * 2 - 1; return [(b * 2 - 1) * B * .96 * Math.pow(1 - Math.pow(Math.abs(u), 2.6), .7), H * .86 + bow * Math.pow(Math.abs(u), 3) * .8, u * L * .97]; }), '#b98c58'); }
function phinisi(G) {
  hull(G, 13, 3, 2.6, '#6b3d22', '#f0e4cc', 2.4); G.add(box(), '#f3ead6', 0, 4, 5, 0, 0, 0, 3.6, 2.6, 6); G.add(box(), '#7a4526', 0, 5.5, 5, 0, 0, 0, 4.4, .35, 7); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) G.add(box(), '#31506a', s * 1.82, 4.2, 3 + i * 1.4, 0, 0, 0, .06, .8, .8);
  G.add(cyl(.1, .22, 7), '#5a3b22', 0, 11, -3, 0, 0, 0, 1, 18, 1); G.add(cyl(.1, .2, 7), '#5a3b22', 0, 10, 3, 0, 0, 0, 1, 15, 1); G.add(cyl(.05, .18, 6), '#5a3b22', 0, 5.4, -15, -1.35, 0, 0, 1, 7, 1);
  G.lay = -1; const sail = (p, q, r, c) => { const n = 7; for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { const f = (a, b) => { const u = a / n, w = b / n, k = 1 - u - w, bl = 9 * u * w * k * 2.2 + Math.sin(PI * u) * w * .8; return [p[0] * k + q[0] * u + r[0] * w + bl, p[1] * k + q[1] * u + r[1] * w, p[2] * k + q[2] * u + r[2] * w]; }; const cc = mix(c, '#d9c9a5', j / n * .4).clone(); G.tri(f(i, j), f(i + 1, j), f(i, j + 1), cc, [.7, .5, .5]); if (j < n - i - 1) G.tri(f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), cc, [.7, .5, .5]); } };
  sail([0, 4, -2.6], [0, 19, -3], [0, 4.6, 2.6], '#fff8e8'); sail([0, 6.6, 3.4], [0, 17, 3.2], [0, 7, 9], '#fff8e8'); sail([0, 4.4, -17.5], [0, 18, -3.4], [0, 4.4, -5], '#c8372d'); sail([0, 4.8, -13.5], [0, 14.5, -3.4], [0, 4.4, -3.6], '#fff8e8');
}
function komodo(G) { const c = (x, y, z, a, b) => mix('#3f3a2c', '#8f8262', n3(x * 3, y * 3, z * 3) * .7 + b * .2); G.add(tube([[2.6, .3, 4.6], [1, .4, 3.4], [.1, .8, 1.6], [0, 1, 0], [.1, 1.05, -1.6], [0, 1.5, -2.7], [.1, 1.45, -3.7]], t => t < .45 ? .08 + t * 1.25 : t < .7 ? .62 : t < .82 ? .38 : .4 - (t - .82) * 1.4, 26, 8), c); for (const [x, z] of [[1, .9], [-1, .7], [1, -1.4], [-1, -1.2]]) G.add(tube([[x * .3, .9, z], [x * .95, .75, z - .1], [x * 1, .05, z - .35]], [.24, .14], 6, 6), c); G.tri([.05, 1.38, -3.7], [.2, 1.38, -3.7], [.12, 1.2, -4.7], '#e6b33e', [0, 1, 0]); }
function tower(G, R, w, h, d, tone) {
  G.add(box(), (x, y) => mix(tone, '#33406e', y / h * .35), 0, h / 2 - 2, 0, 0, 0, 0, w, h + 4, d); const warm = ['#ffd48a', '#ffe9bd', '#bfe4ff', '#ffc46b'], hot = {}; const lit = k => hot[k] || (hot[k] = C(k).clone().multiplyScalar(2.6)); const dim = C('#26315a');
  const face = (n, f, N) => { for (let i = 0; i < n; i++) for (let j = 0; j < h / 3.1 - 1; j++) { const c = R() < .5 ? lit(warm[R() * 4 | 0]) : dim, a = f((i + .18) / n - .5, 2 + j * 3.1), b = f((i + .82) / n - .5, 2 + j * 3.1), e = f((i + .82) / n - .5, 3.9 + j * 3.1), g = f((i + .18) / n - .5, 3.9 + j * 3.1); G.tri(a, b, e, c, N); G.tri(a, e, g, c, N); } };
  face(Math.round(w / 2.4), (u, y) => [u * w, y, d / 2 + .06], [0, 0, 1]); face(Math.round(d / 2.4), (u, y) => [-w / 2 - .06, y, u * d], [-1, 0, 0]); face(Math.round(d / 2.4), (u, y) => [w / 2 + .06, y, u * d], [1, 0, 0]);
  G.add(box(), tone, 0, h + 1.5, 0, 0, 0, 0, w * .6, 3, d * .6); if (R() < .6) { G.add(cyl(.1, .3, 5), '#8893b8', 0, h + 8, 0, 0, 0, 0, 1, 11, 1); G.add(sph(6), () => tmp.set(4, .3, .3), 0, h + 13.6, 0, 0, 0, 0, .5); }
}
function monas(G) { const m = (x, y) => mix('#d9dcec', '#8f9ac6', y / 60).multiplyScalar(1.5); G.add(lathe([[17, 8], [17.5, 9.4], [17, 9.8], [5, 8.6], [4.2, 6], [5, 0], [7, -2]], 4), m, 0, 0, 0, 0, PI / 4, 0, 1, 1, 1); G.add(cyl(1.5, 4.3, 4), m, 0, 33, 0, 0, PI / 4, 0, 1, 52, 1); G.add(cyl(4.4, 3, 4), m, 0, 60, 0, 0, PI / 4, 0, 1, 2.2, 1); G.add(warp(new T.SphereGeometry(1, 14, 12), p => { const t = (p.y + 1) / 2; p.x *= 1 - t * .5 + Math.sin(t * 7) * .12; p.z *= 1 - t * .5; }), () => tmp.set(3.4, 1.9, .35), 0, 64.5, 0, 0, 0, 0, 3.4, 4.4, 3.4); }
function jeep(G) { const c = '#c7402e'; G.add(box(), c, 0, 1.25, 0, 0, 0, 0, 2.1, .9, 4.4); G.add(box(), c, 0, 2.1, .7, 0, 0, 0, 2, 1, 2.6); G.add(box(), '#f2ead8', 0, 2.72, .7, 0, 0, 0, 2.15, .2, 2.8); G.add(box(), '#24313c', 0, 2.15, .7, 0, 0, 0, 2.06, .55, 2.2); for (const x of [-1, 1]) { for (const z of [-1.4, 1.4]) G.add(cyl(1, 1, 14), '#1b1a1a', x, .6, z, 0, 0, PI / 2, .62, .45, .62); G.add(sph(8), () => tmp.set(3, 2.6, 1.7), x * .7, 1.35, -2.22, 0, 0, 0, .2); } }
function hut(G) { G.lay = 6; for (const x of [-2, 2]) for (const z of [-2, 0, 2]) G.add(cyl(.16, .16, 6), '#5d452e', x, .6, z, 0, 0, 0, 1, 4.6, 1); G.add(box(), '#b98c58', 0, 2.7, 1, 0, 0, 0, 6, .3, 7.4); G.add(box(), (x, y) => mix('#9c7142', '#d3a767', Math.sin(x * 9) * .5 + .5), 0, 4, 0, 0, 0, 0, 4.4, 2.6, 4.4); G.add(box(), '#3d2a1c', .4, 3.8, 2.24, 0, 0, 0, 1, 1.9, .06); G.add(cyl(.12, 1, 4), bhn(5, (a, b, c) => mix('#7d6239', '#b3955c', n3(a * 5, b * 2, c * 5))), 0, 6.5, 0, 0, PI / 4, 0, 4.4, 2.7, 4.4); for (let i = 0; i < 8; i++) { G.add(box(), '#a87f4f', 0, 2.6, 6 + i * 1.3, 0, 0, 0, 1.8, .16, 1.15); if (i % 3 == 0) for (const s of [-1, 1]) G.add(cyl(.1, .1, 5), '#5d452e', s * .8, 1, 6 + i * 1.3, 0, 0, 0, 1, 4, 1); } }
function penjor(G) { G.add(tube([[0, 0, 0], [0, 7, 0], [-1, 11, 0], [-3.4, 12.8, 0], [-5.2, 11.6, 0]], [.16, .05], 16, 5), '#d3b254'); for (let i = 0; i < 9; i++) { const y = 2 + i; frond(G, 0, y, 0, i * 2.2, 1.1, .4, '#d8bd55', '#f7e9a2', .35, 4); } G.add(cyl(.02, .35, 6), '#f3dd83', -5.2, 10.5, 0, 0, 0, 0, 1, 2.2, 1); G.add(box(), '#f7f2e2', .5, 4, 0, 0, 0, 0, .9, 2.4, .05); }

/* ---- rintangan bersama: [geometri, setengah lebar, tinggi] ---- */
const obsRock = (lo, hi, moss) => { const G = new Geo(), f = stone(lo, hi, moss); G.add(rockGeo(3, 2, .7), f, 0, .3, 0, 0, 0, 0, 1.7, 1.8, 1.5); G.add(rockGeo(5, 2, .7), f, 1.3, .1, .5, 0, 1, 0, .9, .9, .9); return [G, 1.9, 1.8]; };
const obsLog = () => { const G = new Geo(), R = rng(4); G.add(tube([[-3.6, .3, .2], [-1, .5, 0], [1.4, .45, -.1], [3.7, .75, .1]], [.75, .55], 12, 9), bark('#33281e', '#7b6248', '#7b9a40')); G.add(cyl(1, 1, 9), '#c7a274', -3.6, .3, .2, 0, 0, PI / 2, .72, .1, .72); G.add(cyl(1, 1, 9), '#c7a274', 3.7, .75, .1, 0, 0, PI / 2, .52, .1, .52); G.add(tube([[1, .6, 0], [1.5, 1.7, .2], [2.3, 2.2, .3]], [.22, .1], 5, 5), '#5a4633'); fol(G, -.6, 1.1, 0, .7, 26, '#2c5a22', '#9cc24a', R, .6); return [G, 3.5, 1.3]; };
const obsBuoy = () => { const G = new Geo(); G.add(lathe([[1.1, -.6], [1.25, .3], [1.1, .8], [.45, 1], [.35, 2.6], [.01, 2.7]], 16), (x, y) => C(y > .9 && y < 1.7 ? '#ffffff' : '#ef4a2c')); G.add(sph(8), () => tmp.set(3.5, 2.4, .5), 0, 2.9, 0, 0, 0, 0, .3); return [G, 1.1, 2.6]; };
const obsBoat = (c, r) => { const G = new Geo(); hull(G, 3.6, .95, .8, c, r, 1); G.add(box(), '#8a6238', 0, .75, 0, 0, 0, 0, 1.7, .1, .5); G.add(box(), '#8a6238', 0, .8, 1.5, 0, 0, 0, 1.4, .1, .5); return [G, 1.1, 1.5]; };
const obsStupa = () => { const G = new Geo(); stupa(G, .75, 0, -.6, 0); return [G, 1.7, 3.6]; };

/* ---- strip tepi: semak kecil digabung jadi satu gambar ---- */
function strip(r, n, f) { const G = new Geo(), R = rng(77); for (let i = 0; i < n; i++) { const z = -R() * CH, x = 12.5 + Math.pow(R(), 1.7) * 34; f(G, x, r.h ? r.h(x, z) : 0, z, R); } return G; }

/* ==== WILAYAH, barat ke timur ==== */
const bankH = (x, k = 2.4) => -1.4 + ss(11.4, 15.5, x) * k;
const R9 = [
{ id: 'toba', tanah: [2, 3], name: 'Danau Toba', prov: 'Sumatera Utara', fact: 'Danau vulkanik terbesar di dunia, dengan Pulau Samosir di tengahnya.', chip: ['#2b7fb8', '#5fa04e'],
  sky: ['#2470c4', '#7cb8e8', '#d3e8ee'], sun: [-.55, .55, -.5], sunC: '#fff0cf', sunI: 3, hemi: ['#bfe0ff', '#4e6b3c', 1.9], fog: [110, 470], cloud: ['#ffffff', .75],
  water: { deep: '#0c4a73', shallow: '#2f8f95', refl: .75, bank: 12 }, tune: [0, 1],
  h: (x, z) => bankH(x) + ss(16, 70, x) * 30 * Math.pow(fbm(x, z), 1.3) * 1.7 + ss(60, 150, x) * 45 * fbm(x, z, 5), hc: (h, x, z, s) => s > .75 ? mix('#6f6a55', '#8b8468', tn(x, z, 8)) : h < .6 ? mix('#8d7b56', '#b7a778', tn(x, z, 8)) : mix('#3c7a33', '#a3b84f', fbm(x, z, 3) * 1.5 - .3),
  strip(G, x, y, z, R) { R() < .5 ? pine(G, R, x + 6, this.h(x + 6, z) - .3, z, 5 + R() * 5) : R() < .5 ? fol(G, x, y + .5, z, .9 + R(), 30, '#26562a', '#86b046', R, .7) : tuft(G, x, y, z, 1.4, 14, '#5f8a35', '#c0cc62', R); }, sn: 74,
  props: { house: G => house(G, 'batak'), pines: G => { const R = rng(3); for (let i = 0; i < 7; i++) pine(G, R, (R() - .5) * 14, -1, (R() - .5) * 14, 9 + R() * 7); }, boat: G => { hull(G, 7, 1.3, 1.1, '#a8322a', '#f4e8cf', 1.8); } },
  place(R, put, i) { for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) put('house', s, 21 + R() * 3, k * 15 + R() * 3 + (s > 0 ? 20 : 95), s * -.9 + R() * .3, .95); for (let k = 0; k < 5; k++) put('pines', s, 32 + R() * 40, k * 32 + R() * 20, R() * 6, .8 + R() * .5); put('boat', s, 13.6, 60 + R() * 60, .2, .8, 0); } },
  back(G) { ridge(G, -760, 150, 1500, '#3d6f7d', '#d3e8ee', .55, 1); ridge(G, -640, 95, 1400, '#3b6f56', '#d3e8ee', .4, 7); ridge(G, -540, 48, 1300, '#33683f', '#d3e8ee', .22, 12); },
  obs: { rock: () => obsRock('#4a4842', '#9a9484', '#6f8f3f'), boat: () => obsBoat('#b2392c', '#f6e6c4'), log: obsLog } },

{ id: 'jakarta', tanah: [7, 7], name: 'Jakarta malam', prov: 'DKI Jakarta', fact: 'Monas menjulang 132 meter dengan lidah api berlapis emas.', chip: ['#1c2050', '#ffb24d'], night: 1,
  sky: ['#080b26', '#1c2358', '#5a3f7c'], sun: [.35, .5, -.8], sunC: '#aab8ff', sunI: 1.1, hemi: ['#6674c8', '#6a4468', 1.5], fog: [90, 430], cloud: ['#6b4f8c', .5],
  water: { deep: '#070c26', shallow: '#1a2450', refl: 1.2, bank: 12.4 }, tune: [2, 1.12],
  h: (x, z) => x < 13.2 ? -1.5 : x < 14 ? 2.2 : 2.4, hc: (h, x) => x < 14.5 ? C('#59607e') : x < 22 ? C('#2b3150') : C('#1d2340'),
  strip(G, x, y, z, R) { if (R() < .35) { const a = 15; G.add(cyl(.1, .16, 6), '#8a93b5', a, 5.6, z, 0, 0, 0, 1, 7, 1); G.add(box(), '#8a93b5', a - .9, 9, z, 0, 0, 0, 2, .12, .12); G.add(sph(6), () => tmp.set(4.5, 3, 1.3), a - 1.8, 8.85, z, 0, 0, 0, .34); } else { const h = 2.4; G.add(cyl(.18, .25, 6), '#4d3a35', 18, h + 1.4, z, 0, 0, 0, 1, 3.4, 1); fol(G, 18, h + 4, z, 1.9, 34, '#123a35', '#3f7d55', R, .9); } }, sn: 56,
  props: { t1: G => tower(G, rng(1), 15, 54, 14, '#1f2750'), t2: G => tower(G, rng(2), 12, 84, 12, '#2a2a5c'), t3: G => tower(G, rng(3), 20, 34, 13, '#3a2a55'), t4: G => { const R = rng(9); tower(G, R, 11, 66, 11, '#18345a'); G.add(box(), () => tmp.set(2.6, .35, .9), 0, 58, 5.7, 0, 0, 0, 8, 4, .3); }, monas,
    bridge: G => { G.add(box(), '#4a5078', 0, 25, 0, 0, 0, 0, 90, 1.6, 9); G.add(box(), () => tmp.set(.3, 2.2, 2.6), 0, 24.1, 4.6, 0, 0, 0, 90, .25, .2); for (const s of [-1, 1]) { G.add(box(), '#5b6188', s * 17, 11, 0, 0, 0, 0, 3, 28, 5); G.add(box(), '#6a7098', 0, 26.6, s * 4.3, 0, 0, 0, 90, 1.4, .3); } for (let i = 0; i < 3; i++) { G.add(box(), '#e6e9f5', -22 + i * 15, 28.4, 0, 0, 0, 0, 14, 3.4, 3.4); G.add(box(), () => tmp.set(2.4, 2.1, 1.3), -22 + i * 15, 28.8, 1.75, 0, 0, 0, 12.6, 1.1, .1); G.add(box(), '#d8342c', -22 + i * 15, 27.4, 1.76, 0, 0, 0, 14, .4, .1); } } },
  place(R, put, i) { const t = ['t1', 't2', 't3', 't4']; for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) put(t[(R() * 4) | 0], s, 30 + R() * 5, k * 20 + 6, 0, .85 + R() * .3, 2); for (let k = 0; k < 4; k++) put(t[(R() * 4) | 0], s, 56 + R() * 20, k * 40 + 10, 0, 1.1 + R() * .4, 2); } put('bridge', 1, 0, 120, 0, 1, 0); if (i % 2) put('monas', i % 4 == 1 ? 1 : -1, 47, 40, 0, .95, 2); },
  back(G) { const R = rng(5); for (let i = 0; i < 80; i++) { const x = (R() - .5) * 1100, h = 40 + R() * 90 * (1 - Math.abs(x) / 800), w = 14 + R() * 16; G.add(box(), (a, b) => mix('#59407c', '#262c66', b / 100), x, h / 2, -560 - R() * 90, 0, 0, 0, w, h, 6); for (let k = 0; k < 16; k++) G.add(box(), R() < .6 ? '#ffd28a' : '#a9d8ff', x + (R() - .5) * w * .8, R() * h * .9, -545, 0, 0, 0, 1.3, 1.3, .1); } const g = new Geo(); monas(g); for (let i = 0; i < g.p.length; i += 3) { G.p.push(g.p[i] * 2.2 + 26, g.p[i + 1] * 2.5, g.p[i + 2] * 2 - 530); const c = tmp.setRGB(Math.min(1, g.c[i]), Math.min(1, g.c[i + 1]), Math.min(1, g.c[i + 2])).lerp(C('#5a3f7c'), g.c[i] > 3 ? 0 : .35); G.c.push(c.r, c.g, c.b); G.n.push(0, 0, 1); } },
  obs: { buoy: obsBuoy, boat: () => obsBoat('#2f6fb0', '#ffd45e'), barge: () => { const G = new Geo(); G.add(box(), '#7a3b2e', 0, .4, 0, 0, 0, 0, 5.4, 1.4, 3); G.add(box(), '#c9552f', -1.3, 1.5, 0, 0, 0, 0, 2.2, 1.2, 2); G.add(box(), '#3b84b8', 1.3, 1.5, 0, 0, 0, 0, 2.2, 1.2, 2); G.add(sph(6), () => tmp.set(4, 2.6, .6), 0, 2.4, 1, 0, 0, 0, .25); return [G, 2.8, 2.1]; } } },

{ id: 'borobudur', tanah: [2, 3], name: 'Borobudur', prov: 'Jawa Tengah', fact: 'Candi Buddha terbesar di dunia, dibangun sekitar abad ke-9.', chip: ['#e39a63', '#6f6a5e'], mist: ['#ffe2c0', .4],
  sky: ['#5e7fb0', '#f0b98c', '#ffd9ae'], sun: [-.3, .2, -.9], sunC: '#ffc98c', sunI: 3.1, hemi: ['#ffd9b8', '#5a5a44', 1.7], fog: [50, 370], cloud: ['#ffe9d0', .7],
  water: { deep: '#3b4a44', shallow: '#80805e', refl: .85, bank: 12 }, tune: [1, .94],
  h: (x, z) => bankH(x, 2.6) + ss(18, 60, x) * 5 * fbm(x, z) + ss(90, 150, x) * 30 * fbm(x, z, 4), hc: (h, x, z) => h < .5 ? mix('#75603f', '#a08a5c', tn(x, z, 8)) : mix('#4a7030', '#a5ab4d', fbm(x, z, 2) * 1.5 - .3),
  strip(G, x, y, z, R) { const k = R(); k < .4 ? fol(G, x, y + .6, z, 1 + R() * 1.2, 36, '#2b4f22', '#a3a942', R, .75) : k < .6 ? palm(G, R, 7 + R() * 5, 2, x + 5, y, z) : k < .8 ? tuft(G, x, y, z, 1.5, 14, '#647f32', '#d0c667', R) : [0, 1, 2, 3, 4, 5].forEach(j => frond(G, x, y + .2, z, j + R(), 2, 1.3, '#3a6a28', '#b2c052', .2, 6)); }, sn: 62,
  props: { candi: borobudur, stupa: G => { G.add(box(), stone('#5d5a53', '#989285', '#7d8a5a', 7), 0, 0, 0, 0, 0, 0, 6.4, 3, 6.4); stupa(G, 1.15, 0, 1.4, 0); }, trees: G => { const R = rng(6); for (let i = 0; i < 5; i++) { const x = (R() - .5) * 16, z = (R() - .5) * 14; G.add(cyl(.3, .55, 7), '#57422e', x, 3, z, 0, 0, 0, 1, 9, 1); for (let j = 0; j < 3; j++) fol(G, x + (R() - .5) * 4, 7 + R() * 4, z + (R() - .5) * 4, 2.6 + R(), 46, '#263f1d', '#8f9c3e', R, .8); } } },
  place(R, put, i) { const s = i % 2 ? 1 : -1; put('candi', s, 62, 78, s * -.35, 1.05, 3); for (const q of [-1, 1]) { for (let k = 0; k < 6; k++) put('stupa', q, 17.5, k * 26 + 8, 0, 1, 1); for (let k = 0; k < 5; k++) put('trees', q, 34 + R() * 10 + (q == s ? 66 : R() * 40), k * 32 + 10, R() * 6, 1 + R() * .4); } },
  back(G) { const o = { haze: '#ffd9ae', sun: [.4, .3, .7] }; vol(G, -150, -700, 300, 210, { ...o, lo: '#46536a', hi: '#6f6a80', hz: .2 }); vol(G, 130, -760, 280, 190, { ...o, lo: '#55607c', hi: '#7f7690', hz: .3, sd: 4 }); ridge(G, -560, 42, 1300, '#6d7350', '#ffd9ae', .4, 3); },
  obs: { stupa: obsStupa, rock: () => obsRock('#5b574e', '#a59d8c', '#7f8c4e'), log: obsLog } },

{ id: 'bromo', tanah: [8, 1], name: 'Gunung Bromo', prov: 'Jawa Timur', fact: 'Selancar pasir di kaldera Tengger yang luasnya sekitar 10 km.', chip: ['#f08a4b', '#7a5a5e'], mist: ['#ffd3b0', .5],
  sky: ['#33508f', '#e58a72', '#ffc48c'], sun: [.45, .17, -.85], sunC: '#ffb273', sunI: 3.3, hemi: ['#e8b9bd', '#6b4a44', 1.7], fog: [60, 440], cloud: ['#ffd2b5', .55],
  water: { deep: '#6b5450', shallow: '#a5836c', refl: 0, sand: 1, bank: 999 }, tune: [3, 1.05],
  h: (x, z) => -.6 + ss(12, 40, x) * 7 * fbm(x, z) * 1.5 + ss(60, 150, x) * 62 * Math.pow(fbm(x, z, 6), 1.2) * 1.4, hc: (h, x, z, s) => h > 16 ? mix('#5b5a3c', '#8a7a55', tn(x, z, 20)) : mix('#6d5550', '#b08d72', fbm(x, z, 2) * 1.4 - .2 + s * .2),
  strip(G, x, y, z, R) { R() < .75 ? tuft(G, x, y, z, 1.3, 16, '#8a7a45', '#dcc283', R) : G.add(rockGeo(R() * 9 | 0, 1, .7), stone('#3d3334', '#7f6a62'), x, y, z, 0, R() * 6, 0, .5 + R() * 1.2); }, sn: 80,
  props: { jeep, rock: G => { G.add(rockGeo(2, 3, .8), stone('#3b3133', '#87706a'), 0, 1, 0, 0, 0, 0, 5, 6, 4.5); G.add(rockGeo(6, 2, .8), stone('#3b3133', '#87706a'), 4, 0, 2, 0, 0, 0, 2.6); }, cem: G => { const R = rng(8); for (let i = 0; i < 5; i++) pine(G, R, (R() - .5) * 12, -.8, (R() - .5) * 12, 7 + R() * 6); } },
  place(R, put) { for (const s of [-1, 1]) { put('jeep', s, 15.5, 30 + R() * 90, s * .5 + R(), 1.05); for (let k = 0; k < 3; k++) put('rock', s, 24 + R() * 34, k * 50 + R() * 30, R() * 6, .6 + R() * .8); for (let k = 0; k < 4; k++) put('cem', s, 60 + R() * 40, k * 40 + R() * 30, R() * 6, 1); } },
  back(G) { const o = { haze: '#ffc48c', sun: [.8, .35, .4] }; vol(G, 150, -900, 380, 260, { ...o, lo: '#4b4a6e', hi: '#7a6a86', hz: .48, crater: .04 }); vol(G, -40, -600, 170, 86, { ...o, crater: .3, lo: '#6b4f52', hi: '#a07a72', hz: .16, ridges: 22, pw: 1.3 }); vol(G, 130, -560, 95, 100, { ...o, crater: .12, lo: '#5a5a42', hi: '#8a7458', hz: .12, ridges: 26, pw: 1.25, sd: 5 }); },
  obs: { rock: () => obsRock('#3b3133', '#8c7269'), rock2: () => { const G = new Geo(); G.add(rockGeo(8, 2, .8), stone('#3b3133', '#8c7269'), 0, .2, 0, 0, 0, 0, 3, 1.5, 1.6); return [G, 2.8, 1.5]; }, jeep: () => { const G = new Geo(); jeep(G); return [G, 1.4, 2.6]; } } },

{ id: 'bali', tanah: [2, 3], name: 'Bali', prov: 'Bali', fact: 'Sawah berundaknya diairi subak, warisan dunia UNESCO.', chip: ['#5fae3d', '#c96a3f'],
  sky: ['#2f8fd6', '#9bd6ee', '#fbeccb'], sun: [-.5, .42, -.65], sunC: '#ffe9b5', sunI: 3.2, hemi: ['#d3efff', '#67793a', 1.9], fog: [90, 430], cloud: ['#ffffff', .8],
  water: { deep: '#14605e', shallow: '#57a07f', refl: .75, bank: 12 }, tune: [4, 1.15],
  h: (x, z) => { const b = bankH(x, 2.6) + ss(17, 110, x) * 42 * (.35 + fbm(x, z)); if (x < 16) return b; const s = 2.3, k = b / s, f = k - Math.floor(k); return (Math.floor(k) + ss(.72, 1, f)) * s + .3; },
  hc(h, x, z, s) { return s > .5 ? mix('#4d5a26', '#7a6a3a', tn(x, z, 8)) : h < .6 ? mix('#7c6a45', '#a99a66', .5) : mix('#4f9a32', '#d0dc5a', tn(x, Math.floor(h / 2.3) * 13 + z * .5, 20, Math.floor(h / 2.3) % 7) * 1.4 - .2); },
  strip(G, x, y, z, R) { const k = R(); k < .4 ? tuft(G, x, y, z, 1.2, 16, '#6aa336', '#e0e36a', R) : k < .62 ? palm(G, R, 9 + R() * 6, 2.6, x + 7, this.h(x + 7, z) - .5, z) : k < .85 ? fol(G, x, y + .5, z, .9 + R() * .9, 32, '#2f6a28', '#a0cc4c', R, .7) : [0, 1, 2, 3, 4, 5].forEach(j => frond(G, x, y + .2, z, j + R(), 2.3, 1.4, '#3c8030', '#c9dc5e', .32, 6)); }, sn: 64, ter: [40, 60],
  props: { gate: G => bentar(G), meru: G => meru(G, 11, 1.1), meru5: G => meru(G, 5, .9), penjor, wall: G => { G.add(box(), bhn(7, (a, b, c) => mix('#8a4a32', '#b56a48', n3(a, b * 4, c))), 0, 1, 0, 0, 0, 0, 1.2, 3.4, 16); G.add(box(), '#8f8a80', 0, 2.8, 0, 0, 0, 0, 1.7, .4, 16.4); for (const z of [-8, 0, 8]) { G.add(box(), '#b85a35', 0, 1.6, z, 0, 0, 0, 1.9, 5, 1.9); G.add(cyl(.05, 1.1, 4), '#a49d90', 0, 5, z, 0, PI / 4, 0, 1, 2, 1); } } },
  place(R, put) { for (const s of [-1, 1]) { put('gate', s, 13.2, 100, 0, 1.15, 0); put('wall', s, 16.6, 88, 0, 1, 1); put('wall', s, 16.6, 72, 0, 1, 1); put(s > 0 ? 'meru' : 'meru5', s, 24, 40 + R() * 8, 0, 1.1, 2.4); put(s < 0 ? 'meru' : 'meru5', s, 26, 128 + R() * 8, 0, 1.1, 2.4); for (let k = 0; k < 4; k++) put('penjor', s, 15, k * 20 + 6, 0, 1, 1); } },
  back(G) { const o = { haze: '#fbeccb', sun: [-.7, .5, .5] }; vol(G, 40, -820, 430, 290, { ...o, haze: '#c4dfe6', lo: '#4a7a5c', hi: '#6c7480', hz: .2, crater: .05 }); vol(G, -330, -800, 270, 130, { ...o, haze: '#c4dfe6', lo: '#4a7a5c', hi: '#6d8a72', hz: .48, sd: 3 }); ridge(G, -560, 48, 1300, '#4f8a42', '#fbeccb', .28, 6); },
  obs: { rock: () => obsRock('#4e4c46', '#a19b8d', '#7ba33e'), boat: () => obsBoat('#1f7fa8', '#ffe07a'), shrine: () => { const G = new Geo(); G.add(box(), '#8f8a80', 0, .4, 0, 0, 0, 0, 2.2, 2, 2.2); G.add(box(), '#b85a35', 0, 1.9, 0, 0, 0, 0, 1.4, 1.4, 1.4); G.add(cyl(.1, 1, 4), '#2b2422', 0, 3.1, 0, 0, PI / 4, 0, 1.6, 1.1, 1.6); return [G, 1.2, 3.4]; } } },

{ id: 'kalimantan', tanah: [3, 3], name: 'Hutan Kalimantan', prov: 'Kalimantan Tengah', fact: 'Tanjung Puting, rumah bagi salah satu populasi orangutan liar terbesar.', chip: ['#1f4a33', '#8fb28a'], mist: ['#c6d8cc', .55],
  sky: ['#8fa8a0', '#b9ccc2', '#c6d6ca'], sun: [.1, .6, -.75], sunC: '#eef6dc', sunI: 2, hemi: ['#cfe3d8', '#2e3b24', 1.7], fog: [18, 235], cloud: ['#dfe9e2', .3],
  water: { deep: '#18281f', shallow: '#3f4c30', refl: .95, bank: 11.6 }, tune: [0, .88],
  h: (x, z) => bankH(x, 2.2) + ss(15, 60, x) * 7 * fbm(x, z), hc: (h, x, z) => h < .5 ? mix('#33291c', '#5d4c34', tn(x, z, 8)) : mix('#1f3d1c', '#5c7a30', fbm(x, z, 1) * 1.5 - .3),
  strip(G, x, y, z, R) { const k = R(); if (k < .45) for (let j = 0; j < 8; j++) frond(G, x, y + .3, z, j * .8 + R(), 2.6 + R() * 1.6, 1.5, '#1e4d22', '#8ebb46', .2, 7); else if (k < .8) fol(G, x, y + 1, z, 1.4 + R() * 1.7, 44, '#12301a', '#5f9438', R, .8); else G.add(tube([[x + 4, y + 2.4, z], [x + 1, y + 1.5, z + 1], [x - 1.6, -.9, z + 1.6]], [.5, .16], 8, 6), bark('#2b241b', '#6e5c44', '#5f7a35')); }, sn: 84,
  props: { arch: G => arch(G, rng(2)), arch2: G => arch(G, rng(13)), tree: G => jungle(G, rng(5), 30), tree2: G => jungle(G, rng(8), 38), klotok: G => { hull(G, 7, 1.6, 1.2, '#2d6d84', '#f0c04b', 1.3); G.add(box(), '#e9e1cb', 0, 3.6, 1, 0, 0, 0, 3, .2, 8); for (const x of [-1.3, 1.3]) for (const z of [-2.6, 1, 4.6]) G.add(cyl(.08, .08, 5), '#d9cfb4', x, 2.4, z, 0, 0, 0, 1, 2.5, 1); G.add(box(), '#3f8c6a', 0, 1.8, 1.6, 0, 0, 0, 2.4, 1, 5); } },
  place(R, put, i) { put('arch', R() < .5 ? 1 : -1, 0, 28, 0, 1, 0); put('arch2', R() < .5 ? 1 : -1, 0, 112, 0, 1.08, 0); for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) put(R() < .5 ? 'tree' : 'tree2', s, 19 + R() * 7, k * 20 + R() * 9, R() * 6, .8 + R() * .3); for (let k = 0; k < 6; k++) put('tree2', s, 36 + R() * 18, k * 27 + R() * 9, R() * 6, 1.1); } put('klotok', i % 2 ? 1 : -1, 14.4, 72, .08, .9, 0); },
  back(G) { ridge(G, -500, 90, 1100, '#7f9a8b', '#c6d6ca', .5, 4); },
  obs: { log: obsLog, rock: () => obsRock('#33352c', '#7c7c68', '#648a35'), stump: () => { const G = new Geo(), R = rng(2); G.add(warp(new T.CylinderGeometry(1, 1.5, 3, 12, 3), p => { const a = Math.atan2(p.z, p.x), k = 1 + .2 * Math.sin(a * 4); p.x *= k; p.z *= k; }), bark('#2b221a', '#6b563f', '#6e9038'), 0, .5, 0); fol(G, .3, 2.2, 0, .8, 28, '#1f4d20', '#93bd48', R, .6); return [G, 1.5, 2.2]; } } },

{ id: 'toraja', tanah: [2, 0], name: 'Tana Toraja', prov: 'Sulawesi Selatan', fact: 'Tongkonan, rumah adat beratap perahu yang selalu menghadap utara.', chip: ['#c25638', '#7fa65a'],
  sky: ['#4a86c8', '#a9cfe6', '#efe9dc'], sun: [.5, .45, -.6], sunC: '#fff0d0', sunI: 3, hemi: ['#d8e8f5', '#5f6b3a', 1.9], fog: [80, 420], cloud: ['#ffffff', .9], mist: ['#ffffff', .25],
  water: { deep: '#2f5648', shallow: '#7a8f5e', refl: .75, bank: 12 }, tune: [1, 1.02],
  h: (x, z) => bankH(x, 2.7) + ss(20, 60, x) * 9 * fbm(x, z) + ss(48, 66, x + 22 * (tn(x, z, 40, 3) - .5)) * 34 * (.5 + tn(x, z, 20, 8)), hc: (h, x, z, s) => s > .62 ? mix('#7f7d72', '#cfc8b4', tn(x, h * 3, 8)) : h < .5 ? mix('#7b6442', '#a98f60', .5) : mix('#417a30', '#a9c04e', fbm(x, z, 2) * 1.5 - .3),
  strip(G, x, y, z, R) { const k = R(); k < .35 ? fol(G, x, y + .6, z, 1 + R(), 34, '#26562a', '#8db546', R, .75) : k < .6 ? tuft(G, x, y, z, 1.4, 16, '#6a9836', '#d3d56a', R) : k < .75 ? [0, 1, 2, 3, 4, 5, 6].forEach(j => { G.add(tube([[x + 3, y, z], [x + 3 + Math.cos(j) * .8, y + 6, z + Math.sin(j) * .8], [x + 3 + Math.cos(j) * 3.6, y + 10 + j * .3, z + Math.sin(j) * 3.6]], [.13, .04], 6, 4), '#a5a24c'); fol(G, x + 3 + Math.cos(j) * 2.7, y + 9, z + Math.sin(j) * 2.7, 1, 14, '#4a7a2c', '#b9cc58', R, .8); }) : frond(G, x, y + .4, z, R() * 6, 2.6, 1.6, '#3c8030', '#c9dc5e', .36, 6); }, sn: 66,
  props: { tong: G => house(G, 'toraja'), lum: G => { const g = new Geo(); house(g, 'toraja'); g.p = g.p.map((q, i) => q * (i % 3 == 1 ? .72 : .55)); Object.assign(G, { p: g.p, n: g.n, c: g.c, u: g.u, l: g.l }); }, trees: G => { const R = rng(16); for (let i = 0; i < 5; i++) { const x = (R() - .5) * 16, z = (R() - .5) * 14; G.add(cyl(.3, .55, 7), '#57422e', x, 3, z, 0, 0, 0, 1, 9, 1); for (let j = 0; j < 3; j++) fol(G, x + (R() - .5) * 4, 7 + R() * 4, z + (R() - .5) * 4, 2.6 + R(), 46, '#1f4a24', '#7ba63f', R, .8); } } },
  place(R, put) { for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) { put('tong', s, 24, k * 13 + (s > 0 ? 14 : 74), PI / 2 + s * .5, 1.1); if (k % 2) put('lum', s, 15.6, k * 13 + (s > 0 ? 14 : 74), PI / 2 + s * .5, 1); } for (let k = 0; k < 5; k++) put('trees', s, 38 + R() * 26, k * 32 + R() * 12, R() * 6, .9 + R() * .4); } },
  back(G) { ridge(G, -720, 170, 1500, '#5f8a92', '#efe9dc', .52, 9); ridge(G, -610, 105, 1400, '#5a7f5e', '#efe9dc', .36, 15); ridge(G, -530, 50, 1300, '#4d7a42', '#efe9dc', .22, 21); },
  obs: { rock: () => obsRock('#5d5b52', '#b5ae9c', '#7ea342'), log: obsLog, buffalo: () => { const G = new Geo(), c = (x, y, z, a, b) => mix('#2f2b2c', '#6d6462', b * .5 + .3); G.add(sph(12), c, 0, .9, 0, 0, 0, 0, 1, .95, 1.9); G.add(sph(10), c, 0, 1.5, 2, .3, 0, 0, .52, .55, .85); G.add(sph(8), '#d8a9a0', 0, 1.25, 2.75, 0, 0, 0, .34, .26, .2); G.add(tube([[-1.7, 2.3, 1.5], [-1.1, 1.9, 1.6], [0, 1.95, 1.7], [1.1, 1.9, 1.6], [1.7, 2.3, 1.5]], t => .05 + .13 * Math.sin(PI * t), 14, 6), '#d9cdb2'); return [G, 1.3, 1.9]; } } },

{ id: 'komodo', tanah: [2, 8], name: 'Labuan Bajo', prov: 'Nusa Tenggara Timur', fact: 'Gerbang ke Pulau Komodo, Pulau Padar, dan pantai berpasir merah muda.', chip: ['#1aa3b8', '#d9b15c'],
  sky: ['#2a62b8', '#f3a98a', '#ffd3a8'], sun: [-.38, .26, -.86], sunC: '#ffcf95', sunI: 3.3, hemi: ['#ffd9c6', '#8a6b48', 1.8], fog: [110, 480], cloud: ['#ffe3d0', .65],
  water: { deep: '#0c5f80', shallow: '#4fc6b8', refl: .7, bank: 12.4 }, tune: [2, 1.08],
  h: (x, z) => bankH(x, 2) + ss(17, 80, x) * 58 * Math.pow(1 - Math.abs(tn(x, z, 40, 2) * 2 - 1), 1.3) * (.55 + .5 * tn(x, z, 20, 3)), hc: (h, x, z, s) => h < 1.3 ? mix('#f2a9a0', '#ffd9c9', tn(x, z, 8)) : s > .85 ? mix('#8a6a48', '#b8925f', tn(x, z, 8)) : mix('#a98a3f', '#ecc876', fbm(x, z, 2) * 1.5 - .3 + h * .004),
  strip(G, x, y, z, R) { const k = R(); k < .6 ? tuft(G, x + 3, this.h(x + 3, z), z, 1.2, 18, '#a88a3c', '#f2d488', R) : k < .8 ? fol(G, x + 5, this.h(x + 5, z) + .5, z, .9 + R(), 30, '#4a5a26', '#a3a548', R, .7) : G.add(rockGeo(R() * 9 | 0, 1, .7), stone('#6a5340', '#b99a76'), x, y, z, 0, R() * 6, 0, .5 + R()); }, sn: 84,
  props: { ship: phinisi, komodo, lontar: G => { const R = rng(4); for (let i = 0; i < 3; i++) { const x = (i - 1) * 4, z = R() * 6, h = 9 + R() * 4; G.add(cyl(.22, .32, 7), '#6b5a48', x, h / 2, z, 0, 0, 0, 1, h + 1, 1); for (let j = 0; j < 16; j++) frond(G, x, h, z, j * .82, 2.3, 1.8 - j * .16, '#4a6a2c', '#a8b04c', .45, 5); } } },
  place(R, put, i) { const s = i % 2 ? 1 : -1; put('ship', s, 19, 36, .15, .85, 0); put('ship', -s, 21, 118, -.2, .95, 0); for (const q of [-1, 1]) { put('komodo', q, 15.8, 70 + R() * 12, q * .7, 1.25); for (let k = 0; k < 4; k++) put('lontar', q, 23 + R() * 14, k * 40 + R() * 20, R() * 6, .9); } },
  back(G) { ridge(G, -740, 130, 1500, '#7a7a96', '#ffd3a8', .5, 31); ridge(G, -600, 80, 1400, '#a0805a', '#ffd3a8', .36, 36); },
  obs: { rock: () => obsRock('#5f4c3c', '#b59676'), boat: () => obsBoat('#e8e2d2', '#1aa3b8'), buoy: obsBuoy } },

{ id: 'rajaampat', tanah: [2, 0], name: 'Raja Ampat', prov: 'Papua Barat Daya', fact: 'Pusat keanekaragaman laut dunia, dengan ratusan pulau karst.', chip: ['#19c3c0', '#2f7a3b'],
  sky: ['#1c78d6', '#74c6f2', '#dff4f3'], sun: [-.4, .62, -.55], sunC: '#fff6da', sunI: 3.2, hemi: ['#d0f0ff', '#5fa39a', 2.1], fog: [120, 480], cloud: ['#ffffff', .85],
  water: { deep: '#057a98', shallow: '#3fe0cf', refl: .55, bank: 24, reef: 1 }, tune: [4, 1.06],
  props: { k1: G => karst(G, rng(1), 7, 15, 1), k2: G => karst(G, rng(2), 11, 24, 4), k3: G => karst(G, rng(3), 5, 9, 8), k4: G => karst(G, rng(4), 14, 36, 11), hut, isle: G => { const R = rng(5); G.add(sph(18), (x, y) => mix('#f7e7bd', '#ffffff', y), 0, -.5, 0, 0, 0, 0, 9, 1.4, 6); for (let i = 0; i < 5; i++) palm(G, R, 7 + R() * 5, 3, (R() - .5) * 9, .4, (R() - .5) * 6); for (let i = 0; i < 5; i++) fol(G, (R() - .5) * 9, 1, (R() - .5) * 5, 1.1, 28, '#2a6a30', '#a4d052', R, .7); } },
  place(R, put) { const k = ['k1', 'k2', 'k3', 'k4']; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) put(k[R() * 3 | 0], s, 25 + R() * 9, i * 27 + R() * 9, R() * 6, .85 + R() * .35, 0); for (let i = 0; i < 4; i++) put(R() < .6 ? 'k4' : 'k2', s, 54 + R() * 42, i * 40 + R() * 16, R() * 6, 1 + R() * .5, 0); put('isle', s, 24, 74 + s * 26, R() * 6, 1, 0); put('hut', s, 19.5, 30 + R() * 90, s * .4, 1, 0); } },
  back(G) { ridge(G, -760, 140, 1500, '#4f97a5', '#dff4f3', .5, 41); ridge(G, -620, 80, 1400, '#3c8570', '#dff4f3', .36, 47); },
  obs: { rock: () => obsRock('#6b6754', '#d2c8aa', '#5fa03e'), boat: () => obsBoat('#f2f2ea', '#19b3b0'), buoy: obsBuoy } },
];

function terrain(r) { const [nx, nz] = r.ter || [26, 40], g = surf(nx, nz, (a, b) => { const x = 11.2 + Math.pow(a, 1.7) * 150, z = -b * CH; return [x, r.h(x, z), z]; }), P = g.attributes.position, N = g.attributes.normal, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), e = .7; const dx = (r.h(x + e, z) - r.h(x - e, z)) / 2 / e, dz = (r.h(x, z + e) - r.h(x, z - e)) / 2 / e; v.set(-dx, 1, -dz).normalize(); N.setXYZ(i, v.x, v.y, v.z); const k = r.hc(y, x, z, 1 - v.y * v.y); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('lay', new T.BufferAttribute(new Float32Array(P.count).fill(20), 1)); g.computeBoundingSphere(); return g; }

/* menyiapkan wilayah sedikit demi sedikit supaya portal tidak tersendat */
const ready = {};
function prep(i) {
  if (ready[i]) return ready[i]; const r = R9[i], o = ready[i] = { r, geo: {}, obs: {}, q: [] };
  const G = f => { const g = new Geo(); f(g); return g.done(); };
  if (r.h) o.q.push(() => o.ter = terrain(r)); if (r.strip) o.q.push(() => o.strip = strip(r, r.sn, r.strip.bind(r)).done());
  for (const k in r.props) o.q.push(() => o.geo[k] = G(r.props[k])); o.q.push(() => o.back = G(g => r.back(g)));
  for (const k in r.obs) o.q.push(() => { const [g, w, h] = r.obs[k](); o.obs[k] = { g: g.done(), w, h }; });
  o.step = () => { const f = o.q.shift(); f && f(); return o.q.length; }; o.finish = () => { while (o.q.length) o.step(); return o; };
  o.free = () => { [...Object.values(o.geo), o.ter, o.strip, o.back, ...Object.values(o.obs).map(x => x.g)].forEach(g => g && g.dispose()); delete ready[i]; }; return o;
}
/* foto (foto.jpg) + empat gambar daun yang dilukis di kanvas, jadi satu susunan tekstur */
async function photos() {
  const N = 512, K = 18, D = new Uint8Array(N * N * 4 * K).fill(128); for (let i = 3; i < D.length; i += 4) D[i] = 255;
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d', { willReadFrequently: true });
  try { const q = await fetch('foto.jpg'); if (!q.ok) throw 0; const im = await createImageBitmap(await q.blob()); for (let k = 0; k < 14; k++) { x.drawImage(im, 0, k * N, N, N, 0, 0, N, N); D.set(x.getImageData(0, 0, N, N).data, (k < 9 ? k : k + 4) * N * N * 4); } } catch (e) { console.warn('foto.jpg tidak termuat'); }
  const R = rng(21), g = (v, w = 0) => `rgb(${(v + w * .6) * 255 | 0},${v * 255 | 0},${(v - w) * 255 | 0})`;
  const leaf = (a, b, ang, L, w, v) => { x.save(); x.translate(a, b); x.rotate(ang); const q = x.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, g(v * .78)); q.addColorStop(.49, g(v)); q.addColorStop(.52, g(v * 1.22, .04)); q.addColorStop(1, g(v * .92)); x.fillStyle = q; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(w * 1.3, L * .3, w * .8, L * .75, 0, L); x.bezierCurveTo(-w * .8, L * .75, -w * 1.3, L * .3, 0, 0); x.fill(); x.strokeStyle = g(v * 1.3, .05); x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, L * .92); x.stroke(); x.restore(); };
  const art = [() => { x.strokeStyle = g(.24); for (let i = 0; i < 9; i++) { x.lineWidth = 5; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.cos(i * .7) * 170, 256 + Math.sin(i * .7) * 170); x.stroke(); } for (let i = 0; i < 230; i++) { const t = i / 230, a = R() * 6.28, d = Math.sqrt(R()) * 196, b = 256 + Math.cos(a) * d, c = 256 + Math.sin(a) * d; leaf(b, c, a - PI / 2 + (R() - .5) * 1.5, 34 + R() * 24, 8 + R() * 6, .24 + t * .3 + R() * .1); } },
    () => { for (let i = 0; i < 74; i++) { const t = i / 74, y = 506 - t * 480, l = 240 * Math.sin(PI * (t * .8 + .17)); for (const s of [-1, 1]) leaf(256, y, PI + s * (1.25 - t * .75) + (R() - .5) * .1, l, 6.5, .36 + R() * .2); } x.fillStyle = g(.66, .08); x.fillRect(252, 14, 8, 498); },
    () => { for (let i = 0; i < 120; i++) { const b = 150 + R() * 212, e = b + (R() - .5) * 330, h = 200 + R() * 290, w = 4 + R() * 4; x.fillStyle = g(.26 + i / 120 * .32 + R() * .08, .02); x.beginPath(); x.moveTo(b - w, 512); x.quadraticCurveTo(b - w, 512 - h * .6, e, 512 - h); x.quadraticCurveTo(b + w, 512 - h * .55, b + w, 512); x.fill(); } },
    () => { const tw = (a, b, c, L, n) => { x.strokeStyle = g(.22); x.lineWidth = 5; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.sin(c) * L, b - Math.cos(c) * L); x.stroke(); for (let i = 0; i < n; i++) { const t = i / n, p = a + Math.sin(c) * L * t, q = b - Math.cos(c) * L * t; for (const s of [-1, 1]) { const k = c + s * (.7 + R() * .4), l = 34 + R() * 16; x.strokeStyle = g(.28 + R() * .34); x.lineWidth = 3; x.beginPath(); x.moveTo(p, q); x.lineTo(p + Math.sin(k) * l, q - Math.cos(k) * l); x.stroke(); } } }; for (let i = 0; i < 8; i++) for (const s of [-1, 1]) tw(256, 500 - i * 54, s * (1.1 - i * .06), 225 - i * 21, 30); tw(256, 510, 0, 460, 60); }];
  art.forEach((f, k) => { x.clearRect(0, 0, N, N); f(); const d = x.getImageData(0, 0, N, N).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 12) { d[i] = 105; d[i + 1] = 110; d[i + 2] = 95; d[i + 3] = 0; } for (let y = 0; y < N; y++) D.set(d.subarray(y * N * 4, (y + 1) * N * 4), ((9 + k) * N * N + (N - 1 - y) * N) * 4); });
  const t = new T.DataArrayTexture(D, N, N, K); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
return { photos, bhn, surf, box, cyl, sph, palm, frond, tuft, hull, jeep, rockGeo, n3, list: R9, prep, rng, noiseTex, Geo, tube, lathe, C, mix, tmp, fol, CH, clamp, lerp, ss, stone };
})();

/* Gerak orang: rekaman manusia asli (CMU Motion Capture) dicampur menurut kecepatan, ditambah pose buatan untuk bagian atas. */
const KotaGerak = (() => {
const T = THREE, { clamp, lerp, ss } = World, PI = Math.PI, N = 18, W = 75; let D, K = {}, LK, J = [];
const load = async () => { if (D) return; const o = await fetch('gerak.json').then(r => { if (!r.ok) throw 0; return r.json(); }), s = atob(o.b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); D = new Int16Array(a.buffer); let m = 0; for (const c of o.klip) { c.o = m; m += c.n * W; K[c.id] = c; if (c.id.startsWith('joget')) J.push(c); } LK = ['jalan1', 'jalan2', 'jalan3', 'joging', 'lari'].map(i => K[i]); };
const VK = [.74, 1.25, 2.03, 2.84, 3.52], LL = [.92, 1.41, 1.78, 2.27, 2.58];
const panjang = v => { if (v < VK[0]) return lerp(.45, LL[0], v / VK[0]); for (let i = 1; i < 5; i++) if (v < VK[i]) return lerp(LL[i - 1], LL[i], (v - VK[i - 1]) / (VK[i] - VK[i - 1])); return LL[4] + (v - VK[4]) * .46; }, langkah = v => v / panjang(v) * 2 * PI;
const TG = new Float32Array(W), ACC = new Float32Array(W), e1 = new T.Euler(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
/* tambahkan klip c pada waktu u (0..1) dengan bobot w ke ACC */
function tambah(c, u, w, mulai) { if (w <= 0) return; u -= Math.floor(u); const f = u * c.n, i = f | 0, k = f - i, a = c.o + i % c.n * W, b = c.o + (i + 1) % c.n * W; if (mulai) ACC.fill(0);
  for (let n = 0; n < N; n++) { const x = a + n * 4, y = b + n * 4, z = n * 4; let d = 0, s = 0; for (let j = 0; j < 4; j++) d += D[x + j] * D[y + j]; const g = d < 0 ? -k : k; let r0 = D[x] * (1 - k) + D[y] * g, r1 = D[x + 1] * (1 - k) + D[y + 1] * g, r2 = D[x + 2] * (1 - k) + D[y + 2] * g, r3 = D[x + 3] * (1 - k) + D[y + 3] * g; s = ACC[z] * r0 + ACC[z + 1] * r1 + ACC[z + 2] * r2 + ACC[z + 3] * r3; const m = (s < 0 ? -w : w) / 32767; ACC[z] += r0 * m; ACC[z + 1] += r1 * m; ACC[z + 2] += r2 * m; ACC[z + 3] += r3 * m; }
  for (let j = 72; j < 75; j++) ACC[j] += (D[a + j] * (1 - k) + D[b + j] * k) * w / 8000; }
const jam = () => performance.now() / 1000;
/* t = fase langkah, s = kecepatan m/dtk, act = keadaan, k = laju peralihan */
function pose(q, act, t, s, k = 1) {
  const b = q.b, now = jam(), of = q.of ??= Math.random() * 50, py = q.py, sk = py / .93; if (q.act !== act) { q.act = act; q.bl = 0; } const dt = Math.min(.05, now - (q.tm || now)); q.tm = now; q.bl = k == 1 ? 1 : Math.min(1, q.bl + dt * 3.4); const kk = q.bl >= 1 ? 1 : clamp(1 - Math.exp(-dt * lerp(7, 40, q.bl * q.bl)), 0, 1);
  let hx = 0, hy = 0, hz = 0, rx = 0, gy = 0, gz = 0; const S = (i, x, y = 0, z = 0, w = 1) => { q1.setFromEuler(e1.set(x, y, z)); const j = i * 4; if (w < 1) { q2.fromArray(TG, j).slerp(q1, w); q2.toArray(TG, j); } else q1.toArray(TG, j); }, R = (i, x, y = 0, z = 0) => { q1.setFromEuler(e1.set(x, y, z)); const j = i * 4; q2.fromArray(TG, j).multiply(q1).toArray(TG, j); };
  if (act == 'duduk' || act == 'motor' || act == 'tidur' || act == 'jatuh' || act == 'lesehan') { for (let i = 0; i < N; i++) S(i, 0);
    if (act == 'lesehan') { const n = Math.sin(now * .9 + of) * .02; S(1, .16 + n); S(13, .1); S(2, -.16, Math.sin(now * .31 + of) * .25); for (const [u, l, e] of [[3, 7, 1], [5, 9, -1]]) { S(l, -1.42, e * .75, e * .3); S(l + 1, 2.25); S(u, -.42, 0, e * .16); S(u + 1, -.62, 0, -e * .3); } }
    else if (act == 'duduk' || act == 'motor') { const m = act == 'motor'; S(1, m ? .14 : .03); S(13, m ? .12 : 0); S(2, m ? -.2 : 0); for (const [u, l, e, f] of [[3, 7, 1, 11], [5, 9, -1, 12]]) { S(u, m ? -.92 : -.38, 0, e * .1); S(u + 1, m ? -.3 : -.95); S(l, -1.45, 0, e * (m ? .28 : .06)); S(l + 1, m ? 1.55 : 1.35); S(f, m ? -.1 : .1); } if (!m) { const n = Math.sin(now * .9 + of) * .02; S(1, .03 + n); S(2, -n, Math.sin(now * .31 + of) * .22); } }
    else { const z = act == 'tidur'; rx = -PI / 2; gy = z ? .62 : .12; gz = -.85; S(2, z ? .15 : 0, z ? 0 : .5); S(3, z ? -.1 : -.1, 0, .25); S(5, z ? -.1 : -.9, 0, -.35); S(4, -.2); S(6, -.4); S(7, -.08, 0, .1); S(9, z ? -.05 : -.5, 0, -.08); S(8, .1); S(10, z ? .1 : .8); S(11, .35); S(12, .35); if (z) S(13, Math.sin(now * 1.4) * .02); } }
  else {
    const w = ss(.02, .62, s), u = t / (2 * PI), dm = K[q.o && (q.o.wajah || 0) % 2 ? 'diam2' : 'diam1'], jg = act == 'joget'; ACC.fill(0);
    if (jg) { const c = J[(q.jg || 0) % J.length]; tambah(c, (now + (q.jt ?? of)) / c.d * (q.jl || 1), 1); }
    else { if (w < 1) act == 'bicara' ? tambah(K.bicara, (now + of) / K.bicara.d, 1 - w) : tambah(dm, (now + of) / dm.d, 1 - w); if (w > 0) { let i = 0; while (i < 3 && s > VK[i + 1]) i++; const f = clamp((s - VK[i]) / (VK[i + 1] - VK[i]), 0, 1); tambah(LK[i], u, w * (1 - f)); tambah(LK[i + 1], u, w * f); } }
    for (let i = 0; i < N; i++) { const j = i * 4, l = 1 / (Math.hypot(ACC[j], ACC[j + 1], ACC[j + 2], ACC[j + 3]) || 1); for (let n = 0; n < 4; n++) TG[j + n] = ACC[j + n] * l; } hx = ACC[72] * sk; hy = ACC[73] * sk; hz = ACC[74] * sk;
    R(1, (q.lx || 0) * .6, 0, -(q.lz || 0)); R(13, (q.lx || 0) * .4); if (q.tl) R(2, 0, q.tl); for (const [i, e] of [[16, 1], [17, -1]]) S(i, -.1, e * -.75, e * -.05);
    if (act == 'pukul') { const f = clamp(q.pt || 0, 0, 1), e = Math.sin(f * PI) ** .8, h = q.ph ? 5 : 3, o = q.ph ? 3 : 5, m = h == 3 ? 1 : -1; S(h, -.6 - e * 1.05, 0, -m * e * .12); S(h + 1, -1.7 + e * 1.65); S(o, -.75); S(o + 1, -1.9); R(1, .06 + e * .08, -m * e * .3); R(13, 0, -m * e * .35); }
    else if (act == 'siaga') { S(3, -.75 + Math.sin(now * 5) * .05); S(4, -1.85); S(5, -.85 - Math.sin(now * 5) * .05); S(6, -1.8); }
    else if (act == 'takut') { S(3, -2.4, 0, .4); S(5, -2.4, 0, -.4); S(4, -.6); S(6, -.6); }
    else if (act == 'lambai') { S(5, -.25, 0, -2.25 + Math.sin(now * 8) * .1); S(6, -.35, 0, -.35 + Math.sin(now * 8) * .4); }
    else if (act == 'peluk' || act == 'cium') { const c = act == 'cium', n = Math.sin(now * 1.1 + of) * .025, at = q.sisi ? 1 : 0; // sisi 0: lengan bawah melingkar pinggang, sisi 1: lengan di pundak
      if (at) { S(3, -1.42 + n, 0, .2); S(4, -.62, 0, -.75); S(5, -1.5 - n, 0, -.2); S(6, -.55, 0, .75); } else { S(3, -.72 + n, 0, .3); S(4, -.72, 0, -1.02); S(5, -.8 - n, 0, -.3); S(6, -.68, 0, 1.02); }
      R(1, c ? .06 : .05, 0, n); S(13, c ? .05 + n : .06 + n); S(2, c ? (q.tinggiB || 0) * .9 : .12 + n, c ? 0 : q.sisi ? .55 : -.45, c ? (q.sisi ? .22 : -.2) : q.sisi ? .16 : -.2); }
    else if (act == 'gandeng') { S(3, -.12, 0, .22); S(4, -.35); } }
  for (let i = 0; i < N; i++) { q1.fromArray(TG, i * 4); kk >= 1 ? b[i].quaternion.copy(q1) : b[i].quaternion.slerp(q1, kk); }
  const p = b[0].position; p.x += (hx - p.x) * kk; p.y += (py + hy - p.y) * kk; p.z += (q.z0 + hz - p.z) * kk; q.m.rotation.x += (rx - q.m.rotation.x) * kk; q.m.position.y += (gy - q.m.position.y) * kk; q.m.position.z += (gz - q.m.position.z) * kk;
}
return { load, pose, langkah, panjang, get joget() { return J.length; } };
})();

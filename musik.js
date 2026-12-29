/* Pemutar musik. Enam lagu asli; tiap berkas berisi satu putaran dengan 0,2 detik sambungan di kedua ujung. */
const Musik = (() => {
const LAGU = [
  { n: 'Jalanan Selatan', g: 'Hip-hop', bpm: 90, bar: 24, sw: .17 }, { n: 'Malam Neon', g: 'Trap', bpm: 142, bar: 32, sw: 0 }, { n: 'Kopi Sore', g: 'Lo-fi', bpm: 78, bar: 16, sw: .2 },
  { n: 'Goyang Pantura', g: 'Koplo', bpm: 134, bar: 32, sw: 0 }, { n: 'Ombak Pagi', g: 'Tropical house', bpm: 112, bar: 24, sw: 0 }, { n: 'Braga Malam', g: 'Funk', bpm: 108, bar: 24, sw: .1 } ];
let ac, out, kini = null, sibuk = 0, pilihan = -2, ingin = 0, habis = 0, urut = [], simpan = {};
const acak = () => { if (!urut.length) urut = LAGU.map((_, i) => i).sort(() => Math.random() - .5); if (kini && urut[0] == kini.n) urut.push(urut.shift()); return urut.shift(); };
async function putar(n) { if (sibuk) return; sibuk = 1; try { let b = simpan[n]; if (!b) { const r = await fetch(`lagu-${n}.mp3`); if (!r.ok) throw 0; b = await ac.decodeAudioData(await r.arrayBuffer()); simpan = { [n]: b }; } const lama = LAGU[n].bar * 240 / LAGU[n].bpm; const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = .2 + lama; s.connect(g); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (kini ? 1.4 : .5)); s.start(t + .02, .2); if (kini) { kini.g.gain.cancelScheduledValues(t); kini.g.gain.setValueAtTime(1, t); kini.g.gain.linearRampToValueAtTime(0, t + 1.4); kini.s.stop(t + 1.5); } kini = { n, s, g }; habis = t + lama * 2 - .7; M.baru && M.baru(LAGU[n]); } catch (e) { habis = ac.currentTime + 20; } sibuk = 0; }
const M = { LAGU, baru: null, get kini() { return kini && LAGU[kini.n]; },
  // p: -1 acak, 0..5 lagu tertentu; v: besar suara
  jalan(ctx, tujuan, p, v) { if (!ac) { ac = ctx; out = ac.createGain(); out.gain.value = 0; out.connect(tujuan); } if (v != ingin) { ingin = v; out.gain.setTargetAtTime(v, ac.currentTime, .25); } if (sibuk || !v) return; if (p != pilihan) { const lama = pilihan; pilihan = p; if (p >= 0 ? !kini || kini.n != p : !kini || lama == -2) putar(p >= 0 ? p : acak()); } else if (!kini && ac.currentTime > habis || p < 0 && kini && ac.currentTime > habis) putar(p >= 0 ? p : acak()); },
  diam() { if (ac && ingin) { ingin = 0; out.gain.setTargetAtTime(0, ac.currentTime, .12); } } };
return M;
})();

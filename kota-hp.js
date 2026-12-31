/* Ponsel di dalam permainan: bilah status, layar utama, aplikasi, dan tombol navigasi.
   Isi tiap aplikasi datang dari kota.js lewat A.TAB; berkas ini hanya mengurus tampilannya. */
const KotaHP = A => {
const { D, $ } = A, el = $('hape'), isi = $('isi'), esc = t => String(t).replace(/[<>&"]/g, c => '&#' + c.charCodeAt(0) + ';');
/* [judul, warna, gambar ikon 24x24] */
const APP = {
  Misi: ['Misi', '#e8710a', '<path d="M6 21V4h11l-2 4 2 4H6"/>'],
  Kerja: ['Kerja', '#0b57d0', '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>'],
  Kampus: ['Kampus', '#6750a4', '<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5"/>'],
  Peta: ['Peta', '#188038', '<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>'],
  Hati: ['Kontak', '#d0386b', '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.500-7 14.500-7 16 0"/>'],
  Ngedate: ['NgedateApp', '#e0245e', '<path d="M12 20.500S3.500 15 3.500 9A4.500 4.500 0 0 1 12 6.700 4.500 4.500 0 0 1 20.500 9c0 6-8.500 11.500-8.500 11.500z"/><path d="M8.500 11.500h2l1.500-2.500 1.500 4 1-1.500h1.500"/>'],
  Tas: ['Tas', '#8d5524', '<path d="M5 8h14l1 12H4zM8.500 8V7a3.500 3.500 0 0 1 7 0v1"/>'],
  Dompet: ['Dompet', '#00796b', '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M21 10.500h-5a2 2 0 0 0 0 4h5"/>'],
  Cuaca: ['Cuaca', '#0288d1', '<circle cx="9" cy="8.500" r="3.500"/><path d="M8 19h9.500a3.500 3.500 0 0 0 0-7 5 5 0 0 0-9.500 1.500A2.800 2.800 0 0 0 8 19z"/>'],
  Musik: ['Musik', '#b3261e', '<circle cx="7" cy="18" r="2.600"/><circle cx="17" cy="16" r="2.600"/><path d="M9.600 18V6l10-2v12"/>'],
  Kamera: ['Kamera', '#3c4043', '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8.500 7l1.500-3h4l1.500 3"/><circle cx="12" cy="13.500" r="3.500"/>'],
  Online: ['Bareng', '#7b1fa2', '<circle cx="9" cy="9" r="3.200"/><path d="M2.500 19c1-5.500 12-5.500 13 0M15.500 6a3 3 0 0 1 0 6M18 14.500c2 .600 3.200 2.200 3.500 4.500"/>'],
  Lainnya: ['Setelan', '#5f6368', '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>'],
  Trik: ['Trik', '#c2185b', '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'] };
const DOCK = ['Hati', 'Peta', 'Kamera', 'Musik'], svg = (p, k = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${k}">${p}</svg>`;
const ikon = k => `<button data-t="${k}" class="ap"><i style="--w:${APP[k][1]}">${svg(APP[k][2])}</i><span>${APP[k][0]}</span></button>`;
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], dua = n => String(n).padStart(2, '0'), jam = () => `${dua(Math.floor(D.jam) % 24)}.${dua(Math.floor(D.jam % 1 * 60))}`;
let app = null, terakhir = [], foto = [], timer = 0;
const wall = () => { const j = D.jam, [a, b, g1, g2, g3, m] = j < 5 || j > 18.6 ? ['#0d1238', '#3b3478', '#2a2c62', '#1c2050', '#11153a', '#f4f0d8'] : j < 7.5 || j > 16.6 ? ['#5a4fa0', '#ffb27a', '#a4638d', '#74477e', '#472f63', '#ffe6a8'] : ['#3f8fe0', '#cfeaf7', '#7fb2cf', '#3f8a78', '#24604f', '#fff6cf'];
  return `<svg class="wall" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="wl" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".8" stop-color="${b}"/></linearGradient></defs><path fill="url(#wl)" d="M0 0h400v800H0z"/><circle cx="322" cy="128" r="34" fill="${m}"/><path fill="${g1}" d="M0 600l90-80 60 30 92-150q14-14 28 0l80 130 50-20v300H0z"/><path fill="${g2}" d="M0 660q90-70 190-20t210-30v200H0z"/><path fill="${g3}" d="M0 730q120-60 230-10t170-20v110H0z"/></svg>`; };
const utama = () => `<div class="jamw"><b>${jam()}</b><span>${HARI[(D.hari - 1) % 7]}, hari ke-${D.hari}. ${A.cuaca()}</span></div><button data-t="Misi" class="wid"><small>${A.M ? 'Misi berjalan' : 'Tujuan berikutnya'}</small><b>${esc(A.tuju() || 'Bebas, jalan-jalan saja')}</b></button><div class="grid">${Object.keys(APP).filter(k => !DOCK.includes(k)).map(ikon).join('')}</div><div class="dockh">${DOCK.map(ikon).join('')}</div>`;
const TAB = {
  Dompet: () => `<div class="saldo"><span>Saldo</span><b>${A.rp(D.uang)}</b></div><h3>Milikmu</h3><div class="br"><b>Tempat tinggal</b><span>${D.rumah ? 'Rumah impian' : 'Kost Anarta'}</span></div><div class="br"><b>Kendaraan</b><span>${D.punya.join(', ')}</span></div><h3>Butuh uang?</h3><button data-t="Kerja">Buka Kerja<br>WFH, Gojek, temani nikahan, dan pekerjaan acak</button><button data-t="Misi">Buka Misi<br>Bantu warga, upahnya lebih besar</button>`,
  Kamera: () => `<div class="dua"><button data-f="selfie">Selfie</button><button data-f="depan">Foto sekitar</button></div><h3>Galeri</h3>${foto.length ? `<div class="gal">${foto.map((f, i) => `<button data-i="${i}" class="ft"><img src="${f.u}" alt="Foto ${esc(f.n)}"></button>`).join('')}</div><p>Ketuk foto untuk memperbesar. Galeri kosong lagi kalau halaman ditutup.</p>` : '<p>Belum ada foto. Foto dari misi juga masuk ke sini.</p>'}`,
  foto: () => `<img class="besar" src="${foto[lihat].u}" alt="Foto ${esc(foto[lihat].n)}"><p>${esc(foto[lihat].n)}</p><button data-f="unduh">Simpan ke perangkat</button><button data-f="hapus">Hapus foto</button>`,
  baru: () => terakhir.length ? terakhir.map(k => `<button data-t="${k}" class="rc"><i style="--w:${APP[k][1]}">${svg(APP[k][2])}</i>${APP[k][0]}</button>`).join('') + '<button data-n="bersih">Tutup semua</button>' : '<p>Belum ada aplikasi yang dibuka.</p>' };
let lihat = 0; const isiDari = k => TAB[k] || A.TAB[k];
function status() { $('hpjam').textContent = jam(); el.classList.toggle('mlm', A.malam > .5); }
/* tanpa nama: segarkan aplikasi yang terbuka, atau tampilkan layar utama */
function buka(k) { const tadi = el.hidden; if (k === undefined) k = tadi ? null : app; if (k == 'Peta') { tutup(); return A.petaOn(); } const ganti = tadi || k != app; app = k; A.busy = true; A.inp.x = A.inp.y = 0; el.hidden = false; el.dataset.app = k || ''; el.classList.toggle('home', !k); status(); if (APP[k]) terakhir = [k, ...terakhir.filter(q => q != k)].slice(0, 6); const y = isi.scrollTop; $('hpj').textContent = k ? APP[k] ? APP[k][0] : k == 'foto' ? 'Foto' : 'Aplikasi terakhir' : ''; isi.innerHTML = (k ? isiDari(k)() : utama()).replace(/Rp (?=\d)/g, 'Rp\u00a0'); $('hpw').innerHTML = k ? '' : wall(); isi.scrollTop = ganti ? 0 : y; if (ganti) { isi.classList.remove('msk'); void isi.offsetWidth; isi.classList.add('msk'); } clearInterval(timer); timer = setInterval(() => el.hidden ? clearInterval(timer) : status(), 1000); }
function tutup() { el.hidden = true; clearInterval(timer); A.busy = false; A.hud(); }
const balik = () => app == 'foto' ? buka('Kamera') : app == 'Ngedate' && A.ngedateBalik() ? buka() : app ? buka(null) : tutup();
/* gambar layar permainan disimpan kecil di memori saja */
function jepret(n) { try { const s = A.potret(), w = Math.min(960, s.width), c = document.createElement('canvas'); c.width = w; c.height = Math.round(s.height * w / s.width); c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); foto.unshift({ u: c.toDataURL('image/jpeg', .82), n }); foto.length = Math.min(foto.length, 12); } catch (e) { console.warn('foto', e); } }
function kamera(j) { tutup(); if (A.pl.v2 || A.pl.air || A.pl.masuk) return A.toast('Berhenti dan turun dulu untuk memotret.'); if (j == 'selfie') A.muka(1); else A.pl.p.act2 = 'hp'; setTimeout(() => { if (j == 'depan') A.pl.p.act2 = null; }, 500); setTimeout(() => { jepret((j == 'selfie' ? 'Selfie' : 'Kota Nusantara') + ', ' + jam()); A.kilat(); }, 1500); setTimeout(() => { A.pl.p.act2 = null; if (j == 'selfie') A.muka(0); if (!A.busy) buka('Kamera'); }, 2300); }
el.addEventListener('click', e => { const b = e.target.closest('button'); if (e.target == el || b && b.id == 'hpx') return tutup(); if (!b) return; const { t, n, f, i } = b.dataset; if (t) return buka(t); if (n == 'balik') return balik(); if (n == 'home') return app ? buka(null) : tutup(); if (n == 'baru') return buka('baru'); if (n == 'bersih') { terakhir = []; return buka(null); } if (i && b.classList.contains('ft')) { lihat = +i; return buka('foto'); } if (f == 'unduh') { const a = document.createElement('a'); a.href = foto[lihat].u; a.download = 'kota-nusantara.jpg'; return a.click(); } if (f == 'hapus') { foto.splice(lihat, 1); return buka('Kamera'); } if (f) return kamera(f); A.klik(b, e); });
return { buka, tutup, balik, jepret, APP, get app() { return app; } };
};

# Kota Nusantara

Game 3D dunia terbuka di kota pantai Indonesia, ditambah mode selancar di 9 wilayah. Berjalan di browser, tanpa proses build.

## Menjalankan

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`. Bisa juga dipasang di GitHub Pages dari folder utama.

## Tombol

- Jalan: WASD, lari: Shift, aksi: E, pukul: F, rem: Spasi
- Lambai atau sapa warga: G
- Panjat: jalan terus ke lereng yang curam. Berenang: masuk ke air, berhenti untuk mengapung
- HP: M, peta: N, ganti radio di kendaraan: R, lihat muka: V, zoom: roda tetikus, + dan -
- Kode curang: Shift lalu P (bebas polisi), Shift lalu U (tambah uang)

## Gunung, laut, dan pacar

- Gerbang barat kota menuju basecamp Gunung Nusa: tiga pos, puncak, pemandu, pendaki yang bisa diajak bicara, sewa motor trail dan jip
- Laut bisa direnangi sampai pulau kecil dan garis pelampung. Naik ke dermaga dengan tombol aksi
- Pacar pilihan: buka HP, Hati, lalu Buat pacar pilihanmu. Gender, wajah, nama, dan sifatnya bebas. Bisa dijemput, diajak kencan, dan diajak ke kost

## Main bareng

Buka HP, pilih Online, buat ruang, lalu kirim kodenya ke teman. Sambungannya langsung antarpemain dengan bantuan server umum PeerJS. Warga dan lalu lintas tidak disamakan antarpemain. Fitur pacaran online khusus 18 tahun ke atas dan selalu perlu persetujuan.

## Isi

- `index.html`: halaman dan tampilan
- `game.js`, `world.js`: mesin, mode selancar, dan wilayah
- `kota.js`, `kota-dunia.js`, `kota-kuliah.js`: kota, misi, pekerjaan, dan kuliah
- `kota-gunung.js`, `kota-alam.js`: gunung, pendakian, berenang, dan reaksi warga
- `kota-pacar.js`: pacar pilihan pemain
- `kota-obrolan.js`: semua percakapan, misi, kencan, dan acara nikahan
- `kota-online.js`: main bareng lewat kode ruang (PeerJS)
- `kota-orang.js`, `orang*`: karakter
- `kota-gerak.js`, `gerak.json`: gerakan karakter
- `musik.js`, `lagu-*.mp3`: enam lagu asli
- `alat/`: skrip pembuat lagu, karakter, dan gerakan, tidak dimuat oleh game

Karakter dibuat dari data MakeHuman, lihat `LISENSI-MAKEHUMAN.txt`. Kuliah BINUS Online di dalam game hanya simulasi, bukan situs resmi BINUS.

Gerakan karakter diolah dari CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), yang dibuat dengan dana NSF EIA-0196217.

# Kota Nusantara

Game 3D dunia terbuka di kota pantai Indonesia, ditambah mode selancar di 9 wilayah. Berjalan di browser, tanpa proses build.

## Menjalankan

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`. Bisa juga dipasang di GitHub Pages dari folder utama.

## Tombol

- Jalan: WASD, lari: Shift, aksi: E, pukul atau pakai senjata: F, ganti senjata: Q, lompat atau rem: Spasi
- Lambai atau sapa warga: G
- Panjat: jalan terus ke lereng yang curam. Berenang: masuk ke air, berhenti untuk mengapung
- HP: M, peta: N, ganti radio di kendaraan: R, lihat muka: V, zoom: roda tetikus, + dan -
- Kode curang: Shift lalu P (bebas polisi), Shift lalu U (tambah uang)

## Gunung, laut, dan pacar

- Gerbang barat kota menuju basecamp Gunung Nusa: tiga pos, puncak, pemandu, pendaki yang bisa diajak bicara, sewa motor trail dan jip
- Laut bisa direnangi sampai pulau kecil dan garis pelampung. Naik ke dermaga dengan tombol aksi
- Pacar pilihan: buka HP, Kontak, lalu Buat pacar pilihanmu. Gender, wajah, nama, dan sifatnya bebas. Bisa dijemput, diajak kencan, dan diajak ke kost

## Misi dan distrik

- 22 bab cerita utama, 73 misi warga dari 23 tokoh, dan pekerjaan acak tanpa batas. Semuanya ada di HP, aplikasi Misi dan Kerja
- Tokoh yang punya misi diberi tanda kuning di atas kepala dan titik kuning di peta
- Distrik Timur: Candi Nusa, Masjid Agung, Taman Danau, SMA, stadion, Pasar Rakyat, SPBU, Pasar Malam, pelabuhan, dan stasiun
- Pecinan: klenteng, gerbang dan ruko berlampion, kuliner malam, Museum Kota, dan Kampung Warna
- Pusat Bisnis: Menara Cakrawala dengan dek pandang, plaza air mancur, Panggung Nusantara, dan taman skate
- Pesisir Mutiara: resor, waterpark dengan perosotan spiral, dan mercusuar. Flying fox menyambung dek pandang ke mercusuar
- Rumah hantu dijelajahi sendiri dari mata pemain dengan senter: pocong, tuyul, kuntilanak, suster ngesot, dan genderuwo. Ada versi santai tanpa hantu yang menyergap. Lampunya berkedip pelan
- Pantai ramai pengunjung berbaju renang: berjemur, duduk di handuk, dan main voli
- Motor yang ditabrak roboh, pengendaranya jatuh lalu bangun dan melanjutkan perjalanan
- Bisa naik bianglala, adu penalti di stadion, dan naik kereta ke bagian kota lain

## NgedateApp

Aplikasi kencan di HP dengan 12 orang dewasa, masing-masing punya bio, obrolan, dan sifat sendiri. Tekan Suka, ngobrol sampai cocok, lalu ajak ketemuan. Setelah bertemu, mereka bisa dijemput, diajak kencan, jadian (sayang 70), dan main ke kost (sayang 40).

## Main bareng

Buka HP, pilih Bareng, buat ruang, lalu kirim kodenya ke teman. Sambungannya langsung antarpemain dengan bantuan server umum PeerJS. Warga dan lalu lintas tidak disamakan antarpemain. Fitur pacaran online khusus 18 tahun ke atas dan selalu perlu persetujuan.

## Isi

- `index.html`: halaman dan tampilan
- `game.js`, `world.js`: mesin, mode selancar, dan wilayah
- `kota.js`, `kota-dunia.js`, `kota-kuliah.js`: kota, misi, pekerjaan, dan kuliah
- `kota-gunung.js`, `kota-alam.js`: gunung, pendakian, berenang, dan reaksi warga
- `kota-pacar.js`: pacar pilihan pemain
- `kota-obrolan.js`: semua percakapan, misi, kencan, dan acara nikahan
- `kota-cerita.js`: lanjutan percakapan yang mengikuti jawaban dan ingatan tokoh
- `kota-timur.js`: bangunan dan wahana Distrik Timur
- `kota-pusat.js`: Pecinan, Pusat Bisnis, dan Pesisir Mutiara
- `kota-ngedate.js`: NgedateApp
- `kota-hantu.js`: rumah hantu dan suaranya
- `kota-pantai.js`: pengunjung pantai, payung, dan voli
- `kota-misi.js`, `kota-misi2.js`: lanjutan cerita, misi warga, dan pekerjaan acak
- `kota-hp.js`: tampilan ponsel dan kamera
- `kota-dagang.js`: gerobak bakso, sate pikul, warung, toko perkakas, dan Rumah Hassa
- `kota-tubuh.js`, `kota-mobil.js`: lompat, jatuh, terguling, buka pintu, dan menarik pengemudi
- `kota-senjata.js`, `kota-cuaca.js`: senjata, musim hujan, dan petir
- `kota-online.js`: main bareng lewat kode ruang (PeerJS)
- `kota-orang.js`, `orang*`: karakter
- `kota-gerak.js`, `gerak.json`: gerakan karakter
- `musik.js`, `lagu-*.mp3`: enam lagu asli
- `alat/`: skrip pembuat lagu, karakter, dan gerakan, tidak dimuat oleh game

Karakter dibuat dari data MakeHuman, lihat `LISENSI-MAKEHUMAN.txt`. Kuliah BINUS Online di dalam game hanya simulasi, bukan situs resmi BINUS.

Gerakan karakter diolah dari CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), yang dibuat dengan dana NSF EIA-0196217.

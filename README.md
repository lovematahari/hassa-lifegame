# Kota Nusantara

Game 3D dunia terbuka di kota pantai Indonesia, ditambah mode selancar di 9 wilayah. Berjalan di browser, tanpa proses build.

## Menjalankan

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`. Bisa juga dipasang di GitHub Pages dari folder utama.

## Isi

- `index.html`: halaman dan tampilan
- `game.js`, `world.js`: mesin, mode selancar, dan wilayah
- `kota.js`, `kota-dunia.js`, `kota-kuliah.js`: kota, misi, pekerjaan, dan kuliah
- `kota-orang.js`, `orang*`: karakter
- `musik.js`, `lagu-*.mp3`: enam lagu asli
- `alat/`: skrip pembuat lagu dan karakter, tidak dimuat oleh game

Karakter dibuat dari data MakeHuman, lihat `LISENSI-MAKEHUMAN.txt`. Kuliah BINUS Online di dalam game hanya simulasi, bukan situs resmi BINUS.

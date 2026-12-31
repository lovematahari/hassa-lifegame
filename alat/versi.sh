#!/bin/sh
# Jalankan sebelum mengunggah: memberi nomor versi baru pada semua berkas,
# supaya browser tidak mencampur berkas lama dengan yang baru.
cd "$(dirname "$0")/.." && v=$(date -u +%y%m%d%H%M) && sed -i -E "s/window\.VER = '[0-9]*'/window.VER = '$v'/; s/(<script src=\"[a-z0-9-]+\.js)(\?v=[0-9]*)?\"/\1?v=$v\"/" index.html && echo "$v"

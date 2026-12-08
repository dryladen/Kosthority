# ADR 0002: Kepemilikan data dan kolom `user_id`

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Konteks
Tujuh tabel punya kolom `user_id` (teks, nullable) yang diisi saat data dibuat. Tidak ada query yang memfilter
berdasarkan kolom itu. `authProcedure` hanya memeriksa sudah masuk atau belum. Role tidak dipakai untuk otorisasi.

## Keputusan
1. Sistem tetap **single-tenant**. Kolom `user_id` dipertahankan (tanpa migrasi) tetapi tidak dipakai untuk filter.
2. `authProcedure` mensyaratkan role **`admin`**. Akun role lain yang kebetulan berhasil masuk tidak bisa membaca
   atau mengubah data (menutup celah akun lama role `user`).
3. Tidak ada tingkatan role lain.

## Konsekuensi
Bila kelak multi-pengguna dibuka, semua query wajib diberi filter kepemilikan lebih dulu, dan ADR ini diganti.

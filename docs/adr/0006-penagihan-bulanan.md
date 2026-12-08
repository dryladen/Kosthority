# ADR 0006: Penagihan bulanan

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Konteks
Kode lama menghitung bulan tertagih sampai **bulan lalu** saja (`getMonth() - 1`), jadi bulan berjalan tidak pernah
menunggak, tidak ada konsep jatuh tempo, dan penyewa yang baru pindah bulan ini dipaksa berutang satu bulan
(`Math.max(1, ...)`) padahal daftar bulan yang kurang kosong. `move_out` diabaikan.

## Keputusan
1. Sewa dibayar **di muka per bulan**. Setiap bulan sewa punya satu tagihan sebesar `monthly_price`.
2. Bulan sewa dihitung dari bulan `move_in` sampai yang lebih awal antara bulan berjalan dan bulan `move_out`.
3. **Jatuh tempo** tiap bulan = tanggal yang sama dengan tanggal `move_in`, dipotong ke hari terakhir bulan itu
   (pindah tgl 31 -> tempo 30 April, 28/29 Februari). Tidak ada kolom baru.
4. Tagihan bulan itu dianggap menunggak bila tanggal hari ini (Asia/Jakarta) sudah lewat tempo dan belum lunas.
5. Tidak ada prorata. Bulan pertama ditagih penuh.
6. Harga satu sewa tetap selama sewa. Perubahan harga berlaku untuk seluruh bulan sewa itu. Harga baru berarti
   sewa baru (akhiri yang lama, buat yang baru).
7. Sewa `cancelled` tidak ditagih.

## Konsekuensi
Menunggak bisa muncul begitu tempo lewat, bukan menunggu bulan berganti. Akurasi tempo bergantung pada
tanggal `move_in` yang benar.

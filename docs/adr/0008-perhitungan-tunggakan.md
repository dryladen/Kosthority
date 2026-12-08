# ADR 0008: Perhitungan tunggakan

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Cacat di kode lama (terverifikasi dari `reportRouter.paymentStatus`)
1. Bulan berjalan tidak pernah ditagih (`getMonth() - 1`).
2. Penyewa baru bulan ini: `Math.max(1, 0)` memaksa utang satu bulan, sementara daftar bulan kurang kosong.
3. `move_out` diabaikan. Bulan setelah pindah tetap ditagih.
4. Saldo menjumlah semua pembayaran, tetapi daftar "bulan kurang" menilai per bulan. Dua tampilan bisa bertentangan.
5. `lastPayment` memakai `for_month`, bukan tanggal bayar.
6. Hanya sewa `active` yang dihitung, sehingga utang penyewa yang sudah pindah hilang dari laporan.

## Keputusan
Satu fungsi murni `computeArrears(rental, payments, today)` (diuji unit) menjadi satu-satunya sumber hitungan.

1. **Tagihan** = tiap bulan sewa (ADR 0006) dengan tanggal tempo dan nominal `monthly_price`.
2. **Alokasi FIFO**: total semua pembayaran dialokasikan ke bulan tertua yang belum lunas lebih dulu,
   tanpa memandang `for_month` pembayaran itu. Dengan begitu saldo dan daftar bulan **pasti sejalan**.
3. Status bulan: `lunas` (terbayar penuh), `sebagian`, `belum`, `akan_datang` (tempo belum tiba).
4. **Menunggak** = jumlah sisa bulan yang tempo-nya sudah lewat. Bulan `akan_datang` tidak dihitung.
5. **Telat N hari** = selisih hari antara hari ini (Asia/Jakarta) dan tempo bulan tertua yang belum lunas.
6. Kredit (lebih bayar) = pembayaran melebihi seluruh tagihan yang sudah jatuh tempo; ditampilkan sebagai saldo lebih.
7. Cakupan: sewa `active`, `completed`, `terminated` (utang tetap ditagih setelah pindah). `cancelled` dikecualikan.
8. Status sewa untuk tampilan: `lunas`, `menunggak`, `lebih_bayar`.

## Konsekuensi
Angka berubah dibanding kode lama (bulan berjalan ikut ditagih). Itu disengaja.

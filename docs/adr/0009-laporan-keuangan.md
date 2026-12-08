# ADR 0009: Laporan keuangan dan dasar pengakuan

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Konteks
Kode lama: pemasukan dikelompokkan menurut `for_month` (bulan sewa yang dibayar), pengeluaran menurut
`expense_date`. Dua dasar berbeda dalam satu laporan, tanpa label. Rentang tahun dikunci 2020 sampai 2030.

## Keputusan
1. **Pemasukan** bulan M = jumlah pembayaran dengan `for_month` = M ("pemasukan untuk bulan sewa M").
2. **Pengeluaran** bulan M = jumlah pengeluaran dengan `expense_date` di bulan M.
3. **Selisih** (bersih) = Pemasukan dikurangi Pengeluaran. Label di UI menyebut dasarnya:
   "Pemasukan untuk bulan sewa ini".
4. Bulan "saat ini" dihitung dengan zona Asia/Jakarta (ADR 0012).
5. Rentang tahun laporan diperlonggar menjadi 2020 sampai 2100.
6. Laporan per bangunan: filter lewat `houses.apartment_id` dan `expenses.apartment_id`. Pengeluaran milik bangunan,
   bukan kamar.

## Catatan
Dasar kas murni (tanggal uang diterima) butuh kolom `paid_at`. Ditunda (ADR 0007 butir 7).

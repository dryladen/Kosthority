# ADR 0003: Istilah UI dan mata uang

- **Status:** Accepted (istilah: pemilik, 2026-12-09; sisanya diputuskan Claude atas delegasi pemilik)

## Keputusan
1. Uang diterima = **Pemasukan**, uang dikeluarkan = **Pengeluaran**. Bukan "Masuk" dan "Keluar". (pemilik)
2. Seluruh teks UI Bahasa Indonesia. Tidak ada label Inggris campuran: `Available`, `Occupied`, `Maintenance`,
   `Sign in`, `Forgot Password`, `Log out` diganti. (pemilik)
3. Label tanggal pindah memakai **"Mulai sewa"** dan **"Akhir sewa"** agar tidak bentrok dengan istilah uang.
4. Nominal wajib **bilangan bulat rupiah positif** (hanya digit), divalidasi di zod dan server.
5. Nominal tetap disimpan sebagai teks (tanpa migrasi). Tampilan memakai `Intl.NumberFormat("id-ID")`.
   Perhitungan memakai `Number` pada bilangan bulat, bukan `parseFloat` pada teks bebas.
6. Satu helper `formatRupiah` dipakai di mana pun (menggantikan format yang ditulis ulang di tiap halaman).

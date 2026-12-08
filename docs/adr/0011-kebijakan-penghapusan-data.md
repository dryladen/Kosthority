# ADR 0011: Kebijakan penghapusan data

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Konteks (risiko di kode lama)
Kunci asing memakai `ON DELETE CASCADE`. Menghapus satu penyewa menghapus seluruh sewa dan **seluruh riwayat
pembayarannya**. Menghapus satu bangunan menghapus kamar, sewa, pembayaran, dan pengeluarannya. Tidak ada peringatan
selain dialog konfirmasi, dan tidak ada pemulihan.

## Keputusan
Penghapusan **ditolak di server** bila masih ada data turunan, dengan pesan berbahasa Indonesia yang menyebut
penyebabnya. `CASCADE` di database dibiarkan sebagai jaring pengaman terakhir (tanpa migrasi), tetapi tidak
bisa dicapai dari aplikasi.

| Hapus | Ditolak bila |
|---|---|
| Bangunan | masih punya kamar atau pengeluaran |
| Kamar | masih punya sewa (aktif atau riwayat) |
| Penyewa | masih punya sewa |
| Sewa | masih punya pembayaran. Solusi: ubah status menjadi `cancelled` |
| Pembayaran, pengeluaran, catatan | boleh dihapus (dengan dialog konfirmasi) |

## Konsekuensi
Riwayat uang tidak bisa hilang karena satu klik. Data yang ingin dihapus total harus dibersihkan dari yang paling
bawah (pembayaran, lalu sewa, dst.).

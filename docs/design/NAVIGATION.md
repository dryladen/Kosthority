# Navigasi Kosthority (mengikuti pekerjaan pengguna)

Rute di kode **tidak diubah**. Yang berubah adalah pengelompokan dan nama di menu.

| Pekerjaan | Label menu | Rute | Isi |
|---|---|---|---|
| Lihat ringkasan, siapa menunggak | Beranda | `/beranda` | Tunggakan, status kamar, buku kas bulan ini |
| Tagih dan catat bayar | Tagihan | `/laporan`, `/pembayaran` | Status bayar per penyewa, riwayat pembayaran |
| Kelola kamar dan penghuni | Kamar | `/kamar`, `/penghuni` | Daftar kamar, sewa aktif |
| Lihat uang | Keuangan | `/keuangan`, `/pengeluaran` | Pemasukan, pengeluaran, laporan bulanan |
| Data induk | Lainnya | `/bangunan`, `/penyewa`, `/catatan`, akun | Bangunan, penyewa, catatan, keluar |

## Mobile
Bar bawah: **Beranda, Tagihan, Catat bayar, Kamar, Keuangan**. "Catat bayar" tombol persegi berbingkai di tengah
(bukan FAB melayang). "Lainnya" dibuka dari tombol menu di pojok kanan atas header, bukan tab ke-6.

## Desktop
Sidebar dengan empat kelompok yang sama (Beranda, Tagihan, Kamar, Keuangan) dan kelompok "Data induk".

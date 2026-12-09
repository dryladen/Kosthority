# Architecture Decision Records (ADR) Kosthority

Catatan keputusan bisnis dan teknis Kosthority. Ditulis 2026-12-09 dengan membaca kode
(`src/db/schema.ts`, `src/server/api/routers/*`, `src/utils/schemas/*`) dan data nyata (database kosong saat ini).

## Arti status

| Status | Arti |
|---|---|
| **Accepted (pemilik)** | Diputuskan langsung oleh pemilik produk. |
| **Accepted (Claude)** | Diputuskan Claude atas delegasi pemilik saat pemilik tidur. **Layak ditinjau ulang.** |
| **Superseded** | Digantikan ADR lain. |

## Indeks

| ADR | Judul | Diputuskan oleh |
|---|---|---|
| [0001](0001-pemakaian-pribadi-login-saja.md) | Pemakaian pribadi, login saja | Pemilik |
| [0002](0002-kepemilikan-data-dan-user-id.md) | Kepemilikan data, role admin | Claude |
| [0003](0003-istilah-dan-mata-uang.md) | Istilah UI dan mata uang | Pemilik (istilah) + Claude |
| [0004](0004-sewa-dan-siklus-status.md) | Sewa dan siklus statusnya | Claude |
| [0005](0005-status-kamar-mengikuti-sewa.md) | Status kamar mengikuti sewa | Claude |
| [0006](0006-penagihan-bulanan.md) | Penagihan bulanan dan jatuh tempo | Claude |
| [0007](0007-pencatatan-pembayaran.md) | Pencatatan pembayaran dan cicilan | Claude |
| [0008](0008-perhitungan-tunggakan.md) | Perhitungan tunggakan | Claude |
| [0009](0009-laporan-keuangan.md) | Laporan keuangan dan dasar pengakuan | Claude |
| [0010](0010-pengeluaran-dan-catatan.md) | Pengeluaran dan catatan | Claude |
| [0011](0011-kebijakan-penghapusan-data.md) | Kebijakan penghapusan data | Claude |
| [0012](0012-zona-waktu-dan-tanggal.md) | Zona waktu dan tanggal | Claude |
| [0013](0013-aplikasi-dapat-dipasang-pwa.md) | Aplikasi dapat dipasang (PWA) | Pemilik |
| [0014](0014-identitas-merek-logo-dan-favicon.md) | Logo dan favicon | Pemilik |
| [0015](0015-pengingat-tagihan-notifikasi-push.md) | Pengingat tagihan lewat notifikasi push | Claude |
| [0016](0016-denda-keterlambatan-dan-janji-bayar.md) | Denda keterlambatan dan janji bayar | Pemilik (permintaan) + Claude |

Keputusan paling berdampak yang perlu ditinjau pemilik: **0006** (bulan berjalan ikut ditagih, jatuh tempo =
tanggal `move_in`), **0008** (alokasi FIFO, utang penyewa yang sudah pindah tetap tampil), **0011** (hapus ditolak
bila ada data turunan), **0002** (hanya role `admin` yang bisa memakai aplikasi).

# ADR 0016: Denda keterlambatan dan janji bayar

- **Status:** Accepted (Claude), atas permintaan pemilik. **Layak ditinjau ulang** bila aturan denda berubah (misalnya persen, bukan nominal per hari).

## Konteks
Pemilik ingin menetapkan denda per hari bila penyewa telat, dan mencatat penyewa yang berjanji membayar nanti
(contoh: "setelah tanah laku dijual") tanpa terus ditagih.

## Keputusan
1. **Denda dihitung, tidak disimpan.** Fungsi murni `computeLateFee` (`src/lib/late-fees.ts`, ada pengujiannya)
   menghitung per bulan sewa: (hari telat − toleransi) × tarif per hari, dibatasi `capPercent` dari sewa sebulan.
   Hari telat dihitung dari jatuh tempo sampai hari lunas, atau sampai hari ini bila belum lunas. Begitu bulan itu
   lunas, denda berhenti bertambah.
2. **Hari lunas mengikuti alokasi FIFO** yang sama dengan tunggakan (ADR 0008). Tanggal bayar diambil dari
   `payments.created_at` (zona Jakarta), jadi pembayaran yang dicatat terlambat dihitung pada tanggal pencatatan.
3. **Denda terpisah dari sewa.** `outstanding` tetap hanya sewa. Denda tampil sendiri ("+ denda Rp X"). Pembayaran
   punya jenis (`payments.kind`): `rent` melunasi bulan sewa, `fee` membayar denda dan **tidak ikut** perhitungan
   tunggakan. Sisa denda = denda terhitung − total pembayaran `fee`.
4. **Aturan bawaan satu baris** di `app_settings` (id 1): Rp 10.000 per hari, toleransi 3 hari, batas 100% sewa
   sebulan. Tiap sewa bisa dibebaskan dari denda (`rentals.late_fee_waived`) atau diberi tarif dan toleransi
   sendiri (`late_fee_per_day`, `late_fee_grace_days`; null = ikut bawaan). Tarif 0 berarti tanpa denda.
5. **Janji bayar** (`payment_promises`): catatan kondisi, jumlah opsional, tanggal tinjau (bawaan 30 hari), dan
   pilihan denda **dibekukan** (bawaan) atau tetap jalan. Satu janji berjalan per sewa; janji baru menggantikan
   yang lama. Statusnya `active`, `kept` (ditepati), atau `broken` (diingkari).
6. **Efek janji:** tunggakan tetap tampil (tidak disembunyikan) dengan tanda "Berjanji: ...". Denda dibekukan mulai
   tanggal janji dicatat bila dipilih. Pengingat push harian melewati sewa itu sampai tanggal tinjau. Saat tanggal
   tinjau tiba, sewa muncul di Beranda ("Janji perlu ditinjau") dan pengingat aktif lagi.
7. **Semua layar memakai satu sumber:** `getPaymentStatus` mengembalikan `lateFee` dan `promise`, dipakai Beranda,
   Penghuni, detail tagihan, dan cron pengingat.

## Konsekuensi
- Mengubah aturan bawaan mengubah denda semua sewa yang belum lunas, karena denda dihitung ulang.
- Tarif per sewa belum punya layar sendiri; saat ini hanya "Bebaskan denda" yang tersedia di lembar sewa.
- Tabel dan kolom baru dibuat tanpa mengubah data lama: `rentals.late_fee_*`, `payments.kind`, `app_settings`,
  `payment_promises`.

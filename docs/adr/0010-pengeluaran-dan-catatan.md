# ADR 0010: Pengeluaran dan catatan

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Pengeluaran
1. Milik **bangunan**, bukan kamar.
2. Kategori tetap: listrik, air, perawatan, perbaikan, kebersihan, perlengkapan, pajak, asuransi, lainnya
   (sudah ada di `expenseCategoryLabels`).
3. `amount` bilangan bulat rupiah positif (aturan sama dengan ADR 0007).
4. `meter_reading_before` dan `meter_reading_after` opsional. Bila keduanya diisi: angka tak negatif dan
   `after` >= `before`.
5. `receipt_url` opsional, harus URL valid.

## Catatan (notes)
1. Boleh terhubung ke satu bangunan, boleh tidak.
2. Kategori: umum, perawatan, penyewa, pembayaran, penting, pengingat. Prioritas: rendah, sedang, tinggi.
   Nilai di database tetap bahasa Inggris (`general`, `maintenance`, `tenant`, `payment`, `important`, `reminder`,
   `low`, `medium`, `high`). Yang tampil di UI memakai label Indonesia.
3. Catatan hanya pengingat bebas, tanpa efek ke perhitungan uang.

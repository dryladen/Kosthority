# ADR 0007: Pencatatan pembayaran dan cicilan

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Keputusan
1. Pembayaran = `rental_id`, `amount`, `for_month` (`YYYY-MM`, disimpan tanggal 1), catatan opsional.
2. **Cicilan diizinkan**: satu bulan boleh punya beberapa pembayaran.
3. **Lebih bayar diizinkan**. Kelebihan menjadi kredit yang menutup bulan berikutnya (ADR 0008).
4. `amount` wajib bilangan bulat rupiah **positif**, hanya digit. Teks lain ditolak di server.
5. Pembayaran tidak boleh dicatat untuk sewa `cancelled`.
6. `for_month` tidak boleh sebelum bulan `move_in`.
7. Tanggal catat = `created_at`. Tidak ada kolom "tanggal diterima" (kolom baru ditunda).
8. Pembayaran boleh diubah dan dihapus (tanpa jejak audit). Risiko diterima karena pemakaian pribadi.

## Catatan
Nominal tetap disimpan sebagai teks. Memigrasi ke angka ditunda: database masih kosong sehingga bisa dilakukan
kapan saja, tetapi menyentuh hampir semua query.

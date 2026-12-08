# ADR 0004: Sewa (rental) dan siklus statusnya

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Keputusan
1. Satu sewa = satu penyewa di satu kamar, dengan `move_in`, `move_out`, `monthly_price`, `status`.
2. Arti status:
   - `active`: sedang berjalan, kamar terisi.
   - `completed`: selesai sesuai masa sewa.
   - `terminated`: diakhiri lebih awal. `move_out` diubah menjadi tanggal pindah sebenarnya.
   - `cancelled`: batal sebelum mulai. Tidak ditagih.
3. `move_out` adalah tanggal akhir sewa yang dipakai untuk menghentikan tagihan bulan berikutnya (ADR 0006).
   Wajib `move_out` >= `move_in`.
4. Satu kamar hanya boleh punya satu sewa `active` (ADR 0005).
5. Harga sewa tetap selama satu sewa. Harga baru = sewa baru.
6. Satu penyewa boleh punya banyak sewa (kamar berbeda atau waktu berbeda).
7. Sewa tidak bisa dihapus bila sudah punya pembayaran (ADR 0011). Gunakan `cancelled`.
8. **Penegakan otomatis:** saat status diubah menjadi `terminated` atau `completed` sebelum `move_out`,
   `move_out` dipotong menjadi hari ini (Asia/Jakarta). Tagihan berhenti pada tanggal itu, bukan pada tanggal rencana.


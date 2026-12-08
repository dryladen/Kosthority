# ADR 0005: Status kamar mengikuti sewa

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Konteks
Kamar (`houses`) punya `status` bebas teks, bawaan `available`. Kode lama mengubahnya sebagian-sebagian:
membuat sewa menjadikan `occupied`, menghapus sewa menjadikan `available` tanpa memeriksa sewa lain atau status
`maintenance`, dan mengubah sewa lewat `update` tidak menyinkronkan status.

## Keputusan
1. Status kamar hanya `available` (kosong), `occupied` (terisi), `maintenance` (perawatan). Dibatasi `z.enum`.
2. `occupied` **diturunkan** dari sewa: kamar terisi bila punya sewa `active`.
3. `maintenance` diatur manual dan tidak ditimpa otomatis. Sewa `active` tidak boleh dibuat pada kamar `maintenance`.
4. Satu kamar hanya boleh punya satu sewa `active` pada satu waktu.
5. Setiap perubahan sewa (buat, ubah, ubah status, hapus) memanggil satu fungsi sinkronisasi
   `syncRoomStatus(houseId)`: ada sewa `active` -> `occupied`; tidak ada dan status bukan `maintenance` -> `available`.

## Konsekuensi
Batasan yang diketahui: pemeriksaan "satu sewa aktif per kamar" dan sinkronisasi status dilakukan sebagai
beberapa perintah terpisah, tanpa transaksi database (driver `neon-http` tidak mendukungnya). Untuk satu pemilik
ini aman. Bila kelak ada dua pengguna bersamaan, tambahkan indeks unik parsial pada `house_id` untuk status `active`.
Status `occupied` tidak bisa dipilih manual di form kamar.

Menghilangkan kamar "terisi" tanpa penghuni dan sebaliknya. Penghuni berbagi kamar tidak didukung.

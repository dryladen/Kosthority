# ADR 0012: Zona waktu dan tanggal

- **Status:** Accepted (diputuskan Claude atas delegasi pemilik, 2026-12-09; tinjau ulang)

## Konteks
Kode lama memakai `new Date()` dan `toISOString().slice(0, 7)` di server. Server berjalan dalam UTC, jadi pada
tanggal 1 sebelum pukul 07.00 WIB, "bulan ini" masih bulan sebelumnya.

## Keputusan
1. Semua tanggal bisnis adalah tanggal kalender di zona **Asia/Jakarta (WIB, UTC+7)**.
2. Satu helper `todayJakarta()` (`YYYY-MM-DD`) dan `currentMonthJakarta()` (`YYYY-MM`) dipakai di seluruh server.
   Tidak ada pemanggilan `new Date()` langsung untuk menentukan "hari ini" atau "bulan ini".
3. Kolom tanggal tetap string `YYYY-MM-DD` (`date`), tanpa konversi zona.
4. Aritmatika bulan memakai fungsi murni berbasis string (tanpa `Date` lokal).

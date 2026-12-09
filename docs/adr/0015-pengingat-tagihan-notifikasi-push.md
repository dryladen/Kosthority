# ADR 0015: Pengingat tagihan lewat notifikasi push

- **Status:** Accepted (Claude), atas permintaan pemilik. **Layak ditinjau ulang** bila frekuensi atau isi pengingat perlu berubah.

## Konteks
Pemilik harus membuka aplikasi untuk tahu siapa yang jatuh tempo atau menunggak. Aplikasi sudah dapat dipasang
(ADR 0013), dan Web Push gratis di Android, desktop, dan iOS 16.4 ke atas (hanya bila sudah dipasang ke layar utama).

## Keputusan
1. **Satu pengingat per hari, pukul 08.00 WIB**, dan hanya bila ada isinya: tagihan yang jatuh tempo hari ini
   atau yang menunggak. Hari tanpa tagihan tidak mengirim apa pun. Tidak ada notifikasi saat pembayaran dicatat,
   karena pemilik sendiri yang mencatatnya.
2. **Angka sama dengan layar.** Pengiriman memakai `getPaymentStatus` (`src/server/payment-status.ts`) yang juga
   dipakai laporan, sehingga angka di notifikasi sama dengan Beranda (ADR 0008). Teks disusun fungsi murni
   `buildReminder` (`src/lib/reminders.ts`, ada pengujiannya).
3. **Pemicu: Vercel Cron** (`vercel.json`, `0 1 * * *` UTC = 08.00 WIB) memanggil `GET /api/cron/reminders`.
   Endpoint ini di luar proxy login, jadi dilindungi `CRON_SECRET` (`Authorization: Bearer ...`). Paket Hobby
   membatasi cron sekali sehari, dan waktu eksekusi hanya dijamin dalam jendela sekitar satu jam. Itu cukup di sini.
4. **Langganan per perangkat** disimpan di tabel `push_subscriptions` (endpoint unik). Langganan yang dijawab
   404 atau 410 oleh layanan push dihapus otomatis.
5. **Service worker `public/sw.js` hanya menangani push.** Tanpa cache, karena data selalu dari server dan cache
   lama akan menampilkan tunggakan yang basi. Berkas ini dilayani tanpa cache (`next.config.ts`).
6. **Tombol "Aktifkan pengingat"** ada di menu Lainnya (mobile) dan sidebar (desktop). Izin diminta lewat ketukan
   (wajib di iPhone). Di iPhone yang belum dipasang ke layar utama, tombol diganti petunjuk pemasangan.
7. Subjek VAPID berupa URL situs, bukan alamat email pribadi, karena nilainya dikirim ke layanan push.

## Konfigurasi (env, tidak masuk repo)
`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`, dan opsional `VAPID_SUBJECT`.
Kunci dibuat dengan `npx web-push generate-vapid-keys`. Tabel dibuat dengan `npx drizzle-kit push`.

## Konsekuensi
- Notifikasi tidak dijamin tepat waktu, terutama di iPhone dengan mode hemat daya.
- Mengganti kunci VAPID membuat semua langganan lama tidak berlaku; pemilik perlu mengaktifkan ulang.
- Menggantikan butir 3 dan 4 pada ADR 0013 (tanpa service worker, tanpa push) untuk bagian push saja.

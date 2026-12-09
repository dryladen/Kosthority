# ADR 0013: Aplikasi dapat dipasang (PWA)

- **Status:** Accepted (instruksi pemilik, 2026-12-09)

## Keputusan
Kosthority bisa dipasang dari Chrome (Android dan desktop) lewat "Install app / Tambahkan ke layar utama"
dan berjalan mandiri tanpa bilah alamat.

Berdasarkan panduan resmi Next.js 16 (`docs/app/guides/progressive-web-apps.md`), syarat pemasangan hanyalah:
manifest web yang valid dan situs di HTTPS. Service worker **tidak** wajib untuk dapat dipasang.

1. `src/app/manifest.ts`: nama, `short_name`, `start_url: /beranda`, `display: standalone`, warna tema dan latar,
   ikon PNG 192 dan 512 (ditambah varian maskable).
2. Ikon diturunkan dari logo C (ADR 0014).
3. Tanpa service worker dan tanpa mode offline untuk saat ini. Data selalu dari server, jadi offline tidak berguna
   untuk pencatatan uang. Bisa ditinjau ulang.
4. Notifikasi push tidak dipakai. (Diubah oleh ADR 0015: pengingat tagihan harian lewat push.)
5. Di iOS pemasangan manual lewat Share > Add to Home Screen (`apple-touch-icon` disediakan).

## Verifikasi
Chrome DevTools > Application > Manifest tidak menampilkan error, dan opsi Install muncul.

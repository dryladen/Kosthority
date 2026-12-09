# ROADMAP Kosthority: dari slicing desain sampai peningkatan sistem

Urutan mengikuti ketergantungan: keputusan desain, fondasi, slicing, lapisan data, skeleton, notifikasi, verifikasi.
Rujukan desain ada di Doop (canvas "Kosthority") dan kontraknya di `docs/design/DESIGN.md`.

Konteks teknis saat ini: Next 16.5.1, React 19, tRPC + TanStack Query, Drizzle + Neon, PWA sudah terpasang,
deploy di Vercel. Sebelum menulis kode Next apa pun, baca panduan di `node_modules/next/dist/docs/` (lihat `AGENTS.md`).

## Fase 0: Kunci desain (sebelum menulis kode)

Keputusan yang masih terbuka:

- [x] Ikon Keuangan: `Wallet` atau `BookOpenText`.
- [x] Input: tetap garis bawah, atau kotak bulat agar senada dengan tombol pil.
- [x] Layar yang belum ada di Doop: Penghuni, Riwayat pembayaran, Pengeluaran, Bangunan, Penyewa, Catatan,
      halaman desktop selain Beranda, dan layar "Aktifkan pengingat".
- [x] Periksa layar Kamar: apakah masih memakai format "tgl".
- [x] Tempat deploy: Vercel.

Hasil fase ini:

- [x] `DESIGN.md` diperbarui: tombol bulat dan Catat bayar melingkar diizinkan, status memakai titik (bukan kotak
      centang), outline hanya satu gaya (biru).
- [x] `CHECKLIST.md` disesuaikan dengan aturan baru.

## Fase 1: Fondasi

- [x] Token di `globals.css` disamakan dengan Doop (radius penuh, warna, tipografi).
- [x] Peran tipografi: kelas `type-*` di `globals.css`, komponen `Text` di `src/components/typography.tsx`,
      tabel dan aturan di `DESIGN.md` bagian 5. Komponen bersama sudah dipindah. Sisa ukuran mentah di halaman
      lain dipindah saat tiap layar di-slicing (Fase 2).
- [x] Komponen `Button`: primary, outline, ghost, danger; ukuran sm (36), md (44), lg (52); semua pil.
- [x] Komponen `StatusMark`: titik bulat + teks. paid = titik hijau, overdue = titik merah, partial = cincin
      setengah isi (amber), maint = titik amber, neutral = cincin kosong.
- [x] Ikon Lucide: Beranda `House`, Tagihan `ReceiptText`, Catat bayar `Plus`, Kamar `Building2`,
      Keuangan (sesuai keputusan Fase 0), menu `Menu`.
- [x] Util tanggal `id-ID` di satu tempat: format "25 Nov", "Tempo 25 Nov", dan hitungan "Telat N hari".

## Fase 2: Slicing UI

Urutan dari yang paling sering dipakai. Tiap layar dicek di 390px dan desktop, target sentuh minimal 44px,
lalu dibandingkan dengan screenshot Doop.

1. [ ] Shell: `bottom-tabs.tsx` (5 kolom, lingkaran Catat bayar, ikon Lucide, label sejajar), tombol menu header
       (lingkaran, outline biru), sidebar desktop. Tinjau dulu perubahan lokal yang sudah ada di
       `bottom-tabs.tsx`, `generate-icons.mjs`, dan `favicon.ico` supaya tidak tertimpa.
2. [ ] Beranda (mobile dan desktop): hero dengan "Tagih N penyewa" + "Catat pembayaran", tombol "Catat bayar"
       per baris di desktop, kolom Status + Tempo digabung.
3. [ ] Tagihan dan Detail tagihan.
4. [ ] Sheet Catat pembayaran.
5. [ ] Kamar, Keuangan, Lainnya, Login (panel biru bergaris + lembar form membulat).
6. [ ] Halaman yang desainnya menyusul dari Fase 0.

## Fase 3: Lapisan data

Temuan awal: ada dua mekanisme sekaligus (halaman server dengan `router.refresh()` dan tRPC + React Query di
klien). Hanya `catatan` dan `penghuni` yang memanggil `invalidate()`; form pembayaran, pengeluaran, kamar, dan
penyewa hanya `router.refresh()`.

- [x] Peta invalidasi: pembayaran memengaruhi tagihan, beranda, keuangan, dan daftar penghuni.
- [x] Satu fungsi invalidasi bersama yang dipakai semua mutation.
- [x] Putuskan satu mekanisme utama (query klien atau `router.refresh()`).
- [x] Update optimistis untuk Catat bayar: status langsung Lunas, dikembalikan bila server gagal.
- [x] Cek akhir: setelah mencatat atau menghapus pembayaran, angka di Beranda dan Keuangan berubah tanpa muat
      ulang manual.

## Fase 4: Skeleton dan kecepatan terasa

Temuan awal: ada 9 `loading.tsx` yang semuanya memakai `LedgerSkeleton` generik. Rute `keuangan`, `pengeluaran`,
dan `catatan` belum punya.

- [x] Skeleton per bentuk layar: hero angka, baris daftar, tabel desktop.
- [x] `loading.tsx` untuk `keuangan`, `pengeluaran`, `catatan`.
- [x] State loading di dropdown form yang memakai `useQuery`.
- [x] Prefetch saat tab disentuh.
- [x] `Suspense` per bagian agar hero muncul lebih dulu dari daftar.

## Fase 5: Notifikasi push (sehari sekali, Vercel)

- [x] Tabel `push_subscription` (migrasi Drizzle) dan kunci VAPID di env Vercel.
- [x] Service worker: event `push` dan `notificationclick` (buka halaman yang tepat).
- [x] Tombol "Aktifkan pengingat" (diminta lewat ketukan, wajib di iPhone) dan petunjuk "Pasang ke layar utama".
- [x] Endpoint pengirim dengan `web-push`, dilindungi `CRON_SECRET`; langganan yang sudah mati dibersihkan.
- [x] Vercel Cron harian di `vercel.json`: cari tagihan jatuh tempo atau telat, kirim satu ringkasan.
- [x] Uji di Android dan di iPhone yang benar-benar terpasang.

Catatan Vercel: setahu saya, paket Hobby hanya mengizinkan cron satu kali per hari, dan waktu eksekusinya hanya
dijamin dalam jendela satu jam. Itu cukup untuk pengingat pagi. Pastikan lagi di dokumentasi Vercel sebelum
membangun karena batasnya bisa berubah.

Isi notifikasi: pagi hari "N tagihan jatuh tempo hari ini" atau "Nama telat N hari"; ringkasan mingguan opsional.
Tidak ada notifikasi saat pembayaran dicatat.

## Fase 6: Verifikasi

- [x] Lint, typecheck, dan build lolos.
- [x] Uji manual alur utama: login, Catat bayar, lihat Keuangan berubah.
- [x] Uji PWA terpasang (Android dan iPhone) dan Lighthouse.

## Aturan kerja

- Tidak ada commit sampai Anda bilang "siap commit". Setelah itu perubahan dipecah per fase menjadi commit
  yang logis, dan pesan tiap commit dikonfirmasi lebih dulu (bahasa Inggris).
- Tidak ada push atau PR kecuali diminta.

## Risiko

- Notifikasi di iPhone hanya jalan jika aplikasi dipasang ke layar utama dan tidak dijamin tepat waktu.
- Mengganti mekanisme data (Fase 3) menyentuh banyak form; dikerjakan per form dan diuji satu per satu.
- Cron Hobby punya batas frekuensi dan ketepatan waktu (lihat catatan Fase 5).

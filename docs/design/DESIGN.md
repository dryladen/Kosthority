# DESIGN.md Kosthority (kontrak desain)

Model mengisi setiap celah brief dengan pilihan paling umum. Dokumen ini menutup celah itu.
Iterasi 1 gagal ("terlalu kelihatan AI slop") karena memakai kosakata SaaS generik. Iterasi 2 mengikuti kontrak ini.

## 1. Produk dan pengguna
Pemilik kost yang mengelola sendiri dari HP. Satu pertanyaan yang harus terjawab dalam 3 detik:
**siapa belum bayar, kamar mana kosong.** Satu bahasa: Indonesia. Pemakaian pribadi, tanpa pendaftaran (ADR 0001).

## 2. Dunia visual: buku kas dan nota
Rujukan benda nyata: buku nota kontan dan buku kas bergaris. Kertas putih, garis tinta biru, angka dicetak,
cap karet. Bukan "dashboard fintech". Yang dipakai dari dunia itu:
- Garis biru tipis sebagai struktur (pengganti kartu dan bayangan).
- **Dotted leader** antara uraian dan jumlah: `Rani Wulandari ........ 1.200.000`.
- **Garis ganda** di bawah total, seperti penutup kolom jumlah di buku kas.
- Label kolom bergaya formulir cetak: huruf kapital kecil dengan tracking, misalnya `JUMLAH`, `KAMAR`.
- Cap **LUNAS** hanya untuk tagihan yang sudah lunas. Tidak dipakai sebagai hiasan.

## 3. Yang dilarang (sudah terjadi di iterasi 1)
- Pil/badge berwarna di setiap baris. Status = kotak centang gambar atau titik + teks.
- Tombol aksi melayang berbentuk lingkaran (FAB) dan ikon-ikon dalam kotak berwarna.
- Kartu membulat besar, bayangan, gradien, glow, glassmorphism.
- Deretan KPI setara. Hanya **satu** angka dominan per layar.
- Emoji sebagai ikon. Badge dekoratif ("Baru", "Pro").
- Label tombol hambar ("Lihat semua"). Gunakan kata kerja yang spesifik ("Tagih 4 penyewa").

## 4. Warna (token ada di Doop dan `globals.css`)
Satu ground putih, satu tinta gelap kebiruan, **satu** aksen biru tinta pulpen. Garis biru muda = `--color-rule`.
Status hanya untuk makna: lunas (hijau), menunggak (merah tinta), perawatan (kuning tua). Selalu disertai teks.

## 5. Tipografi
Geist untuk teks dan judul. Geist Mono untuk semua angka rupiah, nomor kamar, nomor nota (angka tabular, rata kanan).
Skala terkunci: 12 / 14 / 16 / 24 / 32 px. Input minimal 16px.

## 6. Bentuk
Radius 2 sampai 4px (seperti formulir cetak). Tanpa bayangan. Garis 1px, garis ganda untuk total.

## 7. Mobile dahulu (390x844), lalu desktop
- Target sentuh minimal 44px. Kontrol utama di jangkauan jempol.
- Navigasi bawah berupa **teks**, bukan ikon dalam lingkaran. Tab aktif ditandai garis tebal di atas label.
- Aksi utama "Catat bayar" berupa tombol persegi berbingkai (gaya cap), bukan lingkaran melayang.
- Tabel menjadi daftar baris berleader di mobile. Tabel penuh hanya di desktop.

## 8. Navigasi mengikuti pekerjaan, bukan tabel database
Beranda | Tagihan | Kamar | Keuangan | Lainnya (Bangunan, Penyewa, Catatan, Akun).
Detail pemetaan rute ada di `docs/design/NAVIGATION.md`.

## 9. Bahasa dan data
Indonesia saja. Pemasukan dan Pengeluaran (ADR 0003). Contoh data di mockup diberi label "contoh".
Tidak ada statistik karangan atau klaim yang tidak bisa diverifikasi.

## 10. Gerbang review
Tidak ada layar yang selesai sebelum lolos `CHECKLIST.md`. Satu jawaban "Tidak" memblokir layar.

# DESIGN.md Kosthority (kontrak desain)

Model mengisi setiap celah brief dengan pilihan paling umum. Dokumen ini menutup celah itu.
Iterasi 1 gagal ("terlalu kelihatan AI slop") karena memakai kosakata SaaS generik. Iterasi 2 mengikuti kontrak ini.

## 1. Produk dan pengguna
Pemilik kost yang mengelola sendiri dari HP. Satu pertanyaan yang harus terjawab dalam 3 detik:
**siapa belum bayar, kamar mana kosong.** Satu bahasa: Indonesia. Pemakaian pribadi, tanpa pendaftaran (ADR 0001).

## 2. Dunia visual: buku kas dan nota
Rujukan benda nyata: buku nota kontan dan buku kas bergaris. Kertas putih, garis tinta biru, angka dicetak,
cap karet. Bukan "dashboard fintech". Yang dipakai dari dunia itu:
- **Sedikit garis.** Struktur dibuat dari jarak dan penataan, bukan dari garis. Garis hanya dipakai bila ia memang
  memisahkan sesuatu (tepi tab bar, header tabel desktop, area tombol simpan yang menempel). Tidak ada garis di tiap baris
  daftar, tidak ada garis tebal di bawah judul halaman, tidak ada garis di samping judul bagian, tidak ada garis ganda
  dan tidak ada garis titik-titik. Warna garis yang tersisa sangat tipis (`--border`).
- **Uraian di kiri, jumlah rata kanan** pada baris yang sama (angka mono), menggantikan dotted leader.
- **Total** berupa blok terisi lembut (`total-rule`), bukan garis ganda.
- **Kolom isian** berupa kotak terisi lembut bersudut bulat, bukan garis bawah.
- Label kolom bergaya formulir cetak: huruf kapital kecil dengan tracking, misalnya `JUMLAH`, `KAMAR`.
- Cap **LUNAS** hanya untuk tagihan yang sudah lunas. Tidak dipakai sebagai hiasan.

## 3. Yang dilarang (sudah terjadi di iterasi 1)
- Pil/badge berwarna di setiap baris. Status = titik bulat + teks (bukan kotak centang, bukan pil). Bentuk ikut
  membedakan: titik penuh (lunas, menunggak, perawatan), cincin setengah isi (kurang bayar), cincin kosong (netral).
- Tombol aksi melayang yang menutupi isi halaman, dan ikon-ikon dalam kotak berwarna. Satu-satunya lingkaran yang
  naik dari bilah adalah tombol Catat bayar di tab bar (bagian 7); tidak boleh ada yang kedua.
- Kartu membulat besar, bayangan, gradien, glow, glassmorphism.
- Deretan KPI setara. Hanya **satu** angka dominan per layar.
- Emoji sebagai ikon. Badge dekoratif ("Baru", "Pro").
- Label tombol hambar ("Lihat semua"). Gunakan kata kerja yang spesifik ("Tagih 4 penyewa").

## 4. Warna (token ada di Doop dan `globals.css`)
Satu ground putih, satu tinta gelap kebiruan, **satu** aksen biru tinta pulpen. Garis biru muda = `--color-rule`.
Status hanya untuk makna: lunas (hijau), menunggak (merah tinta), perawatan (kuning tua). Selalu disertai teks.

## 5. Tipografi
Geist untuk teks dan judul. Geist Mono untuk semua angka rupiah, nomor kamar, nomor nota (angka tabular, rata kanan).
Skala terkunci: 11 (label) / 12 / 14 / 16 / 18 / 24 / 32 / 40-48 (angka hero) px. Input minimal 16px.

### Peran tipografi (satu-satunya cara menulis teks)
Definisi ada di `src/app/globals.css` (kelas `type-*`) dan dipakai lewat `<Text role="...">`
(`src/components/typography.tsx`) atau langsung sebagai kelas. Pilih peran berdasarkan **arti**, bukan ukuran.

| Peran | Kelas | Ukuran | Dipakai untuk |
|---|---|---|---|
| display | `type-display` | 40 mobile, 48 desktop, mono | Satu angka dominan per layar (total menunggak) |
| headline | `type-headline` | 32, sans bold | Pernyataan di layar masuk dan keadaan kosong |
| title | `type-title` | 24 mobile, 32 desktop, bold | Judul halaman (h1) |
| heading | `type-heading` | 18, bold | Judul bagian, judul sheet (h2, h3) |
| body | `type-body` | 16 | Teks utama, isi input |
| caption | `type-caption` | 14 | Baris pendukung di bawah nama, teks bantu |
| fine | `type-fine` | 12 | Teks status, catatan kaki |
| label | `type-label` (alias `kicker`) | 11 kapital, tracking 0.1em | Label kolom dan kolom isian (JUMLAH, KAMAR) |
| label-strong | `type-label-strong` | 11 kapital, tebal | Label total |
| amount | `type-amount` | 16 mono tabular | Rupiah, nomor kamar, nomor nota |
| amount-lg | `type-amount-lg` | 18 mono tabular, tebal | Total |

### Aturan
1. Fitur baru **tidak menulis ukuran mentah** (`text-[13px]`, `tracking-[...]`, `leading-[...]`). Kalau perannya tidak
   ada, tambahkan peran baru di `globals.css` dan baris di tabel ini, bukan ukuran sekali pakai.
2. Warna bukan bagian peran (kecuali label). Tambahkan `text-muted-foreground`, `text-overdue`, `text-paid`
   di tempat pemakaian. Status selalu disertai teks.
3. Semua angka uang memakai peran `amount` atau `amount-lg`, rata kanan, dengan pemisah ribuan titik.
4. Satu `display` per layar. Satu `title` per halaman. Tidak ada teks di bawah 11px, dan teks isi tidak di bawah 12px.
5. Perubahan pada peran yang sudah ada dilakukan di satu tempat (`globals.css`) agar seluruh aplikasi ikut.

## 6. Bentuk
Panel dan kolom isian: radius 2 sampai 4px (seperti formulir cetak), tanpa bayangan, garis 1px, garis ganda untuk total.
**Tombol dan ikon aksi: bulat penuh (pil atau lingkaran).** Hanya ada satu gaya outline: biru (`variant="outline"`;
`secondary` adalah alias, tidak ada outline hitam). Satu tombol terisi per layar. Ukuran: sm 36px (hanya di baris tabel),
default 44px, lg 52px.

## 7. Mobile dahulu (390x844), lalu desktop
- Target sentuh minimal 44px. Kontrol utama di jangkauan jempol.
- Navigasi bawah: lima kolom sama lebar, ikon garis Lucide berujung bulat di atas label 12px. Tab aktif: biru, tebal, garis
  pendek bulat di tepi atas. Ikon: House, ReceiptText, Building2, BookOpenText.
- Aksi utama "Catat bayar" adalah lingkaran biru 52px yang naik dari bilah di tengah tab bar, dengan cincin warna latar yang
  memotong garis atas. Labelnya sejajar dengan label tab lain.
- Tabel menjadi daftar baris berleader di mobile. Tabel penuh hanya di desktop.

## 8. Navigasi mengikuti pekerjaan, bukan tabel database
Beranda | Tagihan | Kamar | Keuangan | Lainnya (Bangunan, Penyewa, Catatan, Akun).
Detail pemetaan rute ada di `docs/design/NAVIGATION.md`.

## 9. Bahasa dan data
Indonesia saja. Pemasukan dan Pengeluaran (ADR 0003). Contoh data di mockup diberi label "contoh".
Tidak ada statistik karangan atau klaim yang tidak bisa diverifikasi.

## 10. Gerbang review
Tidak ada layar yang selesai sebelum lolos `CHECKLIST.md`. Satu jawaban "Tidak" memblokir layar.

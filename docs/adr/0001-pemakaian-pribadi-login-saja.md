# ADR 0001: Pemakaian pribadi, login saja

- **Status:** Accepted (2026-12-09, keputusan pemilik produk)

## Konteks
Skema data punya kolom `user_id` dan Neon Auth mendukung banyak pengguna, tetapi Kosthority dipakai sendiri
oleh pemiliknya. Pendaftaran terbuka berbahaya karena query tidak memfilter `user_id` (lihat ADR 0002):
siapa pun yang berhasil mendaftar bisa melihat semua data.

## Keputusan
1. Tidak ada pendaftaran. Hanya halaman masuk.
2. Satu akun admin (role `admin`) dibuat langsung di Neon Auth.
3. Pendaftaran email ditutup di sisi Neon (`disable_sign_up = true`), bukan hanya disembunyikan di UI.
4. Provider Google OAuth dihapus dari project Neon Auth supaya tidak ada jalur pendaftaran lain.
5. Halaman `/` mengarah ke `/beranda`. Pengguna yang belum masuk dialihkan ke `/sign-in` oleh proxy.
6. Reset password lewat email tidak dipakai. Ganti password dilakukan lewat Neon.

## Status penerapan
- Neon Auth: selesai dan terverifikasi (sign-up ditolak `EMAIL_PASSWORD_SIGN_UP_DISABLED`, Google ditolak).
- Kode: belum dikerjakan (hapus `signUpAction`, halaman `/sign-up`, tautan Daftar dan Forgot Password,
  alihkan `/`).

## Akun lama
Akun lama (role `user`, dibuat 2026-12-08) **tidak dihapus** (penghapusan akun tidak bisa dibatalkan dan pemiliknya
tidak bisa dipastikan). Karena ADR 0002 mensyaratkan role `admin`, akun itu tidak bisa membaca data. Pemilik boleh
menghapusnya kapan saja.

## Konsekuensi
Kredensial tidak disimpan di repo. Kehilangan password berarti reset manual lewat Neon.

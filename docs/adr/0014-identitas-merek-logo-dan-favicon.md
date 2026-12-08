# ADR 0014: Identitas merek: logo dan favicon

- **Status:** Accepted (pilihan pemilik, 2026-12-09)

## Keputusan
1. Logo: **C, rumah-K**. Huruf K di dalam siluet rumah beratap runcing, warna aksen biru tinta.
   Opsi A (cap K) dan opsi pintu-centang (terbaca seperti nisan) ditolak.
2. Wordmark: "Kosthority", Geist 700, tracking rapat.
3. Favicon dan ikon aplikasi diturunkan dari simbol yang sama: `src/app/icon.svg`, `src/app/apple-icon.png`,
   ikon PWA 192/512/maskable di `public/icons/`.
4. Sumber kebenaran visual ada di canvas Doop (frame logo) dan komponen `Logo`.

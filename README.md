# Design Archive (React + Vite)

Arsip desain/artwork pribadi — setiap desain bisa dilihat langsung di mockup kaos. Interaksi bergaya *197 Historias Ilustradas*:
intro dengan counter, grid tak terbatas yang bisa diseret, tampilan daftar dengan
pratinjau mengikuti kursor, galeri horizontal, halaman detail dengan transisi FLIP,
mockup kaos 3D, pencarian, dan panel "Tentang".

## Menjalankan

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # hasil di folder dist/
npm run preview
```

## Data dari Supabase

Data desain diambil dari Supabase (tabel `designs`), yang diisi lewat portal **Kaos Admin** (Next.js).
Skema database ada di `kaos-admin/supabase/schema.sql`.

1. Salin `.env.example` menjadi `.env.local`, lalu isi:
   ```
   VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=anon-atau-publishable-key
   ```
   Jika dibiarkan kosong, gallery memakai 48 desain contoh (`src/data/sample-designs.js`).
2. (Opsional, sekali saja) Pindahkan 48 desain contoh ke Supabase:
   ```bash
   npm run seed    # minta email + password akun admin
   ```
   Nomor yang sudah ada dilewati, jadi aman dijalankan ulang.
3. Restart `npm run dev` setiap kali `.env.local` diubah.

Tambah, ubah, dan hapus desain dari portal admin. Gallery menampilkan data terbaru setiap kali dibuka.
Angka besar di intro, header, dan panel Tentang (mis. `048`), jumlah desain, dan jumlah ilustrator
dihitung otomatis dari data.

> Grid memakai 8 kolom. Jika desain kurang dari 32, grid mengulang desain agar tetap penuh.

Lain-lain:
- `site.brand` dan daftar `categories` ada di `src/data/designs.js`; teks/terjemahan di `src/data/i18n.js`.
- Mockup kaos dibuat dari foto kaos putih polos (`scripts/mockup-source/tshirt.jpg`).
  Jalankan `python3 scripts/shirt-from-photo.py` (butuh `opencv-python numpy pillow`) untuk
  menghasilkan peta bayangan, highlight, lipatan, bayangan lantai, dan `mockup.json`
  (ukuran + area cetak) di `public/mockup/`. Ganti fotonya untuk memakai kaos lain —
  koordinat di bagian "PERBAIKAN KHUSUS FOTO" & sisi belakang perlu disesuaikan.
- Artwork contoh dibuat oleh `node scripts/generate-artworks.mjs`.

## Struktur

| File | Isi |
| --- | --- |
| `src/App.jsx` | State utama, routing hash (`#/design/07`), pergantian view |
| `src/data/designs.js` | Ambil data dari Supabase → bentuk yang dipakai komponen |
| `src/lib/supabase.js` | Client Supabase (dari `.env.local`) |
| `scripts/seed-supabase.mjs` | Isi Supabase dengan 48 desain contoh |
| `components/Intro.jsx` | Loader: preload gambar, digit bergulung, wipe ke atas |
| `components/Header.jsx` | Nav dengan pill tab meluncur, link roll-hover |
| `components/GridView.jsx` | Grid tak terbatas (drag/wheel/panah), inersia, mengecil saat diseret |
| `components/ListView.jsx` | Daftar + filter kategori, pratinjau gambar mengikuti kursor |
| `components/GalleryView.jsx` | Karusel horizontal tak terbatas dengan snap & parallax |
| `components/Detail.jsx` | Halaman detail: FLIP masuk/keluar, reveal teks, next/prev |
| `components/Shirt.jsx` | Mockup kaos dari foto asli (canvas): artwork mengikuti lipatan, bayangan & highlight kain, bayangan lantai, warna, depan/belakang, tilt 3D |
| `components/SearchOverlay.jsx` | Pencarian layar penuh |
| `components/About.jsx` | Panel tentang dari kanan |
| `components/Cursor.jsx` | Kursor kustom dengan label (`data-cursor="Label"`) |

Animasi: **GSAP** (timeline, quickTo, ticker) + **Lenis** (smooth scroll).
Pintasan: `Esc` tutup, `←/→` pindah desain, `Enter` masuk dari intro.

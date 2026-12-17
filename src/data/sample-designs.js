// ------------------------------------------------------------
// 48 DESAIN CONTOH
// Dipakai sebagai cadangan bila Supabase belum diatur (.env.local kosong),
// dan oleh scripts/seed-supabase.mjs untuk mengisi Supabase pertama kali.
// File ini tidak memakai import.meta agar bisa dibaca Node.
// ------------------------------------------------------------

const STYLE_META = [
  { cat: 'nature', titles: [['Senja di Bukit', 'Dusk on the Hill'], ['Matahari Terakhir', 'The Last Sun'], ['Puncak Sore', 'Afternoon Peak'], ['Gunung Jingga', 'Orange Mountain']] },
  { cat: 'character', titles: [['Anak Kampung', 'Village Kid'], ['Wajah Pagi', 'Morning Face'], ['Si Rambut Badai', 'Storm Hair'], ['Senyum Pasar', 'Market Smile']] },
  { cat: 'nature', titles: [['Kembang Liar', 'Wildflower'], ['Bunga Halaman', 'Yard Flower'], ['Mekar Pelan', 'Slow Bloom'], ['Kuntum Merah', 'Red Bud']] },
  { cat: 'abstract', titles: [['Komposisi 01', 'Composition 01'], ['Blok Warna', 'Colour Blocks'], ['Geometri Rumah', 'House Geometry'], ['Ubin Lama', 'Old Tiles']] },
  { cat: 'nature', titles: [['Ombak Selatan', 'Southern Waves'], ['Arus Pasang', 'High Tide'], ['Laut Bergaris', 'Striped Sea'], ['Gelombang Malam', 'Night Swell']] },
  { cat: 'type', titles: [['Lencana Senja', 'Dusk Badge'], ['Bintang Kecil', 'Little Star'], ['Stempel Kota', 'City Stamp'], ['Medali Jalan', 'Street Medal']] },
  { cat: 'character', titles: [['Monster Got', 'Gutter Monster'], ['Makhluk Ramah', 'Friendly Creature'], ['Si Bermata Tiga', 'Three Eyes'], ['Penghuni Kolong', 'Under the Bed']] },
  { cat: 'abstract', titles: [['Planet Rumah', 'Home Planet'], ['Cincin Jauh', 'Distant Rings'], ['Orbit Sore', 'Evening Orbit'], ['Saturnus Kecil', 'Little Saturn']] },
  { cat: 'abstract', titles: [['Mata Ketiga', 'Third Eye'], ['Yang Melihat', 'The Watcher'], ['Pandang Terang', 'Bright Gaze'], ['Mata Matahari', 'Sun Eye']] },
  { cat: 'character', titles: [['Kucing Atap', 'Rooftop Cat'], ['Meong Malam', 'Night Meow'], ['Kucing Gang', 'Alley Cat'], ['Si Belang', 'Patches']] },
  { cat: 'type', titles: [['Kata Besar', 'Big Words'], ['Huruf Tebal', 'Bold Letters'], ['Tulis Keras', 'Write Loud'], ['Slogan Jalan', 'Street Slogan']] },
  { cat: 'nature', titles: [['Jamur Hutan', 'Forest Mushrooms'], ['Tiga Payung', 'Three Umbrellas'], ['Lumut & Jamur', 'Moss & Fungi'], ['Hutan Lembap', 'Damp Forest']] },
]

const ARTISTS = [
  'Rara Anindya', 'Bima Satria', 'Dita Kusuma', 'Fajar Nugroho', 'Gilang Ramadhan',
  'Intan Permata', 'Kevin Halim', 'Laras Wening', 'Nadia Putri', 'Raka Pradipta',
  'Sekar Ayu', 'Yoga Prasetyo',
]
const TECHNIQUES = ['plastisol', 'rubber', 'dtf', 'discharge', 'water']

/** Bentuknya sama dengan baris tabel `designs` di Supabase */
export const sampleDesigns = Array.from({ length: 48 }, (_, i) => {
  const n = i + 1
  const meta = STYLE_META[i % STYLE_META.length]
  const [titleId, titleEn] = meta.titles[Math.floor(i / STYLE_META.length) % meta.titles.length]
  const file = `${String(n).padStart(2, '0')}.svg`
  return {
    number: n,
    title_id: titleId,
    title_en: titleEn,
    artist: ARTISTS[(i * 5) % ARTISTS.length],
    category: meta.cat,
    year: 2022 + (i % 4),
    technique: TECHNIQUES[i % TECHNIQUES.length],
    material: 'Cotton combed 24s',
    colors: 2 + (i % 4),
    shirts: ['white', 'black', 'cream', 'grey'],
    description_id: null,
    description_en: null,
    file, // nama file di public/artworks/
  }
})

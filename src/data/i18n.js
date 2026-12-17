// ------------------------------------------------------------
// TERJEMAHAN / TRANSLATIONS
// Tambah bahasa baru: salin satu blok (mis. `en`) lalu terjemahkan,
// dan tambahkan kodenya ke LANGS.
// ------------------------------------------------------------

export const LANGS = ['id', 'en']

export const dict = {
  id: {
    site: {
      tagline: '{n} desain ilustrasi',
      intro:
        'Arsip digital berisi {n} desain yang digambar tangan oleh ilustrator lokal. Setiap karya adalah cerita kecil — tentang kota, pagi, laut, dan hal-hal sederhana yang layak dipakai setiap hari.',
      verse: ['Memakai adalah cara lain', 'untuk menceritakan.'],
    },
    intro: { loading: 'Memuat', enter: 'Masuk ke arsip', error: 'Gagal memuat data', retry: 'Coba lagi', empty: 'Belum ada desain. Tambahkan lewat portal admin.' },
    nav: { grid: 'Grid', list: 'Daftar', gallery: 'Galeri', search: 'Cari', about: 'Tentang', skip: 'Lewati ke konten', views: 'Mode tampilan', lang: 'Bahasa' },
    cursor: { drag: 'Seret', view: 'Lihat', pick: 'Pilih', close: 'Tutup', enter: 'Masuk', next: 'Berikutnya', rotate: 'Putar', move: 'Geser', home: 'Beranda' },
    grid: { hint: 'Seret untuk menjelajah, cubit untuk zoom', zoom: 'Zoom', zoomIn: 'Perbesar', zoomOut: 'Perkecil', count: '{n} desain', aria: '{title}, desain nomor {n}' },
    cats: { all: 'Semua', nature: 'Alam', character: 'Karakter', abstract: 'Abstrak', type: 'Tipografi' },
    list: {
      filter: 'Filter kategori',
      cols: ['No.', 'Judul', 'Ilustrator', 'Kategori', 'Teknik', 'Tahun'],
      foot: 'Menampilkan {a} dari {b} desain',
    },
    detail: {
      back: 'Kembali', prev: 'Sebelumnya', next: 'Berikutnya', by: 'oleh {name}',
      specs: { artist: 'Ilustrator', category: 'Kategori', year: 'Tahun', technique: 'Teknik cetak', material: 'Bahan', colors: 'Jumlah warna', sizes: 'Ukuran' },
      colors: '{n} warna',
      mockEyebrow: 'Mockup',
      mockTitle: 'Di atas kain',
      mockText: 'Lihat bagaimana desain ini tampil di kaos. Pilih warna kaos dan sisi cetak, gerakkan kursor untuk memutar.',
      nextDesign: 'Desain berikutnya — {n}',
    },
    shirt: { front: 'Depan', back: 'Belakang', side: 'Sisi kaos', color: 'Warna kaos', size: 'Ukuran cetak', aria: 'Mockup kaos {color} dengan desain {title}' },
    search: { label: 'Cari desain', placeholder: 'Judul, ilustrator, kategori…', results: '{n} hasil untuk “{q}”', suggest: 'Saran untuk Anda', empty: 'Tidak ada yang cocok. Coba kata lain.', close: 'Tutup' },
    about: {
      eyebrow: 'Tentang proyek',
      title: ['Setiap desain', 'menyimpan', 'satu cerita.'],
      how: 'Jelajahi koleksi lewat tiga cara: <b>Grid</b> untuk menyeret dan menemukan secara acak, <b>Daftar</b> untuk menyaring per kategori, dan <b>Galeri</b> untuk melihat satu per satu. Klik sebuah karya untuk melihat detail dan mockup kaosnya.',
      credits: [['Kurasi', 'Design Archive'], ['Ilustrasi', '{a} ilustrator'], ['Produksi', 'Sablon lokal, Bandung'], ['Kontak', 'halo@designarchive.id']],
      close: 'Tutup',
    },
    shirts: { white: 'Putih', black: 'Hitam', cream: 'Krem', grey: 'Abu' },
    techniques: { plastisol: 'Sablon plastisol', rubber: 'Sablon rubber', dtf: 'DTF', discharge: 'Sablon discharge', water: 'Sablon water-based' },
    desc: '“{title}” lahir dari sketsa kecil di buku catatan {artist}. Bentuknya disederhanakan menjadi {n} warna agar tetap tajam saat disablon, tanpa kehilangan rasa goresan tangan aslinya. Cocok dipakai harian, dicetak di bagian dada atau punggung.',
  },

  en: {
    site: {
      tagline: '{n} illustrated designs',
      intro:
        'A digital archive of {n} designs hand-drawn by local illustrators. Each piece is a small story — about the city, mornings, the sea, and simple things worth wearing every day.',
      verse: ['To wear something is another way', 'of telling a story.'],
    },
    intro: { loading: 'Loading', enter: 'Enter the archive', error: 'Could not load data', retry: 'Try again', empty: 'No designs yet. Add some in the admin portal.' },
    nav: { grid: 'Grid', list: 'List', gallery: 'Gallery', search: 'Search', about: 'About', skip: 'Skip to content', views: 'View mode', lang: 'Language' },
    cursor: { drag: 'Drag', view: 'View', pick: 'Select', close: 'Close', enter: 'Enter', next: 'Next', rotate: 'Rotate', move: 'Move', home: 'Home' },
    grid: { hint: 'Drag to explore, pinch to zoom', zoom: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out', count: '{n} designs', aria: '{title}, design number {n}' },
    cats: { all: 'All', nature: 'Nature', character: 'Characters', abstract: 'Abstract', type: 'Typography' },
    list: {
      filter: 'Category filter',
      cols: ['No.', 'Title', 'Illustrator', 'Category', 'Technique', 'Year'],
      foot: 'Showing {a} of {b} designs',
    },
    detail: {
      back: 'Back', prev: 'Previous', next: 'Next', by: 'by {name}',
      specs: { artist: 'Illustrator', category: 'Category', year: 'Year', technique: 'Print technique', material: 'Fabric', colors: 'Colours', sizes: 'Sizes' },
      colors: '{n} colours',
      mockEyebrow: 'Mockup',
      mockTitle: 'On fabric',
      mockText: 'See how this design looks on a t-shirt. Pick a shirt colour and print side, and move your cursor to rotate it.',
      nextDesign: 'Next design — {n}',
    },
    shirt: { front: 'Front', back: 'Back', side: 'Shirt side', color: 'Shirt colour', size: 'Print size', aria: '{color} t-shirt mockup with the design {title}' },
    search: { label: 'Search designs', placeholder: 'Title, illustrator, category…', results: '{n} results for “{q}”', suggest: 'Suggestions for you', empty: 'Nothing matches. Try another word.', close: 'Close' },
    about: {
      eyebrow: 'About the project',
      title: ['Every design', 'carries', 'a story.'],
      how: 'Explore the collection three ways: <b>Grid</b> to drag around and discover at random, <b>List</b> to filter by category, and <b>Gallery</b> to browse one by one. Click any piece to see its details and t-shirt mockup.',
      credits: [['Curation', 'Design Archive'], ['Illustration', '{a} illustrators'], ['Production', 'Local screen printing, Bandung'], ['Contact', 'hello@designarchive.id']],
      close: 'Close',
    },
    shirts: { white: 'White', black: 'Black', cream: 'Cream', grey: 'Grey' },
    techniques: { plastisol: 'Plastisol screen print', rubber: 'Rubber screen print', dtf: 'DTF', discharge: 'Discharge print', water: 'Water-based print' },
    desc: '“{title}” began as a small sketch in {artist}’s notebook. It was simplified into {n} colours so it stays crisp when screen printed, without losing the feel of the original hand-drawn line. Made for everyday wear, printed on the chest or back.',
  },
}

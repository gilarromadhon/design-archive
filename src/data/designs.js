// ------------------------------------------------------------
// DATA DESAIN
// Data diambil dari Supabase (tabel `designs`), diisi lewat portal Kaos Admin.
// Bila VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi di .env.local,
// gallery memakai 48 desain contoh dari sample-designs.js.
//
// Teks yang diterjemahkan: title { id, en } dan (opsional) description { id, en }.
// category, technique & shirts memakai kunci — labelnya ada di src/data/i18n.js.
// ------------------------------------------------------------

import { supabase } from '../lib/supabase.js'
import { sampleDesigns } from './sample-designs.js'

export const site = {
  brand: 'Design Archive',
}

// kunci kategori (label per bahasa ada di i18n.js → cats)
export const categories = ['all', 'nature', 'character', 'abstract', 'type']

// warna kaos untuk mockup (label per bahasa ada di i18n.js → shirts)
export const SHIRT_HEX = {
  white: '#f4f2ee',
  black: '#1c1c1e',
  cream: '#e9dfcb',
  grey: '#9a9a96',
}

const pad2 = (n) => String(n).padStart(2, '0')

/** Baris tabel `designs` → bentuk yang dipakai komponen */
function toDesign(row) {
  const shirts = (row.shirts?.length ? row.shirts : Object.keys(SHIRT_HEX))
    .filter((k) => SHIRT_HEX[k])
    .map((k) => [k, SHIRT_HEX[k]])

  return {
    id: pad2(row.number),
    number: row.number,
    title: { id: row.title_id, en: row.title_en || row.title_id },
    artist: row.artist,
    category: row.category,
    year: row.year,
    technique: row.technique,
    material: row.material,
    colors: row.colors,
    shirts,
    image: row.image_url,
    description: row.description_id
      ? { id: row.description_id, en: row.description_en || row.description_id }
      : undefined,
  }
}

/** Ambil semua desain, urut berdasarkan nomor */
export async function fetchDesigns() {
  if (!supabase) {
    return sampleDesigns.map((d) =>
      toDesign({ ...d, image_url: `${import.meta.env.BASE_URL}artworks/${d.file}` }),
    )
  }

  const { data, error } = await supabase
    .from('designs')
    .select(
      'number, title_id, title_en, artist, category, year, technique, material, colors, shirts, description_id, description_en, image_url',
    )
    .order('number', { ascending: true })

  if (error) throw error
  return data.map(toDesign)
}

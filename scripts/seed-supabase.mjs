// ------------------------------------------------------------
// Isi Supabase dengan 48 desain contoh (public/artworks/*.svg).
// Opsional, cukup dijalankan sekali agar gallery tidak kosong.
//
// Syarat: supabase/schema.sql (di proyek kaos-admin) sudah dijalankan,
// akun admin sudah dibuat, dan .env.local gallery sudah diisi.
//
// Jalankan dari folder kaos-gallery:
//   node --env-file=.env.local scripts/seed-supabase.mjs
//
// Desain dengan nomor yang sudah ada di Supabase dilewati, jadi aman diulang.
// ------------------------------------------------------------
import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout, exit } from 'node:process'
import { createClient } from '@supabase/supabase-js'
import { sampleDesigns } from '../src/data/sample-designs.js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi di .env.local')
  exit(1)
}

const rl = createInterface({ input: stdin, terminal: false })
const lines = rl[Symbol.asyncIterator]()
const ask = async (q) => {
  stdout.write(q)
  const { value } = await lines.next()
  return (value ?? '').trim()
}
const email = await ask('Email admin   : ')
const password = await ask('Password admin: ')
rl.close()

const supabase = createClient(url, key, { auth: { persistSession: false } })
const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
if (loginError) {
  console.error('Login gagal:', loginError.message)
  exit(1)
}

const { data: existing, error: listError } = await supabase.from('designs').select('number')
if (listError) {
  console.error('Gagal membaca tabel designs:', listError.message)
  exit(1)
}
const taken = new Set(existing.map((r) => r.number))

let added = 0
for (const d of sampleDesigns) {
  if (taken.has(d.number)) {
    console.log(`- ${d.file} dilewati (nomor ${d.number} sudah ada)`)
    continue
  }
  const { file, ...row } = d
  const path = `contoh/${file}`
  const body = await readFile(new URL(`../public/artworks/${file}`, import.meta.url))

  const { error: upErr } = await supabase.storage
    .from('artworks')
    .upload(path, body, { contentType: 'image/svg+xml', upsert: true })
  if (upErr) {
    console.error(`✗ ${file}: upload gagal — ${upErr.message}`)
    continue
  }
  const { data: pub } = supabase.storage.from('artworks').getPublicUrl(path)

  const { error: insErr } = await supabase
    .from('designs')
    .insert({ ...row, image_url: pub.publicUrl, image_path: path })
  if (insErr) {
    console.error(`✗ ${file}: simpan gagal — ${insErr.message}`)
    continue
  }
  added++
  console.log(`✓ ${String(d.number).padStart(2, '0')} ${d.title_id}`)
}

console.log(`\nSelesai: ${added} desain ditambahkan.`)
await supabase.auth.signOut()

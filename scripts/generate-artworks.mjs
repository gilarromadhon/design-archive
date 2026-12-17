// Generator artwork contoh (SVG) untuk demo galeri kaos.
// Jalankan: node scripts/generate-artworks.mjs
// Ganti file di public/artworks/ dengan desain asli Anda (jpg/png/svg),
// lalu sesuaikan field `image` di src/data/designs.js.
import { writeFileSync, mkdirSync } from 'node:fs'

const OUT = new URL('../public/artworks/', import.meta.url)
mkdirSync(OUT, { recursive: true })

const W = 800
const H = 1000
const TOTAL = 48

const PALETTES = [
  ['#F2E8D5', '#1B1B1B', '#E4572E', '#2E86AB'],
  ['#FFD23F', '#111111', '#EE4266', '#3BCEAC'],
  ['#1E1E24', '#F4F1DE', '#E07A5F', '#81B29A'],
  ['#E9F1F7', '#0B3954', '#FF5A5F', '#FFBF00'],
  ['#FCE4D8', '#2D1E2F', '#F15152', '#6C9A8B'],
  ['#DDE8B9', '#1F2421', '#E8D33F', '#D1495B'],
  ['#0F4C5C', '#FBF5F3', '#E36414', '#FB8B24'],
  ['#F7F0E8', '#222222', '#6A4C93', '#FFCA3A'],
  ['#FF6B35', '#1A1A1A', '#F7C59F', '#EFEFD0'],
  ['#EDE6F2', '#2B2D42', '#5C7AEA', '#EF233C'],
  ['#C9E4DE', '#16302B', '#F2A541', '#D64933'],
  ['#111111', '#F5F5F0', '#FF3E3E', '#FFD400'],
]

function rng(seed) {
  let s = seed * 9301 + 49297
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

const f = (n) => Math.round(n * 10) / 10

function blob(cx, cy, r, wobble, points, R) {
  const pts = []
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2
    const rr = r * (1 - wobble / 2 + R() * wobble)
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr])
  }
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`
  for (let i = 0; i < points; i++) {
    const p0 = pts[(i - 1 + points) % points]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % points]
    const p3 = pts[(i + 2) % points]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`
  }
  return d + 'Z'
}

const defs = (p, id) => `
<defs>
  <pattern id="dots${id}" width="14" height="14" patternUnits="userSpaceOnUse">
    <circle cx="7" cy="7" r="3.2" fill="${p[1]}"/>
  </pattern>
  <pattern id="lines${id}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="5" height="12" fill="${p[1]}"/>
  </pattern>
  <clipPath id="frame${id}"><rect x="60" y="60" width="680" height="880" rx="6"/></clipPath>
</defs>`

// ---------- Gaya ilustrasi ----------
const styles = {
  sunset(p, R, id) {
    let s = `<circle cx="400" cy="430" r="230" fill="${p[2]}"/>`
    for (let i = 0; i < 7; i++) s += `<rect x="150" y="${470 + i * 30}" width="500" height="${6 + i * 2.5}" fill="${p[0]}"/>`
    s += `<path d="M60,940 L60,690 L220,560 L330,650 L470,500 L620,640 L740,580 L740,940Z" fill="${p[1]}"/>`
    s += `<path d="M60,940 L60,780 L260,700 L420,790 L600,720 L740,800 L740,940Z" fill="${p[3]}"/>`
    for (let i = 0; i < 18; i++) s += `<circle cx="${f(90 + R() * 620)}" cy="${f(90 + R() * 200)}" r="${f(2 + R() * 4)}" fill="${p[1]}"/>`
    return s
  },
  face(p, R, id) {
    let s = `<path d="${blob(400, 520, 250, 0.18, 9, R)}" fill="${p[2]}"/>`
    s += `<path d="${blob(400, 330, 230, 0.5, 11, R)}" fill="${p[1]}"/>`
    const ey = 520
    s += `<ellipse cx="320" cy="${ey}" rx="46" ry="${30 + R() * 20}" fill="${p[0]}"/><circle cx="${f(320 + R() * 16)}" cy="${ey}" r="18" fill="${p[1]}"/>`
    s += `<ellipse cx="480" cy="${ey}" rx="46" ry="${30 + R() * 20}" fill="${p[0]}"/><circle cx="${f(480 + R() * 16)}" cy="${ey}" r="18" fill="${p[1]}"/>`
    s += `<path d="M330,650 Q400,${f(700 + R() * 50)} 470,650" stroke="${p[1]}" stroke-width="16" fill="none" stroke-linecap="round"/>`
    s += `<circle cx="270" cy="610" r="30" fill="${p[3]}" opacity=".8"/><circle cx="530" cy="610" r="30" fill="${p[3]}" opacity=".8"/>`
    s += `<rect x="330" y="760" width="140" height="200" fill="${p[2]}"/><path d="M150,940 Q400,760 650,940Z" fill="${p[3]}"/>`
    return s
  },
  flower(p, R, id) {
    let s = `<rect x="60" y="60" width="680" height="880" fill="url(#lines${id})" opacity=".08"/>`
    s += `<path d="M400,470 C380,640 430,780 400,940" stroke="${p[1]}" stroke-width="14" fill="none"/>`
    s += `<path d="M405,720 C480,640 590,650 620,700 C560,760 470,760 405,720Z" fill="${p[3]}"/>`
    s += `<path d="M398,800 C320,720 210,730 180,780 C240,840 330,840 398,800Z" fill="${p[3]}"/>`
    const n = 7 + Math.floor(R() * 6)
    for (let i = 0; i < n; i++) s += `<ellipse cx="400" cy="300" rx="62" ry="150" fill="${i % 2 ? p[2] : p[1]}" transform="rotate(${f((360 / n) * i)} 400 430)"/>`
    s += `<circle cx="400" cy="430" r="80" fill="${p[0]}"/><circle cx="400" cy="430" r="80" fill="url(#dots${id})"/>`
    return s
  },
  bauhaus(p, R, id) {
    let s = ''
    const cell = 170
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 4; x++) {
        const X = 60 + x * cell, Y = 90 + y * cell
        const c = p[1 + Math.floor(R() * 3)]
        const t = Math.floor(R() * 5)
        if (t === 0) s += `<circle cx="${X + cell / 2}" cy="${Y + cell / 2}" r="${cell / 2 - 6}" fill="${c}"/>`
        else if (t === 1) { const r = Math.floor(R() * 4) * 90; s += `<path d="M${X},${Y} L${X + cell},${Y} A${cell},${cell} 0 0 1 ${X},${Y + cell}Z" fill="${c}" transform="rotate(${r} ${X + cell / 2} ${Y + cell / 2})"/>` }
        else if (t === 2) s += `<rect x="${X + 10}" y="${Y + 10}" width="${cell - 20}" height="${cell - 20}" fill="${c}"/>`
        else if (t === 3) s += `<path d="M${X},${Y + cell} L${X + cell / 2},${Y} L${X + cell},${Y + cell}Z" fill="${c}"/>`
        else s += `<rect x="${X}" y="${Y}" width="${cell}" height="${cell}" fill="url(#dots${id})" opacity=".9"/>`
      }
    return s
  },
  waves(p, R, id) {
    let s = ''
    const bands = 9
    for (let i = 0; i < bands; i++) {
      const y = 140 + i * 95
      const amp = 20 + R() * 40
      const ph = R() * 6
      let d = `M60,${y}`
      for (let x = 60; x <= 740; x += 20) d += ` L${x},${f(y + Math.sin(x / 60 + ph) * amp)}`
      d += ` L740,1000 L60,1000Z`
      s += `<path d="${d}" fill="${[p[2], p[1], p[3]][i % 3]}"/>`
    }
    s += `<circle cx="${f(200 + R() * 400)}" cy="170" r="60" fill="${p[0]}" stroke="${p[1]}" stroke-width="10"/>`
    return s
  },
  badge(p, R, id, n, word) {
    const txt = `${word} • KAOS ILUSTRASI • No.${String(n).padStart(2, '0')} • `
    let s = `<circle cx="400" cy="480" r="300" fill="${p[1]}"/><circle cx="400" cy="480" r="215" fill="${p[2]}"/>`
    s += `<path id="cp${id}" d="M400,480 m-255,0 a255,255 0 1,1 510,0 a255,255 0 1,1 -510,0" fill="none"/>`
    s += `<text font-family="Arial Black,Impact,sans-serif" font-size="38" letter-spacing="5" fill="${p[0]}"><textPath href="#cp${id}">${txt}${txt.slice(0, 18)}</textPath></text>`
    // bintang
    let d = ''
    const k = 5 + Math.floor(R() * 4)
    for (let i = 0; i < k * 2; i++) {
      const a = (i / (k * 2)) * Math.PI * 2 - Math.PI / 2
      const r = i % 2 ? 70 : 160
      d += `${i ? 'L' : 'M'}${f(400 + Math.cos(a) * r)},${f(480 + Math.sin(a) * r)} `
    }
    s += `<path d="${d}Z" fill="${p[3]}" stroke="${p[1]}" stroke-width="8"/>`
    s += `<text x="400" y="890" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-size="54" fill="${p[1]}">${word}</text>`
    return s
  },
  creature(p, R, id) {
    let s = ''
    for (let i = 0; i < 5; i++) s += `<path d="M${270 + i * 65},700 q${f(-20 + R() * 40)},120 ${f(-10 + R() * 20)},200" stroke="${p[1]}" stroke-width="22" stroke-linecap="round" fill="none"/>`
    s += `<path d="${blob(400, 500, 260, 0.35, 10, R)}" fill="${p[3]}"/>`
    s += `<path d="${blob(400, 500, 260, 0.35, 10, R)}" fill="url(#dots${id})" opacity=".18"/>`
    const eyes = 1 + Math.floor(R() * 4)
    for (let i = 0; i < eyes; i++) {
      const x = 400 + (i - (eyes - 1) / 2) * 110, y = 430 + (R() - 0.5) * 60, r = 40 + R() * 25
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${p[0]}" stroke="${p[1]}" stroke-width="8"/><circle cx="${f(x + 8)}" cy="${f(y + 6)}" r="${f(r * 0.4)}" fill="${p[1]}"/>`
    }
    s += `<path d="M300,590 Q400,${f(660 + R() * 40)} 500,590" fill="${p[1]}"/>`
    for (let i = 0; i < 4; i++) s += `<path d="M${330 + i * 45},598 l15,30 l15,-30Z" fill="${p[0]}"/>`
    return s
  },
  planet(p, R, id) {
    let s = ''
    for (let i = 0; i < 40; i++) {
      const x = 80 + R() * 640, y = 80 + R() * 840, r = 1 + R() * 4
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${p[0] === '#111111' || p[0] === '#1E1E24' || p[0] === '#0F4C5C' ? p[1] : p[1]}"/>`
    }
    s += `<ellipse cx="400" cy="500" rx="330" ry="80" fill="none" stroke="${p[3]}" stroke-width="26" transform="rotate(-18 400 500)"/>`
    s += `<circle cx="400" cy="500" r="190" fill="${p[2]}"/>`
    s += `<clipPath id="pc${id}"><circle cx="400" cy="500" r="190"/></clipPath><g clip-path="url(#pc${id})">`
    for (let i = 0; i < 6; i++) s += `<rect x="180" y="${340 + i * 60}" width="440" height="22" fill="${p[1]}" opacity=".25"/>`
    s += `</g><path d="M86,560 A330,80 -18 0,0 714,440" fill="none" stroke="${p[3]}" stroke-width="26" transform="rotate(-18 400 500)" opacity="0"/>`
    s += `<path d="M120,610 Q400,640 690,400" stroke="${p[3]}" stroke-width="26" fill="none"/>`
    s += `<circle cx="${f(150 + R() * 100)}" cy="200" r="40" fill="${p[0]}" stroke="${p[1]}" stroke-width="6"/>`
    return s
  },
  eye(p, R, id) {
    let s = ''
    const rays = 24
    for (let i = 0; i < rays; i++) s += `<rect x="395" y="60" width="10" height="200" fill="${p[1]}" transform="rotate(${f((360 / rays) * i)} 400 500)"/>`
    s += `<path d="M110,500 Q400,180 690,500 Q400,820 110,500Z" fill="${p[0]}" stroke="${p[1]}" stroke-width="16"/>`
    s += `<circle cx="400" cy="500" r="150" fill="${p[2]}"/><circle cx="400" cy="500" r="150" fill="url(#dots${id})" opacity=".3"/>`
    s += `<circle cx="400" cy="500" r="64" fill="${p[1]}"/><circle cx="430" cy="470" r="22" fill="${p[0]}"/>`
    s += `<path d="M110,500 Q400,180 690,500" fill="none" stroke="${p[3]}" stroke-width="8" transform="translate(0,-40)"/>`
    return s
  },
  cat(p, R, id) {
    let s = `<path d="M180,420 L230,170 L360,330 L440,330 L570,170 L620,420 Q640,760 400,780 Q160,760 180,420Z" fill="${p[1]}"/>`
    s += `<path d="M230,220 L270,320 L320,320Z M570,220 L530,320 L480,320Z" fill="${p[2]}"/>`
    s += `<ellipse cx="310" cy="500" rx="50" ry="60" fill="${p[3]}"/><rect x="302" y="450" width="16" height="100" rx="8" fill="${p[1]}"/>`
    s += `<ellipse cx="490" cy="500" rx="50" ry="60" fill="${p[3]}"/><rect x="482" y="450" width="16" height="100" rx="8" fill="${p[1]}"/>`
    s += `<path d="M380,600 L420,600 L400,625Z" fill="${p[2]}"/>`
    for (let i = -1; i <= 1; i++) {
      s += `<path d="M330,${620 + i * 22} L170,${610 + i * 45}" stroke="${p[0]}" stroke-width="5"/>`
      s += `<path d="M470,${620 + i * 22} L630,${610 + i * 45}" stroke="${p[0]}" stroke-width="5"/>`
    }
    s += `<path d="M120,940 Q400,700 680,940Z" fill="${p[2]}"/>`
    return s
  },
  type(p, R, id, n, word) {
    const words = word.split(' ')
    let s = `<rect x="60" y="60" width="680" height="880" fill="url(#lines${id})" opacity=".12"/>`
    const fs = words.length > 2 ? 150 : 190
    words.forEach((w, i) => {
      const y = 300 + i * (fs * 0.95)
      s += `<text x="400" y="${y + 10}" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-size="${fs}" fill="${p[3]}" textLength="${Math.min(620, w.length * fs * 0.6)}" lengthAdjust="spacingAndGlyphs">${w}</text>`
      s += `<text x="392" y="${y}" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-size="${fs}" fill="${i % 2 ? p[2] : p[1]}" textLength="${Math.min(620, w.length * fs * 0.6)}" lengthAdjust="spacingAndGlyphs">${w}</text>`
    })
    s += `<circle cx="640" cy="840" r="60" fill="${p[2]}"/><text x="640" y="853" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="36" fill="${p[0]}">${String(n).padStart(2, '0')}</text>`
    return s
  },
  mushroom(p, R, id) {
    let s = ''
    const k = 3
    for (let i = 0; i < k; i++) {
      const x = 220 + i * 180, sc = 0.7 + R() * 0.5, y = 940
      const h = 260 * sc, w = 70 * sc, cap = 140 * sc
      s += `<path d="M${f(x - w / 2)},${y} Q${f(x - w / 2 - 10)},${f(y - h / 2)} ${f(x - w / 3)},${f(y - h)} L${f(x + w / 3)},${f(y - h)} Q${f(x + w / 2 + 10)},${f(y - h / 2)} ${f(x + w / 2)},${y}Z" fill="${p[0]}" stroke="${p[1]}" stroke-width="8"/>`
      s += `<path d="M${f(x - cap)},${f(y - h)} Q${x},${f(y - h - cap * 1.6)} ${f(x + cap)},${f(y - h)}Z" fill="${p[2]}" stroke="${p[1]}" stroke-width="8"/>`
      for (let j = 0; j < 4; j++) s += `<circle cx="${f(x - cap * 0.5 + R() * cap)}" cy="${f(y - h - 20 - R() * cap * 0.5)}" r="${f(8 + R() * 10)}" fill="${p[0]}"/>`
    }
    s += `<path d="${blob(400, 230, 120, 0.3, 8, R)}" fill="${p[3]}"/>`
    return s
  },
}

const STYLE_KEYS = Object.keys(styles)
const WORDS = ['JALAN TERUS', 'TETAP WARAS', 'SANTAI DULU', 'KOPI PAGI', 'KOTA HUJAN', 'PULANG', 'SENJA', 'NGOPI', 'MERDEKA', 'LAUT LEPAS', 'TIDUR SIANG', 'KERJA KERAS']

for (let n = 1; n <= TOTAL; n++) {
  const R = rng(n * 7 + 3)
  const p = PALETTES[(n * 5) % PALETTES.length]
  const key = STYLE_KEYS[(n - 1) % STYLE_KEYS.length]
  const word = WORDS[(n * 3) % WORDS.length]
  const id = `a${n}`
  const body = styles[key](p, R, id, n, word)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${defs(p, id)}
<rect width="${W}" height="${H}" fill="${p[0]}"/>
<g clip-path="url(#frame${id})"><rect x="60" y="60" width="680" height="880" fill="${p[0]}"/>${body}</g>
<rect x="60" y="60" width="680" height="880" rx="6" fill="none" stroke="${p[1]}" stroke-width="4"/>
</svg>`
  writeFileSync(new URL(`${String(n).padStart(2, '0')}.svg`, OUT), svg)
}
console.log(`✓ ${TOTAL} artwork dibuat di public/artworks/`)

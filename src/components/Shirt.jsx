import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useLang } from '../lib/i18n.jsx'

/**
 * Mockup kaos realistis (flat-lay dari foto asli) dirender di <canvas>.
 *
 * Teknik sama seperti smart-object mockup di Photoshop:
 *  1. siluet kaos diwarnai sesuai warna pilihan
 *  2. artwork “dibengkokkan” mengikuti lipatan kain (displacement map)
 *  3. peta bayangan di-multiply, peta highlight di-screen
 *  4. bayangan kaos di lantai (dari foto) di bawahnya
 *
 * Peta dibuat oleh scripts/shirt-from-photo.py → public/mockup/
 * (ukuran peta & area cetak dibaca dari public/mockup/mockup.json)
 */
const BASE = `${import.meta.env.BASE_URL}mockup/`
let META = null
const loadMeta = () =>
  (META ||= fetch(`${BASE}mockup.json`).then((r) => r.json()).then((m) => {
    const toRect = ([x, y, w, h]) => ({ x, y, w, h })
    return { ...m, areas: { front: toRect(m.areas.front), back: toRect(m.areas.back) } }
  }))

// ---------- cache tingkat modul (dipakai ulang antar halaman detail)
const loadImg = (src) =>
  new Promise((res, rej) => {
    const img = new Image()
    // artwork dari Supabase Storage ada di domain lain: tanpa ini canvas "tainted"
    // dan getImageData gagal (Supabase mengirim header CORS yang dibutuhkan)
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => res(img)
    img.onerror = rej
    img.src = src
  })

const mapCache = {}
function loadSide(side) {
  if (!mapCache[side]) {
    mapCache[side] = Promise.all([
      loadImg(`${BASE}${side}-shade.webp`),
      loadImg(`${BASE}${side}-light.webp`),
      loadImg(`${BASE}${side}-disp.png`),
    ]).then(([shade, light, dispImg]) => {
      const c = document.createElement('canvas')
      c.width = dispImg.width
      c.height = dispImg.height
      const x = c.getContext('2d', { willReadFrequently: true })
      x.drawImage(dispImg, 0, 0)
      const disp = { data: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }
      const silhouette = smoothSilhouette(shade)
      return { shade, light, silhouette, groundContact: contactShadow(silhouette), disp }
    })
  }
  return mapCache[side]
}

/**
 * Siluet kaos yang dihaluskan (blur + ambang).
 * Tepi kelim lengan & bawah di foto bergerigi sehingga kaos tampak
 * compang-camping, terutama pada warna yang kontras dengan latar.
 */
const EDGE_SMOOTH = 12 // px: makin besar, tepi makin rata
function smoothSilhouette(shade) {
  const c = document.createElement('canvas')
  c.width = shade.width
  c.height = shade.height
  const x = c.getContext('2d', { willReadFrequently: true })
  x.filter = `blur(${EDGE_SMOOTH}px)`
  x.drawImage(shade, 0, 0)
  x.filter = 'none'
  const img = x.getImageData(0, 0, c.width, c.height)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    // ambang lembut di sekitar 50% → kontur halus tanpa gerigi, tepi tetap tajam
    const t = Math.min(1, Math.max(0, (d[i + 3] / 255 - 0.46) / 0.08))
    d[i] = d[i + 1] = d[i + 2] = 0
    d[i + 3] = t * t * (3 - 2 * t) * 255
  }
  x.putImageData(img, 0, 0)
  return c
}

/**
 * Bayangan kontak, dibuat dari siluet yang dihaluskan.
 * Bayangan lantai dari foto (public/mockup/*-ground.webp) mengikuti kontur
 * yang bergerigi & membuat siluet tampak membesar, jadi tidak dipakai lagi.
 * Di sini: satu bayangan rapat di tepi + satu bayangan lebar yang sangat tipis.
 */
function contactShadow(shade) {
  const c = document.createElement('canvas')
  c.width = shade.width
  c.height = shade.height
  const x = c.getContext('2d')
  x.filter = 'blur(14px)'
  x.globalAlpha = 0.18
  x.drawImage(shade, 4, 10)
  x.filter = 'blur(3px)'
  x.globalAlpha = 0.35
  x.drawImage(shade, 1, 3)
  x.filter = 'none'
  x.globalAlpha = 1
  // jadikan hitam murni, lalu buang bagian di bawah kain
  x.globalCompositeOperation = 'source-in'
  x.fillStyle = '#000'
  x.fillRect(0, 0, c.width, c.height)
  x.globalCompositeOperation = 'destination-out'
  x.drawImage(shade, 0, 0)
  return c
}

let inkNoise = null
const getNoise = (n) => {
  if (!inkNoise || inkNoise.length < n) {
    inkNoise = new Float32Array(n)
    for (let i = 0; i < n; i++) inkNoise[i] = Math.random()
  }
  return inkNoise
}

// Ruang gerak artwork di sekitar area cetak (proporsi area), saat digeser
const MOVE_X = 0.3
const MOVE_Y = 0.22
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/**
 * Artwork → canvas yang sudah dibengkokkan mengikuti lipatan + tekstur tinta.
 * `offset` ({x, y} px peta) menggeser artwork dari posisi bawaannya; nilainya
 * dibatasi agar tetap di dalam ruang gerak dan ditulis balik ke objek yang sama.
 * Hasil: { canvas, x, y, art: {x, y, w, h} } (koordinat peta).
 */
function buildPrint(art, side, maps, meta, scale = 1, offset = { x: 0, y: 0 }) {
  const A = meta.areas[side]
  const DISP_AMP = meta.dispAmp
  // wilayah yang dirender = area cetak + ruang gerak (tetap di dalam peta)
  const rx0 = Math.max(0, Math.round(A.x - A.w * MOVE_X))
  const ry0 = Math.max(0, Math.round(A.y - A.h * MOVE_Y))
  const rx1 = Math.min(meta.width, Math.round(A.x + A.w * (1 + MOVE_X)))
  const ry1 = Math.min(meta.height, Math.round(A.y + A.h * (1 + MOVE_Y)))
  const pw = rx1 - rx0
  const ph = ry1 - ry0
  const src = document.createElement('canvas')
  src.width = pw
  src.height = ph
  const sx = src.getContext('2d', { willReadFrequently: true })
  // object-fit: cover terhadap area cetak, lalu diperkecil sesuai `scale`:
  // tetap di tengah secara horizontal, makin kecil makin naik ke arah dada
  const r = Math.max(A.w / art.naturalWidth, A.h / art.naturalHeight) * scale
  const dw = art.naturalWidth * r
  const dh = art.naturalHeight * r
  const baseX = A.x - rx0 + (A.w - dw) / 2
  const baseY = A.y - ry0 + ((A.h - dh) / 2) * scale
  const left = clamp(baseX + offset.x, Math.min(0, pw - dw), Math.max(0, pw - dw))
  const top = clamp(baseY + offset.y, Math.min(0, ph - dh), Math.max(0, ph - dh))
  offset.x = left - baseX
  offset.y = top - baseY
  sx.drawImage(art, left, top, dw, dh)
  const s = sx.getImageData(0, 0, pw, ph).data
  const out = sx.createImageData(pw, ph)
  const o = out.data
  const { data: d, w: dwid } = maps.disp
  const dsc = dwid / meta.width // peta displacement setengah resolusi
  const noise = getNoise(pw * ph)
  const x0 = rx0
  const y0 = ry0

  for (let py = 0; py < ph; py++) {
    for (let px = 0; px < pw; px++) {
      const di = (((((y0 + py) * dsc) | 0) * dwid + (((x0 + px) * dsc) | 0)) << 2)
      const fx = px - ((d[di] - 128) / 127) * DISP_AMP
      const fy = py - ((d[di + 1] - 128) / 127) * DISP_AMP
      // bilinear sampling
      const ix = Math.floor(fx)
      const iy = Math.floor(fy)
      const tx = fx - ix
      const ty = fy - iy
      const oi = (py * pw + px) << 2
      let r0 = 0, g0 = 0, b0 = 0, a0 = 0
      for (let k = 0; k < 4; k++) {
        const xx = ix + (k & 1)
        const yy = iy + (k >> 1)
        if (xx < 0 || yy < 0 || xx >= pw || yy >= ph) continue
        const wgt = ((k & 1) ? tx : 1 - tx) * ((k >> 1) ? ty : 1 - ty)
        const si = (yy * pw + xx) << 2
        const sa = s[si + 3] * wgt
        r0 += s[si] * sa
        g0 += s[si + 1] * sa
        b0 += s[si + 2] * sa
        a0 += sa
      }
      if (a0 > 0) {
        o[oi] = r0 / a0
        o[oi + 1] = g0 / a0
        o[oi + 2] = b0 / a0
      }
      // tinta sablon: sedikit tidak rata, tekstur kain tembus
      o[oi + 3] = a0 * (0.9 + noise[py * pw + px] * 0.1)
    }
  }
  const c = document.createElement('canvas')
  c.width = pw
  c.height = ph
  c.getContext('2d').putImageData(out, 0, 0)
  return { canvas: c, x: rx0, y: ry0, art: { x: rx0 + left, y: ry0 + top, w: dw, h: dh } }
}

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

export default function Shirt({ image, shirts, title }) {
  const { t } = useLang()
  const [color, setColor] = useState(0)
  const [side, setSide] = useState('front')
  const [ready, setReady] = useState(false)
  const stage = useRef(null)
  const wrap = useRef(null)
  const canvas = useRef(null)
  const st = useRef({ maps: {}, prints: {}, rgb: hexToRgb(shirts[0][1]), side: 'front', meta: null, layer: null, angle: { v: 0 }, art: null, scale: 1, offset: { front: { x: 0, y: 0 }, back: { x: 0, y: 0 } } })
  const [size, setSize] = useState({ w: 1400, h: 1230 })

  // ---------- render satu frame
  const render = () => {
    const s = st.current
    const maps = s.maps[s.side]
    const print = s.prints[s.side]
    const cv = canvas.current
    if (!maps || !cv || !s.meta) return
    const { width: MW, height: MH } = s.meta
    // lapisan kaos dirender terpisah, lalu ditaruh di atas bayangan lantai
    if (!s.layer) {
      s.layer = document.createElement('canvas')
      s.layer.width = MW
      s.layer.height = MH
    }
    const ctx = s.layer.getContext('2d')
    const { r, g, b } = s.rgb
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255

    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, MW, MH)
    // 1. siluet berwarna
    ctx.drawImage(maps.shade, 0, 0)
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`
    ctx.fillRect(0, 0, MW, MH)
    // 2. artwork (sudah dibengkokkan), hanya di atas kain
    if (print) {
      ctx.globalCompositeOperation = 'source-atop'
      ctx.globalAlpha = 0.96
      ctx.drawImage(print.canvas, print.x, print.y)
      ctx.globalAlpha = 1
    }
    // 3. bayangan & highlight kain dari foto
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(maps.shade, 0, 0)
    ctx.globalCompositeOperation = 'screen'
    // kaos gelap: highlight lebih tipis agar hitam tetap pekat, lipatan tetap terbaca
    ctx.globalAlpha = lum < 0.3 ? 0.55 : 0.25 + (1 - lum) * 0.6
    ctx.drawImage(maps.light, 0, 0)

    // rapikan kontur — celah gerigi diisi warna kain di sekitarnya
    // (lapisan digeser ke segala arah di bawahnya), lalu dipotong dengan siluet halus
    {
      if (!s.fill) {
        s.fill = document.createElement('canvas')
        s.fill.width = MW
        s.fill.height = MH
      }
      const fx = s.fill.getContext('2d')
      fx.clearRect(0, 0, MW, MH)
      fx.drawImage(s.layer, 0, 0)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'destination-over'
      for (const rr of [3, 6, 10, 14]) {
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2
          ctx.drawImage(s.fill, Math.cos(a) * rr, Math.sin(a) * rr)
        }
      }
      ctx.globalCompositeOperation = 'destination-in'
      ctx.drawImage(maps.silhouette, 0, 0)
    }

    // 4. komposisi akhir: bayangan lantai + kaos
    const out = cv.getContext('2d')
    out.clearRect(0, 0, MW, MH)
    // bayangan kontak dari siluet halus
    out.drawImage(maps.groundContact, 0, 0)
    out.drawImage(s.layer, 0, 0)
  }

  // ---------- muat peta + bangun print untuk kedua sisi
  useEffect(() => {
    let alive = true
    const s = st.current
    Promise.all([loadMeta(), loadSide('front'), loadSide('back'), loadImg(image)]).then(([meta, front, back, art]) => {
      if (!alive) return
      s.meta = meta
      s.maps = { front, back }
      s.art = art
      s.prints = {}
      setSize({ w: meta.width, h: meta.height })
      s.offset = { front: { x: 0, y: 0 }, back: { x: 0, y: 0 } }
      s.prints.front = buildPrint(art, 'front', front, meta, s.scale, s.offset.front)
      render()
      setReady(true)
      // sisi belakang dibangun saat browser senggang
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200))
      idle(() => alive && !s.prints.back && (s.prints.back = buildPrint(art, 'back', back, meta, s.scale, s.offset.back)))
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image])

  useEffect(() => {
    if (ready) gsap.fromTo(canvas.current, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out' })
  }, [ready])

  // ---------- ganti warna: transisi halus
  const pickColor = (i) => {
    setColor(i)
    gsap.to(st.current.rgb, { ...hexToRgb(shirts[i][1]), duration: 0.6, ease: 'power2.out', onUpdate: render })
  }

  // ---------- tilt 3D mengikuti kursor
  useEffect(() => {
    const el = stage.current
    const rx = gsap.quickTo(wrap.current, 'rotationX', { duration: 0.9, ease: 'power3' })
    const ry = gsap.quickTo(wrap.current, 'rotationY', { duration: 0.9, ease: 'power3' })
    const move = (e) => {
      const r = el.getBoundingClientRect()
      ry(((e.clientX - r.left) / r.width - 0.5) * 10)
      rx(-((e.clientY - r.top) / r.height - 0.5) * 7)
    }
    const leave = () => {
      rx(0)
      ry(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  // ---------- ukuran cetakan
  const [printSize, setPrintSize] = useState(100)
  const sizeRaf = useRef(0)
  const changeSize = (v) => {
    setPrintSize(v)
    const s = st.current
    s.scale = v / 100
    cancelAnimationFrame(sizeRaf.current)
    sizeRaf.current = requestAnimationFrame(() => {
      if (!s.art || !s.meta) return
      // bangun ulang sisi yang tampil; sisi lain dibangun saat dibutuhkan
      s.prints = { [s.side]: buildPrint(s.art, s.side, s.maps[s.side], s.meta, s.scale, s.offset[s.side]) }
      render()
    })
  }

  // ---------- geser artwork
  const moveRaf = useRef(0)
  const rebuildSide = () => {
    cancelAnimationFrame(moveRaf.current)
    moveRaf.current = requestAnimationFrame(() => {
      const s = st.current
      if (!s.art || !s.meta) return
      s.prints[s.side] = buildPrint(s.art, s.side, s.maps[s.side], s.meta, s.scale, s.offset[s.side])
      render()
    })
  }
  // titik layar → koordinat peta (kanvas); null bila kanvas belum siap
  const toMap = (e) => {
    const s = st.current
    const r = canvas.current?.getBoundingClientRect()
    if (!r || !r.width || !s.meta) return null
    return { x: ((e.clientX - r.left) / r.width) * s.meta.width, y: ((e.clientY - r.top) / r.height) * s.meta.height, k: s.meta.width / r.width }
  }
  // apakah titik berada di atas artwork sisi yang tampil (hanya saat kaos menghadap lurus)
  const overArt = (e) => {
    const s = st.current
    const a = s.prints[s.side]?.art
    const local = s.angle.v - Math.round(s.angle.v / 180) * 180
    if (!a || Math.abs(local) > 2) return false
    const p = toMap(e)
    return !!p && p.x >= a.x && p.x <= a.x + a.w && p.y >= a.y && p.y <= a.y + a.h
  }
  const resetArt = () => {
    const s = st.current
    const o = s.offset[s.side]
    gsap.killTweensOf(o)
    gsap.to(o, { x: 0, y: 0, duration: 0.6, ease: 'expo.out', onUpdate: rebuildSide })
  }

  // ---------- putar (seret) & balik depan/belakang
  // Sudut kaos disimpan kontinu (derajat). Kanvas datar, jadi yang ditampilkan
  // adalah sudut dalam rentang -90..90 dan sisinya ditentukan per setengah putaran.
  const sideAt = (deg) => (Math.round(deg / 180) % 2 === 0 ? 'front' : 'back')
  const applyAngle = () => {
    const s = st.current
    const a = s.angle.v
    const next = sideAt(a)
    const local = a - Math.round(a / 180) * 180 // -90..90
    gsap.set(canvas.current, { rotationY: local })
    if (next !== s.side) {
      if (!s.prints[next] && s.maps[next] && s.art) s.prints[next] = buildPrint(s.art, next, s.maps[next], s.meta, s.scale, s.offset[next])
      s.side = next
      setSide(next)
      render()
    }
  }
  const spinTo = (deg, duration = 0.9) => {
    const s = st.current
    gsap.killTweensOf(s.angle)
    gsap.to(s.angle, { v: deg, duration, ease: 'expo.out', onUpdate: applyAngle })
  }
  const flip = (next) => {
    const s = st.current
    const base = Math.round(s.angle.v / 180) * 180
    if (sideAt(base) === next) return
    spinTo(base + 180)
  }

  useEffect(() => {
    const el = stage.current
    const s = st.current
    let drag = null
    let art = null // seret artwork
    const rotateLabel = t('cursor.rotate')
    const down = (e) => {
      if (e.button !== 0 || e.target.closest('button')) return
      if (overArt(e)) {
        const p = toMap(e)
        const o = s.offset[s.side]
        gsap.killTweensOf(o)
        art = { x: e.clientX, y: e.clientY, ox: o.x, oy: o.y, k: p.k }
        el.setPointerCapture?.(e.pointerId)
        el.classList.add('is-moving-art')
        return
      }
      gsap.killTweensOf(s.angle)
      drag = { x: e.clientX, start: s.angle.v, moved: 0, lastX: e.clientX, lastT: performance.now(), v: 0 }
      el.setPointerCapture?.(e.pointerId)
      el.classList.add('is-spinning')
    }
    const move = (e) => {
      if (art) {
        const o = s.offset[s.side]
        o.x = art.ox + (e.clientX - art.x) * art.k
        o.y = art.oy + (e.clientY - art.y) * art.k
        rebuildSide()
        return
      }
      if (!drag) {
        // label kursor: "Geser" di atas artwork, "Putar" di tempat lain
        const l = overArt(e) ? t('cursor.move') : rotateLabel
        if (el.getAttribute('data-cursor') !== l) el.setAttribute('data-cursor', l)
        return
      }
      const dx = e.clientX - drag.x
      drag.moved = Math.max(drag.moved, Math.abs(dx))
      const now = performance.now()
      const dt = Math.max(1, now - drag.lastT)
      drag.v = ((e.clientX - drag.lastX) / dt) * 0.6 + drag.v * 0.4
      drag.lastX = e.clientX
      drag.lastT = now
      s.angle.v = drag.start + dx * (360 / Math.max(300, el.clientWidth))
      applyAngle()
    }
    const up = () => {
      if (art) {
        art = null
        el.classList.remove('is-moving-art')
        return
      }
      if (!drag) return
      const d = drag
      drag = null
      el.classList.remove('is-spinning')
      if (d.moved < 5) {
        // klik → balik ke sisi lain
        spinTo(Math.round(s.angle.v / 180) * 180 + 180)
        return
      }
      // lepas → berhenti di sisi terdekat (dengan sedikit inersia)
      const proj = s.angle.v + d.v * 120
      spinTo(Math.round(proj / 180) * 180)
    }
    const dbl = (e) => overArt(e) && resetArt()
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('dblclick', dbl)
    return () => {
      el.removeEventListener('dblclick', dbl)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, t])

  return (
    <div className="shirt">
      <div className="shirt-stage" ref={stage} data-cursor={t('cursor.rotate')}>
        <div className="shirt-3d" ref={wrap}>
          <canvas
            ref={canvas}
            width={size.w}
            height={size.h}
            className="shirt-canvas"
            role="img"
            aria-label={t('shirt.aria', { color: shirts[color][0], title })}
            style={{ visibility: 'hidden' }}
          />
        </div>
        {!ready && <span className="shirt-loading" />}
      </div>

      <div className="shirt-controls">
        <div className="seg" role="group" aria-label={t('shirt.side')}>
          {[['front', t('shirt.front')], ['back', t('shirt.back')]].map(([k, l]) => (
            <button key={k} className={side === k ? 'is-active' : ''} onClick={() => flip(k)} aria-pressed={side === k}>
              {l}
            </button>
          ))}
        </div>
        <div className="swatches" role="group" aria-label={t('shirt.color')}>
          {shirts.map(([name, hex], i) => (
            <button
              key={hex}
              className={`swatch ${i === color ? 'is-active' : ''}`}
              style={{ '--c': hex }}
              onClick={() => pickColor(i)}
              aria-label={name}
              aria-pressed={i === color}
              title={name}
            />
          ))}
          <span className="swatch-name">{shirts[color][0]}</span>
        </div>
        <label className="print-size">
          <span>{t('shirt.size')}</span>
          <input
            type="range"
            min="40"
            max="100"
            step="5"
            value={printSize}
            style={{ '--p': `${((printSize - 40) / 60) * 100}%` }}
            onChange={(e) => changeSize(Number(e.target.value))}
            aria-valuetext={`${printSize}%`}
          />
          <span className="print-size-val">{printSize}%</span>
        </label>
      </div>
    </div>
  )
}

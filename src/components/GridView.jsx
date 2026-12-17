import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { lerp, mod, pad } from '../lib/utils.jsx'
import { useLang } from '../lib/i18n.jsx'

/**
 * Grid tak terbatas yang bisa diseret ke segala arah (drag / wheel / touch).
 * Posisi tile dihitung tiap frame dengan modulo sehingga grid “membungkus”.
 */
const MIN_ZOOM = 0.5
const MAX_ZOOM = 1.8
const CAP_H = 34 // tinggi keterangan di bawah gambar (tidak ikut di-zoom)

export default function GridView({ designs, onOpen, paused, ref }) {
  const { t } = useLang()
  const root = useRef(null)
  const tiles = useRef([])
  const state = useRef({
    cur: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    last: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    drag: null,
    moved: 0,
    scale: 1,
    zoom: 1,
    pinch: null,
    layout: null,
  })

  // Hitung ukuran tile & jumlah kolom/baris berdasarkan viewport.
  // Ukuran tile dibatasi (tidak ikut membesar saat layar sangat lebar / browser
  // di-zoom out); sebagai gantinya jumlah kolom & baris yang bertambah.
  // `zoom` (pinch / tombol / ctrl+scroll) mengalikan ukuran tile & jarak.
  const computeLayout = (len, zoom = 1) => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const mobile = vw < 700
    const ref = Math.min(vw, 1920)
    const w0 = Math.round(mobile ? Math.max(100, ref * 0.27) : Math.min(200, Math.max(120, ref * 0.095)))
    // jarak antar gambar (horizontal & vertikal)
    const gap0 = Math.round(mobile ? Math.max(44, ref * 0.11) : Math.max(84, ref * 0.065))
    // grid harus lebih lebar/tinggi dari layar agar wrap tidak terlihat. Jumlah kolom & baris
    // dihitung untuk zoom terkecil, jadi tetap sama saat zoom berubah (tile tidak berpindah).
    // Jumlah kolom dibuat genap supaya offset kolom ganjil tetap selang-seling.
    const minCellW = (w0 + gap0) * MIN_ZOOM
    const minCellH = (w0 * 1.25 + gap0) * MIN_ZOOM + CAP_H
    let cols = Math.max(8, Math.ceil(vw / minCellW) + 2)
    if (cols % 2) cols++
    const rows = Math.max(4, Math.ceil(vh / minCellH) + 2, Math.ceil(len / cols))
    const w = w0 * zoom
    const gap = gap0 * zoom
    const cellW = w + gap
    const cellH = w * 1.25 + gap + CAP_H
    return { w, gap, cols, rows, cellW, cellH, totalW: cols * cellW, totalH: rows * cellH, vw, vh }
  }

  const [dims, setDims] = useState(() => {
    const L = computeLayout(designs.length, 1)
    return { cols: L.cols, rows: L.rows }
  })
  const lenRef = useRef(designs.length)

  // Desain diulang sampai seluruh sel terisi
  const cells = useMemo(
    () => Array.from({ length: dims.cols * dims.rows }, (_, i) => designs[i % designs.length]),
    [designs, dims],
  )

  const measure = () => {
    const L = computeLayout(lenRef.current, state.current.zoom)
    state.current.layout = L
    root.current?.style.setProperty('--tile-w', `${L.w}px`)
    setDims((d) => (d.cols === L.cols && d.rows === L.rows ? d : { cols: L.cols, rows: L.rows }))
  }

  // Zoom di sekitar titik layar (cx, cy): titik itu tetap di tempat.
  const setZoom = (z, cx, cy) => {
    const s = state.current
    const old = s.layout
    z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))
    if (!old || z === s.zoom) return
    s.zoom = z
    const L = computeLayout(lenRef.current, z)
    s.layout = L
    const rx = L.cellW / old.cellW
    const ry = L.cellH / old.cellH
    for (const p of [s.cur, s.target, s.last]) {
      p.x = cx - (cx - p.x) * rx
      p.y = cy - (cy - p.y) * ry
    }
    root.current.style.setProperty('--tile-w', `${L.w}px`)
    // zoom jauh: keterangan disembunyikan agar tidak berdesakan
    root.current.classList.toggle('is-far', z < 0.75)
    position()
  }
  // Zoom halus (tombol / keyboard) di sekitar tengah layar
  const zoomTween = useRef({ v: 1 })
  const zoomBy = (factor) => {
    const s = state.current
    const zt = zoomTween.current
    gsap.killTweensOf(zt)
    zt.v = s.zoom
    const to = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, s.zoom * factor))
    gsap.to(zt, {
      v: to,
      duration: 0.7,
      ease: 'expo.out',
      onUpdate: () => setZoom(zt.v, innerWidth / 2, innerHeight / 2),
    })
  }

  useLayoutEffect(() => {
    measure()
    // mulai dari tengah grid
    const L = state.current.layout
    const s = state.current
    s.cur.x = s.target.x = -(L.totalW - L.vw) / 2 + L.cellW * 0.5
    s.cur.y = s.target.y = -(L.totalH - L.vh) / 2 + 40
    position()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Ukuran berubah (resize / zoom) atau jumlah desain berubah → hitung ulang,
  // dan tampilkan tile baru yang belum ikut animasi masuk
  useLayoutEffect(() => {
    lenRef.current = designs.length
    tiles.current.length = cells.length
    measure()
    tiles.current.forEach((el) => {
      const inner = el?.querySelector('.tile-inner')
      if (inner && !inner.dataset.shown) {
        inner.dataset.shown = '1'
        gsap.set(inner, { autoAlpha: 1, scale: 1 })
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells])

  const position = () => {
    const s = state.current
    const L = s.layout
    tiles.current.forEach((el, i) => {
      if (!el) return
      const col = i % L.cols
      const row = Math.floor(i / L.cols)
      const ox = col * L.cellW + s.cur.x
      const oy = row * L.cellH + s.cur.y + (col % 2 ? L.cellH * 0.5 : 0)
      const x = mod(ox + L.cellW, L.totalW) - L.cellW
      const y = mod(oy + L.cellH, L.totalH) - L.cellH
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
    })
  }

  // Loop animasi
  useEffect(() => {
    const s = state.current
    const tick = () => {
      if (!s.layout || !root.current) return
      s.cur.x = lerp(s.cur.x, s.target.x, 0.085)
      s.cur.y = lerp(s.cur.y, s.target.y, 0.085)
      s.vel.x = s.cur.x - s.last.x
      s.vel.y = s.cur.y - s.last.y
      s.last.x = s.cur.x
      s.last.y = s.cur.y
      position()
      // efek “mengecil” saat diseret + skew halus mengikuti kecepatan
      const speed = Math.min(Math.hypot(s.vel.x, s.vel.y), 60)
      const targetScale = s.drag ? 0.9 : 1 - speed * 0.0015
      s.scale = lerp(s.scale, targetScale, 0.1)
      root.current.style.setProperty('--grid-scale', s.scale.toFixed(4))
      root.current.style.setProperty('--grid-skew', `${(s.vel.x * 0.04).toFixed(3)}deg`)
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Input: drag, wheel, keyboard
  useEffect(() => {
    const el = root.current
    const s = state.current
    // pointer aktif (untuk pinch dua jari)
    const pts = new Map()
    const pinchInfo = () => {
      const [a, b] = [...pts.values()]
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
    }
    const down = (e) => {
      if (paused || e.target.closest('.grid-zoom')) return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 2) {
        // jari kedua: berhenti menyeret, mulai pinch
        gsap.killTweensOf(zoomTween.current)
        s.drag = null
        el.classList.remove('is-dragging')
        s.moved = Infinity
        s.pinch = { ...pinchInfo(), z: s.zoom }
        return
      }
      if (pts.size > 2) return
      // sentuh: geser 1:1 dengan jari (mouse sedikit dipercepat)
      const touch = e.pointerType !== 'mouse'
      s.drag = { x: e.clientX, y: e.clientY, tx: s.target.x, ty: s.target.y, t: performance.now(), k: touch ? 1 : 1.25, inertia: touch ? 8 : 14 }
      s.tapSlop = touch ? 12 : 6
      s.moved = 0
      el.classList.add('is-dragging')
    }
    const move = (e) => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (s.pinch) {
        if (pts.size < 2) return
        const p = pinchInfo()
        // geser mengikuti titik tengah dua jari, lalu zoom di sekitar titik itu
        const dx = p.mx - s.pinch.mx
        const dy = p.my - s.pinch.my
        s.cur.x += dx
        s.target.x += dx
        s.last.x += dx
        s.cur.y += dy
        s.target.y += dy
        s.last.y += dy
        s.pinch.mx = p.mx
        s.pinch.my = p.my
        setZoom(s.pinch.z * (p.d / s.pinch.d), p.mx, p.my)
        return
      }
      if (!s.drag) return
      const dx = e.clientX - s.drag.x
      const dy = e.clientY - s.drag.y
      s.moved = Math.max(s.moved, Math.hypot(dx, dy))
      s.target.x = s.drag.tx + dx * s.drag.k
      s.target.y = s.drag.ty + dy * s.drag.k
    }
    const up = (e) => {
      pts.delete(e.pointerId)
      if (s.pinch) {
        // pinch selesai; jari yang tersisa diabaikan sampai diangkat
        if (pts.size < 2) s.pinch = null
        return
      }
      if (!s.drag) return
      // inersia
      s.target.x += s.vel.x * s.drag.inertia
      s.target.y += s.vel.y * s.drag.inertia
      s.drag = null
      el.classList.remove('is-dragging')
    }
    const wheel = (e) => {
      if (paused) return
      e.preventDefault()
      // pinch trackpad / ctrl+scroll → zoom
      if (e.ctrlKey) {
        gsap.killTweensOf(zoomTween.current)
        setZoom(s.zoom * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY)
        return
      }
      s.target.x -= (e.shiftKey ? e.deltaY : e.deltaX) * 1.1
      s.target.y -= (e.shiftKey ? 0 : e.deltaY) * 1.1
    }
    const key = (e) => {
      if (paused) return
      const step = 220
      if (e.key === 'ArrowLeft') s.target.x += step
      if (e.key === 'ArrowRight') s.target.x -= step
      if (e.key === 'ArrowUp') s.target.y += step
      if (e.key === 'ArrowDown') s.target.y -= step
      if (e.key === '+' || e.key === '=') zoomBy(1.35)
      if (e.key === '-' || e.key === '_') zoomBy(1 / 1.35)
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }, [paused])

  // Animasi masuk: tile muncul dari tengah layar ke luar
  useLayoutEffect(() => {
    const L = state.current.layout
    const cx = L.vw / 2
    const cy = L.vh / 2
    const inners = tiles.current.map((el) => el.querySelector('.tile-inner'))
    const delays = tiles.current.map((el) => {
      const r = el.getBoundingClientRect()
      const d = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy)
      return d / 2600
    })
    inners.forEach((el) => (el.dataset.shown = '1'))
    gsap.set(inners, { scale: 0, autoAlpha: 1 })
    inners.forEach((el, i) =>
      gsap.to(el, { scale: 1, duration: 1.2, ease: 'expo.out', delay: 0.1 + delays[i] }),
    )
    // sedikit dorongan gerak saat masuk
    state.current.target.y -= 120
  }, [])

  useImperativeHandle(ref, () => ({
    animateOut: () =>
      new Promise((res) => {
        const inners = tiles.current.map((el) => el.querySelector('.tile-inner'))
        gsap.to(inners, {
          scale: 0,
          duration: 0.6,
          ease: 'expo.in',
          stagger: { each: 0.006, from: 'random' },
          onComplete: res,
        })
      }),
  }))

  const click = (e, d) => {
    // geseran kecil dianggap drag, bukan tap (lebih longgar untuk jari)
    if (state.current.moved > (state.current.tapSlop ?? 6)) return
    onOpen(d.id, e.currentTarget.querySelector('img'))
  }

  return (
    <div className="grid" ref={root} data-cursor={t('cursor.drag')}>
      <div className="grid-plane">
        {cells.map((d, i) => (
          <article
            key={`${d.id}-${i}`}
            className="tile"
            ref={(el) => (tiles.current[i] = el)}
          >
            <div className="tile-inner">
              <button
                className="tile-media"
                onClick={(e) => click(e, d)}
                data-cursor={t('cursor.view')}
                aria-label={t('grid.aria', { title: d.title, n: d.number })}
              >
                <img src={d.image} alt={d.title} draggable="false" data-tile={d.id} />
              </button>
              <div className="tile-cap">
                <span className="tile-no">{pad(d.number)}</span>
                <span className="tile-title">{d.title}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="grid-zoom" role="group" aria-label={t('grid.zoom')}>
        <button onClick={() => zoomBy(1 / 1.35)} aria-label={t('grid.zoomOut')} data-cursor={t('grid.zoomOut')}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
        <button onClick={() => zoomBy(1.35)} aria-label={t('grid.zoomIn')} data-cursor={t('grid.zoomIn')}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
      </div>
      <div className="grid-hint">
        <span>{t('grid.hint')}</span>
        <span>{t('grid.count', { n: designs.length })}</span>
      </div>
    </div>
  )
}

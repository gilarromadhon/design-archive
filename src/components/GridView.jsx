import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { lerp, mod, pad } from '../lib/utils.jsx'
import { useLang } from '../lib/i18n.jsx'

/**
 * Grid tak terbatas yang bisa diseret ke segala arah (drag / wheel / touch).
 * Posisi tile dihitung tiap frame dengan modulo sehingga grid “membungkus”.
 */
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
    layout: null,
  })

  // Hitung ukuran tile & jumlah kolom/baris berdasarkan viewport.
  // Ukuran tile dibatasi (tidak ikut membesar saat layar sangat lebar / browser
  // di-zoom out); sebagai gantinya jumlah kolom & baris yang bertambah.
  const computeLayout = (len) => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const mobile = vw < 700
    const ref = Math.min(vw, 1920)
    const w = Math.round(mobile ? Math.max(100, ref * 0.27) : Math.min(200, Math.max(120, ref * 0.095)))
    // jarak antar gambar (horizontal & vertikal)
    const gap = Math.round(mobile ? Math.max(44, ref * 0.11) : Math.max(84, ref * 0.065))
    const cellW = w + gap
    const cellH = w * 1.25 + gap + 34
    // grid harus lebih lebar/tinggi dari layar agar wrap tidak terlihat;
    // jumlah kolom dibuat genap supaya offset kolom ganjil tetap selang-seling
    let cols = Math.max(8, Math.ceil(vw / cellW) + 2)
    if (cols % 2) cols++
    const rows = Math.max(4, Math.ceil(vh / cellH) + 2, Math.ceil(len / cols))
    return { w, gap, cols, rows, cellW, cellH, totalW: cols * cellW, totalH: rows * cellH, vw, vh }
  }

  const [dims, setDims] = useState(() => {
    const L = computeLayout(designs.length)
    return { cols: L.cols, rows: L.rows }
  })
  const lenRef = useRef(designs.length)

  // Desain diulang sampai seluruh sel terisi
  const cells = useMemo(
    () => Array.from({ length: dims.cols * dims.rows }, (_, i) => designs[i % designs.length]),
    [designs, dims],
  )

  const measure = () => {
    const L = computeLayout(lenRef.current)
    state.current.layout = L
    root.current?.style.setProperty('--tile-w', `${L.w}px`)
    setDims((d) => (d.cols === L.cols && d.rows === L.rows ? d : { cols: L.cols, rows: L.rows }))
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
    const down = (e) => {
      if (paused) return
      s.drag = { x: e.clientX, y: e.clientY, tx: s.target.x, ty: s.target.y, t: performance.now() }
      s.moved = 0
      el.classList.add('is-dragging')
    }
    const move = (e) => {
      if (!s.drag) return
      const dx = e.clientX - s.drag.x
      const dy = e.clientY - s.drag.y
      s.moved = Math.max(s.moved, Math.hypot(dx, dy))
      s.target.x = s.drag.tx + dx * 1.25
      s.target.y = s.drag.ty + dy * 1.25
    }
    const up = () => {
      if (!s.drag) return
      // inersia
      s.target.x += s.vel.x * 14
      s.target.y += s.vel.y * 14
      s.drag = null
      el.classList.remove('is-dragging')
    }
    const wheel = (e) => {
      if (paused) return
      e.preventDefault()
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
    if (state.current.moved > 6) return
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
      <div className="grid-hint">
        <span>{t('grid.hint')}</span>
        <span>{t('grid.count', { n: designs.length })}</span>
      </div>
    </div>
  )
}

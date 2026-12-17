import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { lerp, mod, pad } from '../lib/utils.jsx'
import { useLang } from '../lib/i18n.jsx'

/**
 * Galeri horizontal tak terbatas: satu karya besar di tengah,
 * sisanya mengecil & memudar menurut jarak. Wheel / drag / panah, snap ke item.
 */
export default function GalleryView({ designs, onOpen, paused, ref }) {
  const { t, lang } = useLang()
  const root = useRef(null)
  const items = useRef([])
  const bar = useRef(null)
  const N = designs.length
  const s = useRef({ cur: 0, target: 0, drag: null, moved: 0, snapT: null, w: 0 })
  const [index, setIndex] = useState(0)
  const titleRef = useRef(null)

  const measure = () => {
    const vw = innerWidth
    const vh = innerHeight
    const h = Math.min(vh * 0.62, vw < 700 ? vw * 0.95 : 640)
    s.current.w = h * 0.8
    s.current.h = h
    s.current.gap = vw < 700 ? 16 : 40
    items.current.forEach((el) => {
      el.style.width = `${s.current.w}px`
      el.style.height = `${h}px`
    })
  }

  useLayoutEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Loop render
  useEffect(() => {
    const st = s.current
    let lastIdx = -1
    const tick = () => {
      st.cur = lerp(st.cur, st.target, 0.08)
      const step = st.w + st.gap
      items.current.forEach((el, i) => {
        if (!el) return
        let d = mod(i - st.cur + N / 2, N) - N / 2 // jarak terbungkus
        const ad = Math.abs(d)
        const scale = 1 - Math.min(ad, 3) * 0.16
        const x = d * step - Math.sign(d) * Math.min(ad, 1) * st.w * 0.12
        el.style.transform = `translate3d(${x - st.w / 2}px, ${-st.h / 2}px, 0) scale(${scale})`
        el.style.opacity = ad > 4 ? 0 : 1 - Math.max(0, ad - 1) * 0.3
        el.style.zIndex = String(100 - Math.round(ad * 10))
        const img = el.firstChild?.firstChild
        if (img) img.style.transform = `translateX(${(-d * 12).toFixed(2)}%) scale(1.25)`
      })
      const idx = mod(Math.round(st.cur), N)
      if (idx !== lastIdx) {
        lastIdx = idx
        setIndex(idx)
      }
      if (bar.current) bar.current.style.transform = `scaleX(${(mod(st.cur, N) + 1) / N})`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [N])

  // Input
  useEffect(() => {
    const el = root.current
    const st = s.current
    const snap = () => {
      clearTimeout(st.snapT)
      st.snapT = setTimeout(() => (st.target = Math.round(st.target)), 120)
    }
    const wheel = (e) => {
      if (paused) return
      e.preventDefault()
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      st.target += delta * 0.003
      snap()
    }
    const down = (e) => {
      if (paused) return
      st.drag = { x: e.clientX, t: st.target }
      st.moved = 0
    }
    const move = (e) => {
      if (!st.drag) return
      const dx = e.clientX - st.drag.x
      st.moved = Math.max(st.moved, Math.abs(dx))
      st.target = st.drag.t - dx / (st.w + st.gap) * 1.2
    }
    const up = () => {
      if (!st.drag) return
      st.drag = null
      st.target = Math.round(st.target)
    }
    const key = (e) => {
      if (paused) return
      if (e.key === 'ArrowRight') st.target = Math.round(st.target) + 1
      if (e.key === 'ArrowLeft') st.target = Math.round(st.target) - 1
      if (e.key === 'Enter') {
        const i = mod(Math.round(st.target), N)
        onOpen(designs[i].id, items.current[i].querySelector('.g-card'))
      }
    }
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('keydown', key)
    }
  }, [paused, N, designs, onOpen])

  // Judul berganti dengan animasi gulung
  useLayoutEffect(() => {
    if (!titleRef.current) return
    gsap.fromTo(titleRef.current.querySelectorAll('.mask-in'), { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.04 })
  }, [index, lang])

  // Masuk
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.g-card', {
        yPercent: 40,
        autoAlpha: 0,
        duration: 1.4,
        ease: 'expo.out',
        // item terdekat dengan tengah layar muncul lebih dulu
        delay: (i) => Math.abs(mod(i + N / 2, N) - N / 2) * 0.07,
      })
      gsap.from('.g-meta > *', { y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.3 })
    }, root)
    s.current.cur = -2.5 // meluncur masuk
    return () => ctx.revert()
  }, [])

  useImperativeHandle(ref, () => ({
    animateOut: () =>
      new Promise((res) =>
        gsap.to(root.current.querySelectorAll('.g-card, .g-meta > *'), {
          yPercent: -30, autoAlpha: 0, duration: 0.55, ease: 'expo.in', stagger: 0.01, onComplete: res,
        }),
      ),
  }))

  const click = (i) => {
    if (s.current.moved > 6) return
    const center = mod(Math.round(s.current.cur), N)
    if (i === center) onOpen(designs[i].id, items.current[i].querySelector('.g-card'))
    else {
      let d = mod(i - s.current.target + N / 2, N) - N / 2
      s.current.target = Math.round(s.current.target + d)
    }
  }

  const d = designs[index]
  return (
    <div className="gallery" ref={root} data-cursor={t('cursor.drag')}>
      <div className="g-track">
        {designs.map((it, i) => (
          <button
            key={it.id}
            className="g-item"
            ref={(el) => (items.current[i] = el)}
            onClick={() => click(i)}
            data-cursor={i === index ? t('cursor.view') : t('cursor.pick')}
            aria-label={it.title}
          >
            <span className="g-card" data-tile={it.id}>
              <img src={it.image} alt={it.title} draggable="false" />
            </span>
          </button>
        ))}
      </div>

      <div className="g-meta">
        <div className="g-count">
          <span className="g-count-cur" key={index}>{pad(index + 1)}</span>
          <span>/ {pad(N)}</span>
        </div>
        <div className="g-title" ref={titleRef} key={`t${index}${lang}`}>
          <span className="mask serif"><span className="mask-in">{d.title}</span></span>
          <span className="mask small"><span className="mask-in">{d.artist} — {d.categoryLabel}, {d.year}</span></span>
        </div>
        <div className="g-progress"><span ref={bar} /></div>
      </div>
    </div>
  )
}

import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { categories } from '../data/designs.js'
import { lerp, pad } from '../lib/utils.jsx'
import { useLenis } from '../lib/useLenis.js'
import { useLang } from '../lib/i18n.jsx'

/**
 * Tampilan daftar: baris teks dengan filter kategori.
 * Hover baris → pratinjau gambar mengikuti kursor (dengan lerp + rotasi).
 */
export default function ListView({ designs, onOpen, ref }) {
  const { t, lang } = useLang()
  const wrap = useRef(null)
  const content = useRef(null)
  const preview = useRef(null)
  const [filter, setFilter] = useState('all')
  const [hover, setHover] = useState(null)
  const [stack, setStack] = useState([]) // tumpukan gambar untuk efek reveal
  useLenis(wrap, content)

  const items = useMemo(
    () => (filter === 'all' ? designs : designs.filter((d) => d.category === filter)),
    [designs, filter],
  )
  const counts = useMemo(() => {
    const c = { all: designs.length }
    designs.forEach((d) => (c[d.category] = (c[d.category] || 0) + 1))
    return c
  }, [designs])

  // Pratinjau mengikuti kursor
  useEffect(() => {
    const m = { x: innerWidth / 2, y: innerHeight / 2 }
    const p = { x: m.x, y: m.y }
    const onMove = (e) => {
      m.x = e.clientX
      m.y = e.clientY
    }
    const tick = () => {
      const px = p.x
      p.x = lerp(p.x, m.x, 0.12)
      p.y = lerp(p.y, m.y, 0.12)
      const rot = Math.max(-12, Math.min(12, (p.x - px) * 0.35))
      if (preview.current)
        preview.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) rotate(${rot}deg)`
    }
    window.addEventListener('pointermove', onMove)
    gsap.ticker.add(tick)
    return () => {
      window.removeEventListener('pointermove', onMove)
      gsap.ticker.remove(tick)
    }
  }, [])

  // Tampil/sembunyi pratinjau
  useEffect(() => {
    gsap.to(preview.current, {
      scale: hover ? 1 : 0,
      autoAlpha: hover ? 1 : 0,
      duration: hover ? 0.7 : 0.4,
      ease: hover ? 'expo.out' : 'expo.in',
      overwrite: 'auto',
    })
    if (hover) setStack((s) => [...s.slice(-3), { key: performance.now(), d: hover }])
  }, [hover])

  // Masuk: baris muncul berurutan dari bawah
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.list-head .mask-in, .filters .chip', { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1, ease: 'expo.out', stagger: 0.04 })
      gsap.fromTo('.row', { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.025, delay: 0.1 })
      gsap.fromTo('.row-line', { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'expo.out', stagger: 0.025 })
    }, wrap)
    return () => ctx.revert()
  }, [filter, lang])

  useImperativeHandle(ref, () => ({
    animateOut: () =>
      new Promise((res) => {
        setHover(null)
        gsap.to(wrap.current.querySelectorAll('.row, .list-head, .filters'), {
          y: -40, autoAlpha: 0, duration: 0.5, ease: 'expo.in', stagger: 0.01, onComplete: res,
        })
      }),
  }))

  return (
    <div className="list" ref={wrap}>
      <div className="list-content" ref={content}>
        <div className="filters" role="toolbar" aria-label={t('list.filter')}>
          {categories.map((c) => (
            <button key={c} className={`chip ${filter === c ? 'is-active' : ''}`} onClick={() => setFilter(c)}>
              {t(`cats.${c}`)}
              <sup>{counts[c] || 0}</sup>
            </button>
          ))}
        </div>

        <div className="list-head">
          {t('list.cols').map((h) => (
            <span key={h} className="mask"><span className="mask-in">{h}</span></span>
          ))}
        </div>

        <ul className="rows" onMouseLeave={() => setHover(null)}>
          {items.map((d) => (
            <li key={d.id} className="row">
              <button
                className="row-btn"
                data-cursor={t('cursor.view')}
                onMouseEnter={() => setHover(d)}
                onFocus={() => setHover(d)}
                onClick={(e) => {
                  const pv = preview.current?.lastElementChild
                  onOpen(d.id, hover?.id === d.id && pv ? pv : e.currentTarget.querySelector('img'))
                }}
              >
                <span className="row-no">
                  <img src={d.image} alt="" data-tile={d.id} />
                  {pad(d.number)}
                </span>
                <span className="row-title">{d.title}</span>
                <span>{d.artist}</span>
                <span>{d.categoryLabel}</span>
                <span>{d.technique}</span>
                <span>{d.year}</span>
              </button>
              <span className="row-line" />
            </li>
          ))}
        </ul>
        <p className="list-foot">
          {t('list.foot', { a: items.length, b: designs.length })}
        </p>
      </div>

      <div className="list-preview" ref={preview} aria-hidden="true">
        {stack.map(({ key, d }) => (
          <img key={key} src={d.image} alt="" className="list-preview-img" />
        ))}
      </div>
    </div>
  )
}

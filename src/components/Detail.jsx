import { useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Mask, pad } from '../lib/utils.jsx'
import { useLenis } from '../lib/useLenis.js'
import Shirt from './Shirt.jsx'
import { useLang } from '../lib/i18n.jsx'

const findTile = (id) => document.querySelector(`#main [data-tile="${id}"]`)
const inView = (r) => r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && r.width > 2

/**
 * Halaman detail (“story”) sebuah desain.
 * Transisi: FLIP dari gambar yang diklik → hero, fade ke putih,
 * teks muncul per baris; tutup = kembali terbang ke tile asal.
 */
export default function Detail({ design, designs, transition, onClose, onNavigate, ref }) {
  const { t, lang } = useLang()
  const root = useRef(null)
  const wrap = useRef(null)
  const content = useRef(null)
  const hero = useRef(null)
  const leaving = useRef(false)
  useLenis(wrap, content)

  const i = designs.findIndex((d) => d.id === design.id)
  const prev = designs[(i - 1 + designs.length) % designs.length]
  const next = designs[(i + 1) % designs.length]

  // Sembunyikan tile asal selama detail terbuka (agar FLIP terasa “satu objek”)
  useEffect(() => {
    const t = findTile(design.id)
    if (t) t.style.visibility = 'hidden'
    return () => {
      if (t) t.style.visibility = ''
    }
  }, [design.id])

  // ---------- MASUK ----------
  useLayoutEffect(() => {
    const q = gsap.utils.selector(root)
    const { mode, rect } = transition
    const tl = gsap.timeline()

    if (mode === 'swap') {
      gsap.set(q('.detail-bg'), { opacity: 1 })
      tl.fromTo(hero.current, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut' })
        .fromTo(hero.current.querySelector('img'), { scale: 1.35 }, { scale: 1, duration: 1.6, ease: 'expo.out' }, 0.2)
    } else {
      tl.fromTo(q('.detail-bg'), { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' })
      const to = hero.current.getBoundingClientRect()
      if (mode === 'flip' && rect && rect.width > 0) {
        tl.fromTo(
          hero.current,
          {
            x: rect.left - to.left,
            y: rect.top - to.top,
            scaleX: rect.width / to.width,
            scaleY: rect.height / to.height,
            transformOrigin: '0 0',
          },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 1.15, ease: 'expo.inOut' },
          0,
        )
        // lanjutkan zoom gambar dari tile (mis. zoom hover) lalu kembali normal
        const src = transition.img
        const heroImg = hero.current.querySelector('img')
        if (src && heroImg) {
          tl.fromTo(
            heroImg,
            { scale: src.scale, xPercent: src.xPercent, yPercent: src.yPercent },
            { scale: 1, xPercent: 0, yPercent: 0, duration: 1.15, ease: 'expo.inOut' },
            0,
          )
        }
      } else {
        tl.fromTo(hero.current, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut' }, 0.1)
      }
    }
    tl.fromTo(q('.d-reveal .mask-in'), { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.05 }, mode === 'swap' ? 0.5 : 0.7)
      .fromTo(q('.detail-bar > *'), { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05 }, 0.5)
      .fromTo(q('.d-fade'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.06 }, 0.9)
    return () => tl.kill()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Ganti bahasa: judul & baris teks muncul ulang
  const firstLang = useRef(true)
  useLayoutEffect(() => {
    if (firstLang.current) return void (firstLang.current = false)
    gsap.fromTo(root.current.querySelectorAll('.d-reveal .mask-in'), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04 })
    gsap.fromTo(root.current.querySelectorAll('.d-fade'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out' })
  }, [lang])

  // Reveal saat scroll
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('is-in')),
      { root: wrap.current, threshold: 0.15 },
    )
    root.current.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // ---------- KELUAR ----------
  const animateOut = () =>
    new Promise((res) => {
      const q = gsap.utils.selector(root)
      const tile = findTile(design.id)
      const from = hero.current.getBoundingClientRect()
      const to = tile?.getBoundingClientRect()
      const tl = gsap.timeline({
        onComplete: () => {
          if (tile) tile.style.visibility = ''
          res()
        },
      })
      tl.to(q('.d-reveal .mask-in'), { yPercent: -110, duration: 0.5, ease: 'expo.in', stagger: 0.01 }, 0)
        .to(q('.detail-bar > *, .d-fade, .reveal, .d-next'), { autoAlpha: 0, duration: 0.35 }, 0)
      if (to && inView(to) && inView(from)) {
        // FLIP kembali ke tile
        tl.to(hero.current, {
          x: `+=${to.left - from.left}`,
          y: `+=${to.top - from.top}`,
          scaleX: to.width / from.width,
          scaleY: to.height / from.height,
          transformOrigin: '0 0',
          duration: 1,
          ease: 'expo.inOut',
        }, 0.15)
      } else {
        tl.to(hero.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut' }, 0.1)
      }
      tl.to(q('.detail-bg'), { opacity: 0, duration: 0.6, ease: 'power2.inOut' }, 0.45)
    })

  useImperativeHandle(ref, () => ({ animateOut }))

  // Pindah ke desain lain (prev/next)
  const go = (id) => {
    if (leaving.current) return
    leaving.current = true
    const q = gsap.utils.selector(root)
    gsap.timeline({ onComplete: () => onNavigate(id) })
      .to(q('.d-reveal .mask-in'), { yPercent: -110, duration: 0.6, ease: 'expo.in', stagger: 0.01 }, 0)
      .to(q('.d-fade, .reveal, .d-next'), { autoAlpha: 0, duration: 0.4 }, 0)
      .to(hero.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut' }, 0)
  }

  // Keyboard
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(next.id)
      if (e.key === 'ArrowLeft') go(prev.id)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next.id, prev.id])

  const specs = [
    [t('detail.specs.artist'), design.artist],
    [t('detail.specs.category'), design.categoryLabel],
    [t('detail.specs.year'), design.year],
    [t('detail.specs.technique'), design.technique],
    [t('detail.specs.material'), design.material],
    [t('detail.specs.colors'), t('detail.colors', { n: design.colors })],
    [t('detail.specs.sizes'), 'S — XXL'],
  ]

  return (
    <div className="detail" ref={root} role="dialog" aria-modal="true" aria-label={design.title}>
      <div className="detail-bg" />

      <div className="detail-bar">
        <button className="link back" onClick={onClose} data-cursor={t('cursor.close')}>
          <svg width="16" height="16" viewBox="0 0 16 16"><path d="M13 8H3M7 3.5L2.5 8 7 12.5" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
          <span className="link-roll" data-text={t('detail.back')}>{t('detail.back')}</span>
        </button>
        <div className="d-pager">
          <button onClick={() => go(prev.id)} aria-label={t('detail.prev')}>
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 8h-11M7 3.5 2.5 8 7 12.5" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
          </button>
          <span>{pad(i + 1)} / {pad(designs.length)}</span>
          <button onClick={() => go(next.id)} aria-label={t('detail.next')}>
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
          </button>
        </div>
      </div>

      <div className="detail-scroll" ref={wrap}>
        <div className="detail-content" ref={content}>
          <section className="d-hero">
            <div className="d-media">
              <div className="d-media-inner" ref={hero}>
                <img src={design.image} alt={design.title} />
              </div>
            </div>

            <div className="d-info">
              <div className="d-reveal d-no">
                <Mask>{pad(design.number)}</Mask>
              </div>
              <h1 className="d-reveal d-title serif">
                {design.title.split(' ').map((w, k) => (
                  <Mask key={lang + k}>{w}&nbsp;</Mask>
                ))}
              </h1>
              <p className="d-reveal d-artist">
                <Mask key={lang}>{t('detail.by', { name: design.artist })}</Mask>
              </p>
              <p className="d-fade d-desc">{design.description}</p>

              <dl className="d-specs">
                {specs.map(([k, v]) => (
                  <div key={k} className="reveal">
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="d-mock reveal">
            <div className="d-mock-head">
              <span className="eyebrow">{t('detail.mockEyebrow')}</span>
              <h2 className="serif">{t('detail.mockTitle')}</h2>
              <p>{t('detail.mockText')}</p>
            </div>
            <Shirt image={design.image} shirts={design.shirts} title={design.title} />
          </section>

          <section className="d-next reveal">
            <button className="d-next-btn" onClick={() => go(next.id)} data-cursor={t('cursor.next')}>
              <span className="eyebrow">{t('detail.nextDesign', { n: pad(next.number) })}</span>
              <span className="d-next-title serif">{next.title}</span>
              <span className="d-next-img"><img src={next.image} alt="" /></span>
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}

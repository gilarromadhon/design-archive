import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { site } from '../data/designs.js'
import { useLang } from '../lib/i18n.jsx'
import LangSwitch from './LangSwitch.jsx'
import { Mask, preloadImages } from '../lib/utils.jsx'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/** Kolom angka yang “menggulung” ke digit target */
function RollDigit({ value }) {
  const ref = useRef(null)
  useEffect(() => {
    gsap.to(ref.current, { yPercent: -value * 10, duration: 0.9, ease: 'expo.out' })
  }, [value])
  return (
    <span className="roll">
      <span className="roll-strip" ref={ref}>
        {DIGITS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </span>
    </span>
  )
}

export default function Intro({ onEnter, onDone }) {
  const { t, lang, designs, status, error, retry, siteNumber } = useLang()
  const root = useRef(null)
  const mountedAt = useRef(0)
  const [progress, setProgress] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [thumb, setThumb] = useState(0)
  const leaving = useRef(false)

  const total = designs.length
  const count = Math.round(progress * total)
  const digits = String(count).padStart(siteNumber.length, '0').split('').map(Number)
  const ready = status === 'ready' && total > 0

  useEffect(() => {
    mountedAt.current = performance.now()
  }, [])

  // Setelah data dari Supabase datang: preload semua artwork, progres menggerakkan counter
  useEffect(() => {
    if (!ready) return
    let p = 0
    const wait = Math.max(0, 1800 - (performance.now() - mountedAt.current))
    const minTime = new Promise((r) => setTimeout(r, wait))
    const load = preloadImages(
      designs.map((d) => d.image),
      (v) => (p = v),
    )
    // progres “dihaluskan” agar counter tidak melompat
    const obj = { v: 0 }
    const tick = () => {
      obj.v += (Math.min(p, 0.999) - obj.v) * 0.06
      setProgress(obj.v)
    }
    gsap.ticker.add(tick)
    Promise.all([load, minTime]).then(() => {
      gsap.ticker.remove(tick)
      gsap.to(obj, { v: 1, duration: 0.6, ease: 'power2.out', onUpdate: () => setProgress(obj.v), onComplete: () => setLoaded(true) })
    })
    return () => gsap.ticker.remove(tick)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  // Thumbnail yang berganti cepat selama loading
  useEffect(() => {
    if (loaded || !total) return
    const t = setInterval(() => setThumb((v) => (v + 1) % total), 140)
    return () => clearInterval(t)
  }, [loaded, total])

  // Animasi masuk awal
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('.intro-bottom .mask-in', { yPercent: 110 })
      gsap.from('.intro-top .mask-in', { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.08, delay: 0.1 })
      gsap.from('.roll', { yPercent: 100, duration: 1.4, ease: 'expo.out', stagger: 0.08, delay: 0.15 })
      gsap.from('.intro-thumb', { scale: 0, duration: 1, ease: 'expo.out', delay: 0.4 })
    }, root)
    return () => ctx.revert()
  }, [])

  // Ganti bahasa saat intro tampil: teks baru muncul ulang
  const firstLang = useRef(true)
  useLayoutEffect(() => {
    if (firstLang.current) return void (firstLang.current = false)
    const q = gsap.utils.selector(root)
    if (loaded) gsap.fromTo(q('.intro-bottom .mask-in'), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05 })
    else gsap.set(q('.intro-bottom .mask-in'), { yPercent: 110 })
    gsap.fromTo(q('.intro-top .mask-in'), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang])

  // Setelah selesai memuat: tampilkan teks pengantar
  useLayoutEffect(() => {
    if (!loaded) return
    const ctx = gsap.context(() => {
      gsap.to('.intro-bottom .mask-in', { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.06 })
      gsap.fromTo('.intro-enter', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', delay: 0.4 })
      gsap.to('.intro-status', { autoAlpha: 0, duration: 0.4 })
    }, root)
    return () => ctx.revert()
  }, [loaded])

  const enter = () => {
    if (!loaded || leaving.current) return
    leaving.current = true
    const tl = gsap.timeline({ onComplete: onDone })
    tl.to(root.current.querySelectorAll('.intro-bottom .mask-in, .intro-top .mask-in'), {
      yPercent: -110, duration: 0.7, ease: 'expo.in', stagger: 0.02,
    })
      .to(root.current.querySelectorAll('.roll-strip'), { yPercent: '-=10', autoAlpha: 0, duration: 0.6, ease: 'expo.in', stagger: 0.05 }, 0)
      .to('.intro-thumb', { scale: 0, duration: 0.6, ease: 'expo.in' }, 0)
      .to('.intro-enter', { autoAlpha: 0, duration: 0.3 }, 0)
      .to(root.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, 0.45)
      .add(onEnter, 0.75)
  }

  // Masuk juga via scroll / Enter
  useEffect(() => {
    if (!loaded) return
    const onWheel = (e) => Math.abs(e.deltaY) > 8 && enter()
    const onKey = (e) => (e.key === 'Enter' || e.key === ' ') && enter()
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded])

  return (
    <section className="intro" ref={root} style={{ clipPath: 'inset(0% 0% 0% 0%)' }}>
      <div className="intro-top">
        <Mask>{site.brand}</Mask>
        <Mask className="intro-status">
          {status === 'error' ? (
            <button className="intro-retry" onClick={retry} title={error}>
              {t('intro.error')} — <u>{t('intro.retry')}</u>
            </button>
          ) : status === 'ready' && !total ? (
            t('intro.empty')
          ) : (
            `${t('intro.loading')} ${Math.round(progress * 100)}%`
          )}
        </Mask>
        <span className="intro-top-right">
          <Mask>{t('site.tagline', { n: total })}</Mask>
          <LangSwitch />
        </span>
      </div>

      <div className="intro-number" aria-label={siteNumber}>
        {digits.map((d, i) => (
          <RollDigit key={i} value={d} />
        ))}
        <div className="intro-thumb">
          {designs[thumb % (total || 1)] && <img src={designs[thumb % total].image} alt="" />}
        </div>
      </div>

      <div className="intro-bottom">
        <p className="intro-text">
          {t('site.intro', { n: total }).split(/(?<=\.)\s/).map((line, i) => (
            <Mask key={lang + i} as="span">{line} </Mask>
          ))}
        </p>
        <p className="intro-verse serif">
          {t('site.verse').map((v, i) => (
            <Mask key={lang + i} as="span">{v}</Mask>
          ))}
        </p>
        <button className="intro-enter" onClick={enter} data-cursor={t('cursor.enter')} style={{ visibility: 'hidden' }}>
          <span>{t('intro.enter')}</span>
          <svg width="18" height="18" viewBox="0 0 18 18"><path d="M3 9h12M10 4l5 5-5 5" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
        </button>
      </div>
    </section>
  )
}

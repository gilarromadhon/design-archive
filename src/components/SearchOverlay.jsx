import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { pad } from '../lib/utils.jsx'
import { useLang } from '../lib/i18n.jsx'

/** Panel pencarian layar penuh: cari judul, ilustrator, kategori, atau nomor */
export default function SearchOverlay({ designs, onClose, onOpen }) {
  const { t } = useLang()
  const root = useRef(null)
  const input = useRef(null)
  const [q, setQ] = useState('')
  const closing = useRef(false)

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return designs.slice(0, 12)
    return designs.filter((d) =>
      [d.title, d.artist, d.categoryLabel, d.technique, pad(d.number), String(d.year)].some((v) => v.toLowerCase().includes(s)),
    )
  }, [q, designs])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(root.current, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut' })
      gsap.from('.s-head > *', { yPercent: 100, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.45 })
    }, root)
    setTimeout(() => input.current?.focus(), 500)
    return () => ctx.revert()
  }, [])

  // hasil muncul bergelombang setiap query berubah
  useLayoutEffect(() => {
    const items = root.current.querySelectorAll('.s-item')
    gsap.fromTo(items, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out', stagger: 0.025, delay: q ? 0 : 0.6 })
  }, [results, q])

  const close = (cb) => {
    if (closing.current) return
    closing.current = true
    gsap.to(root.current, {
      clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut',
      onComplete: cb || onClose,
    })
  }

  useEffect(() => {
    const key = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="search" ref={root} role="dialog" aria-modal="true" aria-label={t('search.label')}>
      <div className="s-head">
        <label htmlFor="s-input" className="eyebrow">{t('search.label')}</label>
        <input
          id="s-input"
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search.placeholder')}
          autoComplete="off"
        />
        <button className="link" onClick={() => close()} data-cursor={t('cursor.close')}>
          <span className="link-roll" data-text={t('search.close')}>{t('search.close')}</span>
        </button>
      </div>
      <p className="s-count">
        {q ? t('search.results', { n: results.length, q }) : t('search.suggest')}
      </p>
      <ul className="s-results">
        {results.map((d) => (
          <li key={d.id} className="s-item">
            <button
              data-cursor={t('cursor.view')}
              onClick={(e) => {
                const r = e.currentTarget.querySelector('img')
                onOpen(d.id, r)
              }}
            >
              <span className="s-img"><img src={d.image} alt="" /></span>
              <span className="s-meta">
                <span>{pad(d.number)}</span>
                <strong>{d.title}</strong>
                <span>{d.artist}</span>
              </span>
            </button>
          </li>
        ))}
        {!results.length && <li className="s-empty serif">{t('search.empty')}</li>}
      </ul>
    </div>
  )
}

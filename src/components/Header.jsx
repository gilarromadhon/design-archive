import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { site } from '../data/designs.js'
import { useLang } from '../lib/i18n.jsx'
import LangSwitch from './LangSwitch.jsx'

const TABS = ['grid', 'list', 'gallery']

function Icon({ type }) {
  if (type === 'grid')
    return (
      <svg width="12" height="12" viewBox="0 0 12 12">
        {[0, 7].map((x) => [0, 7].map((y) => <rect key={`${x}${y}`} x={x} y={y} width="5" height="5" fill="currentColor" />))}
      </svg>
    )
  if (type === 'list')
    return (
      <svg width="12" height="12" viewBox="0 0 12 12">
        {[1, 5.5, 10].map((y) => <rect key={y} x="0" y={y - 0.75} width="12" height="1.5" fill="currentColor" />)}
      </svg>
    )
  return (
    <svg width="14" height="12" viewBox="0 0 14 12">
      <rect x="3.5" y="0" width="7" height="12" fill="currentColor" />
      <rect x="0" y="2" width="2" height="8" fill="currentColor" />
      <rect x="12" y="2" width="2" height="8" fill="currentColor" />
    </svg>
  )
}

export default function Header({ view, onView, onSearch, onAbout, visible }) {
  const { t, lang, siteNumber } = useLang()
  const root = useRef(null)
  const pill = useRef(null)
  const tabs = useRef({})

  // Indikator tab yang meluncur
  useLayoutEffect(() => {
    const el = tabs.current[view]
    if (!el || !pill.current) return
    gsap.to(pill.current, {
      x: el.offsetLeft,
      width: el.offsetWidth,
      duration: pill.current.dataset.init ? 0.7 : 0,
      ease: 'expo.out',
    })
    pill.current.dataset.init = '1'
  }, [view, visible, lang])

  useLayoutEffect(() => {
    if (!visible) return
    gsap.fromTo(
      root.current.querySelectorAll('.h-item'),
      { yPercent: -120, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.35 },
    )
  }, [visible])

  return (
    <header className="header" ref={root} style={{ visibility: visible ? 'visible' : 'hidden' }}>
      <a href="#main" className="skip">{t('nav.skip')}</a>
      <a className="h-item logo" href="#/" data-cursor={t('cursor.home')}>
        <strong>{siteNumber}</strong>
        <span>{site.brand}</span>
      </a>

      <nav className="h-item tabs" aria-label={t('nav.views')}>
        <span className="tabs-pill" ref={pill} />
        {TABS.map((key) => (
          <button
            key={key}
            ref={(el) => (tabs.current[key] = el)}
            className={`tab ${view === key ? 'is-active' : ''}`}
            onClick={() => onView(key)}
            aria-pressed={view === key}
          >
            <Icon type={key} />
            <span>{t(`nav.${key}`)}</span>
          </button>
        ))}
      </nav>

      <div className="h-item h-right">
        <button className="link" onClick={onSearch}>
          <span className="link-roll" data-text={t('nav.search')}>{t('nav.search')}</span>
        </button>
        <button className="link" onClick={onAbout}>
          <span className="link-roll" data-text={t('nav.about')}>{t('nav.about')}</span>
        </button>
        <LangSwitch />
      </div>
    </header>
  )
}

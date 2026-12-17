import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { LANGS } from '../data/i18n.js'
import { useLang } from '../lib/i18n.jsx'

/** Tombol ganti bahasa: ID / EN, dengan garis bawah yang meluncur */
export default function LangSwitch({ className = '' }) {
  const { lang, setLang, t } = useLang()
  const line = useRef(null)
  const btns = useRef({})

  useLayoutEffect(() => {
    const el = btns.current[lang]
    if (!el || !line.current) return
    gsap.to(line.current, {
      x: el.offsetLeft,
      width: el.offsetWidth,
      duration: line.current.dataset.init ? 0.6 : 0,
      ease: 'expo.out',
    })
    line.current.dataset.init = '1'
  }, [lang])

  return (
    <div className={`lang ${className}`} role="group" aria-label={t('nav.lang')}>
      {LANGS.map((l, i) => (
        <span key={l} className="lang-item">
          {i > 0 && <span className="lang-sep">/</span>}
          <button
            ref={(el) => (btns.current[l] = el)}
            className={l === lang ? 'is-active' : ''}
            onClick={() => setLang(l)}
            aria-pressed={l === lang}
            lang={l}
          >
            {l.toUpperCase()}
          </button>
        </span>
      ))}
      <span className="lang-line" ref={line} />
    </div>
  )
}

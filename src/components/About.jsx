import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Mask } from '../lib/utils.jsx'
import { useLang } from '../lib/i18n.jsx'
import LangSwitch from './LangSwitch.jsx'

/** Panel “Tentang” yang meluncur dari kanan */
export default function About({ onClose }) {
  const { t, lang, designs, siteNumber } = useLang()
  const n = designs.length
  const artists = new Set(designs.map((d) => d.artist)).size
  const root = useRef(null)
  const panel = useRef(null)
  const closing = useRef(false)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.about-dim', { opacity: 0 }, { opacity: 1, duration: 0.6 })
      gsap.fromTo(panel.current, { xPercent: 100 }, { xPercent: 0, duration: 1, ease: 'expo.inOut' })
      gsap.fromTo('.about-panel .mask-in', { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.04, delay: 0.55 })
      gsap.fromTo('.about-panel .a-fade', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.07, delay: 0.7 })
    }, root)
    return () => ctx.revert()
  }, [])

  const close = () => {
    if (closing.current) return
    closing.current = true
    gsap.timeline({ onComplete: onClose })
      .to(panel.current, { xPercent: 100, duration: 0.8, ease: 'expo.inOut' })
      .to(root.current.querySelector('.about-dim'), { opacity: 0, duration: 0.5 }, 0.2)
  }

  useEffect(() => {
    const key = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="about" ref={root} role="dialog" aria-modal="true" aria-label={t('about.eyebrow')}>
      <div className="about-dim" onClick={close} data-cursor="Tutup" />
      <aside className="about-panel" ref={panel}>
        <div className="about-top">
          <LangSwitch className="lang--dark" />
          <button className="link about-close" onClick={close}>
            <span className="link-roll" data-text={t('about.close')}>{t('about.close')}</span>
          </button>
        </div>
        <span className="eyebrow a-fade">{t('about.eyebrow')}</span>
        <h2 className="serif about-title">
          {t('about.title').map((l) => (
            <Mask key={lang + l} as="span">{l}</Mask>
          ))}
        </h2>
        <p className="a-fade">{t('site.intro', { n })}</p>
        <p className="a-fade" dangerouslySetInnerHTML={{ __html: t('about.how') }} />
        <dl className="about-credits a-fade">
          {t('about.credits').map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v.replace('{a}', artists)}</dd></div>
          ))}
        </dl>
        <div className="about-number" aria-hidden="true">{siteNumber}</div>
      </aside>
    </div>
  )
}

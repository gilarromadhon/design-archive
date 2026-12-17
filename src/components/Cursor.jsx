import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { isTouch } from '../lib/utils.jsx'

/**
 * Kursor kustom: titik kecil yang membesar dan menampilkan label
 * saat berada di atas elemen dengan atribut data-cursor="Label".
 */
export default function Cursor() {
  const el = useRef(null)
  const [label, setLabel] = useState('')
  const [touch] = useState(isTouch)

  useEffect(() => {
    if (touch) return
    document.documentElement.classList.add('has-cursor')
    const xTo = gsap.quickTo(el.current, 'x', { duration: 0.45, ease: 'power3' })
    const yTo = gsap.quickTo(el.current, 'y', { duration: 0.45, ease: 'power3' })
    let current = ''
    const move = (e) => {
      xTo(e.clientX)
      yTo(e.clientY)
      const t = e.target.closest?.('[data-cursor]')
      const l = t ? t.getAttribute('data-cursor') : ''
      if (l !== current) {
        current = l
        setLabel(l)
      }
    }
    const down = () => gsap.to(el.current, { scale: 0.8, duration: 0.2 })
    const up = () => gsap.to(el.current, { scale: 1, duration: 0.4, ease: 'expo.out' })
    const leave = () => gsap.to(el.current, { autoAlpha: 0, duration: 0.2 })
    const enter = () => gsap.to(el.current, { autoAlpha: 1, duration: 0.2 })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.addEventListener('mouseleave', leave)
    document.addEventListener('mouseenter', enter)
    return () => {
      document.documentElement.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.removeEventListener('mouseleave', leave)
      document.removeEventListener('mouseenter', enter)
    }
  }, [touch])

  if (touch) return null
  return (
    <div className={`cursor ${label ? 'is-label' : ''}`} ref={el} aria-hidden="true">
      <span className="cursor-dot" />
      <span className="cursor-label">{label}</span>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'

/** Smooth scroll (Lenis) di dalam elemen wrapper sendiri */
export function useLenis(wrapperRef, contentRef, deps = []) {
  const lenisRef = useRef(null)
  useEffect(() => {
    if (!wrapperRef.current) return
    const lenis = new Lenis({
      wrapper: wrapperRef.current,
      content: contentRef.current,
      lerp: 0.09,
      smoothWheel: true,
    })
    lenisRef.current = lenis
    const raf = (t) => lenis.raf(t * 1000)
    gsap.ticker.add(raf)
    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return lenisRef
}

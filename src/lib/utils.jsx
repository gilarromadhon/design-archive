import { useEffect, useState } from 'react'

export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
export const mod = (n, m) => ((n % m) + m) % m
export const pad = (n, l = 2) => String(n).padStart(l, '0')
export const isTouch = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches

/** Hash router minimal: #/design/07 → "07" (link lama #/kaos/07 tetap jalan) */
export function useHashId() {
  const read = () => {
    const m = window.location.hash.match(/^#\/(?:design|kaos)\/(\w+)/)
    return m ? m[1] : null
  }
  const [id, setId] = useState(read)
  useEffect(() => {
    const on = () => setId(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return id
}

export const goTo = (id) => {
  window.location.hash = id ? `/design/${id}` : '/'
}

/** Preload gambar dan laporkan progres 0..1 */
export function preloadImages(srcs, onProgress) {
  let done = 0
  return Promise.all(
    srcs.map(
      (src) =>
        new Promise((res) => {
          const img = new Image()
          img.onload = img.onerror = () => {
            done++
            onProgress?.(done / srcs.length)
            res()
          }
          img.src = src
        }),
    ),
  )
}

/** Teks yang dibungkus mask untuk animasi reveal per baris */
export function Mask({ children, className = '', as: Tag = 'span' }) {
  return (
    <Tag className={`mask ${className}`}>
      <span className="mask-in">{children}</span>
    </Tag>
  )
}

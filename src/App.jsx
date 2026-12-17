import { useCallback, useEffect, useRef, useState } from 'react'
import { useLang } from './lib/i18n.jsx'
import { goTo, useHashId } from './lib/utils.jsx'
import Intro from './components/Intro.jsx'
import Header from './components/Header.jsx'
import GridView from './components/GridView.jsx'
import ListView from './components/ListView.jsx'
import GalleryView from './components/GalleryView.jsx'
import Detail from './components/Detail.jsx'
import SearchOverlay from './components/SearchOverlay.jsx'
import About from './components/About.jsx'
import Cursor from './components/Cursor.jsx'

const VIEWS = { grid: GridView, list: ListView, gallery: GalleryView }

/**
 * Ukur elemen sumber untuk FLIP: bingkai yang terlihat (parent dengan overflow hidden)
 * + zoom/geser gambar di dalamnya saat diklik (mis. zoom hover), agar transisi
 * ke detail melanjutkan zoom itu dan tidak "zoom out" dulu.
 */
function measureSource(el) {
  const img = el.tagName === 'IMG' ? el : el.querySelector('img')
  const parent = el.tagName === 'IMG' ? el.parentElement : null
  const frame = parent && getComputedStyle(parent).overflow === 'hidden' ? parent : el
  const rect = frame.getBoundingClientRect()
  const ir = img?.getBoundingClientRect()
  if (!ir || !rect.width || !rect.height) return { rect, img: null }
  return {
    rect,
    img: {
      scale: ir.width / rect.width,
      xPercent: ((ir.left + ir.width / 2 - (rect.left + rect.width / 2)) / rect.width) * 100,
      yPercent: ((ir.top + ir.height / 2 - (rect.top + rect.height / 2)) / rect.height) * 100,
    },
  }
}

export default function App() {
  const { designs } = useLang()
  const [entered, setEntered] = useState(false)
  const [introGone, setIntroGone] = useState(false)
  const [view, setView] = useState('grid')
  const [panel, setPanel] = useState(null) // 'search' | 'about' | null
  const hashId = useHashId()
  const [activeId, setActiveId] = useState(null)

  const viewRef = useRef(null)
  const detailRef = useRef(null)
  const transition = useRef({ mode: 'fade', rect: null })
  const busy = useRef(false)

  // Buka desain dari elemen (FLIP dari gambar yang diklik)
  const openDesign = useCallback((id, el) => {
    transition.current = el ? { mode: 'flip', ...measureSource(el) } : { mode: 'fade', rect: null }
    goTo(id)
  }, [])

  // Sinkronkan hash ⇄ state, dengan animasi keluar untuk detail
  useEffect(() => {
    if (hashId && designs.some((d) => d.id === hashId)) {
      if (activeId && activeId !== hashId) transition.current = { mode: 'swap', rect: null }
      setActiveId(hashId)
    } else if (activeId) {
      detailRef.current?.animateOut().then(() => setActiveId(null))
    }
    // designs.length: data datang belakangan dari Supabase, jadi link langsung (#/design/07) dicek ulang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hashId, designs.length])

  const switchView = async (v) => {
    if (v === view || busy.current) return
    busy.current = true
    await viewRef.current?.animateOut?.()
    setView(v)
    busy.current = false
  }

  const View = VIEWS[view]
  const active = designs.find((d) => d.id === activeId)

  return (
    <>
      <Cursor />
      {!introGone && <Intro onEnter={() => setEntered(true)} onDone={() => setIntroGone(true)} />}

      <Header
        view={view}
        onView={switchView}
        onSearch={() => setPanel('search')}
        onAbout={() => setPanel(panel === 'about' ? null : 'about')}
        visible={entered}
      />

      <main id="main" className={`view view--${view}`}>
        {entered && <View key={view} ref={viewRef} designs={designs} onOpen={openDesign} paused={!!active} />}
      </main>

      {active && (
        <Detail
          key={active.id}
          ref={detailRef}
          design={active}
          designs={designs}
          transition={transition.current}
          onClose={() => goTo(null)}
          onNavigate={(id) => goTo(id)}
        />
      )}

      {panel === 'search' && (
        <SearchOverlay
          designs={designs}
          onClose={() => setPanel(null)}
          onOpen={(id, el) => {
            openDesign(id, el)
            setTimeout(() => setPanel(null), 700)
          }}
        />
      )}
      {panel === 'about' && <About onClose={() => setPanel(null)} />}
    </>
  )
}

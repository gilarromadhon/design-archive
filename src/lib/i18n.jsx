import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { dict, LANGS } from '../data/i18n.js'
import { fetchDesigns } from '../data/designs.js'

const LangContext = createContext(null)

const initialLang = () => {
  try {
    const saved = localStorage.getItem('lang')
    if (LANGS.includes(saved)) return saved
  } catch {
    /* localStorage tidak tersedia */
  }
  return 'en'
}

const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj)
const fill = (str, vars) =>
  typeof str === 'string' && vars ? str.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : str

export function LangProvider({ children }) {
  const [lang, setLang] = useState(initialLang)

  // Data desain dari Supabase: status 'loading' | 'ready' | 'error'
  const [rawDesigns, setRawDesigns] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)

  const load = useCallback(
    () =>
      fetchDesigns()
        .then((rows) => {
          setRawDesigns(rows)
          setStatus('ready')
        })
        .catch((e) => {
          console.error('Gagal memuat desain dari Supabase:', e)
          setError(e?.message || String(e))
          setStatus('error')
        }),
    [],
  )

  useEffect(() => {
    load()
  }, [load])

  const retry = useCallback(() => {
    setStatus('loading')
    setError(null)
    load()
  }, [load])

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('lang', lang)
    } catch {
      /* abaikan */
    }
  }, [lang])

  /** t('detail.by', { name }) → teks terjemahan */
  const t = useCallback((key, vars) => fill(get(dict[lang], key) ?? get(dict.id, key) ?? key, vars), [lang])

  /** Data desain yang sudah dilokalkan ke bahasa aktif */
  const designs = useMemo(
    () =>
      rawDesigns.map((d) => {
        const title = d.title[lang] ?? d.title.id
        return {
          ...d,
          title,
          categoryLabel: t(`cats.${d.category}`),
          technique: t(`techniques.${d.technique}`),
          shirts: d.shirts.map(([key, hex]) => [t(`shirts.${key}`), hex]),
          description: d.description?.[lang] ?? t('desc', { title, artist: d.artist.split(' ')[0], n: d.colors }),
        }
      }),
    [lang, t, rawDesigns],
  )

  /** Nomor besar di intro/header/about, mis. 48 desain → "048" */
  const siteNumber = String(designs.length).padStart(3, '0')

  const value = useMemo(
    () => ({ lang, setLang, t, designs, status, error, retry, siteNumber }),
    [lang, t, designs, status, error, retry, siteNumber],
  )
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)

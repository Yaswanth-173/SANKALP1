import { useLayoutEffect } from 'react'
import { usePreferences } from '../../context/PreferencesContext.jsx'
import { attachLiveTranslation, createTranslator } from './engine.js'

// Column of each language in the phrase table: [Telugu, Hindi].
const LANG_INDEX = { te: 0, hi: 1 }

// The phrase table is only downloaded by people who pick Telugu or Hindi.
let table = null
let loading = null
const loadTable = () =>
  (loading ??= import('./phrases/index.js').then((m) => {
    table = m.default
    return table
  }))

/**
 * Shows every screen in the chosen language. Renders nothing itself; it
 * attaches the live translator to the page while Telugu or Hindi is chosen.
 */
export default function LiveTranslator() {
  const { language } = usePreferences()

  useLayoutEffect(() => {
    const index = LANG_INDEX[language]
    if (index === undefined) return undefined

    const root = document.documentElement
    let detach = null
    let cancelled = false
    const start = (t) => {
      if (!cancelled) detach = attachLiveTranslation(document.body, createTranslator(t, index))
    }

    if (table) {
      start(table) // already downloaded: translate before the first paint
      return () => detach?.()
    }

    // First time: hide the page briefly so English doesn't flash, but never
    // for more than a moment even on a slow connection.
    root.classList.add('i18n-loading')
    const reveal = setTimeout(() => root.classList.remove('i18n-loading'), 2500)
    loadTable()
      .then(start)
      .catch(() => {})
      .finally(() => {
        clearTimeout(reveal)
        root.classList.remove('i18n-loading')
      })
    return () => {
      cancelled = true
      clearTimeout(reveal)
      root.classList.remove('i18n-loading')
      detach?.()
    }
  }, [language])

  return null
}

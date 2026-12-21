import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { apiFetch } from '../utils/api.js'
import { setAppLanguage } from '../i18n/locale.js'

const PreferencesContext = createContext(null)

const STORAGE_KEY = 'sankalp_preferences'
const DEFAULTS = { theme: 'dark', language: 'en', emailNotifications: true }

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS
  } catch {
    return DEFAULTS
  }
}

function writeLocal(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // ignore (private browsing, storage disabled, etc.)
  }
}

export function PreferencesProvider({ children }) {
  const { user, status } = useAuth()
  const [preferences, setPreferences] = useState(readLocal)
  // Date and time helpers read this; set before any page renders.
  setAppLanguage(preferences.language)

  useEffect(() => {
    document.documentElement.lang = preferences.language || 'en'
  }, [preferences.language])

  // Apply the theme to the document root immediately, and on every change.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', preferences.theme)
  }, [preferences.theme])

  // Once the account loads, its saved preferences take over from localStorage.
  useEffect(() => {
    if (status === 'authenticated' && user?.preferences) {
      setPreferences({ ...DEFAULTS, ...user.preferences })
      writeLocal({ ...DEFAULTS, ...user.preferences })
    }
  }, [status, user])

  // Changes the theme with a short, even cross-fade of the whole page
  // (View Transitions API), the way an operating system switches
  // appearance. Browsers without support, or people who prefer reduced
  // motion, get an instant swap softened by the body colour transition.
  // `_origin` (the click position) is accepted for older callers and ignored.
  const setTheme = (theme, _origin) => {
    if (theme === preferences.theme) return
    const root = document.documentElement
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (typeof document.startViewTransition === 'function' && !prefersReducedMotion) {
      document.startViewTransition(() => root.setAttribute('data-theme', theme))
    } else {
      root.setAttribute('data-theme', theme)
    }
    update({ theme })
  }

  const update = async (patch) => {
    const next = { ...preferences, ...patch }
    setPreferences(next)
    writeLocal(next)

    if (status === 'authenticated') {
      try {
        await apiFetch('/api/auth/preferences', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        })
      } catch {
        // The UI already reflects the change; a failed sync isn't worth
        // reverting the toggle over — it'll resync on next successful save.
      }
    }
  }

  return (
    <PreferencesContext.Provider value={{ ...preferences, update, setTheme }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences must be used within a PreferencesProvider')
  return ctx
}

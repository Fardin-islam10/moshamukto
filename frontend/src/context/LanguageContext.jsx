import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import en from '../translations/en.json'
import bn from '../translations/bn.json'
import { DEFAULT_LANGUAGE, LANGUAGES } from '../utils/constants.js'

// Central internationalisation for MoshaMukto (architecture §3.1).
// Components never contain user-facing sentences; they call t('key').

const DICTIONARIES = { en, bn }
// Holds a language only once the visitor has chosen one. (An earlier version
// saved English for everybody under 'dw.language', so that key is ignored.)
const STORAGE_KEY = 'dw.languageChoice'

function remember(language) {
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    /* storage unavailable (e.g. private mode): the choice is simply not remembered */
  }
}
const LOCALES = { en: 'en-GB', bn: 'bn-BD' }

export const LanguageContext = createContext(null)

function readStoredLanguage() {
  // A link such as /map?lang=en opens the app in English (handy for sharing
  // and for the demo); the choice is then remembered like a manual switch.
  const fromUrl = new URLSearchParams(window.location.search).get('lang')
  if (LANGUAGES.includes(fromUrl)) {
    remember(fromUrl)
    return fromUrl
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return LANGUAGES.includes(stored) ? stored : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

function lookup(dictionary, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dictionary)
}

function interpolate(text, params) {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(readStoredLanguage)

  // Keep <html lang> in sync: it sets the Bangla line height in CSS and tells
  // screen readers which language to use.
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const setLanguage = useCallback((next) => {
    if (!LANGUAGES.includes(next)) return
    remember(next)
    setLanguageState(next)
  }, [])

  const t = useCallback(
    (key, params) => {
      let text = lookup(DICTIONARIES[language], key)
      if (typeof text !== 'string') {
        text = lookup(DICTIONARIES.en, key)
        if (import.meta.env.DEV) console.warn(`[i18n] missing "${key}" in ${language}.json`)
      }
      if (typeof text !== 'string') return key // visible gap, easy to spot in testing
      return interpolate(text, params)
    },
    [language],
  )

  const value = useMemo(() => {
    const locale = LOCALES[language]
    const numberFormat = new Intl.NumberFormat(locale)
    return {
      language,
      locale,
      setLanguage,
      t,
      formatNumber: (n) => numberFormat.format(n),
      formatDate: (iso, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
        new Intl.DateTimeFormat(locale, options).format(new Date(iso)),
      formatTime: (iso) =>
        new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso)),
      formatDateTime: (iso) =>
        new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23', // 24-hour clock avoids English "AM/PM" in Bangla mode
        }).format(new Date(iso)),
      // Pick the right form of a bilingual value such as { en: '...', bn: '...' }.
      pick: (entry) => (entry && typeof entry === 'object' ? entry[language] ?? entry.en : entry),
    }
  }, [language, setLanguage, t])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

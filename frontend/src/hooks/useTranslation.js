import { useContext } from 'react'
import { LanguageContext } from '../context/LanguageContext.jsx'

// Returns { t, language, setLanguage, formatNumber, formatDate, formatDateTime, pick }.
export function useTranslation() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useTranslation must be used inside <LanguageProvider>')
  return context
}

import { useI18n } from 'vue-i18n'

/**
 * Composable for language switching (LTR only, no RTL)
 */
export function useLanguage() {
  const { locale } = useI18n()

  const changeLanguage = (lang: 'en' | 'fr' | 'ar') => {
    // Set the locale - this should trigger reactivity automatically
    locale.value = lang
    localStorage.setItem('app-locale', lang)
    // Always keep layout LTR, only change language attribute
    document.documentElement.setAttribute('dir', 'ltr')
    document.documentElement.setAttribute('lang', lang)
    
    // Debug: verify locale change
    console.log('Language changed to:', lang)
    console.log('Current i18n locale:', locale.value)
  }

  return {
    locale,
    changeLanguage
  }
}


import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import AOS from 'aos'
import VueApexCharts from 'vue3-apexcharts'

import vuetify from './plugins/vuetify' // Import the vuetify plugin
import router from './router'

import App from './App.vue'

import 'aos/dist/aos.css'
import 'bootstrap/dist/css/bootstrap.css'
// Removed bootstrap-vue-next - not used in the codebase
import 'swiper/css'
import 'swiper/css/bundle'
import './assets/custom.scss'

import en from './locales/en.json'
import fr from './locales/fr.json'
import ar from './locales/ar.json'

const app = createApp(App)

// Get saved locale from localStorage or default to English
const savedLocale = localStorage.getItem('app-locale') || 'en'

// Create the i18n instance with the default locale set to English
const i18n = createI18n({
  locale: savedLocale, // Use saved locale or default to English
  fallbackLocale: 'en', // Fallback to English if translation missing
  messages: {
    en: en, // English translations
    fr: fr, // French translations
    ar: ar // Arabic translations
  },
  legacy: false, // Use Composition API mode
  globalInjection: true, // Enable $t in templates
  allowComposition: true // Allow composition API
})

// Always keep layout LTR (no RTL)
document.documentElement.setAttribute('dir', 'ltr')
document.documentElement.setAttribute('lang', savedLocale)

app.use(i18n)
app.use(createPinia())
app.use(router)
app.use(vuetify)
app.mixin({
  mounted() {
    AOS.init()
  }
})
app.use(VueApexCharts)

app.mount('#app')

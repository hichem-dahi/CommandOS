import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import AOS from 'aos'
import BootstrapVueNext from 'bootstrap-vue-next'
import VueApexCharts from 'vue3-apexcharts'

import vuetify from './plugins/vuetify' // Import the vuetify plugin
import router from './router'

import App from './App.vue'

import 'aos/dist/aos.css'
import 'bootstrap/dist/css/bootstrap.css'
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css'
import 'swiper/css'
import 'swiper/css/bundle'
import './assets/custom.scss'

import fr from './locales/fr.json'
import ar from './locales/ar.json'

const app = createApp(App)

// Create the i18n instance with the default locale set to French
const i18n = createI18n({
  locale: 'fr', // Set French as the default language
  fallbackLocale: 'ar', // Optionally, fallback to Arabic
  messages: {
    fr: fr, // French translations
    ar: ar // Arabic translations
  }
})

app.use(i18n)
app.use(createPinia())
app.use(router)
app.use(vuetify)
app.mixin({
  mounted() {
    AOS.init()
  }
})
app.use(BootstrapVueNext)
app.use(VueApexCharts)

app.mount('#app')

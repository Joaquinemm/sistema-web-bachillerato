import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import './style.css'
import App from './App.vue'
import router from './router/index.js'

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#1e4e8c',
          secondary: '#2e7d32',
          accent: '#0f766e',
          error: '#b91c1c',
          info: '#0369a1',
          success: '#15803d',
          warning: '#b45309',
          background: '#f5f7fa',
          surface: '#ffffff',
        },
      },
    },
  },
})

createApp(App)
  .use(createPinia())
  .use(router)
  .use(vuetify)
  .mount('#app')

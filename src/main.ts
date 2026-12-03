import './assets/css/app.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import { createPersistencePlugin } from './stores/persistence'

const pinia = createPinia()
pinia.use(createPersistencePlugin(['settings', 'widgets']))

const app = createApp(App)
app.use(pinia)
app.mount('#app')

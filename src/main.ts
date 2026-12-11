import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
// Connects to Firebase (and starts Analytics) as the app loads.
import './services/firebase'

const app = createApp(App)

app.use(router)

app.mount('#app')

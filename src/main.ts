import './assets/main.css'

import { createApp } from 'vue'
import App from './template_App.vue'
import router from './router'

const app = createApp(App)

app.use(router)

app.mount('#app')

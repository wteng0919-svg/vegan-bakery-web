import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { purgeLegacyDemoStorage } from './services/storage'
import './styles/tokens.css'
import './styles/base.css'

// 启动时清理旧版 suyu-nuanbei.demo.v1 演示数据（不会触碰访客令牌）
purgeLegacyDemoStorage()

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')

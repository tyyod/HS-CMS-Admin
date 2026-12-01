import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
import naive from 'naive-ui'
import { initTheme } from './utils/theme'

// 初始化主题
initTheme()

createApp(App).use(router).use(naive).mount('#app')

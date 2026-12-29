/*
 * main.js —— 应用入口
 * 职责：创建 Vue3 根实例并挂载 App.vue；全量引入 Vant 样式（Calendar/Popup/Toast 等组件依赖）。
 *       项目样式不再公共抽取：全部写在各组件页面的 <style lang="scss"> 块中（首页样式见 App.vue），
 *       因此这里只保留 Vant 第三方样式引入。
 * 被引用：index.html 以 <script defer src="...app.vue3.[hash].js"> 引入构建产物。
 */
import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import 'vant/lib/index.css'
import App from './App.vue'

// 本地预览用的最小 router：仅为 PublicHeader 的 useRouter() 提供实例，便于验证跳转调用。
// 真实项目中删掉本文件即可，组件会直接使用你项目里已配置的 router。
const router = createRouter({
  history: createWebHashHistory(),
  routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div></div>' } }]
})

const app = createApp(App).use(router)
// 仅本地显式使用 --mode demo 时注入账户样例，普通构建不打包该模块。
if (import.meta.env.MODE === 'demo') {
  import('./mock/earnings').then(({ previewAccounts }) => {
    app.provide('previewAccounts', previewAccounts)
    app.mount('#app')
  })
} else {
  app.mount('#app')
}

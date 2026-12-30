/*
 * vite.config.js —— 构建配置
 * 职责：以 vue3 源码目录为 root，构建产物输出到项目交付根目录（../index.html + css/js）；
 *       用 classicScript 插件把 module 脚本转为传统 defer 脚本，使产物可通过 file:// 直接打开；
 *       输出格式 iife、资源内联，cssCodeSplit=false 合并为单个样式文件。
 */
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))
const deliveryRoot = fileURLToPath(new URL('..', import.meta.url))

// 独立预览工程没有内网模块。优先解析真实文件，缺失时明确报未接入，不提供模拟响应。
const padServices = {
  name: 'standalone-pad-services',
  async resolveId (id) {
    if (![projectRoot + 'src/apis/pad/policyRetention', projectRoot + 'src/view-accept/stores/global'].includes(id)) return
    return await this.resolve(id, undefined, { skipSelf: true }) || '\0pad-services-unavailable'
  },
  load (id) {
    if (id === '\0pad-services-unavailable') return `
      export default {}
      export function useGlobalStore () {
        throw Object.assign(new Error('内网服务未接入'), { code: 'NOT_CONNECTED' })
      }
    `
  }
}

// 交付目录的 index.html 需要支持 file:// 直接打开，因此把 module 脚本改为传统 defer 脚本
const classicScript = {
  name: 'classic-script',
  transformIndexHtml: html => html.replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    '<script defer="defer" src="$1"></script>'
  )
}

export default defineConfig({
  plugins: [vue(), classicScript, padServices],
  root: projectRoot,
  base: './',
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  build: {
    outDir: deliveryRoot,
    emptyOutDir: false,
    assetsDir: 'assets-vue3',
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'js/app.vue3.[hash].js',
        chunkFileNames: 'js/chunk.vue3.[hash].js',
        assetFileNames: 'css/app.vue3.[hash][extname]'
      }
    }
  },
  server: { port: 5180 }
})

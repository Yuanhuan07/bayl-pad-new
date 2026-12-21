const fs = require('fs')
const path = require('path')
const postcss = require('postcss')

const SRC = path.resolve('src')
const PREFIX = '.retention-upgrade'

// 需要处理的非 scoped .vue 文件（scoped 的组件样式本身已隔离，不动）
const files = []
function walk (dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    if (fs.statSync(full).isDirectory()) walk(full)
    else if (name.endsWith('.vue')) files.push(full)
  }
}
walk(SRC)

const globalResets = new Set(['*', '*::before', '*::after', 'html', 'body', '#app', 'button'])
let changed = []

function scopeSelector (sel, isApp) {
  return sel.split(',').map(part => {
    const s = part.trim()
    if (!s) return ''
    if (s.startsWith(PREFIX)) return s // 已有前缀
    if (isApp && globalResets.has(s)) return s // 全局 reset 单独处理
    if (isApp && s === '.app-shell') return `${PREFIX}.app-shell` // 根元素
    if (isApp && s === '.app-shell.app-embedded') return `${PREFIX}.app-shell.app-embedded`
    return `${PREFIX} ${s}`
  }).filter(Boolean).join(',')
}

for (const file of files) {
  let text = fs.readFileSync(file, 'utf8')
  const isApp = path.basename(file) === 'App.vue'
  let touched = false
  // 只处理非 scoped 的 style 块
  text = text.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, (m, attrs, css) => {
    if (/\bscoped\b/.test(attrs)) return m
    try {
      const root = postcss.parse(css)
      root.walkRules(rule => {
        const next = scopeSelector(rule.selector, isApp)
        if (next !== rule.selector) { rule.selector = next; touched = true }
      })
      return `<style${attrs}>${root.toString()}</style>`
    } catch (e) {
      console.log('PARSE FAIL', file, e.message)
      return m
    }
  })
  if (touched) { fs.writeFileSync(file, text); changed.push(path.relative(SRC, file)) }
}
console.log('changed:', changed.join(', '))

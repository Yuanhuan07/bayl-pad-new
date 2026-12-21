/*
 * utils/searchHighlight.js —— 搜索关键字高亮工具
 * 职责：把文本按关键字拆成 {text, hit} 片段数组，供模板对命中部分加高亮样式（不区分大小写）。
 * 被引用：PolicyHeader.vue（保单名称/号码搜索命中高亮）。
 */
export function highlightParts (text, keyword) {
  const value = String(text || '')
  const query = String(keyword || '').trim()
  if (!query) return [{ text: value, match: false }]
  const lower = value.toLocaleLowerCase()
  const needle = query.toLocaleLowerCase()
  const parts = []
  let cursor = 0
  let index = lower.indexOf(needle)
  while (index >= 0) {
    if (index > cursor) parts.push({ text: value.slice(cursor, index), match: false })
    parts.push({ text: value.slice(index, index + query.length), match: true })
    cursor = index + query.length
    index = lower.indexOf(needle, cursor)
  }
  if (cursor < value.length) parts.push({ text: value.slice(cursor), match: false })
  return parts.length ? parts : [{ text: value, match: false }]
}

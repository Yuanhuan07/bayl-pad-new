<!--
  TipsPopover.vue —— 全局字段说明气泡（浮层本体）
  职责：读取 services/fieldTips.js 的响应式 tipsState，按锚点元素定位气泡（utils/tipPosition.js），
        展示标题/说明/示例，并处理点击外部与滚动关闭。不是由模板直接挂载，而是由 fieldTips.js 动态 createApp。
  props：
    - state: Object，气泡状态 {field,anchor,content}（必填，由 fieldTips.js 注入）
  额外监听（由 createApp 传入）：onClose(restore?) —— 请求关闭气泡
  emits：无（关闭通过 onClose 回调）
  被引入：services/fieldTips.js（toggleFieldTip 时 createApp(TipsPopover) 挂载到 body）。
-->
<template>
  <div v-if="state.field" ref="rootRef" id="overview-field-tips" class="overview-tips-popover" role="dialog" aria-modal="false" :aria-label="state.content.label+'提示'" :data-field="state.field" :data-placement="position.placement" :style="bubbleStyle" @click.stop>
    <div ref="content" class="overview-tips-content" :style="{maxHeight:position.maxHeight+'px'}" tabindex="0">
      <div class="overview-tips-copy">
        <div v-if="formulaRows.length" class="overview-tips-formula" :class="{'has-calculation':formulaRows.length>1}"><template v-for="(row,index) in formulaRows" :key="index"><span class="overview-tips-formula-name" :aria-hidden="row.name?null:'true'">{{ row.name }}</span><span class="overview-tips-formula-equal">{{ row.equal }}</span><span class="overview-tips-formula-expression">{{ row.expression }}</span></template></div>
        <template v-else><p>{{ state.content.text }}</p><p v-for="(line,index) in state.content.formulaLines" :key="index">{{ line }}</p></template>
        <p v-if="state.content.valueText">{{ state.content.valueText }}</p>
        <p v-if="state.content.note" class="overview-tips-note">{{ state.content.note }}</p>
      </div>
    </div>
    <span class="overview-tips-arrow" aria-hidden="true" :style="{left:position.arrowLeft+'px'}"></span>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { getTipBounds, getTipPosition, isTipAnchorVisible } from '../utils/tipPosition'
const props = defineProps({ state: { type: Object, required: true } })
const emit = defineEmits(['close'])
const rootRef = ref(null), content = ref(null)
const positioned = ref(false)
const width = ref(400), maxWidth = ref(400)
const position = ref({ left: 0, top: 0, maxHeight: 10000, placement: 'top', arrowLeft: 150 })
const formulaRows = computed(() => {
  const c = props.state.content || {}
  if (!Array.isArray(c.formulaLines)) return []
  const heading = String(c.text || ''), equalAt = heading.search(/[=＝]/)
  if (equalAt < 0) return []
  const rows = [{ name:heading.slice(0,equalAt), equal:heading[equalAt], expression:heading.slice(equalAt+1) }]
  for (const line of c.formulaLines) {
    const match = String(line).match(/^\s*([=＝])([\s\S]*)$/)
    if (!match) return []
    rows.push({ name:'', equal:match[1], expression:match[2] })
  }
  return rows
})
const bubbleStyle = computed(() => ({ width: 'max-content', maxWidth: maxWidth.value+'px', left: position.value.left+'px', top: position.value.top+'px', visibility: positioned.value ? 'visible' : 'hidden' }))
let resizeObserver = null, frame = null
function detachListeners () {
  window.removeEventListener('scroll',onScroll,true)
  window.removeEventListener('resize',scheduleUpdate)
  document.removeEventListener('pointerdown',onOutsidePointer,true)
  document.removeEventListener('keydown',onKeydown)
  if (window.visualViewport) { window.visualViewport.removeEventListener('resize',scheduleUpdate);window.visualViewport.removeEventListener('scroll',scheduleUpdate) }
  if (resizeObserver) resizeObserver.disconnect()
  resizeObserver = null
  if (frame != null) window.cancelAnimationFrame(frame)
  frame = null
}
function attachListeners () {
  window.addEventListener('scroll',onScroll,true)
  window.addEventListener('resize',scheduleUpdate)
  document.addEventListener('pointerdown',onOutsidePointer,true)
  document.addEventListener('keydown',onKeydown)
  if (window.visualViewport) { window.visualViewport.addEventListener('resize',scheduleUpdate);window.visualViewport.addEventListener('scroll',scheduleUpdate) }
  if (window.ResizeObserver) { resizeObserver = new window.ResizeObserver(scheduleUpdate);resizeObserver.observe(props.state.anchor);if (content.value) resizeObserver.observe(content.value) }
}
function onScroll (event) {
  if (rootRef.value && rootRef.value.contains && rootRef.value.contains(event.target)) return
  scheduleUpdate()
}
function onOutsidePointer (event) {
  const anchor = props.state.anchor
  if (anchor && !anchor.contains(event.target) && rootRef.value && !rootRef.value.contains(event.target)) emit('close')
}
function onKeydown (event) {
  if (event.key === 'Escape') { event.preventDefault(); emit('close', true) }
}
function scheduleUpdate () {
  if (frame != null || !props.state.anchor) return
  frame = window.requestAnimationFrame(() => { frame = null; updatePosition() })
}
function updatePosition () {
  const anchor = props.state.anchor
  if (!anchor) return
  const bounds = getTipBounds(anchor)
  if (!isTipAnchorVisible(anchor, bounds)) { emit('close'); return }
  maxWidth.value = Math.min(400, Math.max(1, bounds.right - bounds.left - 24))
  nextTick(() => {
    if (props.state.anchor !== anchor || !content.value || !rootRef.value) return
    width.value = Math.min(maxWidth.value, Math.ceil(rootRef.value.getBoundingClientRect().width)) || maxWidth.value
    const p = getTipPosition({ anchor: anchor.getBoundingClientRect(), bounds, width: width.value, height: content.value.scrollHeight })
    if (!p) { emit('close'); return }
    position.value = p
    positioned.value = true
  })
}
watch(() => props.state.content, () => nextTick(scheduleUpdate), { deep: true })
watch(() => props.state.anchor, anchor => {
  positioned.value = false
  detachListeners()
  if (anchor) nextTick(() => { if (props.state.anchor !== anchor) return; attachListeners(); scheduleUpdate() })
}, { immediate: true })
onMounted(() => nextTick(scheduleUpdate))
onBeforeUnmount(() => detachListeners())
</script>

<style lang="scss" scoped>
.overview-tips-popover {
  box-sizing: border-box;
  position: fixed;
  z-index: 24000;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: #fff;
  color: #17204d;
  box-shadow: 0 4px 20px rgba(23, 32, 77, 0.12);
  font-family: "PingFang SC", "Microsoft YaHei", Arial, sans-serif;
  font-size: 16px;
  line-height: 25px;
  font-weight: 400;
  text-align: left;
  white-space: normal;
}
.overview-tips-content {
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
  border-radius: 12px;
}
.overview-tips-copy {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  max-width: 100%;
  padding: 12px 16px;
}
.overview-tips-content p {
  width: 100%;
  max-width: none;
  margin: 0;
}
.overview-tips-formula{display:grid;grid-template-columns:max-content max-content minmax(0,1fr);align-items:start;gap:0 4px;min-width:0;width:100%;text-align:left}
.overview-tips-formula.has-calculation>span:nth-child(-n+3){margin-bottom:12px}
.overview-tips-formula-name,.overview-tips-formula-equal{white-space:nowrap}
.overview-tips-formula-expression{min-width:0;white-space:normal;overflow-wrap:anywhere}
.overview-tips-content .overview-tips-note{padding:12px;border-radius:8px;background:#f6f7fb;color:#7e849f}
.overview-tips-arrow {
  position: absolute;
  width: 0;
  height: 0;
  border-left: 7px solid transparent;
  border-right: 7px solid transparent;
  transform: translateX(-50%);
}
.overview-tips-popover[data-placement="top"] .overview-tips-arrow {
  bottom: -7px;
  border-top: 7px solid #fff;
}
.overview-tips-popover[data-placement="bottom"] .overview-tips-arrow {
  top: -7px;
  border-bottom: 7px solid #fff;
}
</style>

<!--
  FilterDropdown.vue —— 筛选条件下拉框
  职责：以 combobox 形式展示单选下拉（含“全部”项），支持键盘上下键/回车选择；浮层 teleport 到 body，
        用 utils/dropdownPosition.js 计算位置、utils/tipPosition.js 判断锚点可见性，避免被容器裁切。
  props：
    - modelValue: String，当前选中值，空串代表全部，默认 ''
    - options: Array，选项值数组（必填）
    - placeholder: String，占位文案（必填）
    - fieldId: String，字段标识，用于生成浮层 id（必填）
    - icon: String，触发器箭头图标地址（必填）
    - labelFormatter: Function，值→展示文案，默认原值
    - open: Boolean，浮层是否展开（受控）
  emits：
    - update:modelValue(value)：选中项变化（v-model）
    - toggle：点击触发器请求展开/收起
    - close：关闭浮层
  被引入：PolicyDetail.vue（被保险人、保单状态筛选）。
-->
<template>
  <div class="policy-filter-dropdown" :class="{selected:!!modelValue}">
    <button ref="trigger" type="button" class="policy-filter-trigger" role="combobox" aria-haspopup="listbox" :aria-label="placeholder" :aria-expanded="String(open)" :aria-controls="menuId" @click.stop="$emit('toggle')" @keydown="onTriggerKeydown">
      <span>{{ modelValue ? labelFormatter(modelValue) : placeholder }}</span><img :src="icon" :class="{expanded:open}" alt="">
    </button>
    <div v-show="open" :id="menuId" ref="menu" class="policy-filter-popover" role="listbox" :aria-label="placeholder" :aria-activedescendant="menuId+'-'+activeIndex" :data-placement="position.placement" :style="menuStyle" tabindex="-1" @click.stop @keydown="onMenuKeydown">
      <button v-for="(option,index) in choices" :id="menuId+'-'+index" :key="option.value" type="button" role="option" tabindex="-1" :aria-selected="String(modelValue===option.value)" :class="{'is-active':index===activeIndex,'is-selected':modelValue===option.value}" @click.stop="choose(option.value)">{{ option.label }}</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick, getCurrentInstance } from 'vue'
import { getTipBounds, isTipAnchorVisible } from '../utils/tipPosition'
import { getDropdownPosition } from '../utils/dropdownPosition'
const props = defineProps({
  modelValue: { type: String, default: '' },
  options: { type: Array, required: true },
  placeholder: { type: String, required: true },
  fieldId: { type: String, required: true },
  icon: { type: String, required: true },
  labelFormatter: { type: Function, default: value => value },
  open: Boolean
})
const emit = defineEmits(['update:modelValue','close','toggle'])
const instance = getCurrentInstance()
const trigger = ref(null), menu = ref(null)
const activeIndex = ref(0), positioned = ref(false)
const position = ref({ left: 0, top: 0, width: 180, maxHeight: 0, placement: 'bottom' })
const menuId = computed(() => 'policy-filter-'+props.fieldId+'-menu')
const choices = computed(() => [{ value: '', label: props.placeholder }, ...props.options.map(value => ({ value, label: props.labelFormatter(value) }))])
const menuStyle = computed(() => ({ left: position.value.left+'px', top: position.value.top+'px', width: position.value.width+'px', maxHeight: position.value.maxHeight+'px', visibility: positioned.value ? 'visible' : 'hidden' }))
let resizeObserver = null, frame = null
function detachListeners () {
  document.removeEventListener('pointerdown',onOutsidePointer,true)
  document.removeEventListener('keydown',onDocumentKeydown)
  window.removeEventListener('scroll',onScroll,true)
  window.removeEventListener('resize',scheduleUpdate)
  if (window.visualViewport) { window.visualViewport.removeEventListener('resize',scheduleUpdate);window.visualViewport.removeEventListener('scroll',scheduleUpdate) }
  if (resizeObserver) resizeObserver.disconnect()
  resizeObserver = null
  if (frame != null) window.cancelAnimationFrame(frame)
  frame = null
}
function revealActive () {
  const m = menu.value
  if (!m || instance.isUnmounted) return
  const item = m.querySelectorAll('[role="option"]')[activeIndex.value]
  if (!item) return
  if (item.offsetTop < m.scrollTop) m.scrollTop = item.offsetTop
  else if (item.offsetTop + item.offsetHeight > m.scrollTop + m.clientHeight) m.scrollTop = item.offsetTop + item.offsetHeight - m.clientHeight
}
function updatePosition () {
  if (!props.open || instance.isUnmounted || !trigger.value) return
  const anchor = trigger.value
  const bounds = getTipBounds(anchor)
  if (!isTipAnchorVisible(anchor, bounds)) { close(); return }
  const rect = anchor.getBoundingClientRect()
  const p = getDropdownPosition({ anchor: rect, bounds, width: Math.max(180, rect.width), height: choices.value.length*42+14 })
  if (!p) { close(); return }
  position.value = p
  positioned.value = true
}
function scheduleUpdate () {
  if (!props.open || frame != null) return
  frame = window.requestAnimationFrame(() => { frame = null; updatePosition() })
}
function attachListeners () {
  document.addEventListener('pointerdown',onOutsidePointer,true)
  document.addEventListener('keydown',onDocumentKeydown)
  window.addEventListener('scroll',onScroll,true)
  window.addEventListener('resize',scheduleUpdate)
  if (window.visualViewport) { window.visualViewport.addEventListener('resize',scheduleUpdate);window.visualViewport.addEventListener('scroll',scheduleUpdate) }
  if (window.ResizeObserver) { resizeObserver = new window.ResizeObserver(scheduleUpdate);resizeObserver.observe(trigger.value) }
}
function openMenu () {
  if (!props.open || instance.isUnmounted || !trigger.value) return
  detachListeners()
  activeIndex.value = Math.max(0, choices.value.findIndex(option => option.value === props.modelValue))
  attachListeners()
  updatePosition()
  nextTick(() => { if (!instance.isUnmounted && props.open && positioned.value && menu.value) { menu.value.focus({ preventScroll: true }); revealActive() } })
}
function close (restoreFocus = false) {
  emit('close')
  if (restoreFocus && trigger.value && trigger.value.isConnected) trigger.value.focus({ preventScroll: true })
}
function choose (value) { emit('update:modelValue', value); close(true) }
function onTriggerKeydown (event) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (!props.open) emit('toggle') }
}
function onMenuKeydown (event) {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); return }
  if (event.key === 'Tab') { close(true); return }
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(choices.value[activeIndex.value].value); return }
  if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return
  event.preventDefault()
  if (event.key === 'Home') activeIndex.value = 0
  else if (event.key === 'End') activeIndex.value = choices.value.length-1
  else activeIndex.value = (activeIndex.value + (event.key === 'ArrowDown' ? 1 : -1) + choices.value.length) % choices.value.length
  nextTick(revealActive)
}
function onOutsidePointer (event) {
  if (!trigger.value.contains(event.target) && !menu.value.contains(event.target)) close()
}
function onDocumentKeydown (event) {
  if (event.key === 'Escape') { event.preventDefault(); close(true) }
}
function onScroll (event) {
  if (!menu.value.contains(event.target)) scheduleUpdate()
}
watch(() => props.open, value => { positioned.value = false; if (value) nextTick(openMenu); else detachListeners() })
onMounted(() => { document.body.appendChild(menu.value); if (props.open) openMenu() })
onBeforeUnmount(() => { detachListeners();const m=menu.value;if (m && m.parentNode) m.parentNode.removeChild(m) })
</script>

<style lang="scss" scoped>
.policy-filter-trigger{position:relative;display:inline-flex;align-items:center;gap:8px;width:max-content;flex:none;border:0;outline:0;margin:0;padding:0;background:transparent;color:#7e849f;font:400 16px/22px "PingFang SC","Microsoft YaHei",Arial,sans-serif;text-align:left;cursor:pointer;touch-action:manipulation}
.policy-filter-trigger::before{content:'';position:absolute;inset:-10px 0}
.policy-filter-trigger>span{display:block;white-space:nowrap;flex:none}
.selected .policy-filter-trigger{color:#17204d}
.policy-filter-trigger img{position:static;width:16px;height:16px;flex-shrink:0;pointer-events:none}
.policy-filter-trigger img.expanded{transform:rotate(180deg)}
.policy-filter-trigger:focus-visible{outline:2px solid #dce8ff;outline-offset:4px;border-radius:4px}
.policy-filter-popover{box-sizing:border-box;position:fixed;z-index:12000;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:6px 0;border:1px solid #e5ecf7;border-radius:12px;background:#fff;box-shadow:0 8px 24px rgba(26,56,110,.14);outline:0;scrollbar-width:thin;scrollbar-color:#d0d2db transparent;font-family:"PingFang SC","Microsoft YaHei",Arial,sans-serif}
.policy-filter-popover>button{display:block;width:100%;height:42px;min-height:42px;margin:0;padding:0 16px;border:0;background:#fff;color:#17204d;font:400 16px/22px "PingFang SC","Microsoft YaHei",Arial,sans-serif;text-align:left;white-space:nowrap;cursor:pointer;touch-action:manipulation}
.policy-filter-popover>button.is-active,.policy-filter-popover>button:hover{background:#f7faff}
.policy-filter-popover>button.is-selected{color:#025cea;font-weight:500}
.policy-filter-popover::-webkit-scrollbar{width:6px}
.policy-filter-popover::-webkit-scrollbar-thumb{background:#d0d2db;border-radius:6px}
#policy-filter-insured-menu{width:160px!important;min-width:140px;max-width:180px;padding-top:3px;padding-bottom:3px}
#policy-filter-insured-menu>button{height:44px;min-height:44px;padding-right:16px;padding-left:16px;text-align:left}
</style>

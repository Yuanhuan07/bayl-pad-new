<script setup>
/**
 * 导航容器组件（照搬原始 source/src/components/PublicHeader.vue 的写法）
 * - 顶部导航、更多操作下拉菜单由组件内部渲染
 * - 通过 v-model:active 控制当前页签
 * - 通过具名插槽承载页面内容，由组件内部 v-show 决定显示哪个页面
 */

import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { getDropdownPosition } from '../utils/dropdownPosition.js'

import iconBack from '../assets/icons/返回.svg'
import iconHome from '../assets/icons/首页.svg'
import iconDown from '../assets/icons/紧凑筛选.svg'
import iconCloseActive from '../assets/icons/测算关闭.svg'
import iconCloseInactive from '../assets/icons/测算关闭-未选中.svg'
import iconSurrender from '../assets/icons/去退保.svg'
import iconReinstatement from '../assets/icons/去复效.svg'
import iconReceived from '../assets/icons/去给付.svg'
import iconLoan from '../assets/icons/去贷款.svg'

const props = defineProps({
  active: { type: String, required: true },
  tabs: { type: Array, default: () => [] }, // [{ key, label, hostClass }]
  resultTabs: { type: Array, default: () => [] },
  resultType: { type: String, default: 'surrender' }
})

const emit = defineEmits([
  'update:active',
  'navigate',
  'select-result',
  'close-result',
  'more-select'
])

const pages = [{ key: 'overview', label: '保障一览' }, { key: 'detail', label: '保单明细' }]
const labels = { surrender: '退保金测算', reinstatement: '复效测算', loan: '贷款测算' }
const actions = [
  { name: '去退保', type: 'surrender', icon: iconSurrender },
  { name: '去复效', type: 'reinstatement', icon: iconReinstatement },
  { name: '去给付', type: 'received', icon: iconReceived },
  { name: '去贷款', type: 'loan', icon: iconLoan }
]

// 下拉菜单：原始实现用 document.body.appendChild + getDropdownPosition 定位
const menuOpen = ref(false)
const menuPosition = ref(null)
const moreButton = ref(null)
const menu = ref(null)

const pageKey = computed(() => `${props.active}:${props.resultType}`)
const menuStyle = computed(() => {
  const p = menuPosition.value
  return p
    ? { left: `${p.left}px`, top: `${p.top}px`, maxHeight: `${p.maxHeight}px` }
    : { visibility: 'hidden' }
})

watch(pageKey, closeMenu)
watch(() => props.resultTabs, closeMenu)

function navigate (page) { closeMenu(); emit('navigate', page) }
function selectResult (type) { closeMenu(); emit('select-result', type) }
function closeResult (type) { closeMenu(); emit('close-result', type) }
function activate (action) { closeMenu(true); emit('more-select', action) }
function toggleMenu () { menuOpen.value ? closeMenu() : openMenu() }

function openMenu () {
  if (menuOpen.value) return
  menuOpen.value = true
  updateMenuPosition()
  attachMenuEvents()
  nextTick(() => {
    if (menuOpen.value && menu.value) menu.value.querySelector('button')?.focus({ preventScroll: true })
  })
}

function closeMenu (focus = false) {
  menuOpen.value = false
  detachMenuEvents()
  if (focus && moreButton.value?.isConnected) moreButton.value.focus({ preventScroll: true })
}

function updateMenuPosition () {
  if (!menuOpen.value || !moreButton.value) return
  const rect = moreButton.value.getBoundingClientRect()
  const viewport = window.visualViewport
  const bounds = {
    left: viewport ? viewport.offsetLeft : 0,
    top: viewport ? viewport.offsetTop : 0,
    right: viewport ? viewport.offsetLeft + viewport.width : window.innerWidth,
    bottom: viewport ? viewport.offsetTop + viewport.height : window.innerHeight
  }
  menuPosition.value = getDropdownPosition({
    anchor: { left: rect.left + (rect.width - 160) / 2, top: rect.top, bottom: rect.bottom },
    bounds,
    width: 160,
    height: 192,
    gap: 6
  })
  if (!menuPosition.value) closeMenu()
}

function onOutside (event) {
  if (!moreButton.value?.contains(event.target) && !menu.value?.contains(event.target)) closeMenu()
}
function onDocumentKeydown (event) {
  if (event.key === 'Escape') { event.preventDefault(); closeMenu(true) }
}
function onMenuKeydown (event) {
  if (event.key === 'Tab') { closeMenu(); return }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const items = Array.from(menu.value.querySelectorAll('button'))
  const index = items.indexOf(document.activeElement)
  const next = event.key === 'Home' ? 0
    : event.key === 'End' ? items.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
  items[next]?.focus({ preventScroll: true })
}

function attachMenuEvents () {
  document.addEventListener('pointerdown', onOutside, true)
  document.addEventListener('keydown', onDocumentKeydown)
  window.addEventListener('resize', updateMenuPosition)
  window.addEventListener('scroll', updateMenuPosition, true)
}
function detachMenuEvents () {
  document.removeEventListener('pointerdown', onOutside, true)
  document.removeEventListener('keydown', onDocumentKeydown)
  window.removeEventListener('resize', updateMenuPosition)
  window.removeEventListener('scroll', updateMenuPosition, true)
}

onBeforeUnmount(() => detachMenuEvents())

function activateTab (key) { emit('update:active', key) }
</script>

<template>
  <header class="app-header">
    <div class="biz-navbar">
      <div class="nav-primary">
        <button type="button" class="nav-icon-btn" aria-label="返回" @click="navigate('back')">
          <img :src="iconBack" alt="" />
        </button>
        <button type="button" class="nav-icon-btn" aria-label="首页" @click="navigate('home')">
          <img :src="iconHome" alt="" />
        </button>
        <div class="nav-tabs">
          <button
            v-for="item in pages"
            :key="item.key"
            type="button"
            :class="{ active: active === item.key }"
            :aria-current="active === item.key ? 'page' : null"
            @click="activateTab(item.key)"
          >{{ item.label }}</button>
        </div>
        <div v-if="resultTabs.length" class="result-tabs">
          <div
            v-for="tab in resultTabs"
            :key="tab.type + '-' + tab.session"
            class="result-tab-item"
            :class="{ active: active === 'result' && resultType === tab.type }"
          >
            <button
              type="button"
              class="result-tab-label"
              :aria-current="active === 'result' && resultType === tab.type ? 'page' : null"
              @click="selectResult(tab.type)"
            >{{ labels[tab.type] }}</button>
            <button
              type="button"
              class="result-tab-close"
              :aria-label="'关闭' + labels[tab.type]"
              @click.stop="closeResult(tab.type)"
            >
              <img :src="active === 'result' && resultType === tab.type ? iconCloseActive : iconCloseInactive" alt="" />
            </button>
          </div>
        </div>
      </div>
      <div class="nav-actions">
        <button
          ref="moreButton"
          type="button"
          class="more-text"
          aria-haspopup="menu"
          :aria-expanded="String(menuOpen)"
          aria-controls="pad-more-menu"
          @click.stop="toggleMenu"
          @keydown.down.prevent="openMenu"
        >更多操作<img :class="{ expanded: menuOpen }" :src="iconDown" alt="" /></button>
        <button type="button" class="stay-btn" @click="emit('primary')">我不想退了</button>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-show="menuOpen"
        ref="menu"
        id="pad-more-menu"
        class="more-menu-popup"
        role="menu"
        :style="menuStyle"
        @keydown="onMenuKeydown"
      >
        <button
          v-for="item in actions"
          :key="item.name"
          type="button"
          role="menuitem"
          @click.stop="activate(item)"
        ><img :src="item.icon" alt="" /><span>{{ item.name }}</span></button>
      </div>
    </Teleport>
  </header>

  <main class="workspace">
    <div
      v-for="tab in tabs"
      :key="tab.key"
      v-show="active === tab.key"
      :class="tab.hostClass || 'page-host'"
    >
      <slot :name="tab.key" />
    </div>
    <div v-show="active === 'result'" class="page-host">
      <slot name="result" />
    </div>
  </main>
</template>

/*
 * services/fieldTips.js —— 字段说明气泡全局服务
 * 职责：维护响应式 tipsState {field,anchor,content}，toggleFieldTip 首次调用时动态 createApp 挂载
 *       TipsPopover 到 body（浮层），refreshFieldTip/closeFieldTip 更新或关闭；引用计数管理浮层销毁。
 * 主要导出：tipsState、toggleFieldTip、refreshFieldTip、closeFieldTip、retainFieldTip、releaseFieldTip。
 * 被引用：FieldTip.vue（触发）、QueryDateRange.vue、App.vue、BusinessModal.vue（关闭/刷新气泡）。
 */
import { reactive, createApp } from 'vue'
import TipsPopover from '../components/TipsPopover.vue'
import { getFieldTip } from '../config/fieldTips'

export const tipsState = reactive({ field: null, anchor: null, content: null })
let portal = null
let portalApp = null
let triggerCount = 0

export function closeFieldTip (restoreFocus = false) {
  const anchor = tipsState.anchor
  tipsState.field = null
  tipsState.anchor = null
  tipsState.content = null
  if (restoreFocus && anchor && anchor.isConnected) anchor.focus({ preventScroll: true })
}

export function refreshFieldTip (field, anchor, content) {
  if (!anchor || tipsState.anchor !== anchor) return
  tipsState.field = field
  tipsState.content = content
}

export function toggleFieldTip (field, anchor, content = null) {
  if (tipsState.anchor === anchor) {
    closeFieldTip()
    return
  }
  // 先设置状态再挂载，确保 TipsPopover 的 v-if="state.field" 首次渲染即有内容
  tipsState.content = content || getFieldTip(field)
  tipsState.field = field
  tipsState.anchor = anchor
  if (!portal) {
    const host = document.createElement('div')
    portalApp = createApp(TipsPopover, {
      state: tipsState,
      onClose: (restore) => closeFieldTip(restore)
    })
    portalApp.mount(host)
    portal = host
    document.body.appendChild(portal)
  }
}

export function retainFieldTip () {
  triggerCount++
}

export function releaseFieldTip (anchor) {
  if (tipsState.anchor === anchor) closeFieldTip()
  triggerCount = Math.max(0, triggerCount - 1)
  if (!triggerCount && portal) {
    closeFieldTip()
    if (portal.parentNode) portal.parentNode.removeChild(portal)
    if (portalApp) { portalApp.unmount(); portalApp = null }
    portal = null
  }
}

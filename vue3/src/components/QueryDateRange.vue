<!--
  QueryDateRange.vue —— 查询日期区间选择器（Vant Calendar）
  职责：只读展示“开始日期 — 结束日期”，点击弹出 Vant 日历（type=range）选择起止日期；
        浮层 z-index 提层盖住业务弹窗遮罩，支持按 Esc 关闭；保持 value/change 接口，日期格式 YYYY-MM-DD。
  props：
    - value: Array，[开始日期, 结束日期]，元素为 'YYYY-MM-DD' 字符串（必填）
  emits：
    - change([start,end])：选区确认后回传新的日期区间
  被引入：PayoutDetails.vue（给付详情顶部“查询日期”）。
-->
<template>
  <div class="pad-query-date-host">
    <button type="button" class="pad-query-date" aria-haspopup="dialog" :aria-expanded="String(opened)" :aria-label="'查询日期区间 '+display" @click="openCalendar">
      <span class="pad-query-date-text">{{ display }}</span>
      <img class="pad-query-calendar-icon" :src="calendarIcon" alt="">
    </button>
    <van-calendar
      :key="calendarKey"
      v-model:show="opened"
      class="pad-query-calendar"
      type="range"
      title="查询日期"
      confirm-text="确定"
      teleport="body"
      :allow-same-day="true"
      ref="calendar"
      switch-mode="year-month"
      @select="checkSelection"
      :default-date="defaultDates"
      @update:show="setOpen"
      @confirm="selectRange"
    />
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { Calendar as VanCalendar, showToast } from 'vant'
import { defaultQueryDates, queryDateError } from '../utils/queryDates'
import { asset } from '../asset'
import { closeFieldTip } from '../services/fieldTips'
const props = defineProps({ value: { type: Array, required: true } })
const emit = defineEmits(['change'])
const toDate = value => {
  if (!value) return null
  const parts = String(value).replace(/\//g, '-').split('-').map(Number)
  return parts.length === 3 && parts.every(Number.isFinite) ? new Date(parts[0], parts[1] - 1, parts[2]) : null
}
const toKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const toDisplay = value => value ? String(value).replace(/-/g, '/') : ''
const opened = ref(false)
const calendarIcon = asset('icon-rili.svg')
const calendar = ref(null)
let firstDay = null
const defaults = defaultQueryDates()
const start = computed(() => props.value?.[0] || defaults.begDate)
const end = computed(() => props.value?.[1] || defaults.endDate)
const display = computed(() => `${toDisplay(start.value)} — ${toDisplay(end.value)}`)
const defaultDates = computed(() => [toDate(start.value), toDate(end.value)])
const calendarKey = computed(() => `${start.value}_${end.value}`)
function onCalendarKeydown (event) {
  if (event.key !== 'Escape') return
  event.preventDefault()
  event.stopImmediatePropagation()
  setOpen(false)
}
function setOpen (value) {
  if (value) calendar.value?.reset(defaultDates.value)
  firstDay = null
  opened.value = value
  document.removeEventListener('keydown', onCalendarKeydown, true)
  if (value) { closeFieldTip(); document.addEventListener('keydown', onCalendarKeydown, true) }
}
const openCalendar = () => setOpen(true)
function validRange (start, end) {
  const message = queryDateError(start, end)
  if (message) showToast({ message, className: 'pad-query-date-toast' })
  return !message
}
function checkSelection ([start, end]) {
  // Vant 会把早于起始日的第二次点击当作重新选择起始日。
  if (firstDay && !end && start < firstDay) {
    validRange(firstDay, start)
    calendar.value.reset([firstDay])
    return
  }
  firstDay = end ? null : start
}
function selectRange ([start, end]) {
  if (!start || !end || !validRange(start, end)) return
  emit('change', [toKey(start), toKey(end)])
  setOpen(false)
}
onBeforeUnmount(() => document.removeEventListener('keydown', onCalendarKeydown, true))
</script>

<style lang="scss" scoped>
.pad-query-date-host{width:100%;min-width:0}
.pad-query-date{display:flex;align-items:center;gap:8px;width:100%;min-width:0;height:48px;padding:8px 12px;border:1px solid #ebedf0;border-radius:8px;background:#fff;color:#172554;cursor:pointer;text-align:left;font:400 16px/24px "PingFang SC","Microsoft YaHei",sans-serif}
.pad-query-date:hover,.pad-query-date:focus-visible{border-color:#0066f5;box-shadow:0 0 0 3px rgba(0,102,245,.08);outline:0}
.pad-query-calendar-icon{width:16px;height:16px;flex:none}
.pad-query-date-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>
<style lang="scss">
/* 日历浮层 teleport 到 body，脱离 .retention-upgrade 容器，故用组件独有类名 .pad-query-calendar 限定作用域 */
.pad-query-date-toast.van-toast{z-index:25002!important}
.pad-query-calendar.van-popup{z-index:25001!important;--van-primary-color:#0066f5}
.pad-query-calendar .van-calendar__header-title{font-weight:500}
</style>

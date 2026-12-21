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
      <img class="pad-query-calendar-icon" :src="calendarIcon" alt="">
      <span class="pad-query-date-text" :class="{ placeholder: !hasValue }">{{ display }}</span>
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
      :min-date="minDate"
      :max-date="maxDate"
      :default-date="defaultDates"
      @update:show="setOpen"
      @confirm="selectRange"
    />
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { Calendar as VanCalendar, showToast } from 'vant'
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
const minDate = new Date(2020, 0, 1), maxDate = new Date(2030, 11, 31)
const start = computed(() => props.value && props.value[0] ? props.value[0] : '')
const end = computed(() => props.value && props.value[1] ? props.value[1] : '')
const hasValue = computed(() => !!(start.value || end.value))
const display = computed(() => hasValue.value ? `${toDisplay(start.value) || '开始日期'} — ${toDisplay(end.value) || '结束日期'}` : '开始日期 — 结束日期')
const defaultDates = computed(() => { const s = toDate(start.value) || minDate; const e = toDate(end.value) || s; return [s, e] })
const calendarKey = computed(() => `${start.value}_${end.value}`)
function onCalendarKeydown (event) {
  if (event.key !== 'Escape') return
  event.preventDefault()
  event.stopImmediatePropagation()
  setOpen(false)
}
function setOpen (value) {
  opened.value = value
  document.removeEventListener('keydown', onCalendarKeydown, true)
  if (value) { closeFieldTip(); document.addEventListener('keydown', onCalendarKeydown, true) }
}
const openCalendar = () => setOpen(true)
function selectRange (dates) {
  const list = Array.isArray(dates) ? dates : [dates]
  const s = list[0] ? toDate(toKey(list[0])) : null
  const e = list[1] ? toDate(toKey(list[1])) : null
  // 通用查询时间规则：开始-结束相差大于 10 年时阻断，提示「最大支持查询时间区间为 10 年」。
  if (s && e) {
    const limit = new Date(s.getFullYear() + 10, s.getMonth(), s.getDate())
    if (e > limit) {
      showToast('最大支持查询时间区间为 10 年')
      return
    }
  }
  emit('change', [list[0] ? toKey(list[0]) : '', list[1] ? toKey(list[1]) : ''])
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
.pad-query-date-text.placeholder{color:#8a94ad}
</style>
<style lang="scss">
/* 日历浮层 teleport 到 body，脱离 .retention-upgrade 容器，故用组件独有类名 .pad-query-calendar 限定作用域 */
.pad-query-calendar.van-popup{z-index:25001!important;--van-primary-color:#0066f5}
.pad-query-calendar .van-calendar__header-title{font-weight:500}
</style>

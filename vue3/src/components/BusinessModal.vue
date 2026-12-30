<!--
  BusinessModal.vue —— 通用业务弹窗（遮罩 + 弹体）
  职责：按 kind 渲染多类弹窗：
    · 贴底类(isBottomModal)：贷款记录 loan、保单详情/现金价值/垫交记录等 designSheet、给付金详情 payout*；
      内容区用自定义滚动条(.retention-loan-track)替代原生滚动条，支持鼠标拖拽/键盘滚动。
    · 居中类：温馨提示 notice、退保原因 reason（多选 + 校验）。
    关闭时恢复焦点、锁定焦点在弹窗内（keydown Tab 循环）。
  props：
    - kind: String，弹窗类型标识，决定标题与内容（必填）
    - initialState: Object，退保原因等弹窗的初始状态，默认 null
    - context: Object，业务上下文（memberId/accountId/policyId/隐私状态等），默认 null
  emits：
    - close：关闭弹窗
    - confirm(payload)：退保原因确认（含原因id/文案/其他说明）
    - feedback(message)：表单校验失败提示
    - open-account(identity)：从给付明细跳转到受益人账户，请求父组件打开对应弹窗
  内部引用组件：PolicyFields、PrivacyToggle、PayoutDetails。
  被引入：App.vue（openModal 时 <BusinessModal :kind=... />）。
-->
<template>
  <div class="retention-modal-mask" :inert="covered ? '' : null" :class="{'is-loan':isBottomModal}" @click.self="$emit('close')" @wheel="onMaskScroll" @touchmove="onMaskScroll">
    <section ref="dialog" class="retention-modal" :class="['modal-'+kind,{'modal-design-sheet':isDesignSheet,'modal-loan':isPayoutSheet,'modal-payout-sheet':isPayoutSheet}]" role="dialog" aria-modal="true" :aria-labelledby="titleId" tabindex="-1">
      <header class="retention-modal-head"><h2 :id="titleId">{{ title }}</h2><button ref="close" type="button" class="retention-modal-close" aria-label="关闭弹窗" @click="$emit('close')"><img :src="kind==='reason'?icons.reasonClose:isBottomModal?icons.loanClose:icons.close" alt=""></button></header>
      <div v-if="isBottomModal" class="retention-loan-body" :class="{'retention-design-body':isDesignSheet,'retention-interest-body':isInterestSheet}">
        <div :id="listId" ref="loanScrollEl" class="retention-loan-scroll" role="region" :aria-label="title+'内容'" tabindex="0" @scroll.passive="updateLoanScrollbar">
          <PayoutDetails v-if="isPayoutSheet" ref="loanTable" :kind="kind" :context="context" @content-change="$nextTick(updateLoanScrollbar)" @open-account="$emit('open-account',$event)" />
          <div v-else-if="kind==='loan'" ref="loanTable" class="retention-modal-table-scroll"><p v-if="!records.length" class="retention-design-empty">贷款记录：暂无对应数据</p><table v-else class="retention-record-table"><colgroup><col style="width:112px"><col style="width:64px"><col style="width:118px"><col style="width:88px"><col style="width:98px"><col style="width:192px"></colgroup><thead><tr><th v-for="label in ['日期','类型','金额(元)','贷款利率','渠道','保单号']" :key="label">{{ label }}</th></tr></thead><tbody><tr v-for="(record,index) in records" :key="index"><td>{{ record.date }}</td><td>{{ record.type }}</td><td>{{ record.amount }}</td><td>{{ record.rate }}</td><td>{{ record.channel }}</td><td>{{ record.policy }}</td></tr></tbody></table></div>
          <div v-else ref="loanTable" class="retention-design-content">
            <div v-if="kind==='advance-records'">
              <p v-if="!advanceRecords.length" class="retention-design-empty">垫交记录：暂无对应数据</p>
              <div v-else class="retention-modal-table-scroll"><table class="retention-record-table retention-advance-records"><colgroup><col v-for="column in advanceColumns" :key="column.key" :style="column.width?{width:column.width+'px'}:null"></colgroup><thead><tr><th v-for="column in advanceColumns" :key="column.key">{{ column.label }}</th></tr></thead><tbody><tr v-for="record in advanceRecords" :key="record.id"><td v-for="column in advanceColumns" :key="column.key">{{ record[column.key] }}</td></tr></tbody></table></div>
            </div>
            <template v-else-if="kind==='cash-value'">
              <div class="retention-cash-meta"><div><span>保单号：</span><b>{{ policyContext.number }}</b></div><div><span>投保人姓名：</span><b>{{ holderName }}</b><PrivacyToggle :masked="holderMasked" @toggle="holderMasked=!holderMasked" /></div></div>
              <p class="retention-cash-note">{{ cashNote }}</p>
              <p v-if="modalData.pending" class="retention-design-empty">{{ modalData.emptyText }}</p>
              <div v-else class="retention-modal-table-scroll"><table class="retention-record-table retention-cash-table"><thead><tr><th>保单年度</th><th>现金价值(元)</th></tr></thead><tbody><tr v-for="row in modalData.rows" :key="row.year"><td>{{ row.year }}</td><td>{{ row.amount }}</td></tr></tbody></table></div>
            </template>
            <template v-else>
              <div class="retention-sheet-card retention-sheet-policy"><p><span>保单号：</span><b>{{ policyContext.number }}</b></p><p><span>险种名称：</span><b>{{ policyContext.product }}</b></p></div>
              <p v-if="modalData.pending" class="retention-design-empty">{{ modalData.emptyText }}</p>
              <section v-for="section in modalData.sections" :key="section.id" class="retention-sheet-card"><h3>{{ section.title }}</h3><PolicyFields :fields="section.fields" :privacy-masked="false" /></section>
            </template>
          </div>
        </div>
        <div v-if="loanScroll.max>0" ref="loanTrack" class="retention-loan-track" role="scrollbar" :aria-label="'滚动'+title" :aria-controls="listId" aria-orientation="vertical" aria-valuemin="0" :aria-valuemax="Math.round(loanScroll.max)" :aria-valuenow="Math.round(loanScroll.top)" tabindex="0" @pointerdown.prevent="onLoanTrackDown" @pointermove="dragLoanScrollbar" @pointerup="stopLoanDrag" @pointercancel="stopLoanDrag" @lostpointercapture="stopLoanDrag" @keydown="onLoanScrollKey"><span class="retention-loan-thumb" :style="{height:loanScroll.thumbHeight+'px',transform:'translateY('+loanScroll.thumbTop+'px)'}" aria-hidden="true"></span></div>
      </div>
      <template v-else-if="kind==='reason'">
        <div class="retention-reason-content"><div class="retention-reason-options"><button v-for="option in reasonOptions" :key="option.value" type="button" class="retention-reason-option" :class="{checked:selectedReasons.includes(option.value)}" role="checkbox" :aria-checked="String(selectedReasons.includes(option.value))" @click="toggleReason(option.value)"><img :src="selectedReasons.includes(option.value)?icons.checked:icons.unchecked" alt=""><span>{{ option.label }}</span></button></div><textarea v-if="selectedReasons.includes('80')" v-model="otherDescription" class="retention-reason-description" maxlength="50" aria-label="其他原因说明" placeholder="其他原因说明"></textarea></div>
        <button type="button" class="retention-notice-confirm" @click="confirmReasons">确定</button>
      </template>
      <template v-else><ol class="retention-notice-list"><li v-for="(item,index) in notices" :key="item"><span>{{ index+1 }}</span><p>{{ item }}</p></li></ol><button type="button" class="retention-notice-confirm" @click="$emit('close')">我知道了</button></template>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, getCurrentInstance } from 'vue'
import { asset } from '../asset'
import { policies, warmNoticeItems } from '../data/retention'
import { buildLoanRecords } from '../data/mockData'
import { surrenderReasons, validateSurrenderReasons } from '../data/surrenderReasons'
import { policyModalTitles, advanceRecordColumns, getAdvanceRecords, cashValueNote, getPolicyModalData } from '../data/policyModals'
import PolicyFields from './PolicyFields.vue'
import PrivacyToggle from './PrivacyToggle.vue'
import { displayName } from '../utils/privacy'
import { tipsState, closeFieldTip } from '../services/fieldTips'
import PayoutDetails from './PayoutDetails.vue'
import { payoutModalTitles } from '../data/payoutDetails'
const props = defineProps({ covered: Boolean, kind: { type: String, required: true }, initialState: { type: Object, default: null }, context: { type: Object, default: null }, policies: { type: Array, default: null } })
const emit = defineEmits(['close','open-account','feedback','confirm'])
const instance = getCurrentInstance()
const titleId = 'retention-modal-title-' + instance.uid
const listId = 'retention-loan-list-' + instance.uid
const $emit = emit, $nextTick = nextTick
const dialog = ref(null), close = ref(null), loanScrollEl = ref(null), loanTable = ref(null), loanTrack = ref(null)
const initial = props.initialState || {}
// 贷款记录：优先用页面传入的保单明细（真实数据），未传时回退到模块内 mock，保证模拟预览不受影响。
// 每项保单单元的 raw 是整条原始保单（自带 additionalInsuranceList），buildLoanRecords 内部会展开主险+附险，
// 这里只需把每项还原成 raw 保单，不要重复展开，否则附险会翻倍。
const loanSource = computed(() => (props.policies || policies || []).map(p => p && (p.raw || p)).filter(Boolean))
const records = computed(() => buildLoanRecords(loanSource.value))
// 温馨提示内容：优先用接口解析结果（context.noticeItems = items[].scripts[].content），无数据时回退 mock。
const notices = computed(() => {
  const injected = props.context && props.context.noticeItems
  return Array.isArray(injected) && injected.length ? injected : warmNoticeItems
})
const advanceColumns = advanceRecordColumns, cashNote = cashValueNote
// 垫交记录：真实数据经 setAdvancePaymentDetails 注入后，getAdvanceRecords 返回适配后的列表；未注入走 mock。
const advanceRecords = ref(getAdvanceRecords())
const holderMasked = ref(!props.context||props.context.privacyMasked!==false)
const reasonOptions = surrenderReasons
const selectedReasons = ref((initial.selectedReasons || []).slice())
const otherDescription = ref(initial.otherDescription || '')
const loanScroll = ref({ height: 0, max: 0, top: 0, thumbHeight: 0, thumbTop: 0 })
const icons = { loanClose: asset('贷款记录关闭.svg'), close: asset('提示关闭.svg'), reasonClose: asset('原因关闭.svg'), checked: asset('原因已选.svg'), unchecked: asset('原因未选.svg') }
const isDesignSheet = computed(() => Object.prototype.hasOwnProperty.call(policyModalTitles,props.kind))
const isInterestSheet = computed(() => ['advance-interest','loan-interest'].includes(props.kind))
const isPayoutSheet = computed(() => Object.prototype.hasOwnProperty.call(payoutModalTitles,props.kind))
const isBottomModal = computed(() => props.kind==='loan'||isDesignSheet.value||isPayoutSheet.value)
const title = computed(() => props.kind==='advance-interest'&&props.context&&props.context.fieldLabel==='垫交利息'?'垫交利息明细':payoutModalTitles[props.kind] || policyModalTitles[props.kind] || (props.kind==='reason'?'请选择退保原因':props.kind==='loan'?'贷款记录':'温馨提示'))
const policyContext = computed(() => props.context || {})
const modalData = computed(() => getPolicyModalData(props.kind,props.context))
const holderName = computed(() => modalData.value.holder ? displayName(modalData.value.holder,holderMasked.value) : '待提供')
let previousFocus = null, loanResizeObserver = null, loanDrag = null
function onMaskScroll (event) {
  if(event.target===event.currentTarget || (isPayoutSheet.value&&(!loanScrollEl.value||!loanScrollEl.value.contains(event.target))))event.preventDefault()
}
function toggleReason (id) {
  selectedReasons.value = selectedReasons.value.includes(id) ? selectedReasons.value.filter(value => value !== id) : [...selectedReasons.value,id]
  if (id === '80' && !selectedReasons.value.includes('80')) otherDescription.value = ''
}
function confirmReasons () {
  const error = validateSurrenderReasons(selectedReasons.value,otherDescription.value)
  if (error) { emit('feedback',error); return }
  const selected = reasonOptions.filter(option => selectedReasons.value.includes(option.value))
  const payload = { reasonIds:selected.map(option => option.value), reasons:selected.map(option => option.label) }
  if (selectedReasons.value.includes('80')) payload.otherDescription = otherDescription.value.trim()
  emit('confirm',payload)
}
function updateLoanScrollbar () {
  const scroller = loanScrollEl.value
  if (!scroller) return
  const height = scroller.clientHeight
  const max = Math.max(0, scroller.scrollHeight-height)
  const thumbHeight = max ? Math.min(height, Math.max(32, height*height/scroller.scrollHeight)) : height
  loanScroll.value = { height, max, top: scroller.scrollTop, thumbHeight, thumbTop: max ? scroller.scrollTop/max*(height-thumbHeight) : 0 }
}
function scrollLoanTo (top) { loanScrollEl.value.scrollTop = Math.max(0, Math.min(loanScroll.value.max, top)); updateLoanScrollbar() }
function onLoanTrackDown (event) {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  const track = event.currentTarget
  if (event.target.classList.contains('retention-loan-thumb')) {
    loanDrag = { pointerId: event.pointerId, y: event.clientY, top: loanScrollEl.value.scrollTop }
    if (track.setPointerCapture) track.setPointerCapture(event.pointerId)
  } else {
    const range = loanScroll.value.height-loanScroll.value.thumbHeight
    if (range > 0) scrollLoanTo((event.clientY-track.getBoundingClientRect().top-loanScroll.value.thumbHeight/2)/range*loanScroll.value.max)
  }
}
function dragLoanScrollbar (event) {
  if (!loanDrag || event.pointerId !== loanDrag.pointerId) return
  event.preventDefault()
  const range = loanScroll.value.height-loanScroll.value.thumbHeight
  if (range > 0) scrollLoanTo(loanDrag.top+(event.clientY-loanDrag.y)/range*loanScroll.value.max)
}
function stopLoanDrag () { loanDrag = null }
function onLoanScrollKey (event) {
  const movement = { ArrowDown: 40, ArrowUp: -40, PageDown: loanScroll.value.height, PageUp: -loanScroll.value.height }
  if (event.key === 'Home') { event.preventDefault(); scrollLoanTo(0) }
  else if (event.key === 'End') { event.preventDefault(); scrollLoanTo(loanScroll.value.max) }
  else if (movement[event.key] != null) { event.preventDefault(); scrollLoanTo(loanScroll.value.top+movement[event.key]) }
}
function onKeydown (event) {
  if (props.covered || event.defaultPrevented) return
  if(event.key==='Escape'&&tipsState.field){closeFieldTip(true);event.preventDefault();return}
  if (event.key === 'Escape') emit('close')
  if (event.key !== 'Tab') return
  const selectors='button,input,select,textarea,[tabindex="0"]'
  const buttons = [...dialog.value.querySelectorAll(selectors),...document.querySelectorAll('.pad-query-calendar button,.pad-query-calendar [tabindex="0"],.overview-tips-content')].filter(element=>element.getClientRects().length)
  if(!buttons.length)return
  const first = buttons[0], last = buttons[buttons.length-1]
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
}
onMounted(() => {
  previousFocus = props.context&&props.context.returnFocus || document.activeElement
  close.value.focus({ preventScroll: true })
  document.addEventListener('keydown', onKeydown)
  if (isBottomModal.value) nextTick(() => {
    if (instance.isUnmounted || !loanScrollEl.value) return
    updateLoanScrollbar()
    window.addEventListener('resize', updateLoanScrollbar)
    if (window.ResizeObserver) {
      loanResizeObserver = new window.ResizeObserver(updateLoanScrollbar)
      loanResizeObserver.observe(loanScrollEl.value)
      const content = loanTable.value && loanTable.value.$el ? loanTable.value.$el : loanTable.value
      if(content)loanResizeObserver.observe(content)
    }
  })
})
onBeforeUnmount(() => {
  closeFieldTip()
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', updateLoanScrollbar)
  if (loanResizeObserver) loanResizeObserver.disconnect()
  loanDrag = null
  if (previousFocus && previousFocus.isConnected) previousFocus.focus({ preventScroll: true })
})
</script>

<style lang="scss">
.retention-upgrade .retention-modal-mask{position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.5);overscroll-behavior:contain}
.retention-upgrade .retention-modal-mask.is-loan{align-items:flex-end;padding-bottom:0}
.retention-upgrade .retention-modal{position:relative;display:flex;flex-direction:column;min-height:0;max-width:100%;max-height:100%;background:#fff;color:#17204d;border-radius:16px;overflow:hidden;outline:0}
.retention-upgrade .retention-modal-head{position:relative;display:flex;align-items:center;justify-content:center;flex:none}
.retention-upgrade .retention-modal-head h2{margin:0;font-size:20px;line-height:28px;font-weight:500;text-align:center}
.retention-upgrade .retention-modal-close{position:absolute;right:16px;top:16px;width:24px;height:24px;display:flex;padding:0;border:0;background:none;cursor:pointer}
.retention-upgrade .retention-modal-close img{width:100%;height:100%}
.retention-upgrade .modal-loan{width:100%;height:536px;border-bottom-left-radius:0;border-bottom-right-radius:0}
.retention-upgrade .modal-loan .retention-modal-head{height:70px;border-bottom:1px solid #ebedf0;padding:24px}
.retention-upgrade .modal-loan .retention-modal-close{top:19px;right:24px;width:32px;height:32px}
.retention-upgrade .retention-loan-body{position:relative;flex:1;min-height:0;margin-top:16px}
.retention-upgrade .retention-loan-scroll{height:100%;min-height:0;overflow:auto;margin:0 24px;overscroll-behavior:contain;border-radius:12px 12px 0 0;scrollbar-width:none}
.retention-upgrade .retention-loan-scroll::-webkit-scrollbar{display:none;width:0;height:0}
.retention-upgrade .retention-loan-track{position:absolute;top:0;right:8px;bottom:0;width:8px;touch-action:none;cursor:pointer}
.retention-upgrade .retention-loan-track:focus-visible{outline:2px solid #dce8ff;outline-offset:2px;border-radius:4px}
.retention-upgrade .retention-loan-thumb{position:absolute;top:0;left:0;width:8px;border-radius:4px;background:#d0d2db;touch-action:none}
.retention-upgrade .retention-loan-scroll table{width:100%;border-collapse:collapse;font-size:16px;line-height:22px;white-space:nowrap;text-align:center}
.retention-upgrade .retention-loan-scroll th{position:sticky;top:0;height:54px;padding:16px 8px;background:#f6f7fb;font-weight:500;z-index:1}
.retention-upgrade .retention-loan-scroll td{height:54px;padding:16px 8px;background:#f6f7fb;border-top:1px solid #ebedf0;font-weight:400}
.retention-upgrade .retention-loan-scroll td:last-child{font-size:15px}
.retention-upgrade .retention-record-table{table-layout:fixed}
.retention-upgrade .retention-modal-table-scroll{max-height:260px;overflow:auto;overscroll-behavior:contain;border-radius:8px;scrollbar-width:thin;scrollbar-color:#d0d2db transparent}
.retention-upgrade .modal-loan .retention-loan-scroll>.retention-modal-table-scroll{max-height:none;overflow:visible}
.retention-upgrade .retention-modal-table-scroll::-webkit-scrollbar{width:6px;height:6px}.retention-upgrade .retention-modal-table-scroll::-webkit-scrollbar-thumb{background:#d0d2db;border-radius:3px}
.retention-upgrade .retention-modal-table-scroll th{position:sticky;top:0;background:#f6f7fb;z-index:2}
.retention-upgrade .modal-payout-sheet .retention-loan-body{margin-top:0;background:#f2f3f5}
.retention-upgrade .modal-payout-sheet .retention-loan-scroll{margin:0;border-radius:0;overflow-x:hidden}
.retention-upgrade .modal-design-sheet{width:100%;height:536px;max-height:calc(100vh - 64px);border-bottom-left-radius:0;border-bottom-right-radius:0}
.retention-upgrade .modal-design-sheet .retention-modal-head{height:70px;padding:24px;border-bottom:1px solid #ebedf0;background:#fff}
.retention-upgrade .modal-design-sheet .retention-modal-close{top:19px;right:24px;width:32px;height:32px}
.retention-upgrade .modal-cash-value{height:726px}.retention-upgrade .modal-advance-interest{height:746px}.retention-upgrade .modal-loan-interest{height:616px}
.retention-upgrade .retention-design-body{margin-top:0}.retention-upgrade .retention-interest-body{background:#f2f3f5}
.retention-upgrade .retention-design-body .retention-loan-scroll{border-radius:0}
.retention-upgrade .retention-design-content{display:flex;flex-direction:column;gap:16px;padding:16px 0 24px}
.retention-upgrade .retention-design-table{table-layout:fixed}
.retention-upgrade .retention-design-body .retention-design-table th{height:54px;padding:16px 8px;background:#f6f7fb}
.retention-upgrade .retention-design-body .retention-design-table td{height:54px;padding:16px 8px;background:#fff;border:0;font-size:16px;line-height:22px}
.retention-upgrade .retention-design-body .retention-design-table tr.shaded td{background:#f6f7fb}
.retention-upgrade .modal-advance-records .retention-design-body{margin-top:16px}
.retention-upgrade .modal-advance-records .retention-loan-scroll{border-radius:12px 12px 0 0;overflow:hidden}
.retention-upgrade .modal-advance-records .retention-design-content{box-sizing:border-box;height:100%;padding-top:0;padding-bottom:16px}
.retention-upgrade .modal-advance-records .retention-design-content>div{display:flex;flex:1;min-height:0}
.retention-upgrade .modal-advance-records .retention-modal-table-scroll{flex:1;min-height:0;max-height:none}
.retention-upgrade .retention-advance-records td{height:76px}
.retention-upgrade .retention-advance-records td:nth-child(2){white-space:normal;overflow-wrap:anywhere}
/* 所有底部业务弹窗统一三边留白，底部贴边。 */
.retention-upgrade .retention-modal-mask.is-loan {
  padding: 64px 64px 0;
  > .retention-modal {
    width: 100%;
    height: 100%;
    max-height: 100%;
  }
  .retention-modal-head {
    box-sizing: border-box;
    height: 70px;
    padding: 0 64px;
  }
  th, td { box-sizing: border-box; }
}
.retention-upgrade .modal-loan:not(.modal-payout-sheet),
.retention-upgrade .modal-advance-records {
  .retention-record-table {
    min-width: 672px;
    th, td {
      box-sizing: border-box;
      padding: 0 6px;
      vertical-align: middle;
    }
  }
}
.retention-upgrade .retention-cash-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:0 24px;font-size:16px;line-height:22px}
.retention-upgrade .retention-cash-meta>div{display:flex;align-items:center;min-width:0;gap:4px;white-space:nowrap}
.retention-upgrade .retention-cash-meta span,.retention-upgrade .retention-sheet-policy span{color:#7e849f}
.retention-upgrade .retention-cash-meta b,.retention-upgrade .retention-sheet-policy b{font-weight:400}
.retention-upgrade .retention-cash-meta .retention-privacy-toggle{width:18px;height:18px;padding:0;margin-left:4px}
.retention-upgrade .retention-cash-note{margin:0;padding:0 24px;color:#7e849f;font-size:14px;line-height:20px}
.retention-upgrade .retention-cash-table th,.retention-upgrade .retention-cash-table td{width:50%}
.retention-upgrade .retention-loan-scroll .retention-cash-table{border-collapse:separate;border-spacing:0;border-radius:8px;overflow:hidden}
.retention-upgrade .retention-cash-table td:last-child{font-size:16px}
.retention-upgrade .retention-sheet-card{display:flex;flex-direction:column;gap:12px;padding:16px 24px;border-radius:8px;background:#fff}
.retention-upgrade .retention-sheet-card h3{margin:0;color:#17204d;font-size:16px;line-height:22px;font-weight:500}
.retention-upgrade .retention-sheet-policy p{display:flex;margin:0;font-size:16px;line-height:22px}
.retention-upgrade .retention-sheet-policy span{flex:none}.retention-upgrade .retention-sheet-policy b{min-width:0;overflow-wrap:anywhere}
.retention-upgrade .retention-sheet-card .retention-fields{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.retention-upgrade .retention-sheet-card .retention-field{font-size:16px;line-height:22px}
.retention-upgrade .retention-sheet-card .retention-field b{font-weight:400}
.retention-upgrade .retention-design-empty{margin:0;padding:40px 24px;color:#7e849f;font-size:16px;line-height:24px;text-align:center;background:#fff;border-radius:8px}
@media(max-width:600px){.retention-upgrade .retention-cash-meta{grid-template-columns:1fr;padding:0}.retention-upgrade .retention-cash-note{padding:0}.retention-upgrade .retention-sheet-card{padding:16px}.retention-upgrade .retention-sheet-card .retention-fields{grid-template-columns:1fr}.retention-upgrade .retention-design-body .retention-advance-records{min-width:672px}.retention-upgrade .retention-design-body .retention-loan-scroll{margin:0 16px}}
.retention-upgrade .modal-notice{width:480px;padding:24px;gap:24px}
.retention-upgrade .modal-notice .retention-modal-head{position:static}
.retention-upgrade .retention-notice-list{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto;margin:0;padding:0;list-style:none;overscroll-behavior:contain}
.retention-upgrade .retention-notice-list li{display:flex;align-items:center;gap:12px}
.retention-upgrade .retention-notice-list li>span{width:26px;flex:none;padding:2px 6px;border-radius:4px;background:rgba(2,92,234,.2);color:#025cea;font-size:16px;line-height:22px;font-weight:500;text-align:center}
.retention-upgrade .retention-notice-list p{margin:0;font-size:18px;line-height:25px;font-weight:400;text-align:left}
.retention-upgrade .retention-notice-confirm{width:100%;height:48px;flex:none;border:0;border-radius:8px;background:#025cea;color:#fff;font-size:18px;line-height:24px;font-weight:500;cursor:pointer}
.retention-upgrade .modal-reason{width:480px;padding:24px;gap:24px}
.retention-upgrade .modal-reason .retention-modal-head{position:static;width:100%}
.retention-upgrade .retention-reason-content{display:flex;flex-direction:column;gap:16px;width:100%;min-height:0;overflow:auto;overscroll-behavior:contain}
.retention-upgrade .retention-reason-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.retention-upgrade .retention-reason-option{position:relative;display:flex;align-items:center;gap:8px;min-width:0;height:24px;margin:0;padding:0;border:0;background:none;color:#17204d;font-size:18px;line-height:24px;font-weight:400;text-align:left;cursor:pointer;touch-action:manipulation}
.retention-upgrade .retention-reason-option::before{content:'';position:absolute;inset:-8px 0}
.retention-upgrade .retention-reason-option.checked{font-weight:500}
.retention-upgrade .retention-reason-option img{width:24px;height:24px;flex:none}
.retention-upgrade .retention-reason-option span{white-space:nowrap}
.retention-upgrade .retention-reason-description{display:block;box-sizing:border-box;flex:none;width:100%;height:80px;margin:0;padding:10px 12px;border:1px solid #ebedf0;border-radius:8px;outline:0;resize:none;background:#f7f8fa;color:#17204d;font:400 18px/24px "PingFang SC","Microsoft YaHei",Arial,sans-serif}
.retention-upgrade .retention-reason-description::placeholder{color:#b5bace}
.retention-upgrade .retention-reason-description:focus{border-color:#b5cfff}
.retention-upgrade .retention-reason-option:focus-visible{outline:2px solid #b5cfff;outline-offset:3px;border-radius:4px}
@media(max-width:480px){.retention-upgrade .modal-reason{padding:20px;gap:20px}.retention-upgrade .retention-reason-options{gap:16px 8px}.retention-upgrade .retention-reason-option{font-size:16px}.retention-upgrade .retention-reason-option img{width:20px;height:20px}.retention-upgrade .retention-reason-option{gap:6px}}
@media(max-width:700px){.retention-upgrade .retention-modal-mask{padding:16px}.retention-upgrade .retention-modal-mask.is-loan{padding-bottom:0}.retention-upgrade .retention-notice-list p{font-size:16px}.retention-upgrade .modal-notice{padding:20px;gap:20px}}
</style>

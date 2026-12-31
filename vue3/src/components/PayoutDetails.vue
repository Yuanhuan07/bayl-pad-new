<!--
  PayoutDetails.vue —— 给付金详情内容（嵌在 BusinessModal 贴底弹窗内）
  职责：按 kind 渲染各类给付明细：已领取/传统/生存金/受益人/万能/投连/红利/未来可领取；
        顶部有汇总金额与“查询日期”区间筛选（QueryDateRange + Vant 日历），万能账户重新查询，其余账户只过滤明细行；
        每条明细可展开，表格由 PayoutRecordTable 渲染；姓名旁小眼睛按每条保单独立切换脱敏（maskedByRecord）。
  props：
    - kind: String，给付详情类型标识（必填）
    - context: Object，业务上下文（memberId/accountId/policyId 等），用于定位对象，默认 null
  emits：
    - content-change：内容/展开态变化，通知父弹窗重算自定义滚动条
    - open-account(identity)：点击受益人姓名，请求打开受益人账户弹窗
  被引入：BusinessModal.vue（isPayoutSheet 时 <PayoutDetails ... />）。
-->
<template>
  <div class="payout-modal-content">
    <p v-if="detail.pending" class="payout-pending">{{ detail.objectLabel }} {{ detail.emptyText }}</p>
    <template v-else>
      <div v-if="detail.date||detail.summary" class="payout-query" :class="{'payout-query-inline':!detail.date}">
        <div v-if="detail.summary" class="payout-query-summary"><span>{{ detail.summary.label }}<FieldTip v-if="detail.summary.tip" :field="'payout.summary.'+kind+'.'+detail.summary.tip" :binding="summaryBinding()" :icon="icons.help" /></span><strong>{{ detail.summary.value }}</strong></div>
        <div v-if="detail.date" class="payout-query-date"><span>查询日期</span><QueryDateRange :value="[rangeStart,rangeEnd]" @change="setRange" /></div>
        <p v-if="dateError" class="payout-date-error" role="alert">结束日期不可以小于开始日期</p>
        <p v-if="detail.date || detail.notice" class="payout-query-notice">{{ detail.notice || '时间筛选仅过滤下方保单及交易明细，不更新账户余额合计、收入合计、支出合计。' }}</p>
      </div>
      <section v-for="(group,groupIndex) in visibleGroups" :key="group.id" class="payout-detail-group" :class="{'payout-has-footer':detail.footer&&groupIndex===visibleGroups.length-1}">
        <header v-if="group.title" class="payout-group-head"><h3>{{ group.title }}</h3><FieldTip v-if="group.description || group.id === 'accumulated'" :field="'payout.dividend.'+group.id" :binding="descriptionBinding(group)" :icon="icons.help" /></header>
        <div v-if="group.meta" class="payout-group-meta"><div v-for="item in group.meta" :key="item.label"><span>{{ item.label }}</span><b>{{ item.value }}</b></div></div>
        <article v-for="record in group.records" :key="record.id" class="payout-detail-record" :class="{'has-separated-scrollbar':kind==='payout-investment'&&expandedIds.includes(record.id)}" :data-record-id="record.id">
          <div class="payout-record-heading"><h4>{{ record.product }}</h4><strong v-if="record.amount">{{ record.amount }}</strong></div>
          <div class="payout-record-meta">
            <div><span>保单号：</span><b>{{ record.number }}</b></div>
            <div v-for="item in record.meta" :key="item.label"><span>{{ item.label }}</span><b>{{ item.value }}</b></div>
            <div v-if="record.insured"><span>保障对象：</span><b>{{ payoutName(record.insured, record) }}</b><button type="button" class="payout-record-eye" :aria-label="isMasked(record)?'显示姓名':'隐藏姓名'" :aria-pressed="String(!isMasked(record))" @click="toggleRecordMask(record)"><img :src="isMasked(record)?icons.hidden:icons.visible" alt=""></button></div>
            <div v-if="record.beneficiaryName"><span>生存金受益人：</span><b>{{ payoutName(record.beneficiaryName, record) }}</b><button type="button" class="payout-record-eye" :aria-label="isMasked(record)?'显示姓名':'隐藏姓名'" :aria-pressed="String(!isMasked(record))" @click="toggleRecordMask(record)"><img :src="isMasked(record)?icons.hidden:icons.visible" alt=""></button></div>
            <button type="button" class="payout-record-expand" :aria-expanded="String(expandedIds.includes(record.id))" :aria-label="(expandedIds.includes(record.id)?'收起':'展开')+record.product+'明细'" @click="toggleRecord(record.id)"><img :src="expandedIds.includes(record.id)?icons.up:icons.down" alt=""></button>
          </div>
          <template v-if="expandedIds.includes(record.id)">
            <div v-if="record.tabs" class="payout-record-tabs" role="tablist" :aria-label="record.product+'信息类型'"><button v-for="tab in record.tabs" :key="tab.id" type="button" role="tab" :aria-selected="String(activeTab(record)===tab.id)" :class="{active:activeTab(record)===tab.id}" @click="setTab(record.id,tab.id)">{{ tab.label }}</button></div>
            <PayoutRecordTable :table="filteredTable(activeTable(record))" :label="record.product" :separate-scrollbar="kind==='payout-investment'" :masked="isMasked(record)" @toggle-mask="toggleRecordMask(record)" @cell-action="openBeneficiary(record, $event)" />
          </template>
        </article>
      </section>
      <p v-if="!visibleGroups.some(group => group.records.length)" class="payout-pending">{{ emptyMessages[kind] || '暂无符合查询日期的记录' }}</p>
      <p v-if="detail.footer" class="payout-modal-footer">{{ detail.footer }}</p>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { asset } from '../asset'
import PayoutRecordTable from './PayoutRecordTable.vue'
import QueryDateRange from './QueryDateRange.vue'
import FieldTip from './FieldTip.vue'
import { getPayoutDetail } from '../data/payoutDetails'
import { displayName } from '../utils/privacy'
const props = defineProps({kind:{type:String,required:true},context:{type:Object,default:null}})
const emit = defineEmits(['content-change','open-account'])
const expandedIds = ref([]), tabs = ref({}), rangeStart = ref(''), rangeEnd = ref(''), rangeTouched = ref(false), maskedByRecord = ref({})
const icons = {up:asset('展开向上.svg'),down:asset('下拉.svg'),hidden:asset('不可见2-黑色.svg'),visible:asset('可见状态-黑色.svg'),help:asset('help-circle.svg')}
const emptyMessages = {
  'payout-universal': '暂无可领取万能账户信息',
  'payout-investment': '暂无可领取投连账户信息',
  'payout-dividend': '无红利账户领取信息',
  'payout-beneficiary': '暂无生存金受益人账户领取明细',
  'payout-survival': '暂无可领取生存金账户信息'
}
const detail = computed(() => getPayoutDetail(props.kind,props.context))
const dateError = computed(() => !!(rangeStart.value&&rangeEnd.value&&rangeStart.value>rangeEnd.value))
function filteredTable (table) {
  if(!rangeTouched.value||dateError.value||!table.dateKey||table.pending)return table
  return {...table,rows:table.rows.filter(row=>{
    const day=String(row[table.dateKey]).replace(/\//g,'-')
    return (!rangeStart.value||day>=rangeStart.value)&&(!rangeEnd.value||day<=rangeEnd.value)
  })}
}
const visibleGroups = computed(() => {
  const groups=detail.value.groups || []
  if(!rangeTouched.value||dateError.value)return groups
  return groups.map(group=>({...group,records:group.records.filter(record=>{
    const tables=record.tabs?record.tabs.map(tab=>tab.table):[record.table]
    return tables.some(table=>table.pending||!table.dateKey||filteredTable(table).rows.length)
  })})).filter(group=>group.records.length)
})
const contentChanged = () => nextTick(()=>emit('content-change'))
function reset () {
  const d=detail.value,records=(d.groups||[]).flatMap(group=>group.records)
  expandedIds.value=records.filter(record=>record.expanded).map(record=>record.id)
  tabs.value=Object.fromEntries(records.filter(record=>record.tabs).map(record=>[record.id,record.tabs[0].id]))
  rangeStart.value=d.date?d.date.start:'';rangeEnd.value=d.date?d.date.end:''
  rangeTouched.value=false;contentChanged()
}
watch([() => props.kind, () => props.context], reset)
reset()
const toggleRecord = id => { expandedIds.value=expandedIds.value.includes(id)?expandedIds.value.filter(value=>value!==id):expandedIds.value.concat(id);contentChanged() }
const activeTab = record => tabs.value[record.id] || (record.tabs&&record.tabs[0].id)
const setTab = (id,tab) => { tabs.value[id]=tab;contentChanged() }
const activeTable = record => record.tabs?record.tabs.find(tab=>tab.id===activeTab(record)).table:record.table
const changeRange = () => { rangeTouched.value=true;contentChanged() }
function setRange ([start, end]) {
  if (props.context?.queryRange) {
    if (start && end && start <= end) {
      props.context.queryRange({ begDate: start.replace(/-/g, '/'), endDate: end.replace(/-/g, '/') })
    }
    return
  }
  rangeStart.value = start || ''
  rangeEnd.value = end || ''
  changeRange()
}
// 每条保单（record）独立脱敏：默认全打码，各自的小眼睛只切换自己那条
const isMasked = record => maskedByRecord.value[record.id] !== false
const toggleRecordMask = record => { maskedByRecord.value = { ...maskedByRecord.value, [record.id]: !isMasked(record) };contentChanged() }
const payoutName = (value, record) => displayName(value, isMasked(record))
const descriptionBinding = group => ({page:'payout-modal',business:'dividend',fieldId:group.id,memberId:props.context&&props.context.memberId,entryId:props.context&&props.context.accountId||'dividend',label:group.title,data:{description:group.description}})
const summaryBinding = () => ({page:'payout-modal',business:props.kind.replace(/^payout-/,''),fieldId:detail.value.summary.tip,memberId:props.context&&props.context.memberId,entryId:props.context&&props.context.accountId||props.kind,label:detail.value.summary.label,value:detail.value.summary.value})
function openBeneficiary (record, row) {
  emit('open-account', {
    scBenefitInsuranceName: record.product,
    scBenefitPolicyNo: record.number,
    scBenefitAccountBalance: row.accountBalance,
    scBenefitName: row.name,
    scBenefitKey: row.scBenefitKey
  })
}
</script>

<style lang="scss">
.retention-upgrade .payout-modal-content{display:flex;flex-direction:column;gap:0;min-width:0;padding:16px 24px 0;background:#fff;color:#17204d;font-size:16px;line-height:22px}
.retention-upgrade .payout-query{display:flex;flex-direction:column;gap:12px;min-width:0;margin:0 -24px;padding:0 24px 16px;border-bottom:12px solid #f2f3f5}
.retention-upgrade .payout-query-summary,.retention-upgrade .payout-query-date{display:flex;align-items:center;gap:8px;min-width:0}
.retention-upgrade .payout-query-summary>span,.retention-upgrade .payout-query-date>span:first-child{flex:none;color:#7e849f}
.retention-upgrade .payout-query-summary>span{display:inline-flex;align-items:center;gap:4px}
.retention-upgrade .payout-query-date .pad-query-date-host{flex:0 1 272px;width:auto}
.retention-upgrade .payout-query-summary strong{color:#17204d;font-size:20px;line-height:24px;font-weight:600}
.retention-upgrade .payout-query-inline{display:block}.retention-upgrade .payout-query-inline .payout-query-summary{flex-direction:row;align-items:baseline;gap:4px}
.retention-upgrade .payout-query-inline .payout-query-summary strong{font-size:18px;line-height:24px;font-weight:500}
.retention-upgrade .payout-query .payout-query-notice{grid-column:1/-1;margin:0;color:#ff752a;font-size:16px;line-height:22px}
.retention-upgrade .payout-date-error{grid-column:1/-1;margin:0;color:#ff5257}
.retention-upgrade .payout-detail-group{min-width:0}.retention-upgrade .payout-detail-group+.payout-detail-group{margin:0 -24px;padding:16px 24px 0;border-top:12px solid #f2f3f5}
.retention-upgrade .payout-query+.payout-detail-group{padding-top:16px}
.retention-upgrade .payout-group-head{display:flex;align-items:center;gap:8px;margin:0 0 12px}
.retention-upgrade .payout-group-head h3{position:relative;margin:0;padding-left:12px;font-size:18px;line-height:24px;font-weight:500}
.retention-upgrade .payout-group-head h3::before{content:'';position:absolute;left:0;top:4px;width:5px;height:16px;background:#025cea;border-radius:2px}
.retention-upgrade .payout-group-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:16px}
.retention-upgrade .payout-group-meta>div{display:flex;align-items:baseline;gap:4px;min-width:0}.retention-upgrade .payout-group-meta span{color:#7e849f}.retention-upgrade .payout-group-meta b{font-weight:500}
.retention-upgrade .payout-detail-record{display:flex;flex-direction:column;gap:12px;min-width:0;padding:16px 0;border-top:1px solid #ebedf0}
.retention-upgrade .payout-detail-group>.payout-detail-record:first-child{padding-top:0;border-top:0}
.retention-upgrade .payout-detail-group.payout-has-footer>.payout-detail-record:last-child{padding-bottom:0}
.retention-upgrade .payout-detail-record.has-separated-scrollbar{padding-bottom:0}
.retention-upgrade .payout-record-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;min-width:0}
.retention-upgrade .payout-record-heading h4{margin:0;font-size:16px;line-height:22px;font-weight:500}.retention-upgrade .payout-record-heading>strong{flex:none;font-size:20px;line-height:24px;font-weight:600}
.retention-upgrade .payout-record-meta{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px;padding-right:28px;min-width:0}
.retention-upgrade .payout-record-meta>div{display:flex;align-items:center;gap:4px;min-width:0}.retention-upgrade .payout-record-meta span{flex:none;color:#7e849f}.retention-upgrade .payout-record-meta b{min-width:0;font-weight:500;overflow-wrap:anywhere}
.retention-upgrade .payout-record-eye{display:flex;flex:none;width:18px;height:18px;padding:0;border:0;background:none;cursor:pointer;position:relative}
.retention-upgrade .payout-record-eye::before{content:'';position:absolute;inset:-9px}
.retention-upgrade .payout-record-eye img{width:18px;height:18px}
.retention-upgrade .payout-record-expand{position:absolute;right:0;bottom:0;display:flex;width:24px;height:24px;padding:3px;border:0;background:none;cursor:pointer}.retention-upgrade .payout-record-expand img{width:18px;height:18px}
.retention-upgrade .payout-record-tabs{display:flex;gap:32px;min-width:0}.retention-upgrade .payout-record-tabs button{position:relative;margin:0;padding:8px 0 12px;border:0;background:none;color:#7e849f;font:400 16px/22px "PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer}
.retention-upgrade .payout-record-tabs button.active{color:#17204d;font-weight:500}.retention-upgrade .payout-record-tabs button.active::after{content:'';position:absolute;bottom:0;left:calc(50% - 20px);width:40px;height:3px;border-radius:2px;background:#025cea}
.retention-upgrade .payout-pending{margin:0;padding:32px 16px;color:#7e849f;text-align:center}.retention-upgrade .payout-modal-footer{margin:12px 0 16px;color:#7e849f;font-size:14px;line-height:20px}
@media(max-width:600px){.retention-upgrade .payout-query,.retention-upgrade .payout-record-meta,.retention-upgrade .payout-group-meta{grid-template-columns:1fr}.retention-upgrade .payout-record-heading{flex-wrap:wrap}.retention-upgrade .payout-record-tabs{gap:16px}.retention-upgrade .payout-query-notice{font-size:14px}}
</style>

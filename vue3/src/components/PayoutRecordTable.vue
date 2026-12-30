<!--
  PayoutRecordTable.vue —— 给付明细表格（通用数据表格）
  职责：按 table.columns 渲染一张表；受益人姓名格是可点击链接（查看受益人账户）+ 小眼睛脱敏切换；
        separateScrollbar=true 时表格偏宽，底部提供自定义横向滚动条(.payout-horizontal-track)替代原生滚动条。
  props：
    - table: Object，表格数据 {columns:[{key,label,width}],rows:[...],dateKey,pending}（必填）
    - label: String，表格无障碍标签（通常为产品名，必填）
    - separateScrollbar: Boolean，是否启用自定义横向滚动条，默认 false
    - masked: Boolean，姓名是否脱敏，默认 true
  emits：
    - cell-action(row)：点击受益人姓名单元格
    - toggle-mask：点击小眼睛请求切换脱敏状态
  被引入：PayoutDetails.vue（每条明细展开后 <PayoutRecordTable ... />）。
-->
<template>
  <div class="payout-table-container" :class="{'payout-table-separated':separateScrollbar}">
  <div ref="scroller" class="payout-table-scroll" role="region" :aria-label="label+'表格'" tabindex="0" @scroll.passive="updateScrollbar">
    <table class="retention-record-table payout-record-table" :style="{minWidth:tableWidth+'px'}">
      <colgroup><col v-for="column in table.columns" :key="column.key" :style="{width:column.width+'px'}"></colgroup>
      <thead><tr><th v-for="column in table.columns" :key="column.key">{{ column.label }}</th></tr></thead>
      <tbody>
        <tr v-for="row in table.rows" :key="row.id">
          <td v-for="column in table.columns" :key="column.key">
            <template v-if="column.key === 'name'">
              <button v-if="row.name && row.scBenefitKey != null && row.scBenefitKey !== ''" type="button" class="payout-cell-link"
                :aria-label="'查看'+displayName(row[column.key], masked)+'的生存金受益人账户'"
                @click="$emit('cell-action',row)">{{ displayName(row[column.key], masked) }}</button>
              <template v-else>{{ displayName(row[column.key], masked) }}</template>
              <button v-if="row[column.key]" type="button" class="payout-masked-icon" :aria-label="masked?'显示姓名':'隐藏姓名'"
                :aria-pressed="String(!masked)" @click="$emit('toggle-mask')"><img :src="masked?hiddenIcon:visibleIcon" alt=""></button>
            </template>
            <template v-else>{{ row[column.key] }}</template>
          </td>
        </tr>
        <tr v-if="!table.rows.length"><td :colspan="table.columns.length" class="payout-table-empty">{{ table.pending?'该保单的交易明细尚未提供':'暂无符合查询日期的记录' }}</td></tr>
      </tbody>
    </table>
  </div>
  <div v-if="separateScrollbar&&scroll.max>0" class="payout-horizontal-slot">
    <div ref="track" class="payout-horizontal-track" role="scrollbar" :aria-label="label+'横向滚动'" aria-orientation="horizontal" :aria-valuemin="0" :aria-valuemax="Math.round(scroll.max)" :aria-valuenow="Math.round(scroll.left)" tabindex="0" @pointerdown.prevent="onTrackDown" @pointermove="onDrag" @pointerup="stopDrag" @pointercancel="stopDrag" @lostpointercapture="stopDrag" @keydown="onScrollKey"><span class="payout-horizontal-thumb" :style="{width:scroll.thumbWidth+'px',transform:'translateX('+scroll.thumbLeft+'px)'}" aria-hidden="true"></span></div>
  </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { asset } from '../asset'
import { displayName } from '../utils/privacy'
const props = defineProps({ table:{type:Object,required:true}, label:{type:String,required:true}, separateScrollbar:{type:Boolean,default:false}, masked:{type:Boolean,default:true} })
defineEmits(['cell-action','toggle-mask'])
const hiddenIcon = asset('不可见2-黑色.svg'), visibleIcon = asset('可见状态-黑色.svg')
const scroller = ref(null), track = ref(null)
const scroll = reactive({width:0,max:0,left:0,thumbWidth:0,thumbLeft:0})
const tableWidth = computed(() => props.table.columns.reduce((sum,column)=>sum+column.width,0))
watch(() => props.table, () => nextTick(updateScrollbar))
let resizeObserver = null, drag = null
function updateScrollbar () {
  if(!props.separateScrollbar||!scroller.value)return
  const el=scroller.value,width=el.clientWidth,max=Math.max(0,el.scrollWidth-width)
  const thumbWidth=max?Math.min(width,Math.max(32,width*width/el.scrollWidth)):width
  Object.assign(scroll,{width,max,left:el.scrollLeft,thumbWidth,thumbLeft:max?el.scrollLeft/max*(width-thumbWidth):0})
}
function scrollTo (left) {scroller.value.scrollLeft=Math.max(0,Math.min(scroll.max,left));updateScrollbar()}
function onTrackDown (event) {
  if(event.pointerType==='mouse'&&event.button!==0)return
  if(event.target.classList.contains('payout-horizontal-thumb')){
    drag={id:event.pointerId,x:event.clientX,left:scroll.left}
    if(event.currentTarget.setPointerCapture)event.currentTarget.setPointerCapture(event.pointerId)
  }else{
    const range=scroll.width-scroll.thumbWidth
    if(range>0)scrollTo((event.clientX-event.currentTarget.getBoundingClientRect().left-scroll.thumbWidth/2)/range*scroll.max)
  }
}
function onDrag (event) {
  if(!drag||event.pointerId!==drag.id)return
  const range=scroll.width-scroll.thumbWidth
  if(range>0)scrollTo(drag.left+(event.clientX-drag.x)/range*scroll.max)
}
function stopDrag () {drag=null}
function onScrollKey (event) {
  const movement={ArrowLeft:-40,ArrowRight:40,PageUp:-scroll.width,PageDown:scroll.width}
  if(event.key==='Home'){event.preventDefault();scrollTo(0)}
  else if(event.key==='End'){event.preventDefault();scrollTo(scroll.max)}
  else if(movement[event.key]!=null){event.preventDefault();scrollTo(scroll.left+movement[event.key])}
}
onMounted(() => {
  if(!props.separateScrollbar)return
  updateScrollbar()
  window.addEventListener('resize',updateScrollbar)
  if(window.ResizeObserver){resizeObserver=new window.ResizeObserver(updateScrollbar);resizeObserver.observe(scroller.value)}
})
onBeforeUnmount(() => {window.removeEventListener('resize',updateScrollbar);if(resizeObserver)resizeObserver.disconnect();drag=null})
</script>

<style lang="scss">
.retention-upgrade .payout-table-container{min-width:0;max-width:100%}
.retention-upgrade .payout-table-separated .payout-table-scroll{scrollbar-width:thin;scrollbar-color:#d0d2db transparent}
.retention-upgrade .payout-table-separated .payout-table-scroll::-webkit-scrollbar{width:6px;height:0}
.retention-upgrade .payout-horizontal-slot{display:flex;align-items:center;height:16px}
.retention-upgrade .payout-horizontal-track{position:relative;width:100%;height:6px;background:transparent;touch-action:none;cursor:pointer}
.retention-upgrade .payout-horizontal-thumb{position:absolute;left:0;top:0;height:6px;border-radius:3px;background:#d0d2db}
.retention-upgrade .payout-horizontal-track:focus-visible{outline:2px solid #dce8ff;outline-offset:2px;border-radius:3px}
.retention-upgrade .payout-table-scroll{min-width:0;max-width:100%;max-height:260px;overflow-x:auto;overflow-y:auto;border-radius:8px;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#d0d2db transparent}
.retention-upgrade .payout-table-scroll::-webkit-scrollbar{width:6px;height:6px}.retention-upgrade .payout-table-scroll::-webkit-scrollbar-thumb{background:#d0d2db;border-radius:3px}
.retention-upgrade .payout-table-container .payout-table-scroll th{position:sticky;top:0;background:#f6f7fb;z-index:2}
.retention-upgrade .retention-loan-scroll .payout-record-table{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed}
.retention-upgrade .retention-loan-scroll .payout-record-table th{position:static;white-space:pre-line;font-size:16px;line-height:22px;padding:16px 12px}
.retention-upgrade .retention-loan-scroll .payout-record-table td{height:48px;white-space:nowrap;font-size:16px;line-height:22px;padding:12px}
.retention-upgrade .retention-loan-scroll .payout-record-table .payout-table-empty{padding:24px 12px;white-space:normal;color:#7e849f;text-align:center}
.retention-upgrade .payout-cell-link{padding:0;border:0;background:none;color:#025cea;font:inherit;cursor:pointer}
.retention-upgrade .payout-masked-icon{display:inline-flex;vertical-align:middle;width:18px;height:18px;margin-left:8px;padding:0;border:0;background:none;cursor:pointer;position:relative}
.retention-upgrade .payout-masked-icon::before{content:'';position:absolute;inset:-9px}
.retention-upgrade .payout-masked-icon img{width:18px;height:18px}
.retention-upgrade .payout-table-scroll:focus-visible{outline:2px solid #dce8ff;outline-offset:-2px}
</style>

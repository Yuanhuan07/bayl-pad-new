<script setup>
import { computed, ref, watch } from 'vue'
import {
  loanRecords, advanceRecords, cashValueRows, noticeItems, surrenderReasons,
  modalTitles, payoutDetail, loanInterestSections, advanceInterestSections
} from '../data/business.js'

const props = defineProps({
  kind: { type: String, required: true },
  context: { type: Object, default: null }
})
const emit = defineEmits(['close', 'confirm', 'feedback'])

const show = ref(true)
watch(show, value => { if (!value) emit('close') })

const isPayout = computed(() => !!payoutDetail(props.kind))
const detail = computed(() => (isPayout.value ? payoutDetail(props.kind) : null))
const title = computed(() => detail.value?.title || modalTitles[props.kind] || '业务详情')
const sections = computed(() => {
  if (props.kind === 'loan-interest') return loanInterestSections()
  if (props.kind === 'advance-interest') return advanceInterestSections()
  return []
})
const selectedReasons = ref([])
const otherReason = ref('')
const rangeStart = ref(detail.value?.date?.start || '')
const rangeEnd = ref(detail.value?.date?.end || '')

const close = () => { show.value = false }
const confirmReasons = () => {
  if (!selectedReasons.value.length) { emit('feedback', '请至少选择一项退保原因'); return }
  if (selectedReasons.value.includes('其他') && !otherReason.value.trim()) { emit('feedback', '请填写其他原因说明'); return }
  emit('confirm', { reasonIds: selectedReasons.value.slice(), reasons: selectedReasons.value.slice(), otherDescription: otherReason.value.trim() })
}
const tableRows = table => {
  if (!table || table.pending) return []
  const rows = table.rows || []
  const dayKey = table.dateKey || 'c1'
  return rows.filter(row => {
    const day = String(row[dayKey] || '').replace(/\//g, '-')
    return (!rangeStart.value || !day || day >= rangeStart.value) && (!rangeEnd.value || !day || day <= rangeEnd.value)
  })
}
const recordTables = record => {
  if (record.tabs?.length) {
    const tab = record.tabs.find(item => item.id === activeTabs.value[record.id]) || record.tabs[0]
    return tab.table
  }
  return record.table
}
const activeTabs = ref({})
</script>

<template>
  <van-popup v-model:show="show" position="bottom" round :style="{ height: '72%' }" class="popup-body">
    <van-nav-bar :title="title" safe-area-inset-top>
      <template #right><van-icon name="cross" size="18" @click="close" /></template>
    </van-nav-bar>
    <div class="popup-scroll">
      <template v-if="kind === 'loan'">
        <van-cell-group inset class="section-space" title="贷款记录">
          <van-cell v-for="(record, index) in loanRecords" :key="index" :title="`${record.date}　${record.type}`" :value="record.amount">
            <template #label>{{ record.channel }} · {{ record.policy }} · 利率 {{ record.rate }}</template>
          </van-cell>
        </van-cell-group>
      </template>

      <template v-else-if="kind === 'advance-records'">
        <van-cell-group inset class="section-space" title="垫交记录">
          <van-cell v-for="(record, index) in advanceRecords" :key="index" :title="record.date" :value="record.amount">
            <template #label>{{ record.policy }} · 利率 {{ record.rate }}</template>
          </van-cell>
        </van-cell-group>
      </template>

      <template v-else-if="kind === 'cash-value'">
        <van-cell-group inset class="section-space" title="现金价值演示表">
          <van-cell title="保单号" :value="context?.number || '--'" />
          <van-cell title="投保人" :value="context?.holder || '--'" />
          <van-cell v-for="row in cashValueRows" :key="row[0]" :title="row[0]" :value="row[1]" />
        </van-cell-group>
        <p class="muted" style="padding:0 16px;font-size:12px">*在保单有效的情况下进行现金价值测算，若当年度派发过生存金会导致现金价值明显下降。</p>
      </template>

      <template v-else-if="sections.length">
        <van-cell-group v-for="section in sections" :key="section.title" inset class="section-space" :title="section.title">
          <van-cell v-for="item in section.fields" :key="item.label" :title="item.label" :value="item.value" />
        </van-cell-group>
      </template>

      <template v-else-if="kind === 'notice'">
        <van-cell-group inset class="section-space" title="温馨提示">
          <van-cell v-for="(item, index) in noticeItems" :key="item">
            <template #title><b style="color:var(--biz-primary);margin-right:8px">{{ index + 1 }}</b>{{ item }}</template>
          </van-cell>
        </van-cell-group>
        <div class="popup-footer"><van-button type="primary" block @click="close">我知道了</van-button></div>
      </template>

      <template v-else-if="kind === 'reason'">
        <van-checkbox-group v-model="selectedReasons">
          <van-cell-group inset class="section-space" title="请选择退保原因">
            <van-cell v-for="item in surrenderReasons" :key="item" clickable :title="item" @click="selectedReasons = selectedReasons.includes(item) ? selectedReasons.filter(value => value !== item) : [...selectedReasons, item]">
              <template #right-icon><van-checkbox :name="item" @click.stop /></template>
            </van-cell>
          </van-cell-group>
        </van-checkbox-group>
        <van-cell-group v-if="selectedReasons.includes('其他')" inset class="section-space">
          <van-field v-model="otherReason" rows="2" autosize type="textarea" placeholder="其他原因说明" />
        </van-cell-group>
        <div class="popup-footer"><van-button type="primary" block @click="confirmReasons">确定</van-button></div>
      </template>

      <template v-else-if="detail">
        <van-cell-group inset class="section-space">
          <van-cell v-if="detail.summary" :title="detail.summary.label" :value="detail.summary.value" />
          <van-field v-if="detail.date" v-model="rangeStart" label="开始日期" type="date" />
          <van-field v-if="detail.date" v-model="rangeEnd" label="结束日期" type="date" />
          <van-cell v-if="detail.notice" :title="detail.notice" class="muted" />
        </van-cell-group>
        <van-cell-group v-for="group in detail.groups || []" :key="group.id" inset class="section-space" :title="group.title || ''">
          <div v-for="record in group.records" :key="record.id" style="padding:8px 0">
            <van-cell :title="record.product" :value="record.amount">
              <template #label>{{ record.number }} · {{ record.insured || '' }}</template>
            </van-cell>
            <van-tabs v-if="record.tabs?.length" v-model:active="activeTabs[record.id]" :line-width="20">
              <van-tab v-for="tab in record.tabs" :key="tab.id" :title="tab.label" :name="tab.id" />
            </van-tabs>
            <van-cell v-for="(row, index) in tableRows(recordTables(record))" :key="index" :title="Object.values(row).slice(0, 3).join(' · ')" class="muted" />
          </div>
        </van-cell-group>
        <p v-if="!detail.groups?.length" style="padding:32px 0;text-align:center" class="muted">暂无该业务对象的明细数据</p>
      </template>

      <van-empty v-else description="暂无明细数据" />
    </div>
  </van-popup>
</template>

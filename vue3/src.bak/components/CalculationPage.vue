<script setup>
import { computed } from 'vue'
import { calculationFields, calculationSummary } from '../data/business.js'

const props = defineProps({
  type: { type: String, default: 'surrender' },
  policies: { type: Array, required: true },
  title: { type: String, required: true },
  scenario: { type: Object, default: null }
})
const emit = defineEmits(['notice', 'feedback'])

const units = computed(() => props.policies.flatMap(policy => [policy, ...(policy.addons || [])]))
const numbers = value => Number(String(value || '').replace(/[,，\s]/g, '')) || 0

const summary = computed(() => {
  const result = calculationSummary(props.type)
  const override = props.scenario?.override
  if (!override) return result
  let items = result.items.map(item => {
    if (item.label === '当前可领取' && override.receivable) return { ...item, value: override.receivable }
    return item
  })
  if (override.specialDividend && !items.some(item => item.label === '特殊红利')) {
    const index = items.findIndex(item => item.label === '保单欠款')
    items.splice(index < 0 ? items.length : index, 0, { label: '特殊红利', value: override.specialDividend, operator: '+' })
  }
  items = items.map(item => {
    if (item.label === '特殊红利' && override.specialDividend) return { ...item, value: override.specialDividend }
    return item
  })
  const total = items.slice(1).reduce((sum, item) => sum + (item.operator === '-' ? -numbers(item.value) : numbers(item.value)), 0)
  return { ...result, items: [{ ...items[0], value: total.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }, ...items.slice(1)] }
})
</script>

<template>
  <section class="result-scroll" style="flex:1;min-height:0;overflow-y:auto;padding:12px">
    <van-cell-group inset class="section-space">
      <template #title>
        <span>{{ title }}</span>
        <span class="muted" style="margin-left:8px">（单位：元）</span>
      </template>
      <div style="padding:8px 12px">
        <van-notice-bar text="* 测算内容仅供参考，具体以实际申请页面显示为准" background="#eef4ff" color="#576999" />
      </div>
      <div v-for="unit in units" :key="unit.number" style="padding:8px 16px 12px;border-bottom:1px solid var(--biz-line)">
        <van-cell :border="false" :title="unit.product">
          <template #label>
            <van-tag plain size="small" type="primary">{{ unit.number }}</van-tag>
            <van-tag v-if="unit.status" plain size="small" style="margin-left:6px">{{ unit.status }}</van-tag>
          </template>
          <template #value>
            <van-button v-if="type === 'surrender' && !unit.addon" size="mini" plain type="primary" @click="emit('notice', unit.number); emit('feedback', '温馨提示')">温馨提示</van-button>
          </template>
        </van-cell>
        <div class="policy-field-grid">
          <div v-for="item in calculationFields(type, unit.raw)" :key="item.label"><span>{{ item.label }}</span><span>{{ item.value }}</span></div>
        </div>
      </div>
    </van-cell-group>

    <van-cell-group inset class="section-space" title="测算汇总">
      <div class="formula">
        <b class="formula-total">{{ summary.items[0].value }}</b>
        <template v-for="(item, index) in summary.items.slice(1)" :key="item.label + index">
          <span class="operator">{{ item.operator }}</span>
          <span class="formula-term"><span>{{ item.label }}</span><b>{{ item.value }}</b></span>
        </template>
      </div>
    </van-cell-group>
  </section>
</template>

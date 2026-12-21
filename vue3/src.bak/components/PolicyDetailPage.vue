<script setup>
import { computed, reactive, ref } from 'vue'

const props = defineProps({
  policies: { type: Array, required: true },
  selectedIds: { type: Array, required: true }
})
const emit = defineEmits(['update:selected-ids', 'open-modal', 'feedback'])

const filters = reactive({ number: '', insured: '', status: '' })
const expandedIds = ref(props.policies.map(item => item.id))
const addonExpandedIds = ref([])
const privacyMasked = ref(true)
const selectedProxy = computed({
  get: () => props.selectedIds,
  set: value => emit('update:selected-ids', value)
})

const insuredOptions = computed(() => [
  { text: '全部被保险人', value: '' },
  ...[...new Set(props.policies.map(item => item.insured))].map(value => ({ text: value, value }))
])
const statusOptions = computed(() => [
  { text: '全部状态', value: '' },
  ...[...new Set(props.policies.map(item => item.status))].map(value => ({ text: value, value }))
])
const filtered = computed(() => {
  const query = filters.number.trim().toLowerCase()
  return props.policies.filter(policy =>
    (!query || [policy.product, policy.number, ...(policy.addons || []).map(item => item.product)].some(value => String(value || '').toLowerCase().includes(query))) &&
    (!filters.insured || policy.insured === filters.insured) &&
    (!filters.status || policy.status === filters.status)
  )
})

const visible = (value, type = 'name') => {
  if (!privacyMasked.value) return value
  return type === 'number' ? String(value).replace(/\d(?=\d{4})/g, '*') : String(value || '').replace(/./g, '*')
}
const toggleExpanded = id => {
  expandedIds.value = expandedIds.value.includes(id) ? expandedIds.value.filter(item => item !== id) : [...expandedIds.value, id]
}
const toggleAddon = id => {
  addonExpandedIds.value = addonExpandedIds.value.includes(id) ? addonExpandedIds.value.filter(item => item !== id) : [...addonExpandedIds.value, id]
}
const fieldAction = (unit, field, part) => {
  emit('open-modal', field.action, {
    unitId: unit.number + ':' + part, policyId: unit.number, part,
    number: unit.number, product: unit.product,
    insured: unit.insured, holder: unit.holder, privacyMasked: privacyMasked.value
  })
}
const applyDemoSearch = () => { filters.number = props.policies[0]?.number || '' }
defineExpose({ applyDemoSearch, expandedIds })
</script>

<template>
  <section class="detail-scroll" style="flex:1;min-height:0;overflow-y:auto">
    <van-cell-group inset class="detail-head-group">
      <div class="detail-head">
        <div class="policy-heading">
          保单明细 <b>{{ filtered.length }} 张</b><span>（单位：元）</span>
        </div>
        <div class="policy-filters">
          <van-search v-model="filters.number" class="policy-search" shape="round" placeholder="搜索险种名称" />
          <van-dropdown-menu class="policy-dropdown">
            <van-dropdown-item v-model="filters.insured" :options="insuredOptions" title="被保险人" />
            <van-dropdown-item v-model="filters.status" :options="statusOptions" title="保单状态" />
          </van-dropdown-menu>
          <van-button class="privacy-btn" :icon="privacyMasked ? 'eye-o' : 'closed-eye'" @click="privacyMasked = !privacyMasked" />
        </div>
      </div>
    </van-cell-group>

    <van-empty v-if="!filtered.length" description="暂无符合筛选条件的保单" />

    <van-checkbox-group v-model="selectedProxy">
      <van-cell-group v-for="policy in filtered" :key="policy.id" inset class="policy-card section-space">
        <van-cell :border="false">
          <template #icon>
            <span class="policy-check" style="margin-right:8px"><van-checkbox :name="policy.id" /></span>
          </template>
          <template #title>
            <div style="font-weight:600;line-height:1.4">{{ policy.product }}</div>
            <div style="margin-top:4px">
              <van-tag plain size="small" type="primary">{{ visible(policy.number, 'number') }}</van-tag>
              <van-tag plain size="small" :type="policy.status.startsWith('有效') ? 'success' : 'warning'" style="margin-left:6px">{{ policy.status }}</van-tag>
              <van-tag plain size="small" style="margin-left:6px">已保障 {{ policy.duration.text }}</van-tag>
            </div>
          </template>
          <template #value>
            <van-button size="mini" plain type="primary" @click="emit('feedback', policy.product + '保险责任')">保险责任</van-button>
          </template>
        </van-cell>

        <van-cell :border="false" :title="policy.baseFields[0].label" :value="visible(policy.baseFields[0].value)" />
        <div class="policy-field-grid" style="padding:0 16px 8px">
          <div v-for="item in policy.baseFields.slice(1)" :key="item.key"><span>{{ item.label }}</span><span>{{ item.value }}</span></div>
        </div>
        <van-collapse :model-value="expandedIds.includes(policy.id) ? [policy.id] : []" @update:model-value="toggleExpanded(policy.id)">
          <van-collapse-item :name="policy.id" title="更多明细">
            <div class="policy-field-grid">
              <div v-for="item in policy.detailFields" :key="item.key">
                <span>{{ item.label }}</span>
                <span v-if="item.action"><van-button size="mini" plain type="primary" @click="fieldAction(policy, item, 'main')">{{ item.value }}</van-button></span>
                <span v-else>{{ item.value }}</span>
              </div>
            </div>
          </van-collapse-item>
        </van-collapse>

        <div v-for="addon in policy.addons || []" :key="addon.number" class="policy-addon">
          <van-cell :border="false">
            <template #title>
              <van-tag plain type="warning" size="small">附加</van-tag>
              <span style="margin-left:6px;font-weight:500">{{ addon.product }}</span>
              <div class="muted" style="margin-top:4px;font-size:12px">{{ visible(addon.number, 'number') }} · {{ addon.status }}</div>
            </template>
          </van-cell>
          <div class="policy-field-grid" style="padding:0 16px 4px">
            <div v-for="item in addon.baseFields.slice(0, 4)" :key="item.key"><span>{{ item.label }}</span><span>{{ item.value }}</span></div>
          </div>
          <van-collapse :model-value="addonExpandedIds.includes(addon.number) ? [addon.number] : []" @update:model-value="toggleAddon(addon.number)">
            <van-collapse-item :name="addon.number" title="更多明细">
              <div class="policy-field-grid">
                <div v-for="item in addon.detailFields" :key="item.key">
                  <span>{{ item.label }}</span>
                  <span v-if="item.action"><van-button size="mini" plain type="primary" @click="fieldAction(addon, item, 'addon')">{{ item.value }}</van-button></span>
                  <span v-else>{{ item.value }}</span>
                </div>
              </div>
            </van-collapse-item>
          </van-collapse>
        </div>
      </van-cell-group>
    </van-checkbox-group>
  </section>
</template>

<!--
  PolicyDetail.vue —— 保单明细页
  职责：展示保单列表（主险 + 附加险），支持按险种名称/被保险人/保单状态筛选与搜索、勾选保单、展开收起明细；
        内部用 PolicyHeader 渲染保单头部、PolicyFields 渲染字段、FilterDropdown 做筛选下拉、PrivacyToggle 做脱敏切换。
  props：
    - policies: Array，保单数据列表（必填）
    - selectedIds: Array，当前勾选的保单号数组（必填）
    - active: Boolean，该页面是否处于激活态，切走时关闭筛选浮层，默认 true
  emits：
    - selection-change(ids)：勾选保单变化
    - open-field({policyId,unitId,part,kind,privacyMasked})：点击可交互字段，请求打开对应业务弹窗
    - responsibility(policy)：点击“保险责任”，透传当前保单给接入方
    - feedback(message)：轻量提示
  被引入：App.vue（保单明细 tab 下 <PolicyDetail ... />）。
-->
<template>
  <main ref="rootRef" class="policy-detail-page" :class="{'with-actions':selectedIds.length>0}">
    <section class="policy-panel">
      <header class="policy-panel-head">
        <div class="policy-heading"><i aria-hidden="true"></i><h1>保单明细</h1><strong>{{ filteredPolicies.length }} 张</strong><span>（单位：元）</span><PrivacyToggle :masked="privacyMasked" @toggle="togglePrivacy" /></div>
        <div class="policy-filters">
          <div class="policy-search" :class="{'has-query':!!filters.number}" @click="focusSearch"><img :src="icons.search" alt=""><input ref="policySearch" v-model="filters.number" type="search" placeholder="搜索险种名称" aria-label="搜索险种名称"><button v-if="filters.number" type="button" class="policy-search-clear" aria-label="清空搜索" @click.stop="clearSearch"><img :src="icons.clear" alt=""></button></div>
          <FilterDropdown v-model="filters.insured" class="policy-select" field-id="insured" placeholder="被保险人" :options="insuredOptions" :label-formatter="insuredLabel" :icon="icons.filter" :open="openFilter==='insured'" @toggle="toggleFilter('insured')" @close="openFilter=''" />
          <FilterDropdown v-model="filters.status" class="policy-select" field-id="status" placeholder="保单状态" :options="statusOptions" :icon="icons.filter" :open="openFilter==='status'" @toggle="toggleFilter('status')" @close="openFilter=''" />
        </div>
      </header>
      <div class="policy-panel-body">
        <div class="policy-list" aria-live="polite">
          <article v-for="policy in filteredPolicies" :key="policy.number" class="policy-item">
            <button type="button" class="policy-check" :aria-label="(isSelected(policy.number)?'取消选择保单 ':'选择保单 ')+visibleNumber(policy.number)" :aria-pressed="String(isSelected(policy.number))" @click="toggleSelected(policy)"><img :src="isSelected(policy.number)?icons.selected:icons.unselected" alt=""></button>
            <div class="policy-content">
              <PolicyHeader :policy="policy" :privacy-masked="numberPrivacyMasked" :keyword="filters.number" :expanded="isExpanded(policy.number)" @toggle="toggleExpanded(policy)" @responsibility="$emit('responsibility',$event)" @feedback="$emit('feedback',$event)" />
              <PolicyFields :fields="policy.baseFields" :privacy-masked="privacyMasked" @field-action="openField(policy,'main',$event)" />
              <PolicyFields v-if="isExpanded(policy.number)&&visibleDetailFields(policy.detailFields).length" :fields="visibleDetailFields(policy.detailFields)" :privacy-masked="privacyMasked" @field-action="openField(policy,'main',$event)" />
              <section v-for="addon in (policy.addons||(policy.addon?[policy.addon]:[]))" :key="addon.number" class="addon-card">
                <PolicyHeader :policy="addon" addon :privacy-masked="numberPrivacyMasked" :keyword="filters.number" :expanded="isAddonExpanded(addon.number)" @toggle="toggleAddon(addon.number)" @responsibility="$emit('responsibility',$event)" @feedback="$emit('feedback',$event)" />
                <PolicyFields :fields="addon.baseFields" :privacy-masked="privacyMasked" @field-action="openField(policy,'addon',$event,addon)" />
                <PolicyFields v-if="isAddonExpanded(addon.number)&&visibleDetailFields(addon.detailFields).length" :fields="visibleDetailFields(addon.detailFields)" :privacy-masked="privacyMasked" @field-action="openField(policy,'addon',$event,addon)" />
              </section>
            </div>
          </article>
          <div v-if="!filteredPolicies.length" class="policy-empty"><img :src="icons.empty" alt=""><p>暂无符合筛选条件的保单</p></div>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { asset } from '../asset'
import PolicyHeader from './PolicyHeader.vue'
import PolicyFields from './PolicyFields.vue'
import FilterDropdown from './FilterDropdown.vue'
import PrivacyToggle from './PrivacyToggle.vue'
import { displayName, displayPolicyNumber } from '../utils/privacy'
import { initialPolicyExpansion } from '../data/retention'
const props = defineProps({ policies: { type: Array, required: true }, selectedIds: { type: Array, required: true }, active: { type: Boolean, default: true } })
const emit = defineEmits(['open-field','selection-change','responsibility','feedback'])
const rootRef = ref(null), policySearch = ref(null)
const filters = ref({ number: '', insured: '', status: '' })
const expandedIds = ref(initialPolicyExpansion.slice()), addonExpandedIds = ref(initialPolicyExpansion.slice())
const openFilter = ref(''), privacyMasked = ref(true), numberPrivacyMasked = ref(false)
const icons = { search: asset('搜索.svg'), clear: asset('搜索关闭-最新.svg'), empty: asset('搜索无结果.svg'), filter: asset('紧凑筛选.svg'), selected: asset('保单已选.svg'), unselected: asset('保单未选.svg') }
watch(() => props.active, value => { if (!value) openFilter.value = '' })
const insuredOptions = computed(() => [...new Set(props.policies.map(item => item.insured))])
const statusOptions = computed(() => [...new Set(props.policies.map(item => item.status))])
const filteredPolicies = computed(() => {
  const query = filters.value.number.trim().toLocaleLowerCase()
  return props.policies.filter(policy => (!query || [policy.product, policy.addon && policy.addon.product, policy.number].some(value => value && value.toLocaleLowerCase().includes(query))) &&
    (!filters.value.insured || policy.insured === filters.value.insured) &&
    (!filters.value.status || policy.status === filters.value.status))
})
// 数值是否为「有值」：0、空、--、非正常数值均视为无值。
function hasMeaningfulAmount (value) {
  if (value == null || value === '') return false
  const str = String(value).trim().replace(/,/g, '')
  if (!str || str === '--' || str === '-') return false
  const num = Number(str)
  return Number.isFinite(num) && num !== 0
}
// 文档 4.4.2：保单明细「已领取给付金（已领给付金）」「理赔实付」「垫交本息」「贷款本息」无值不显示此字段。
const HIDE_WHEN_EMPTY = ['已领给付金', '已领取给付金', '理赔实付', '垫交本息', '贷款本息']
const visibleDetailFields = fields => (fields || []).filter(item => !HIDE_WHEN_EMPTY.includes(item.label) || hasMeaningfulAmount(item.value))
const openField = (policy, part, kind, unit) => emit('open-field',{policyId:policy.number,unitId:(unit&&unit.number)||policy.number,part,kind,privacyMasked:privacyMasked.value})
const insuredLabel = value => displayName(value, privacyMasked.value)
const visibleNumber = value => displayPolicyNumber(value, numberPrivacyMasked.value)
const togglePrivacy = () => { privacyMasked.value = !privacyMasked.value }
function resetForPreview (state) {
  filters.value = { number: '', insured: '', status: '' }; openFilter.value = ''
  expandedIds.value = state.expandedIds.slice(); addonExpandedIds.value = state.addonExpandedIds.slice()
  privacyMasked.value = state.privacyMasked; numberPrivacyMasked.value = false
  if (policySearch.value) policySearch.value.blur()
  if (rootRef.value) { rootRef.value.scrollTop = 0; rootRef.value.scrollLeft = 0 }
}
const toggleFilter = field => { openFilter.value = openFilter.value === field ? '' : field }
const focusSearch = () => policySearch.value && policySearch.value.focus({ preventScroll: true })
const clearSearch = () => { filters.value.number = ''; focusSearch() }
const isSelected = number => props.selectedIds.includes(number)
const isExpanded = number => expandedIds.value.includes(number)
const isAddonExpanded = number => addonExpandedIds.value.includes(number)
const toggleSelected = policy => {
  const next = new Set(props.selectedIds)
  const checked = !next.has(policy.number)
  const sync = number => {
    if (checked) next.add(number)
    else next.delete(number)
  }
  sync(policy.number)
  // 仅主险带动爱满加，从完整列表中查找，包含被筛选隐藏的保单。
  const riderNo = String(policy.raw?.other?.amjRiderPolicyNo ?? '').trim()
  if (riderNo) {
    const rider = props.policies.find(item => String(item.number).trim() === riderNo)
    if (rider) sync(rider.number)
  }
  emit('selection-change', [...next])
}
const toggleExpanded = policy => { expandedIds.value = isExpanded(policy.number) ? expandedIds.value.filter(id => id !== policy.number) : [...expandedIds.value, policy.number] }
const toggleAddon = number => { addonExpandedIds.value = isAddonExpanded(number) ? addonExpandedIds.value.filter(id => id !== number) : [...addonExpandedIds.value, number] }
const applyDemoSearch = () => { filters.value.number = '714291' }
defineExpose({ resetForPreview, applyDemoSearch })
</script>

<style lang="scss">
.retention-upgrade .policy-detail-page{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding:24px 24px 24px}
.retention-upgrade .policy-detail-page.with-actions{margin-bottom:14px;padding-bottom:0}
.retention-upgrade .policy-detail-page::-webkit-scrollbar{width:0}
.retention-upgrade .policy-panel{width:100%;max-width:1150px;margin:auto;background:#fff;border-radius:16px;overflow:hidden}
.retention-upgrade .policy-panel-head{box-sizing:border-box;min-height:52px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid #ebedf0}
.retention-upgrade .policy-heading{display:flex;align-items:center;gap:12px;white-space:nowrap}
.retention-upgrade .policy-heading i{width:5px;height:16px;border-radius:4px;background:linear-gradient(180deg,#025cea,#07a6fc)}
.retention-upgrade .policy-heading h1{margin:0 -6px 0 0;font-size:18px;line-height:24px;font-weight:600}
.retention-upgrade .policy-heading strong{color:#0256ff;font-size:16px;line-height:22px;font-weight:500}
.retention-upgrade .policy-heading>span{color:#7e849f;font-size:16px;line-height:22px;font-weight:400}
.retention-upgrade .policy-filters{display:flex;align-items:center;gap:16px;min-width:0;max-width:100%;flex:0 1 auto}
.retention-upgrade .policy-search{box-sizing:border-box;display:flex;align-items:center;gap:8px;width:142px;min-width:142px;max-width:240px;flex:0 1 142px;height:38px;padding:0 10px;border:1px solid transparent;border-radius:6px;cursor:text}
.retention-upgrade .policy-search:focus-within,.retention-upgrade .policy-search.has-query{width:240px;flex-basis:240px;border-color:#0256ff}
.retention-upgrade .policy-search img{width:16px;height:16px;flex:none}
.retention-upgrade .policy-search input{flex:1;width:0;min-width:0;border:0;padding:0;outline:0;background:transparent;color:#17204d;font:400 16px/22px "PingFang SC","Microsoft YaHei",sans-serif}
.retention-upgrade .policy-search input::placeholder{color:#7e849f}
.retention-upgrade .policy-search input::-webkit-search-cancel-button,.retention-upgrade .policy-search input::-webkit-search-decoration{display:none;-webkit-appearance:none}
.retention-upgrade .policy-search-clear{position:relative;display:flex;align-items:center;justify-content:center;width:16px;height:16px;flex:0 0 16px;padding:0;border:0;background:none;cursor:pointer}
.retention-upgrade .policy-search-clear::before{content:'';position:absolute;inset:-8px}
.retention-upgrade .policy-search-clear img{width:16px;height:16px}
.retention-upgrade .policy-select{position:relative;display:inline-flex;align-items:center;width:max-content;flex:none;min-width:0}
.retention-upgrade .policy-panel-body{padding:16px 16px 0}
.retention-upgrade .policy-item{display:flex;align-items:center;gap:16px;padding:0 0 16px;border-bottom:1px solid #ebedf0}
.retention-upgrade .policy-item+.policy-item{padding-top:16px}
.retention-upgrade .policy-item:last-child{border-bottom:0}
.retention-upgrade .policy-check{width:32px;height:32px;flex:none;margin:0;padding:0;border:0;background:none;cursor:pointer}
.retention-upgrade .policy-check img{display:block;width:32px;height:32px}
.retention-upgrade .policy-content{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px}
.retention-upgrade .addon-card{padding:12px;display:flex;flex-direction:column;gap:12px;background:linear-gradient(180deg,#f0f5ff,#f6fbff 97%);border-radius:12px}
.retention-upgrade .policy-empty{display:flex;flex-direction:column;align-items:center;gap:16px;padding:16px 0 40px;text-align:center;color:#17204d;font-size:18px;line-height:24px}
.retention-upgrade .policy-empty>img{display:block;width:160px;height:160px}
.retention-upgrade .policy-empty>p{margin:0;font-weight:500}
@media(max-width:900px){.retention-upgrade .policy-detail-page{padding-right:14px;padding-left:14px}.retention-upgrade .policy-panel-head{flex-wrap:wrap}.retention-upgrade .policy-filters{flex-wrap:wrap}.retention-upgrade .policy-item{gap:8px}}
@media(max-width:700px){.retention-upgrade .policy-detail-page{padding:16px 10px 24px}.retention-upgrade .policy-panel-head{align-items:flex-start;gap:12px}.retention-upgrade .policy-filters{width:100%;flex-wrap:wrap}.retention-upgrade .policy-search{flex:0 1 142px}.retention-upgrade .policy-search:focus-within,.retention-upgrade .policy-search.has-query{flex:1 1 240px}.retention-upgrade .policy-heading{gap:8px}.retention-upgrade .policy-heading>span{font-size:14px}.retention-upgrade .policy-check,.retention-upgrade .policy-check img{width:24px;height:24px}}
</style>

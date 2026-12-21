<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { showToast } from 'vant'
import NavWorkspace from './components/NavWorkspace.vue'
import OverviewPage from './components/OverviewPage.vue'
import PolicyDetailPage from './components/PolicyDetailPage.vue'
import CalculationPage from './components/CalculationPage.vue'
import BusinessPopup from './components/BusinessPopup.vue'
import { customer } from './data/customer.js'
import { family, familyMember } from './data/family.js'
import { overview } from './data/overview.js'
import { policies, initialSelection } from './data/policies.js'
import { calculationTypes } from './data/business.js'

const themeVars = {
  primaryColor: '#025cea',
  primaryColorDark: '#0045b1',
  primaryColorLight: '#e8f0ff',
  textColor: '#17204d',
  activeColor: '#f2f3f5',
  backgroundColor: '#f2f3f7',
  cellFontSize: '14px',
  fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif'
}

const currentTab = ref('overview')
const pageActive = ref('overview')
const resultTabs = ref([])
const resultType = ref('surrender')
const scenario = ref(null)
const selectedIds = ref(initialSelection.slice())
const privacyMasked = ref(true)
const familyPrivacyMasked = ref(true)
const metricVisibility = ref({ paid: true, value: true })
const activeMemberId = ref(1)
const expanded = ref(true)
const modal = ref(null)
const policyPage = ref(null)
let resultSession = 0

const members = family.map(familyMember)
const navTabs = [
  { key: 'overview', label: '保障一览', hostClass: 'overview-host' },
  { key: 'detail', label: '保单明细', hostClass: 'page-host' }
]
const footerActions = computed(() => {
  if (currentTab.value === 'result') return []
  if (currentTab.value === 'detail') return ['贷款测算', '复效测算', '退保金测算']
  return ['去贷款', '去给付', '去复效', '去退保', '我不想退了']
})
const resultPolicies = computed(() => policies)

watch(currentTab, value => {
  if (value === 'overview' || value === 'detail') pageActive.value = value
})

function navigate (page) {
  if (page === 'back') {
    if (currentTab.value === 'result') currentTab.value = 'detail'
    else showToast('已经是首页')
    return
  }
  currentTab.value = page === 'home' ? 'overview' : page
}

function switchResult (type) {
  const tab = resultTabs.value.find(item => item.type === type)
  if (!tab) return
  resultType.value = type
  scenario.value = tab.scenario || null
  currentTab.value = 'result'
}

function closeResult (type) {
  resultTabs.value = resultTabs.value.filter(item => item.type !== type)
  if (currentTab.value === 'result' && resultType.value === type) {
    const rest = resultTabs.value[resultTabs.value.length - 1]
    if (rest) switchResult(rest.type)
    else { scenario.value = null; currentTab.value = 'detail' }
  }
}

function calculate (type, scenarioOverride = null) {
  if (!selectedIds.value.length) { showToast('请先选择需要测算的保单'); return }
  resultType.value = type
  scenario.value = scenarioOverride
  const tab = { type, session: ++resultSession, scenario: scenarioOverride }
  const index = resultTabs.value.findIndex(item => item.type === type)
  if (index < 0) resultTabs.value.push(tab)
  else resultTabs.value.splice(index, 1, tab)
  currentTab.value = 'result'
}

function openModal (kind, context = null) { modal.value = { kind, context } }
function closeModal () { modal.value = null }

function onAction (name) {
  if (name === '我不想退了') { showToast('演示入口已触发（API 待接入）'); return }
  if (currentTab.value === 'detail') {
    if (name === '退保金测算') { openModal('reason'); return }
    calculate(name === '贷款测算' ? 'loan' : 'reinstatement')
    return
  }
  const map = { 去贷款: 'loan', 去给付: 'received', 去复效: 'reinstatement', 去退保: 'surrender' }
  if (name === '去给付') openModal('received')
  else if (map[name]) calculate(map[name])
  else showToast(`${name}：演示入口已触发（API 待接入）`)
}

function onMoreSelect (action) {
  if (action.name === '去给付') openModal('received')
  else calculate(action.type)
}

function onConfirmReasons () {
  closeModal()
  calculate('surrender')
}

function togglePrivacy () {
  privacyMasked.value = !privacyMasked.value
  // showToast(privacyMasked.value ? '敏感信息已隐藏' : '已显示演示姓名')
}
function toggleFamilyPrivacy () {
  familyPrivacyMasked.value = !familyPrivacyMasked.value
  // showToast(familyPrivacyMasked.value ? '敏感信息已隐藏' : '已显示演示姓名')
}
function selectMember (id) {
  if (activeMemberId.value === id) expanded.value = !expanded.value
  else { activeMemberId.value = id; expanded.value = true }
}
function openPayoutDetail (dataId) { openModal(dataId) }

function scrollToBottom () {
  nextTick(() => {
    const node = document.querySelector(currentTab.value === 'detail' ? '.detail-scroll' : currentTab.value === 'result' ? '.result-scroll' : '.content')
    node?.scrollTo({ top: node.scrollHeight, behavior: 'smooth' })
  })
}

function runPreviewAction (action) {
  if (action === 'overview') navigate('overview')
  else if (action === 'policy-detail') navigate('detail')
  else if (action === 'policy-search') {
    navigate('detail')
    nextTick(() => policyPage.value?.applyDemoSearch())
  } else if (action === 'policy-bottom') { navigate('detail'); scrollToBottom() }
  else if (action === 'privacy') togglePrivacy()
  else if (action === 'member') selectMember(2)
  else if (action === 'collapse') { expanded.value = false; policyPage.value && (policyPage.value.expanded = false) }
  else if (action === 'loan-records') openModal('loan')
  else if (action === 'reason-dialog') openModal('reason')
  else if (action === 'warm-notice') openModal('notice')
  else if (action === 'feedback') showToast('已触发“去贷款”演示反馈')
  else if (action === 'bottom') scrollToBottom()
  else if (action === 'calculation-result') calculate('surrender')
  else if (action === 'reinstatement-result') calculate('reinstatement')
  else if (action === 'loan-result') calculate('loan')
  else if (action === 'calculation-no-dividend') calculate('surrender', { override: { specialDividend: '0.00' } })
  else if (action === 'calculation-large-amount') calculate('surrender', { override: { receivable: '600,160.00', specialDividend: '100,160.00' } })
}

function onPreviewMessage (event) {
  const payload = event.data
  if (!payload || payload.source !== 'insurance-preview') return
  if (payload.action === 'preview-ready-check') {
    window.parent?.postMessage({ source: 'insurance-app', action: 'ready' }, '*')
    return
  }
  runPreviewAction(payload.action)
}

onMounted(() => {
  window.addEventListener('message', onPreviewMessage)
  window.parent?.postMessage({ source: 'insurance-app', action: 'ready' }, '*')
})
onBeforeUnmount(() => window.removeEventListener('message', onPreviewMessage))
</script>

<template>
  <van-config-provider :theme-vars="themeVars">
    <div class="app-shell">
      <NavWorkspace
        v-model:active="currentTab"
        :tabs="navTabs"
        :result-tabs="resultTabs"
        :result-type="resultType"
        @navigate="navigate"
        @select-result="switchResult"
        @close-result="closeResult"
        @primary="onAction('我不想退了')"
        @more-select="onMoreSelect"
      >
        <template #overview>
          <OverviewPage
            :customer="customer"
            :members="members"
            :active-member-id="activeMemberId"
            :expanded="expanded"
            :overview="overview"
            :privacy-masked="privacyMasked"
            :family-privacy-masked="familyPrivacyMasked"
            :metric-visibility="metricVisibility"
            @select-member="selectMember"
            @toggle-privacy="togglePrivacy"
            @toggle-family-privacy="toggleFamilyPrivacy"
            @toggle-metric="key => metricVisibility[key] = !metricVisibility[key]"
            @open-payout="openPayoutDetail"
            @open-modal="openModal"
          />
        </template>
        <template #detail>
          <PolicyDetailPage
            ref="policyPage"
            :policies="policies"
            :selected-ids="selectedIds"
            @update:selected-ids="selectedIds = $event"
            @open-modal="openModal"
            @feedback="showToast"
          />
        </template>
        <template #result>
          <CalculationPage
            :type="resultType"
            :policies="resultPolicies"
            :title="calculationTypes[resultType].title"
            :scenario="scenario"
            @notice="openModal('notice', { number: $event })"
            @feedback="showToast"
          />
        </template>
      </NavWorkspace>

      <footer v-if="footerActions.length" class="actions-bar" :class="{ 'detail-actions': currentTab === 'detail' }">
        <van-button
          v-for="action in footerActions"
          :key="action"
          size="small"
          :type="['我不想退了', '退保金测算'].includes(action) ? 'primary' : 'default'"
          @click="onAction(action)"
        >{{ action }}</van-button>
      </footer>

      <BusinessPopup
        v-if="modal"
        :kind="modal.kind"
        :context="modal.context"
        @close="closeModal"
        @confirm="onConfirmReasons"
        @feedback="showToast"
      />
    </div>
  </van-config-provider>
</template>

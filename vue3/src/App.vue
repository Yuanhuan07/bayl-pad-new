<!--
  App.vue —— 应用根组件 / 页面总调度中心
  职责：
    1. 承载三大页面：概览(overview)、保单明细(detail)、退保测算(result)，由 currentTab 切换；
    2. 汇总用户数据（客户信息 / 家庭保障 / 保单明细 / 给付概览），维护脱敏状态与选中保单；
    3. 统一打开各类业务弹窗（底部贴底弹窗 BusinessModal），并把上下文 context 传给弹窗；
    4. 处理顶部导航动作（退保/复效/贷款测算、提示、原因选择等）与 Toast 提示。
  自身无 props / emits（作为 createApp 的根实例）。
  引入的组件：PublicHeader、PolicyDetail、SurrenderResults、BusinessModal、FieldTip、PrivacyToggle。
  数据来源：data/mockData.js、data/retention.js、data/previewScenarios.js、data/payoutDetails.js、data/policyModals.js。
  被引入：main.js（createApp(App).mount('#app')）。
-->
<template>
  <div ref="rootRef" class="app-shell retention-upgrade" :class="{ 'app-embedded': embedded }">
    <VanOverlay :show="overviewLoading" :z-index="3000" :duration="0" teleport="body"
      :custom-style="{ backgroundColor: 'rgba(0, 0, 0, 0.2)' }">
      <div role="status" style="height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center">
        <VanLoading class="overview-spinner" type="spinner" size="48px" color="#18224b" />
        <span style="margin-top: 30px; color: #18224b; font-size: 20px; line-height: 24px; font-weight: 600">加载中</span>
      </div>
    </VanOverlay>
    <PublicHeader :current-tab="currentTab" :result-type="resultType" :tabs="resultTabs" @navigate="navigateFromHeader"
      @action="businessAction" @select-result="switchResult" @close-result="closeResult" />

    <main v-show="currentTab === 'overview'" class="workspace">
      <aside class="sidebar scrollable">
        <section class="customer card">
          <header class="section-title">
            <h2>客户信息</h2>
            <PrivacyToggle :masked="privacyMasked" @toggle="togglePrivacy()" />
          </header>
          <div class="customer-row"><img class="customer-avatar" :src="customerAvatar" alt="客户头像">
            <div class="customer-info">
              <div class="customer-name"><b>{{ displayName(overviewText(customerInfo?.name)) }}</b><button
                  v-if="customerInfo?.isMeComplaintFlag == '1'" class="complaint-button" aria-label="查看投诉记录"
                  @click="onComplaintClick"><img :src="icons.complaint" alt=""></button></div><span>{{
                    overviewText(customerInfo?.gender) }} · {{ overviewText(customerInfo?.age, '岁') }}</span>
            </div>
          </div>
          <div class="tags"><em>{{ overviewText(customerInfo?.custLevel) }}</em><em>{{ overviewText(customerInfo?.role) }}</em></div>
          <div class="family-total">
            <div><span>有效保单</span><b>{{ overviewText(customerInfo?.activePolicies, ' 张') }}</b></div>
            <div><span>失效保单</span><b>{{ overviewText(customerInfo?.lapsedPolicies, ' 张') }}</b></div>
            <div><span>曾复效保单</span><b>{{ overviewText(customerInfo?.reinstatedPolicies, ' 张') }}</b></div>
          </div>
        </section>

        <section class="family card">
          <header class="section-title">
            <h2>家庭保障</h2>
            <PrivacyToggle :masked="familyPrivacyMasked" @toggle="togglePrivacy('family')" />
          </header>
          <button v-for="person in people" :key="person.id" class="person" :class="{ selected: person.id === activeId }"
            @click="selectPerson(person.id)">
            <div class="person-head"><img class="member-avatar" :src="person.avatar" alt=""><b>{{
              displayName(person.name, familyPrivacyMasked) }}</b><i>{{ person.role }}</i><img class="direction"
                :class="{ collapsed: !(person.id === activeId && expanded) }" :src="icons.up" alt="展开状态"></div>
            <div class="person-line"><span>{{ person.meta }}</span><strong>{{ person.policies }} 张保单</strong></div>
            <div v-if="person.id === activeId && expanded" class="person-detail">
              <div class="person-holder"><span>投保人：</span><b>{{ displayName(person.holder, familyPrivacyMasked) }}</b>
              </div>
              <div><span>险类：</span><b>{{ person.type }}</b></div>
            </div>
          </button>
        </section>
      </aside>

      <section class="content scrollable">
        <div class="metric-grid">
          <article v-for="(item, index) in metrics" :key="item.label" class="metric"
            :class="['metric-' + index, { empty: item.empty }]" :title="item.empty ? '暂无相关数据' : ''"
            @click="item.empty && toast('当前成员暂无' + item.label + '数据')">
            <div class="metric-heading"><span>{{ item.label }}</span><small>（元）</small></div>
            <button v-if="item.private" class="metric-visibility"
              :aria-label="metricVisibility[item.key] ? '隐藏' + item.label : '显示' + item.label"
              :aria-pressed="String(metricVisibility[item.key])" @click.stop="toggleMetricVisibility(item.key)"><img
                :src="metricVisibility[item.key] ? icons.visible : icons.invisible" alt=""></button>
            <strong>{{ item.private && !metricVisibility[item.key] ? '****' : overviewText(item.value) }}</strong><img :src="item.icon"
              :alt="item.label">
          </article>
        </div>

        <section class="business card premium">
          <header class="business-title">
            <h2><span>保费明细</span><small>（元）</small></h2>
          </header>
          <div class="premium-cols">
            <div class="long-term">
              <h3>长险 <span class="premium-sub">已交保费合计</span></h3>
              <div class="retention-premium-amount"><b>{{ overviewText(data.paid) }}</b></div>
              <p class="premium-note">含万能账户转入保费，不含投资连结型保费</p>
            </div>
            <div class="short-term">
              <h3>短险 <span class="premium-sub">已交保费合计</span>
                <FieldTip field="premium.short-term" :icon="icons.help" :size="16" />
              </h3>
              <div class="retention-premium-amount"><b>{{ overviewText(data.shortPaid) }}</b></div>
              <p class="premium-note">仅显示有效短险最近一期已交保费</p>
            </div>
          </div>
        </section>

        <section class="business card debt-card" v-if="showDebtCard">
          <header class="business-title">
            <h2><span>保单欠款情况</span><small>（元）</small></h2><img class="status-badge"
              :src="data.overdue ? icons.overdue : icons.noOverdue" :alt="data.overdue ? '有逾期' : '无逾期'">
          </header>
          <div class="debt-groups">
            <div class="debt-group">
              <div class="debt-total"><span>贷款本息</span>
                <div class="retention-loan-amount"><b>{{ data.debt }}</b><button type="button"
                    @click="openModal('loan')">贷款记录 <img :src="icons.right" alt=""></button></div>
              </div>
              <div class="debt-breakdown">
                <div><span>贷款未还本金</span><b>{{ data.principal }}</b></div><img class="operator-icon" :src="icons.plus"
                  alt="加">
                <div><span>贷款未还利息</span><b>{{ data.interest }}</b></div>
              </div>
            </div>
            <div class="debt-divider" aria-hidden="true"></div>
            <div class="debt-group">
              <div class="debt-total"><span>垫交本息</span>
                <div class="retention-loan-amount"><b>{{ data.advanceDebt }}</b><button type="button"
                    @click="openAdvanceRecords">垫交记录 <img :src="icons.right" alt=""></button></div>
              </div>
              <div class="debt-breakdown">
                <div><span>垫交未还本金</span><b>{{ data.advancePrincipal }}</b></div><img class="operator-icon"
                  :src="icons.plus" alt="加">
                <div><span>垫交未还利息</span><b>{{ data.advanceInterest }}</b></div>
              </div>
            </div>
          </div>
        </section>

        <section class="business card earnings">
          <header class="business-title">
            <h2><span>我的收益</span><small>（元）</small></h2>
            <small v-if="previewAccounts" class="earnings-preview">模拟数据</small>
          </header>
          <div class="earnings-grid">
            <div v-for="item in earnings" :key="item.helpField" class="earnings-item">
              <span>{{ item.name }}
                <FieldTip :field="item.helpField" :binding="overviewTipBinding(item.helpField, item.value)"
                  :icon="icons.help" :size="16" />
              </span>
              <div class="payout-amount-detail">
                <b>{{ overviewText(item.value) }}</b>
                <button type="button" class="payout-detail-link" :aria-label="item.name + '详情'"
                  @click="openPayoutDetail(item.helpField)">详情 <img :src="icons.right" alt=""></button>
              </div>
            </div>
          </div>
          <div class="earnings-item earnings-future">
            <span>未来可领取</span>
            <div class="payout-amount-detail">
              <b>{{ overviewText(data.future) }}</b>
              <button type="button" class="payout-detail-link" aria-label="未来可领取详情"
                @click="openPayoutDetail('payout.future')">详情 <img :src="icons.right" alt=""></button>
            </div>
            <p>目前仅部分产品支持测算，测算结果不作为实际领取依据</p>
          </div>
        </section>

        <section class="business card payout" v-if="showLegacyPayout && showPayout" :class="{ open: payoutOpen || receivedOpen }">
          <header class="business-title">
            <h2><span>给付金</span><small>（元）</small></h2>
          </header>
          <div class="payout-summary">
            <div><span>当前已领取</span>
              <p>
                <!-- 金额/明细/箭头暂不开放：保留原代码，仅隐藏；后续把 showReceivedAmount 改为 true 即恢复 -->
                <template v-if="showReceivedAmount"><b>{{ data.received }}</b><button type="button"
                    class="payout-received-detail" :aria-expanded="String(receivedOpen)"
                    aria-controls="received-payout-details" @click="togglePayoutPanel('received')">{{ receivedOpen ? '收起' :
                      '明细' }} <img :class="{ down: !receivedOpen }" :src="icons.up" alt=""></button></template>
                <b v-else class="payout-placeholder">敬请期待</b>
              </p>
            </div>
            <div><span>当前可领取</span>
              <p><b>{{ data.available }}</b><button type="button" class="payout-available-detail"
                  :aria-expanded="String(payoutOpen)" aria-controls="available-payout-details"
                  @click="togglePayoutPanel('available')">{{ payoutOpen ? '收起' : '明细' }} <img
                    :class="{ down: !payoutOpen }" :src="icons.up" alt=""></button></p>
            </div>
            <div><span class="retention-future-label">未来可领取
                <FieldTip field="payout.future" :binding="overviewTipBinding('future', data.future)" :icon="icons.help" />
              </span>
              <p><b>{{ data.future }}</b><a @click="openPayoutDetail('payout.future')">详情 <img :src="icons.right"
                    alt=""></a></p>
            </div>
          </div>
          <div v-if="payoutOpen || receivedOpen"
            :id="receivedOpen ? 'received-payout-details' : 'available-payout-details'" class="payout-details"
            :class="{ 'is-received': receivedOpen }" :style="{ '--payout-pointer-left': payoutPointer + 'px' }">
            <div v-for="item in visiblePayouts" :key="item.helpField"><span>{{ item.name }}
                <FieldTip :field="item.helpField" :binding="overviewTipBinding(item.helpField, item.value)"
                  :icon="icons.help" />
              </span>
              <div class="payout-amount-detail"><b>{{ item.value }}</b><button type="button" class="payout-detail-link"
                  :data-field-id="item.helpField" @click="openPayoutDetail(item.helpField)">详情 <img :src="icons.right"
                    alt=""></button></div>
            </div>
          </div>
        </section>

      </section>
    </main>

    <PolicyDetail v-show="currentTab === 'detail'" ref="policyDetail" :active="currentTab === 'detail'"
      :policies="policies" :selected-ids="selectedIds" @selection-change="selectedIds = $event" @feedback="toast"
      @responsibility="openResponsibility" @open-field="openPolicyField" />
    <SurrenderResults v-for="tab in resultTabs" v-show="currentTab === 'result' && resultType === tab.type"
      :key="tab.type + '-' + tab.session" :type="tab.type" :policies="policiesForResult(tab)" :all-policies="policies"
      :scenario="tab.scenario || null" @notice="openNotice" @responsibility="openResponsibility" @feedback="toast" />

    <footer v-if="hasFooter" class="actions" :class="{ 'detail-actions': currentTab === 'detail' }"><button
        v-for="action in footerActions" :key="action"
        :class="{ primary: action === '我不想退了' || activeFooterAction === action }" @click="businessAction(action)">{{
          action }}</button></footer>
    <BusinessModal v-if="modalKind" :covered="!!beneficiaryContext" :key="modalKind + '-' + modalSession" :kind="modalKind"
      :initial-state="modalInitialState" :context="modalContext" :policies="policies" @close="closeModal" @open-account="openPayoutAccount"
      @feedback="toast" @confirm="confirmSurrenderReasons" />
    <BusinessModal v-if="beneficiaryContext" kind="payout-beneficiary" :context="beneficiaryContext"
      @close="beneficiaryContext = null" />
    <transition name="fade">
      <div v-if="message" class="toast" :class="{ 'modal-feedback': modalKind === 'reason' || modalContext?.dataId }">{{ message }}</div>
    </transition>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount, inject } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Overlay as VanOverlay, Loading as VanLoading } from 'vant'
import { asset } from './asset'
import PolicyDetail from './components/PolicyDetail.vue'
import FieldTip from './components/FieldTip.vue'
import SurrenderResults from './components/SurrenderResults.vue'
import BusinessModal from './components/BusinessModal.vue'
import PublicHeader from './components/PublicHeader.vue'
import PrivacyToggle from './components/PrivacyToggle.vue'
import { displayName as formatDisplayName } from './utils/privacy'
import { policies, calculationTypes, initialPolicySelection, warmNoticeResponse } from './data/retention'
import { previewCalculationActions, previewSurrenderVariants, createCalculationPreview, createDetailPreview, createReasonPreview } from './data/previewScenarios'
import { closeFieldTip } from './services/fieldTips'
import { payoutDetailEntries } from './data/payoutDetails'
import { accountLoaders, buildAccountDetail } from './services/earnings'
import { getPolicyModalData, setAdvancePaymentDetails } from './data/policyModals'
import { customerInfo, familyPeople, overviewRecords } from './data/mockData'
import { buildReceiveInfo, buildWarmNoticeItems } from './utils/dataAdapter'

defineProps({ embedded: { type: Boolean, default: false } })
const router = useRouter()
const route = useRoute()

const svgAssets = {
  wifi: asset('wifi.svg'), battery: asset('battery.svg'), 返回: asset('返回.svg'), 首页: asset('首页.svg'),
  不可见白色: asset('不可见2-白色.svg'), 不可见黑色: asset('不可见2-黑色.svg'), 可见白色: asset('可见状态-白色.svg'), 可见黑色: asset('可见状态-黑色.svg'), 方向一: asset('方向一.svg'), '方向一-2': asset('方向一-2.svg'),
  'help-circle': asset('help-circle.svg'), info: asset('info.svg'), 无逾期: asset('无逾期.svg'), 有逾期: asset('有逾期.svg'), 运算等: asset('运算等.svg'), 运算加: asset('运算加.svg'), 运算减: asset('运算减.svg'), 女: asset('女.svg'), 男: asset('男.svg'), 男孩: asset('男孩.svg'), 男老人: asset('男老人.svg'),
  '投诉记录@2x.png': asset('投诉记录@2x.png'), '测算关闭.svg': asset('测算关闭.svg'), '测算关闭-未选中.svg': asset('测算关闭-未选中.svg'), '我不想退了-入口.svg': asset('我不想退了-入口.svg')
}
const metricImage = name => asset(name + '@2x.png')

// 模板 refs
const rootRef = ref(null)
const policyDetail = ref(null)

// 响应式状态（原 data）
const currentTab = ref('overview')
const activeId = ref(1)
const expanded = ref(true)
const payoutOpen = ref(true)
const receivedOpen = ref(false)
// 「当前已领取」暂不开放：金额/明细/箭头隐藏，显示「敬请期待」。改 true 即恢复原展示。
const showReceivedAmount = false
const payoutPointer = ref(42)
const privacyMasked = ref(true)
const familyPrivacyMasked = ref(true)
const metricVisibility = reactive({ paid: false, value: false })
const message = ref('')
let timer = null
const selectedIds = ref(initialPolicySelection.slice())
const resultPolicyIds = ref([])
const resultSession = ref(0)
const resultType = ref('surrender')
const resultTabs = ref([])
const navigationHistory = ref(['overview'])
const modalKind = ref('')
const modalSession = ref(0)
const modalInitialState = ref(null)
const modalContext = ref(null)
const beneficiaryContext = ref(null)
let payoutRequest = 0
const noticePolicyId = ref('')
const pendingReasonPolicyIds = ref([])
const lastReasonSubmission = ref(null)
const activeFooterAction = ref('')
// 四个账户共用给付金概览，只有本地 demo 入口注入模拟数据。
const receiveInfo = ref(null)
const overviewLoading = ref(false)
const showLegacyPayout = false
const previewAccounts = inject('previewAccounts', null)
const accountLabels = {
  universal: '万能账户余额', survival: '生存金账户余额',
  investment: '投连账户价值', dividend: '红利账户余额'
}
const earnings = computed(() => {
  const items = receiveInfo.value?.payouts
  return Object.entries(accountLabels).map(([key, name]) => {
    const helpField = 'payout.available.' + key
    const value = items?.find(item => item.helpField === helpField)?.value
    return { name, helpField, value: value ?? '--' }
  })
})

// 非响应式常量（原 data 中不变的部分）
const shortcuts = [{ name: '去贷款', icon: asset('去贷款.svg') }, { name: '去给付', icon: asset('去给付.svg') }, { name: '去复效', icon: asset('去复效.svg') }, { name: '去退保', icon: asset('去退保.svg') }]
const moreArrow = asset('紧凑筛选.svg')
const icons = { wifi: svgAssets['wifi'], battery: svgAssets['battery'], back: svgAssets['返回'], home: svgAssets['首页'], invisible: svgAssets['不可见白色'], visible: svgAssets['可见白色'], invisibleLeft: svgAssets['不可见黑色'], visibleLeft: svgAssets['可见黑色'], up: svgAssets['方向一'], right: svgAssets['方向一-2'], help: svgAssets['help-circle'], info: svgAssets['info'], noOverdue: svgAssets['无逾期'], overdue: svgAssets['有逾期'], equal: svgAssets['运算等'], plus: svgAssets['运算加'], minus: svgAssets['运算减'], woman: svgAssets['女'], man: svgAssets['男'], complaint: svgAssets['投诉记录@2x.png'], calculationClose: svgAssets['测算关闭.svg'], calculationCloseInactive: svgAssets['测算关闭-未选中.svg'], stay: svgAssets['我不想退了-入口.svg'] }
const actions = ['去贷款', '去给付', '去复效', '去退保', '我不想退了']
const defaultPayouts = [{ name: '传统给付金', value: '120,000.00', helpField: 'payout.available.traditional' }, { name: '生存金账户余额', value: '0', helpField: 'payout.available.survival' }, { name: '红利账户余额', value: '0', helpField: 'payout.available.dividend' }, { name: '万能账户余额', value: '0', helpField: 'payout.available.universal' }, { name: '投连险账户余额', value: '0', helpField: 'payout.available.investment' }]
const people = familyPeople
const records = overviewRecords

// computed（原 computed）
const footerActions = computed(() => currentTab.value === 'detail' ? ['贷款测算', '复效测算', '退保金测算'] : actions)
const hasFooter = computed(() => currentTab.value === 'detail' && policies.some(policy => selectedIds.value.includes(policy.number)))
const calculatedPolicies = computed(() => policies.filter(policy => resultPolicyIds.value.includes(policy.number)))
// 真实给付金概览取到后直接覆盖 data 的同名字段，模板和所有下游 computed 无需改动。
// 保留原有 records.value + {} 兜底写法（真实项目 records 是 ref，JS 里必须 .value）；
// 只在最后一步合并 receiveInfo，不要把原来的取值/兜底逻辑删掉。
const data = computed(() => {
  const source = records?.value || records || {}
  const base = source[activeId.value] || source[1] || {}
  return receiveInfo.value ? { ...base, ...receiveInfo.value } : base
})
// 保单欠款情况：贷款本息与垫交本息均为 0（含空值/千分位金额）时不显示整个模块。
const amountNumber = value => Number(String(value == null ? 0 : value).replace(/[,，\s]/g, '')) || 0
const showDebtCard = computed(() => amountNumber(data.value.debt) !== 0 || amountNumber(data.value.advanceDebt) !== 0)
// 给付金：当前已领取、当前可领取、未来可领取三者均为 0（含空值/千分位金额）时不显示整个模块。
const showPayout = computed(() => amountNumber(data.value.received) !== 0 || amountNumber(data.value.available) !== 0 || amountNumber(data.value.future) !== 0)
// 客户信息头像：只按客户信息自身的性别（顶层 gender，中文「男」/「女」）区分
const customerAvatar = computed(() => customerInfo?.gender === '女' ? icons.woman : icons.man)
const payouts = computed(() => data.value.payouts || defaultPayouts)
const receivedPayouts = computed(() => {
  const names = { traditional: '传统给付金', survival: '生存金账户领取', dividend: '红利账户领取', universal: '万能账户领取', investment: '投连险账户领取' }
  return (data.value.receivedPayouts || defaultPayouts).map(item => {
    const key = item.helpField.split('.').pop()
    return { ...item, name: item.name || names[key], helpField: 'payout.received.' + key }
  })
})
const visiblePayouts = computed(() => receivedOpen.value ? receivedPayouts.value : payouts.value)
const metrics = computed(() => [
  { label: '长险已交保费合计', key: 'paid', private: true, value: data.value.paid, icon: metricImage('已交保费合计') }, { label: '保单现有价值', key: 'value', private: true, value: data.value.value, icon: metricImage('保单现有价值') }, { label: '理赔实付金额', value: data.value.claim, icon: metricImage('理赔情况'), empty: data.value.claim === '--' }
])

// methods（原 methods，全部去掉 this）
// const [customerRes, policyRes, familyRes, receiveRes] = await withOverviewLoading(
//   queryCustomer, queryPolicy, queryFamily, queryReceiveInfo
// )
async function withOverviewLoading (...requests) {
  overviewLoading.value = true
  try {
    const results = await Promise.allSettled(requests.map(request => Promise.resolve().then(() => request())))
    const failed = results.find(result => result.status === 'rejected')
    if (failed) throw failed.reason
    return results.map(result => result.value)
  } finally {
    overviewLoading.value = false
  }
}

// 初始化获取给付金概览：只取当前已领取 receivedAmt / 当前可领取 receivableAmt 两组及各自 5 项明细。
// 未来可领取不走此接口，由保单明细 income.futureSumPaidAmt 累计（records 里已算好，避免被接口 0 覆盖）。
// TODO: 真实项目把这里的 fetch 换成自己的请求库；接口 /queryReceiveInfo 返回 { code, msg, data }。
async function loadReceiveInfo () {
  if (previewAccounts) {
    receiveInfo.value = buildReceiveInfo(previewAccounts)
    return
  }
  try {
    const response = await fetch('/queryReceiveInfo', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
    const res = await response.json()
    if (res && res.code === 200) receiveInfo.value = buildReceiveInfo(res)
  } catch (error) {
    receiveInfo.value = null
  }
}
function togglePayoutPanel(type) {
  closeFieldTip()
  if (type === 'received') { receivedOpen.value = !receivedOpen.value; payoutOpen.value = false }
  else { payoutOpen.value = !payoutOpen.value; receivedOpen.value = false }
  nextTick(updatePayoutPointer)
}
function updatePayoutPointer() {
  if (!rootRef.value || !rootRef.value.querySelector) return
  const panel = rootRef.value.querySelector('.payout-details')
  const button = rootRef.value.querySelector(receivedOpen.value ? '.payout-received-detail' : '.payout-available-detail')
  if (!panel || !button || !panel.getClientRects().length) return
  const anchor = button.getBoundingClientRect(), bounds = panel.getBoundingClientRect()
  payoutPointer.value = Math.max(8, Math.min(bounds.width - 24, anchor.left + anchor.width / 2 - bounds.left - 8))
}
function overviewTipBinding(fieldId, value) { return { page: 'overview', business: 'payout', memberId: String(activeId.value), fieldId, value, data: { payouts: payouts.value } } }
function runPreviewAction(action) {
  if (previewCalculationActions[action]) { loadCalculationPreview(previewCalculationActions[action]); return }
  if (previewSurrenderVariants[action]) { loadCalculationPreview('surrender', previewSurrenderVariants[action]); return }
  if (action === 'overview') changeTab('overview')
  if (action === 'policy-detail') {
    const state = createDetailPreview(); selectedIds.value = state.selectedIds.slice(); changeTab('detail')
    nextTick(() => policyDetail.value && policyDetail.value.resetForPreview(state))
  }
  if (action === 'policy-search') {
    changeTab('detail')
    nextTick(() => policyDetail.value && policyDetail.value.applyDemoSearch())
  }
  if (action === 'privacy') togglePrivacy()
  if (action === 'member') { activeId.value = 2; expanded.value = true }
  if (action === 'collapse') { expanded.value = false; payoutOpen.value = false; receivedOpen.value = false }
  if (action === 'feedback') businessAction('去贷款')
  if (action === 'loan-records') openModal('loan')
  if (action === 'reason-dialog') { requestSurrenderReasons(); modalInitialState.value = createReasonPreview() }
  if (action === 'warm-notice') { loadCalculationPreview('surrender'); openNotice(selectedIds.value[0]) }
  if (action === 'policy-bottom') changeTab('detail')
  if (action === 'bottom' || action === 'policy-bottom') nextTick(() => {
    if (!rootRef.value) return
    const selectors = currentTab.value === 'detail' ? ['.policy-detail-page'] : currentTab.value === 'result' ? ['.surrender-results-page'] : ['.content', '.sidebar', '.workspace']
    const nodes = selectors.map(selector => rootRef.value.querySelector(selector)).filter(Boolean)
    nodes.forEach(node => node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' }))
  })
}
function notifyPreviewReady() { if (window.parent && window.parent !== window) window.parent.postMessage({ source: 'insurance-app', action: 'ready' }, '*') }
function loadCalculationPreview(type, variant = '') {
  const order = ['surrender', 'reinstatement', 'loan']
  if (!order.includes(type)) return
  closeFieldTip(); clearTimeout(timer); message.value = ''
  const scenario = createCalculationPreview(type, variant)
  const tab = { type, session: ++resultSession.value, policyIds: scenario.selectionIds.slice(), scenario }
  const index = resultTabs.value.findIndex(item => item.type === type)
  if (index < 0) resultTabs.value.push(tab)
  else resultTabs.value[index] = tab
  const current = resultTabs.value.find(tab => tab.type === type)
  selectedIds.value = current.policyIds.slice(); resultPolicyIds.value = current.policyIds.slice(); resultType.value = type
  changeTab('result')
  nextTick(() => {
    if (!rootRef.value) return
    rootRef.value.querySelectorAll('.surrender-results-page').forEach(node => { node.scrollTop = 0; node.scrollLeft = 0 })
  })
}
function selectPerson(id) { if (activeId.value === id) expanded.value = !expanded.value; else { activeId.value = id; expanded.value = true } }
function toggleMetricVisibility(key) { metricVisibility[key] = !metricVisibility[key] }
function togglePrivacy(scope = 'customer') {
  if (scope === 'family') familyPrivacyMasked.value = !familyPrivacyMasked.value
  else privacyMasked.value = !privacyMasked.value
}
function onComplaintClick () { console.log('存在投诉记录，详情功能暂未开放') }
function overviewText(value, unit = '') {
  const text = String(value ?? '').trim()
  return !text || text === '--' ? '--' : text + unit
}
function displayName(name, masked = privacyMasked.value) { return formatDisplayName(name, masked) }
function displayMeta(meta) { return privacyMasked.value ? meta.replace(/\d+岁/, '**岁') : meta }
function rememberPage(key) { navigationHistory.value = navigationHistory.value.filter(item => item !== key).concat(key) }
function changeTab(tab) { closeModal(); currentTab.value = tab; rememberPage(tab === 'result' ? 'result:' + resultType.value : tab) }
function navigateFromHeader(page) { if (page === 'back') handleBack(); else changeTab(page === 'home' ? 'overview' : page) }
function handleBack() { if (currentTab.value === 'result') changeTab('detail'); else toast('返回') }
// 垫交记录：点击箭头时预留接口位置。用户接入 queryAdvancePaymentDetails 后把返回列表注入即可：
//   queryAdvancePaymentDetails({ policyNo: ... }).then(res => { setAdvancePaymentDetails(res || []); openModal('advance-records') })
// 字段：policyNo 保单号 / className 险种名称 / paddt 垫交日期 / padamt 垫交金额 / payRatePercent 垫交利率。
// 未注入数据时走 mock；注入空数组时空态。接口由用户自行接入，此处只留位置与数据适配。
function openAdvanceRecords () {
  // TODO: 真实接口接入点 —— 若是异步接口，取数后先 setAdvancePaymentDetails(res || []) 再 openModal('advance-records')。
  openModal('advance-records')
}
function openModal(kind, context = null) { payoutRequest++; beneficiaryContext.value = null; closeFieldTip(); modalInitialState.value = null; modalContext.value = context; modalSession.value++; modalKind.value = kind }
async function openPayoutDetail(fieldId, identity = {}) {
  const entry = payoutDetailEntries[fieldId]
  if (!entry) return
  const context = { ...identity, memberId: String(activeId.value), triggerId: fieldId, dataId: entry.dataId }
  const load = accountLoaders[entry.dataId]
  if (load) {
    const beneficiary = entry.dataId === 'beneficiary'
    async function query (dates) {
      const request = ++payoutRequest
      const current = () => request === payoutRequest && context.memberId === String(activeId.value)
      try {
        const params = dates ? { ...context, ...dates } : context
        const result = previewAccounts ? await previewAccounts.load(params) : await load(params)
        if (!current()) return
        const detail = buildAccountDetail(entry.dataId, result, dates, dates ? modalContext.value?.detail : undefined)
        const next = { ...context, detail }
        if (beneficiary) {
          if (modalKind.value === 'payout-survival') beneficiaryContext.value = next
          return
        }
        next.queryRange = query
        if (dates) modalContext.value = next
        else openModal(entry.kind, next)
      } catch (error) {
        if (current()) toast(error?.code === 'NOT_CONNECTED' ? '账户详情接口尚未接入' : '明细加载失败，请稍后重试')
      }
    }
    return query()
  }
  if (fieldId === 'payout.available.traditional') {
    if (amountNumber(payouts.value.find(item => item.helpField === fieldId)?.value) === 0) {
      closeFieldTip()
      return toast('暂无传统给付金金额')
    }
    context.traditionalPolicies = policies.value || policies || []
  }
  // 未来可领取详情：透传保单明细（主险 + 附险），弹窗按 income.futureSumPaidAmt 累计 + income.futureList 取数。
  // 真实项目 policies 可能是 ref，JS 里用 .value || 自身兼容；每条取 raw 原始保单单元。
  if (fieldId === 'payout.future') {
    if (amountNumber(data.value.future) === 0) {
      closeFieldTip()
      return toast('暂无未来可领取金额')
    }
    context.futurePolicies = (policies.value || policies || []).map(p => p && (p.raw || p)).filter(Boolean)
  }
  openModal(entry.kind, context)
}
function openPayoutAccount(identity) { openPayoutDetail('payout.survival.beneficiary', identity) }
function closeModal() { payoutRequest++; beneficiaryContext.value = null; if (modalKind.value === 'reason') { clearTimeout(timer); message.value = '' }; modalKind.value = ''; modalInitialState.value = null; modalContext.value = null; pendingReasonPolicyIds.value = []; activeFooterAction.value = '' }
function openPolicyField(event) {
  if (!['cash-value', 'advance-interest', 'loan-interest'].includes(event.kind)) return
  const policy = policies.find(item => item.number === event.policyId)
  if (!policy || !['main', 'addon'].includes(event.part)) return
  const unit = event.part === 'addon' ? (policy.addons || []).find(item => item.number === event.unitId) || policy.addon : policy
  if (!unit) return
  const currentField = [...(unit.baseFields || []), ...(unit.detailFields || [])].find(field => field.action === event.kind)
  const context = { unitId: (event.unitId || policy.number) + ':' + event.part, policyId: policy.number, part: event.part, number: unit.number || policy.number, product: unit.product, insured: unit.insured || policy.insured, holder: unit.holder || '', privacyMasked: event.privacyMasked, fieldLabel: currentField && currentField.label, fieldValue: currentField && currentField.value, rawUnit: unit }
  const detail = getPolicyModalData(event.kind, context)
  if (detail.pending) { toast(detail.emptyText); return }
  openModal(event.kind, context)
}
// 退保金测算资格：surr.canSurr === '1' 才支持；真实数据 surr 与 base 同级，兼容 base.surr 嵌套
function unitCanSurrender (unit) {
  if (!unit) return false
  const raw = unit.raw || unit
  const surr = raw.surr || (raw.base && raw.base.surr) || unit.surr || {}
  return String(surr.canSurr) === '1'
}
// 保单级准入：主险或任一附险可退保即放行（防止主险不支持、附险支持时被拦在测算入口外）
function canSurrender (policy) {
  if (!policy) return false
  if (unitCanSurrender(policy)) return true
  return (policy.addons || []).some(addon => unitCanSurrender(addon))
}
function requestSurrenderReasons() {
  const ids = currentTab.value === 'result' ? resultPolicyIds.value : selectedIds.value
  pendingReasonPolicyIds.value = ids.filter(id => {
    const policy = policies.find(item => item.number === id)
    return policy && canSurrender(policy)
  })
  openModal('reason')
}
function confirmSurrenderReasons(payload) {
  const ids = pendingReasonPolicyIds.value.slice()
  // 只保存演示提交，不发送真实接口；贷款状态和退保原因独立。
  lastReasonSubmission.value = { ...payload, reasonIds: payload.reasonIds.slice(), reasons: payload.reasons.slice(), policyIds: ids, source: 'demo' }
  clearTimeout(timer); message.value = ''
  closeModal()
  if (ids.length) calculateSelected('surrender', ids)
  else { changeTab('detail'); toast('请先选择需要测算的保单') }
}
function openNotice(number) {
  noticePolicyId.value = number
  const items = loadWarmNotice(number)
  // 温馨提示内容通过 context 传给弹窗（取 items[].scripts[].content，顺序展示，序号 index+1）
  openModal('notice', { noticeItems: items })
}
// 退保金测算温馨提示：点击结果页某张保单的提示图标时调用。
// 组装接口入参 policies：当前主险 + 其全部附加险，同级平铺；policyNo 统一用主险保单号，classCode 取各自 base.classCode。
// 返回解析后的提示内容数组（items[].scripts[].content），通过 openModal 的 context.noticeItems 传给弹窗渲染。
function loadWarmNotice (number) {
  const all = policies.value || policies || []
  const policy = all.find(item => item.number === number) || {}
  const policyNo = policy.number || number
  const codeOf = unit => {
    if (!unit) return ''
    if (unit.raw && unit.raw.base) return unit.raw.base.classCode || ''
    if (unit.base) return unit.base.classCode || ''
    return unit.classCode || ''
  }
  const items = [{ policyNo, classCode: codeOf(policy) }]
  ;(policy.addons || policy.additionalInsuranceList || []).forEach(addon => {
    items.push({ policyNo, classCode: codeOf(addon) })
  })
  const params = { policies: items }
  console.log('退保金测算-温馨提示', params)
  // TODO: 真实项目把这里换成接口请求，例如：
  // const res = await queryWarmNotice(params)
  // return buildWarmNoticeItems(res)
  // demo 用模拟返回（结构对齐真实接口），解析统一走 buildWarmNoticeItems。
  return buildWarmNoticeItems(warmNoticeResponse)
}
function resultLabel(type) { return calculationTypes[type].label }
function policiesForResult(tab) { return tab.scenario ? tab.scenario.policies : policies.filter(policy => tab.policyIds.includes(policy.number)) }
function switchResult(type) {
  const tab = resultTabs.value.find(item => item.type === type)
  if (!tab) return
  closeFieldTip()
  resultType.value = type
  resultPolicyIds.value = tab.policyIds.slice()
  changeTab('result')
}
function closeResult(type) {
  const closingCurrent = currentTab.value === 'result' && resultType.value === type
  resultTabs.value = resultTabs.value.filter(tab => tab.type !== type)
  navigationHistory.value = navigationHistory.value.filter(key => key !== 'result:' + type)
  if (!closingCurrent) return
  const recent = navigationHistory.value.slice().reverse().find(key => key === 'overview' || key === 'detail' || resultTabs.value.some(tab => 'result:' + tab.type === key)) || 'overview'
  if (recent.startsWith('result:')) switchResult(recent.slice(7))
  else { resultPolicyIds.value = []; changeTab(recent) }
}
function calculateSelected(type = 'surrender', requestedIds = selectedIds.value) {
  const ids = requestedIds.filter(id => {
    const policy = policies.find(item => item.number === id)
    return policy && (type !== 'surrender' || canSurrender(policy))
  })
  if (!ids.length) { toast('请先选择需要测算的保单'); return }
  resultPolicyIds.value = ids.slice()
  resultSession.value++
  const tab = { type, policyIds: ids.slice(), session: resultSession.value }
  const index = resultTabs.value.findIndex(item => item.type === type)
  if (index < 0) resultTabs.value.push(tab)
  else resultTabs.value[index] = tab
  resultType.value = type
  changeTab('result')
}
function toast(text) { clearTimeout(timer); message.value = text; timer = setTimeout(() => { message.value = '' }, 1500) }
// 保险责任：点击保单卡片「保险责任」时触发，policy 为当前保单对象（主险/附险各有自己的 policy）。
// 接入点：在这里打开你写好的 zDialogLiability 组件，组件的 props 从 policy 取：
//   title / fileName / fjxCode / classCode / className / policyNo / ownerIdnum
//   policy.number = 保单号；policy.product = 险种名称；policy.raw 为原始保单明细（可再取 fjxCode/ownerIdnum 等字段）。
function openResponsibility (policy) {
  console.log('保险责任 - 当前保单：', policy)
  // TODO：置 zDialogLiabilityVisible = true，并按上面字段给组件赋值。
}
// 「更多操作」跳转：去贷款/去给付/去复效 → 登陆页；去退保 → 撤退减保保单选择页（selectType=1）；我不想退了 → 首页
// 与文档「通用交互规则」一致；selectType 存到 customerInfo（真实项目替换为 globalStore.customerInfo.selectType）。
function onAction (name) {
  let path = '/pad/generalAcceptance/generalInfo'
  let selectType = ''
  let extraQuery = {}
  if (name === '去贷款' || name === '去给付' || name === '去复效') {
    selectType = ''
    path = '/pad/login'
  } else if (name === '去退保') {
    selectType = '1'
    path = '/pad/exitPolicy/exitPolicyList'
    // 已做过退保金测算并选了原因时，按文档口径带入：第一个→主要终止原因，其余→次要原因，其他说明一同带入
    const submission = lastReasonSubmission.value
    if (submission && submission.reasonIds && submission.reasonIds.length) {
      const mainReason = submission.reasonIds[0]
      const minorReasons = submission.reasonIds.slice(1)
      const otherReason = submission.otherDescription || ''
      console.log('去退保 - 带入的退保原因：', {
        mainReason, minorReasons, otherReason,
        reasons: submission.reasons, policyIds: submission.policyIds
      })
      extraQuery = { mainReason, minorReasons: minorReasons.join(','), otherReason }
    }
  } else if (name === '我不想退了') {
    selectType = ''
    customerInfo.selectType = selectType
    router.replace({ path: '/pad/home', query: { ...route.query } })
    return // 原写法 replace 之后还会被末尾 push 覆盖成默认路径，这里提前返回
  }
  customerInfo.selectType = selectType
  router.push({ path, query: { ...route.query, ...extraQuery } })
}
function businessAction(name) {
  // 更多操作入口走真实跳转（测算按钮不受影响）
  if (['去贷款', '去给付', '去复效', '去退保', '我不想退了'].includes(name)) { onAction(name); return }
  if (currentTab.value === 'detail' && ['贷款测算', '退保金测算', '复效测算'].includes(name)) {
    const policyList = policies.value || policies || []
    if (!selectedIds.value.some(id => policyList.some(policy => policy.number === id))) { toast('请先选择需要测算的保单'); return }
    // 点击瞬间高亮当前按钮；测算结果 tab 生成（closeModal/changeTab）后再清除
    activeFooterAction.value = name
    if (name === '退保金测算') requestSurrenderReasons()
    else calculateSelected(name === '贷款测算' ? 'loan' : 'reinstatement')
  } else toast(name + '：演示入口已触发（API 待接入）')
}

// watch（原 watch）
watch(currentTab, () => { closeFieldTip(); nextTick(updatePayoutPointer) })

// 生命周期（原 mounted / beforeUnmount）
let previewMessageHandler = null
onMounted(() => {
  previewMessageHandler = event => {
    const payload = event.data
    if (!payload || payload.source !== 'insurance-preview') return
    if (payload.action === 'preview-ready-check') { notifyPreviewReady(); return }
    runPreviewAction(payload.action)
  }
  window.addEventListener('message', previewMessageHandler)
  window.addEventListener('resize', updatePayoutPointer)
  nextTick(updatePayoutPointer)
  withOverviewLoading(loadReceiveInfo)
  notifyPreviewReady()
})
onBeforeUnmount(() => {
  payoutRequest++
  if (previewMessageHandler) window.removeEventListener('message', previewMessageHandler)
  window.removeEventListener('resize', updatePayoutPointer)
  clearTimeout(timer)
  closeFieldTip()
})
</script>
<style lang="scss">
.overview-spinner .van-loading__line::before {
  width: 4px;
  border-radius: 2px;
}

/* 样式已内联到本页面（原 styles.css + retention-upgrade.css 合并），不再公共抽取。
   保持全局作用域与非 scoped：大量选择器按类名跨组件匹配（如 .retention-upgrade .xxx），
   Scss 完全兼容原生 CSS 语法，如需嵌套/变量可在此基础上渐进改写。 */
@font-face {
  font-family: "DIN Alternate Local";
  src: url("./assets/fonts/DIN-Alternate-Bold-MasterGo.ttf") format("truetype");
  font-style: normal;
  font-weight: 700;
  font-display: block;
}

/* 全局 reset 收敛到本组件作用域内：不影响宿主项目的根标签与通配选择器 */
.retention-upgrade,
.retention-upgrade *::before,
.retention-upgrade *::after {
  box-sizing: border-box;
}

.retention-upgrade {
  width: 100%;
  height: 100%;
  margin: 0;
  font-family: "PingFang SC", "Microsoft YaHei", Arial, sans-serif;
  color: #17204d;
}

.retention-upgrade button {
  font: inherit;
}

.retention-upgrade.app-shell {
  --pad-nav-padding-y: 4px;
  --pad-content-gap: 12px;
  height: 100dvh;
  min-width: 760px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: linear-gradient(156deg, #eaf2ff 0%, #e3edff 48%, #e8efff 100%);
  padding-top: env(safe-area-inset-top);
  position: relative;
}

.retention-upgrade .topbar {
  flex: none;
}

.retention-upgrade .statusbar {
  height: 18px;
  padding: 2px 5px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #17204d;
  font-size: 11px;
  line-height: 14px;
}

.retention-upgrade .statusbar>div {
  display: flex;
  align-items: center;
  gap: 10px;
}

.retention-upgrade .device-status {
  gap: 3px !important;
  color: #111;
}

.retention-upgrade .device-status img:first-child {
  width: 12px;
  height: 9px;
}

.retention-upgrade .device-status .battery {
  width: 24px;
  height: 11px;
}

.retention-upgrade .navbar {
  height: 52px;
  padding: 8px 24px 8px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.retention-upgrade .nav-primary,
.retention-upgrade .tabs {
  display: flex;
  align-items: center;
}

.retention-upgrade .nav-primary {
  gap: 24px;
}

.retention-upgrade .image-button {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.retention-upgrade .image-button img {
  width: 24px;
  height: 24px;
  display: block;
}

.retention-upgrade .tabs {
  height: 36px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 24px;
}

.retention-upgrade .tabs button {
  height: 36px;
  padding: 0 20px;
  border: 0;
  background: transparent;
  color: #576999;
  border-radius: 20px;
  font-size: 18px;
  line-height: 24px;
  font-weight: 500;
  cursor: pointer;
}

.retention-upgrade .tabs .active {
  background: #fff;
  color: #025cea;
  box-shadow: 0 1px 2px rgba(20, 50, 120, 0.05);
}

.retention-upgrade .workspace {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  gap: 12px;
  padding: 0 20px 0 24px;
}

.retention-upgrade .scrollable {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.retention-upgrade .scrollable::-webkit-scrollbar {
  width: 0;
}

.retention-upgrade .sidebar {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 14px 88px 0;
}

.retention-upgrade .content {
  padding: 16px 4px 88px 0;
}

.retention-upgrade .card {
  background: #fff;
  border: 1px solid rgba(255, 255, 255, 0.78);
  border-radius: 12px;
  box-shadow: 3px 3px 12px rgba(82, 100, 167, 0.12), inset 0 -0.19px 1.62px rgba(255, 255, 255, 0.9);
}

.retention-upgrade .section-title,
.retention-upgrade .business-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.retention-upgrade .section-title h2,
.retention-upgrade .business-title h2 {
  font-size: 18px;
  line-height: 24px;
  margin: 0;
  padding-left: 11px;
  position: relative;
  font-weight: 600;
}

.retention-upgrade .business-title h2 {
  display: flex;
  align-items: baseline;
  gap: 0;
}

.retention-upgrade .section-title h2::before,
.retention-upgrade .business-title h2::before {
  content: "";
  position: absolute;
  left: 0;
  top: 4px;
  width: 5px;
  height: 16px;
  border-radius: 4px;
  background: linear-gradient(180deg, #025cea 0%, #07a6fc 100%);
}

.retention-upgrade .business-title h2 small {
  color: rgba(23, 32, 77, 0.7);
  font-size: 15px;
  line-height: 21px;
  font-weight: 400;
  margin-left: -3px;
}

.retention-upgrade .privacy-button {
  width: 22px;
  height: 22px;
  padding: 2px;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.retention-upgrade .privacy-button img {
  display: block;
  width: 18px;
  height: 18px;
}

.retention-upgrade .customer {
  height: 120px;
  padding: 14px 16px;
  border-radius: 16px;
}

.retention-upgrade .customer-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.retention-upgrade .customer-avatar {
  width: 52px;
  height: 52px;
}

.retention-upgrade .customer-info>div:first-child {
  display: flex;
  align-items: center;
  gap: 9px;
}

.retention-upgrade .customer-info b {
  font-size: 18px;
  line-height: 24px;
  font-weight: 500;
}

.retention-upgrade .customer-info span {
  font-size: 15px;
  line-height: 21px;
  color: #7e849f;
  font-weight: 400;
}

.retention-upgrade .tags {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.retention-upgrade .tags em {
  font-style: normal;
  font-size: 14px;
  line-height: 20px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
  white-space: nowrap;
}

.retention-upgrade .tags em:first-child {
  color: #5907fc;
  background: #f0edff;
}

.retention-upgrade .tags em:last-child {
  color: #025cea;
  background: #eaf2ff;
}

.retention-upgrade .family {
  padding: 14px 16px;
  background: linear-gradient(154deg, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0.6) 97%);
}

.retention-upgrade .family-total {
  margin-top: 14px;
  padding: 10px 12px;
  border: 1px solid #dce8ff;
  border-radius: 10px;
  color: #7e849f;
  font-size: 15px;
  line-height: 21px;
  background: #f6f9ff;
  display: grid;
  gap: 6px;
}

.retention-upgrade .family-total div {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 16px;
}

.retention-upgrade .family-total b {
  color: #17204d;
  font-size: 16px;
  line-height: 22px;
  font-weight: 500;
  white-space: nowrap;
}

.retention-upgrade .family-total span,
.retention-upgrade .person-line span,
.retention-upgrade .person-detail span {
  font-weight: 400;
}

.retention-upgrade .person {
  width: 100%;
  margin-top: 10px;
  padding: 10px;
  border: 1px solid #dce8ff;
  border-radius: 10px;
  background: #fff;
  text-align: left;
  color: #17204d;
  cursor: pointer;
}

.retention-upgrade .person-head,
.retention-upgrade .person-line {
  display: flex;
  align-items: center;
}

.retention-upgrade .member-avatar {
  width: 30px;
  height: 30px;
  margin-right: 6px;
}

.retention-upgrade .person-head b {
  font-size: 16px;
  line-height: 22px;
  font-weight: 500;
}

.retention-upgrade .person-head i {
  margin-left: 5px;
  padding: 2px 4px;
  border: 1px solid #025cea;
  border-radius: 2px;
  background: transparent;
  color: #025cea;
  font-size: 12px;
  line-height: 16px;
  font-style: normal;
  font-weight: 400;
}

.retention-upgrade .direction {
  width: 14px;
  height: 14px;
  margin-left: auto;
  transition: transform 0.2s;
}

.retention-upgrade .direction.collapsed,
.retention-upgrade .down {
  transform: rotate(180deg);
}

.retention-upgrade .person-line {
  justify-content: space-between;
  margin-top: 6px;
  font-size: 15px;
  line-height: 21px;
  color: #7e849f;
}

.retention-upgrade .person-line strong {
  color: #17204d;
  font-size: 16px;
  line-height: 22px;
  font-weight: 500;
  white-space: nowrap;
}

.retention-upgrade .person-detail {
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px dashed #d9e3f7;
  display: grid;
  gap: 12px;
  font-size: 15px;
  line-height: 21px;
}

.retention-upgrade .person-detail div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.retention-upgrade .person-detail span {
  color: #8793b3;
}

.retention-upgrade .person-detail b {
  font-weight: 500;
}

.retention-upgrade .person-detail .person-holder {
  flex-direction: row;
  align-items: baseline;
  gap: 8px;
  white-space: nowrap;
}

.retention-upgrade .metric-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.retention-upgrade .metric {
  height: 92px;
  padding: 14px 16px;
  border-radius: 16px;
  color: #fff;
  position: relative;
  overflow: hidden;
}

.retention-upgrade .metric-heading {
  display: flex;
  align-items: baseline;
  gap: 0;
  width: fit-content;
}

.retention-upgrade .metric-heading span {
  font-size: 15px;
  line-height: 20px;
  font-weight: 400;
}

.retention-upgrade .metric-heading small {
  font-size: 15px;
  line-height: 21px;
  font-weight: 400;
  opacity: 0.7;
  margin-left: -3px;
}

.retention-upgrade .metric-visibility {
  position: absolute;
  z-index: 2;
  top: 11px;
  right: 14px;
  width: 24px;
  height: 24px;
  padding: 2px;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.retention-upgrade .metric-visibility img {
  display: block;
  width: 20px;
  height: 20px;
  filter: brightness(0) invert(1);
}

.retention-upgrade .metric strong {
  display: block;
  margin-top: 9px;
  font-family: "DIN Alternate Local", sans-serif;
  font-size: 26px;
  line-height: 32px;
  font-weight: 700;
  font-synthesis: none;
}

.retention-upgrade .metric>img {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 44px;
  height: 44px;
  object-fit: contain;
}

.retention-upgrade .metric.empty,
.retention-upgrade .empty-value {
  cursor: help;
}

.retention-upgrade .metric-0 {
  background: linear-gradient(180deg, #31a0ff 0%, #3bc1ff 99%);
  box-shadow: inset 0 -6px 8px rgba(142, 208, 255, 0.44);
}

.retention-upgrade .metric-1 {
  background: linear-gradient(180deg, #4980ff 0%, #83b0ff 97%);
  box-shadow: inset 0 -6px 8px rgba(240, 246, 255, 0.17);
}

.retention-upgrade .metric-2 {
  background: linear-gradient(181deg, #7274ff 28%, #899cff 100%);
  box-shadow: inset 0 -6px 8px rgba(240, 246, 255, 0.17);
}

.retention-upgrade .metric-3 {
  background: linear-gradient(180deg, #3a8cff 0%, #47a9ff 99%);
  box-shadow: inset 0 -6px 8px rgba(142, 208, 255, 0.44);
}

.retention-upgrade .metric-4 {
  background: linear-gradient(180deg, #2868ff 0%, #669eff 100%);
  box-shadow: inset 0 -6px 8px rgba(240, 246, 255, 0.17);
}

.retention-upgrade .metric-5 {
  background: linear-gradient(180deg, #008aff 0%, #00aeff 99%);
  box-shadow: inset 0 -6px 8px rgba(142, 208, 255, 0.44);
}

.retention-upgrade .business {
  padding: 14px 16px;
  margin-bottom: 16px;
  position: relative;
  box-shadow: none;
}

.retention-upgrade .business-title p {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  color: #8793b1;
  font-size: 14px;
  line-height: 20px;
  font-weight: 400;
}

.retention-upgrade .business-title p img {
  width: 16px;
  height: 16px;
}

.retention-upgrade .status-badge {
  position: absolute;
  right: 0;
  top: 0;
  width: 55px;
  height: 22px;
  display: block;
}

.retention-upgrade .premium {
  // min-height: 147px;
}

.retention-upgrade .premium-cols {
  display: grid;
  grid-template-columns: 2fr 1fr;
  margin-top: 14px;
}

.retention-upgrade .premium-cols h3 {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  font-size: 16px;
  line-height: 22px;
  font-weight: 500;
}

.retention-upgrade .premium-cols h3 img,
.retention-upgrade .data-row span img {
  width: 16px;
  height: 16px;
  vertical-align: middle;
}

.retention-upgrade .data-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin-top: 12px;
}

.retention-upgrade .data-row>div,
.retention-upgrade .short-term>div {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.retention-upgrade .premium-cols span,
.retention-upgrade .equation span,
.retention-upgrade .payout-summary>div>span,
.retention-upgrade .formula span {
  font-size: 15px;
  line-height: 21px;
  color: #7e849f;
  font-weight: 400;
}

.retention-upgrade .premium-cols b,
.retention-upgrade .equation b,
.retention-upgrade .payout b,
.retention-upgrade .formula b {
  font-family: "DIN Alternate Local", sans-serif;
  font-size: 20px;
  line-height: 24px;
  font-weight: 700;
  font-synthesis: none;
}

.retention-upgrade .premium-cols b {
  font-size: 18px;
  line-height: 22px;
}

.retention-upgrade .short-term {
  padding-left: 22px;
  border-left: 1px solid #e2e8f6;
}

.retention-upgrade .short-term>div {
  margin-top: 12px;
}

.retention-upgrade .debt-card {
  // min-height: 118px;
  overflow: hidden;
}

.retention-upgrade .equation,
.retention-upgrade .formula {
  display: grid;
  align-items: center;
}

.retention-upgrade .equation {
  grid-template-columns: minmax(0, 1fr) 24px minmax(0, 1fr) 24px minmax(0, 1fr);
  column-gap: 24px;
  margin-top: 16px;
}

.retention-upgrade .formula {
  grid-template-columns: minmax(0, 1.12fr) 24px minmax(0, 1.12fr) 24px minmax(0, 0.85fr) 24px minmax(0, 0.9fr) 24px minmax(0, 0.85fr);
  column-gap: 16px;
}

.retention-upgrade .equation>div,
.retention-upgrade .formula>div {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.retention-upgrade .operator-icon {
  width: 24px;
  height: 24px;
  display: block;
  justify-self: center;
  align-self: center;
  flex: none;
}

.retention-upgrade .link-number {
  color: #0068f4;
}

.retention-upgrade .earnings {
  border: 0;
  border-radius: 12px;
  padding: 14px 16px;
  .earnings-preview { color: #995300; font-size: 13px; }
  .earnings-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px 16px;
    margin-top: 12px;
  }
  .earnings-item {
    display: flex;
    flex-direction: column;
    gap: 8px;
    color: #7e849f;
    font-size: 16px;
    line-height: 22px;
    > span { display: flex; align-items: center; gap: 6px; }
    b { color: #17204d; font: 700 20px/24px "DIN Alternate Local", sans-serif; }
    button { font-size: 14px; line-height: 20px; }
    .payout-amount-detail { flex-wrap: wrap; max-width: 100%; }
  }
  .earnings-future {
    margin-top: 12px;
    border-top: 1px solid #ebedf0;
    padding-top: 12px;
    p { margin: 0; font-size: 15px; line-height: 21px; }
  }
  @media (max-width: 900px) {
    .earnings-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
}

.retention-upgrade .payout-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-top: 14px;
}

.retention-upgrade .payout-summary>div {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.retention-upgrade .payout-summary p {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 「敬请期待」占位：小号浅灰，区别于真实金额的大号加粗深蓝 */
.retention-upgrade .payout-summary .payout-placeholder {
  font-size: 14px;
  line-height: 20px;
  font-weight: 400;
  color: #9aa4b2;
}

.retention-upgrade .payout-summary button,
.retention-upgrade .payout a,
.retention-upgrade .payout-details a {
  padding: 0;
  border: 0;
  background: none;
  color: #0767f6;
  font-size: 13px;
  line-height: 18px;
  cursor: pointer;
  text-decoration: none;
}

.retention-upgrade .payout-summary button img,
.retention-upgrade .payout-summary a img {
  width: 14px;
  height: 14px;
  vertical-align: middle;
}

.retention-upgrade .payout-details {
  position: relative;
  margin-top: 12px;
  padding: 14px 12px 12px;
  background: linear-gradient(180deg, #f0f5ff 0%, #f6fbff 97%);
  border-radius: 12px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
}

.retention-upgrade .payout-details::before {
  content: "";
  position: absolute;
  left: 102px;
  top: -7px;
  border-right: 8px solid transparent;
  border-bottom: 8px solid #f0f5ff;
  border-left: 8px solid transparent;
}

.retention-upgrade .payout-details>div {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.retention-upgrade .payout-details span img {
  width: 16px;
  height: 16px;
  vertical-align: middle;
}

.retention-upgrade .payout-details a img {
  width: 14px;
  height: 14px;
  vertical-align: middle;
}

.retention-upgrade .payout-details span {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #7e849f;
  font-size: 15px;
  line-height: 21px;
  font-weight: 400;
  white-space: nowrap;
}

.retention-upgrade .payout-details b {
  font-size: 18px;
  line-height: 22px;
}

.retention-upgrade .surrender {
  min-height: 138px;
}

.retention-upgrade .surrender .business-title button {
  height: 40px;
  padding: 0 24px;
  border: 0;
  border-radius: 8px;
  background: #025cea;
  color: #fff;
  font-size: 15px;
  cursor: pointer;
}

.retention-upgrade .formula-scroll {
  margin-top: 16px;
  overflow-x: visible;
}

.retention-upgrade .formula span,
.retention-upgrade .formula b {
  white-space: nowrap;
}

.retention-upgrade .actions {
  height: calc(72px + env(safe-area-inset-bottom));
  padding: 12px 0 calc(12px + env(safe-area-inset-bottom));
  display: flex;
  justify-content: center;
  gap: 12px;
  background: linear-gradient(180deg, rgba(244, 247, 252, 0.2) 0%, #fff 100%);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 4;
}

.retention-upgrade .actions button {
  height: 48px;
  min-width: 103px;
  padding: 0 22px;
  border: 1px solid #025cea;
  border-radius: 8px;
  background: #fff;
  color: #025cea;
  font-size: 18px;
  line-height: 24px;
  font-weight: 500;
  cursor: pointer;
}

.retention-upgrade .actions .primary {
  background: #025cea;
  color: #fff;
}

.retention-upgrade .toast {
  position: fixed;
  z-index: 20;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  padding: 12px 18px;
  border-radius: 8px;
  background: rgba(23, 32, 77, 0.92);
  color: #fff;
}

.retention-upgrade .fade-enter-active,
.retention-upgrade .fade-leave-active {
  transition: opacity 0.2s;
}

.retention-upgrade .fade-enter,
.retention-upgrade .fade-leave-to {
  opacity: 0;
}

.retention-upgrade .rotate-tip {
  display: none;
}

@media (min-width: 1100px) {
  .retention-upgrade .workspace {
    width: 100%;
    max-width: 1194px;
    align-self: center;
    grid-template-columns: 264px minmax(0, 1fr);
    gap: 16px;
  }

  .retention-upgrade .navbar {
    width: 100%;
    max-width: 1194px;
    margin: auto;
  }

  .retention-upgrade .metric {
    height: 96px;
  }
}

@media (max-width: 900px) {
  .retention-upgrade .workspace {
    grid-template-columns: 224px minmax(0, 1fr);
    gap: 10px;
    padding-right: 14px;
    padding-left: 14px;
  }

  .retention-upgrade .metric-grid {
    gap: 8px;
  }

  .retention-upgrade .metric {
    padding: 12px 10px;
  }

  .retention-upgrade .metric strong {
    font-size: 20px;
  }

  .retention-upgrade .payout-details {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 700px) {
  .retention-upgrade.app-shell {
    min-width: 0;
  }

  .retention-upgrade .statusbar {
    padding-right: 10px;
    padding-left: 10px;
  }

  .retention-upgrade .navbar {
    height: auto;
    padding: 8px 12px 10px;
    display: block;
  }

  .retention-upgrade .nav-primary {
    gap: 10px;
  }

  .retention-upgrade .image-button,
  .retention-upgrade .image-button img {
    width: 22px;
    height: 22px;
  }

  .retention-upgrade .tabs {
    height: 34px;
    flex: 1;
  }

  .retention-upgrade .tabs button {
    height: 34px;
    flex: 1;
    padding: 0 8px;
    font-size: 14px;
  }

  .retention-upgrade .workspace {
    display: block;
    padding: 16px 10px 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .retention-upgrade .scrollable {
    min-height: auto;
    overflow: visible;
  }

  .retention-upgrade .sidebar {
    gap: 12px;
    padding: 0;
  }

  .retention-upgrade .content {
    margin-top: 12px;
    padding: 0 0 76px;
  }

  .retention-upgrade .customer {
    height: auto;
    min-height: 120px;
  }

  .retention-upgrade .family {
    padding-right: 14px;
    padding-left: 14px;
  }

  .retention-upgrade .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-bottom: 12px;
  }

  .retention-upgrade .metric {
    height: 86px;
    padding: 12px;
  }

  .retention-upgrade .metric span,
  .retention-upgrade .metric small {
    font-size: 13px;
  }

  .retention-upgrade .metric strong {
    margin-top: 7px;
    font-size: 22px;
    line-height: 28px;
  }

  .retention-upgrade .business {
    margin-bottom: 12px;
    padding: 12px;
  }

  .retention-upgrade .business-title h2,
  .retention-upgrade .section-title h2 {
    font-size: 16px;
    line-height: 22px;
  }

  .retention-upgrade .business-title h2::before,
  .retention-upgrade .section-title h2::before {
    top: 3px;
  }

  .retention-upgrade .business-title h2 small {
    font-size: 14px;
  }

  .retention-upgrade .premium {
    min-height: 0;
  }

  .retention-upgrade .premium .business-title {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }

  .retention-upgrade .business-title p {
    font-size: 12px;
    line-height: 18px;
  }

  .retention-upgrade .premium-cols {
    grid-template-columns: 1fr;
  }

  .retention-upgrade .short-term {
    margin-top: 14px;
    padding-top: 12px;
    padding-left: 0;
    border-top: 1px solid #e2e8f6;
    border-left: 0;
  }

  .retention-upgrade .equation {
    grid-template-columns: minmax(0, 1fr) 24px minmax(0, 1fr) 24px minmax(0, 1fr);
    column-gap: 8px;
  }

  .retention-upgrade .equation span,
  .retention-upgrade .formula span,
  .retention-upgrade .payout-summary>div>span,
  .retention-upgrade .premium-cols span {
    font-size: 13px;
    line-height: 18px;
  }

  .retention-upgrade .equation b,
  .retention-upgrade .formula b,
  .retention-upgrade .payout b,
  .retention-upgrade .premium-cols b {
    font-size: 18px;
    line-height: 22px;
  }

  .retention-upgrade .payout-summary {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .retention-upgrade .payout-details {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .retention-upgrade .payout-details::before {
    left: 52px;
  }

  .retention-upgrade .payout-details>div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 10px;
  }

  .retention-upgrade .payout-details b {
    font-size: 17px;
  }

  .retention-upgrade .formula-scroll {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: thin;
  }

  .retention-upgrade .formula {
    min-width: 650px;
  }

  .retention-upgrade .surrender {
    min-height: 0;
  }

  .retention-upgrade .surrender .business-title button {
    height: 36px;
    padding: 0 12px;
    font-size: 14px;
  }

  .retention-upgrade .actions {
    height: 64px;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 6px;
    padding: 10px 8px;
    display: grid;
  }

  .retention-upgrade .actions button,
  .retention-upgrade .actions .primary {
    min-width: 0;
    height: 44px;
    padding: 0 3px;
    font-size: 12px;
    line-height: 18px;
  }
}

/* V2 — latest MasterGo overview deltas */
.retention-upgrade .navbar {
  justify-content: flex-start;
}

.retention-upgrade .privacy-button {
  width: 22px;
  height: 22px;
  padding: 2px;
}

.retention-upgrade .privacy-button img {
  width: 18px;
  height: 18px;
}

.retention-upgrade .customer-name {
  display: flex;
  align-items: center;
  gap: 8px;
}

.retention-upgrade .complaint-button {
  width: 22px;
  height: 22px;
  padding: 1px;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.retention-upgrade .complaint-button img {
  display: block;
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.retention-upgrade .metric-visibility {
  width: 20px;
  height: 20px;
  top: 12px;
  right: 14px;
  padding: 2px;
}

.retention-upgrade .metric-visibility img {
  width: 16px;
  height: 16px;
  filter: none;
}

.retention-upgrade .debt-groups {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 1px minmax(0, 1fr);
  align-items: stretch;
  gap: 16px;
  margin-top: 12px;
}

.retention-upgrade .debt-divider {
  width: 1px;
  background: #ebedf0;
}

.retention-upgrade .debt-group {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.retention-upgrade .debt-total,
.retention-upgrade .debt-breakdown>div {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.retention-upgrade .debt-total span,
.retention-upgrade .debt-breakdown span {
  color: #7e849f;
  font-size: 15px;
  line-height: 21px;
  font-weight: 400;
}

.retention-upgrade .debt-total b,
.retention-upgrade .debt-breakdown b {
  font-family: "DIN Alternate Local", sans-serif;
  font-weight: 700;
  font-synthesis: none;
}

.retention-upgrade .debt-total b {
  font-size: 20px;
  line-height: 24px;
}

.retention-upgrade .debt-breakdown b {
  color: #17204d;
  font-size: 18px;
  line-height: 22px;
}

.retention-upgrade .debt-breakdown {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 24px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 10px;
  border: 1px solid #dce8ff;
  border-radius: 10px;
  background: #f6f9ff;
}

@media (min-width: 701px) {
  .retention-upgrade .workspace {
    grid-template-columns: 246px minmax(0, 1fr);
    gap: 16px;
    padding: 0 24px;
  }

  .retention-upgrade .sidebar {
    margin-right: -24px;
    margin-left: -24px;
    padding-right: 24px;
    padding-left: 24px;
  }

  .retention-upgrade .content {
    padding-right: 0;
  }

  .retention-upgrade .customer {
    height: auto;
    flex: none;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .retention-upgrade .customer-row {
    margin-top: 0;
  }

  .retention-upgrade .customer-info {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .retention-upgrade .customer-info>div:first-child {
    gap: 8px;
  }

  .retention-upgrade .customer .tags {
    margin-top: 0;
  }

  .retention-upgrade .customer .family-total {
    margin-top: 0;
  }

  .retention-upgrade .family-total {
    gap: 8px;
  }

  .retention-upgrade .family-total div {
    gap: 6px;
  }

  .retention-upgrade .family .person:first-of-type {
    margin-top: 12px;
  }

  .retention-upgrade .metric {
    height: 90px;
  }

  .retention-upgrade .debt-card {
    // min-height: 201px;
  }

  .retention-upgrade .formula {
    grid-template-columns: minmax(0, 1.1fr) 24px minmax(0, 1.1fr) 24px minmax(0, .85fr) 24px minmax(0, .85fr);
  }
}

.retention-upgrade .navbar {
  justify-content: space-between;
  gap: 20px
}

.retention-upgrade .tabs button {
  font-size: 16px;
  line-height: 22px;
  padding: 0 16px
}

.retention-upgrade .tabs.is-calculating button {
  position: relative;
  font-size: 18px;
  line-height: 24px;
  padding: 0 20px
}

.retention-upgrade .tabs.is-calculating button+button::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  width: 1px;
  height: 16px;
  background: #b5bace
}

.retention-upgrade .retention-shortcuts {
  display: flex;
  align-items: center;
  gap: 20px
}

.retention-upgrade .retention-shortcuts button {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: 0;
  background: none;
  color: #17204d;
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer
}

.retention-upgrade .retention-shortcuts img {
  width: 24px;
  height: 24px;
  flex: none
}

.retention-upgrade .retention-shortcuts .retention-stay {
  width: 99px;
  height: 36px;
  flex: none
}

.retention-upgrade .retention-shortcuts .retention-stay img {
  display: block;
  width: 99px;
  height: 36px
}

.retention-upgrade .retention-result-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: 0;
  border-radius: 8px;
  background: linear-gradient(180deg, #2d55ff, #91a9ff);
  color: #fff;
  font-size: 14px;
  line-height: 20px;
  cursor: pointer
}

.retention-upgrade .retention-result-tab img {
  width: 16px;
  height: 16px
}

.retention-upgrade .retention-result-tabs {
  display: flex;
  align-items: center;
  gap: 12px
}

.retention-upgrade .retention-result-navigation,
.retention-upgrade .retention-result-tools {
  display: flex;
  align-items: center;
  gap: 20px
}

.retention-upgrade .is-loan-navigation .retention-result-tools {
  order: -1
}

.retention-upgrade .retention-result-tools {
  gap: 16px;
  flex: none
}

.retention-upgrade .retention-result-tools button {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: 0;
  background: none;
  color: #17204d;
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer
}

.retention-upgrade .retention-result-tools .retention-more>img {
  width: 24px;
  height: 24px;
  flex: none
}

.retention-upgrade .retention-result-tools .retention-more>.more-arrow {
  width: 16px;
  height: 16px;
  margin-left: 4px
}

.retention-upgrade .retention-result-tools .retention-stay,
.retention-upgrade .retention-result-tools .retention-stay>img {
  display: block;
  width: 99px;
  height: 36px;
  flex: none
}

.retention-upgrade .retention-result-tab.inactive {
  background: rgba(255, 255, 255, .4);
  color: #576999
}

.retention-upgrade .retention-result-tab-label,
.retention-upgrade .retention-result-tab-close {
  display: flex;
  align-items: center;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer
}

.retention-upgrade .retention-result-tab-close {
  justify-content: center;
  width: 16px;
  height: 16px
}

.retention-upgrade .toast.modal-feedback {
  z-index: 20001
}

.retention-upgrade .sidebar,
.retention-upgrade .content {
  padding-top: var(--pad-content-gap, 12px);
  padding-bottom: 24px
}

.retention-upgrade .policy-detail-page,
.retention-upgrade .surrender-results-page {
  padding-top: var(--pad-content-gap, 12px)
}

.retention-upgrade .family-total div {
  justify-content: space-between
}

.retention-upgrade .metric-heading span {
  font-weight: 500;
  line-height: 22px
}

.retention-upgrade .premium-cols {
  grid-template-columns: 1fr 1fr
}

.retention-upgrade .premium .data-row {
  grid-template-columns: 1fr
}

.retention-upgrade .short-term {
  padding-left: 16px
}

.retention-upgrade .retention-premium-amount {
  display: flex;
  align-items: baseline;
  gap: 8px;
  white-space: nowrap
}

.retention-upgrade .retention-premium-amount>b {
  font-family: "DIN Alternate Local", sans-serif;
  font-size: 20px;
  line-height: 24px;
  font-weight: 700;
  font-synthesis: none
}

.retention-upgrade .retention-premium-amount>span {
  font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 15px;
  line-height: 21px;
  font-weight: 400;
  color: #7e849f
}

.retention-upgrade .retention-loan-amount {
  display: flex;
  align-items: center;
  gap: 8px
}

.retention-upgrade .retention-loan-amount button {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: 0;
  background: none;
  color: #025cea;
  font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 13px;
  line-height: 18px;
  font-weight: 400;
  cursor: pointer
}

.retention-upgrade .retention-loan-amount button img {
  width: 16px;
  height: 16px
}

.retention-upgrade .payout-details>div>span,
.retention-upgrade .short-term h3 {
  display: flex;
  align-items: center;
  gap: 4px
}

.retention-upgrade .retention-future-label {
  display: flex;
  align-items: center;
  gap: 6px
}

.retention-upgrade .actions button {
  padding-right: 24px;
  padding-left: 24px
}

.retention-upgrade .actions.detail-actions {
  position: static;
  flex: none;
  box-sizing: border-box;
  height: auto;
  padding-block: 14px calc(14px + env(safe-area-inset-bottom));
  display: flex;
  justify-content: center
}

.retention-upgrade .actions.detail-actions button {
  flex: none
}

.retention-upgrade .actions.detail-actions button:last-child:not(.primary ~ button) {
  background: #025cea;
  color: #fff;
}

.retention-upgrade .payout-details {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  padding: 16px
}

.retention-upgrade .payout-details::before {
  left: var(--payout-pointer-left, calc((100% + 24px)/3 + 42px))
}

.retention-upgrade .payout-details>div {
  min-width: 0;
  gap: 4px
}

.retention-upgrade .payout-details span {
  font-size: 16px;
  line-height: 22px;
  white-space: normal
}

.retention-upgrade .payout-summary>div>span {
  font-size: 16px;
  line-height: 22px
}

.retention-upgrade .payout-summary button,
.retention-upgrade .payout-summary a,
.retention-upgrade .payout-detail-link,
.retention-upgrade .payout-received-detail {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #025cea;
  font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 13px;
  line-height: 18px;
  font-weight: 400;
  white-space: nowrap
}

.retention-upgrade .payout-summary button img,
.retention-upgrade .payout-summary a img,
.retention-upgrade .payout-detail-link img,
.retention-upgrade .payout-received-detail img {
  width: 16px;
  height: 16px;
  flex: none
}

.retention-upgrade .payout-amount-detail {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  align-self: flex-start;
  white-space: nowrap
}

.retention-upgrade .payout-detail-link {
  flex: none;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer
}

@media(max-width:900px) {
  .retention-upgrade .retention-shortcuts {
    gap: 8px
  }

  .retention-upgrade .retention-shortcuts button {
    font-size: 13px
  }

  .retention-upgrade .retention-premium-amount {
    flex-wrap: wrap;
    white-space: normal
  }
}

@media(max-width:980px) {
  .retention-upgrade .navbar.with-result-tools {
    flex-wrap: wrap;
    height: auto
  }

  .retention-upgrade .with-result-tools .retention-result-navigation {
    width: 100%;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 12px
  }
}

@media(max-width:700px) {
  .retention-upgrade .navbar {
    display: flex;
    flex-wrap: wrap;
    gap: 12px
  }

  .retention-upgrade .retention-shortcuts {
    width: 100%;
    justify-content: space-between
  }

  .retention-upgrade .sidebar,
  .retention-upgrade .content {
    padding-top: 0
  }

  .retention-upgrade .premium-cols {
    grid-template-columns: 1fr
  }

  .retention-upgrade .short-term {
    padding-left: 0
  }

  .retention-upgrade .customer {
    min-height: 0
  }

  .retention-upgrade .actions {
    grid-template-columns: repeat(auto-fit, minmax(55px, 1fr))
  }

  .retention-upgrade .actions button {
    padding-right: 3px;
    padding-left: 3px
  }
}

@media(max-width:700px) {
  .retention-upgrade .payout-details {
    grid-template-columns: 1fr
  }

  .retention-upgrade .payout-details::before {
    left: 52px
  }

  .retention-upgrade .payout-details>div {
    display: flex
  }

  .retention-upgrade .payout-summary>div>span {
    font-size: 16px
  }
}

/* 概览页信息标签与金额统一显式居左：避免宿主项目全局 text-align:center 把它们带偏（金额卡、保费、欠款、给付金等） */
.retention-upgrade .metric-heading,
.retention-upgrade .metric strong,
.retention-upgrade .premium-cols h3,
.retention-upgrade .premium-cols span,
.retention-upgrade .premium-cols b,
.retention-upgrade .data-row>div,
.retention-upgrade .short-term>div,
.retention-upgrade .retention-premium-amount,
.retention-upgrade .debt-total,
.retention-upgrade .debt-total span,
.retention-upgrade .debt-breakdown>div,
.retention-upgrade .retention-loan-amount,
.retention-upgrade .payout-summary>div,
.retention-upgrade .payout-summary p,
.retention-upgrade .payout-summary span,
.retention-upgrade .payout-summary b,
.retention-upgrade .payout-details>div,
.retention-upgrade .payout-details span,
.retention-upgrade .payout-details b,
.retention-upgrade .payout-amount-detail {
  text-align: left;
}

/* 概览页所有文本元素（含客户信息、家庭保障、卡片标题）统一显式居左，优先级高于宿主全局标签居中规则 */
.retention-upgrade .workspace div,
.retention-upgrade .workspace h2,
.retention-upgrade .workspace h3,
.retention-upgrade .workspace p,
.retention-upgrade .workspace span,
.retention-upgrade .workspace small,
.retention-upgrade .workspace b,
.retention-upgrade .workspace strong,
.retention-upgrade .workspace em,
.retention-upgrade .workspace i,
.retention-upgrade .workspace button {
  text-align: left;
}

/* 嵌入宿主 base-layout 时：高度交给父容器，去掉自身顶部安全区（宿主头部已处理），避免双层头部与整体溢出 */
.retention-upgrade.app-shell.app-embedded {
  height: 100%;
  min-height: 0;
  padding-top: 0;
}

/* 保费明细：标题行(险种+已交保费合计) / 大号金额 / 灰色说明，两栏均分 + 中间竖线 */
.retention-upgrade .premium-cols {
  grid-template-columns: 1fr 1fr;
  margin-top: 12px;
}

.retention-upgrade .premium-cols .long-term,
.retention-upgrade .premium-cols .short-term {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.retention-upgrade .premium-cols h3 {
  gap: 6px;
  font-size: 16px;
  line-height: 22px;
  font-weight: 500;
  color: #17204d;
}

.retention-upgrade .premium-cols .premium-sub {
  font-size: 15px;
  line-height: 22px;
  font-weight: 400;
  color: #7e849f;
}

.retention-upgrade .premium-cols .premium-note {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 400;
  color: #7e849f;
  white-space: normal;
}

.retention-upgrade .premium-cols .retention-premium-amount {
  display: block;
  margin-top: 2px;
  white-space: nowrap;
}

.retention-upgrade .premium-cols .retention-premium-amount>b {
  font-size: 20px;
  line-height: 24px;
  font-weight: 700;
  color: #17204d;
}

.retention-upgrade .premium-cols .short-term {
  padding-left: 24px;
  border-left: 1px solid #e2e8f6;
}

@media (max-width: 700px) {
  .retention-upgrade .premium-cols .short-term {
    padding-left: 0;
    border-left: 0;
  }
}
</style>


<!--
  SurrenderResults.vue —— 测算结果页（退保 / 复效 / 贷款）
  职责：根据 type 展示对应测算结果：可用保单列表、需贷款授权保单、不符合条件保单、汇总金额与说明；
        字段/汇总数据取自 data/retention.js 与 data/loanCalculation.js，保单卡片复用 PolicyHeader/PolicyFields。
  props：
    - policies: Array，参与测算的保单列表（必填）
    - type: String，测算类型 surrender/reinstatement/loan，默认 'surrender'
    - scenario: Object，演示场景数据（预览用），默认 null
  emits：无直接 emit；内部 PrivacyToggle 与 PolicyFields 自行处理交互
  被引入：App.vue（测算结果 tab 下 <SurrenderResults ... />）。
-->
<template>
  <main class="surrender-results-page" :class="{'is-reinstatement':type==='reinstatement'}">
    <section class="result-panel">
      <header class="result-panel-head"><div class="result-heading"><h1>{{ pageTitle }} <small>（单位：元）</small></h1><PrivacyToggle :masked="privacyMasked" @toggle="togglePrivacy" /></div><p>* 测算内容仅供参考，具体以实际申请页面显示为准</p></header>
      <div class="result-panel-body">
        <article v-for="policy in eligiblePolicies" :key="entryKey(policy)" class="result-policy">
          <!-- 主险可测：完整主险卡片（保单号 + 险种名 + 字段）；不可测：仅保留顶部保单号 -->
          <template v-if="mainEligible(policy)">
            <PolicyHeader :policy="resultHeader(policy)" :privacy-masked="false" :expandable="false" :show-product-tag="type!=='surrender'" :show-duration="type==='surrender'" :show-status="type==='surrender'" :show-responsibility="type==='surrender'" :notice="type==='surrender'&&!!sample(policy).termination" @notice="$emit('notice',policy.number)" @responsibility="$emit('responsibility',$event)" @feedback="$emit('feedback',$event)" />
            <PolicyFields :fields="visibleCalculationFields(summaryFields(policy).concat(detailFields(policy)))" :privacy-masked="privacyMasked" :context="fieldContext(policy,'main')" :tip-context="tipContext(policy,'main')" />
          </template>
          <PolicyHeader v-else :policy="resultHeader(policy)" number-only :privacy-masked="false" :expandable="false" :show-duration="false" :show-status="false" :show-responsibility="false" :show-product-tag="false" />
          <!-- 附险：只渲染可测单元，各自取自己的测算数据 -->
          <section v-for="entry in addonUnits(policy)" :key="entry.unit.number" class="addon-card">
            <PolicyHeader :policy="resultAddon(policy,entry.unit,entry.index)" addon :privacy-masked="false" :show-status="type!=='reinstatement'" :show-responsibility="type!=='reinstatement'" :expandable="false" @responsibility="$emit('responsibility',$event)" @feedback="$emit('feedback',$event)" />
            <PolicyFields :fields="visibleCalculationFields(addonFields(policy,entry.unit,entry.index).concat(addonDetailFields(policy,entry.unit,entry.index)))" :privacy-masked="privacyMasked" :context="fieldContext(policy,'addon-'+entry.index)" :tip-context="tipContext(policy,'addon',entry.unit,entry.index)" />
          </section>
        </article>
        <div v-if="type==='surrender'" class="result-total is-surrender-total"><div class="result-total-leading"><strong>{{ totalTitle }}</strong><b class="result-actual">{{ totals.actual }}</b></div><div class="result-total-formula"><div v-for="item in totalItems.slice(1)" :key="item.label" class="result-total-term"><img :src="icons[item.operator]" :alt="operatorLabels[item.operator]"><div class="result-total-value"><span>{{ item.label }}</span><b>{{ item.value }}</b></div></div></div></div>
        <div v-else class="result-total"><strong>{{ totalTitle }}</strong><template v-for="(item,index) in totalItems" :key="item.label"><img v-if="index" :src="icons[item.operator]" :alt="operatorLabels[item.operator]"><div><span v-if="item.label">{{ item.label }}</span><b :class="{'result-actual':index===0}">{{ item.value }}</b></div></template></div>
        <div v-if="type==='loan'" class="loan-other-total"><span>其他未勾选保单贷款本息未还合计</span><b>{{ totals.other }}</b></div>
      </div>
    </section>
    <section v-if="type==='loan'&&authorizationPolicies.length" class="result-panel ineligible-panel">
      <header class="result-panel-head"><div class="result-heading"><h2>需贷款授权保单</h2><PrivacyToggle :masked="authorizationPrivacyMasked" @toggle="toggleAuthorizationPrivacy" /></div></header>
      <div class="result-panel-body"><article v-for="policy in authorizationPolicies" :key="entryKey(policy)" class="result-policy"><PolicyHeader :policy="policy" :privacy-masked="false" :show-duration="false" :show-status="false" :show-responsibility="false" :expandable="false" @feedback="$emit('feedback',$event)" /><PolicyFields :fields="[{label:'被保险人',value:policy.insured}]" :privacy-masked="authorizationPrivacyMasked" /></article></div>
    </section>
    <section v-if="type==='reinstatement'||type==='loan'" class="result-panel ineligible-panel">
      <header class="result-panel-head">
        <div class="result-heading"><h2>不符合条件保单</h2><PrivacyToggle :masked="ineligiblePrivacyMasked" @toggle="toggleIneligiblePrivacy" /></div>
        <button type="button" class="ineligible-toggle" :aria-expanded="String(ineligibleExpanded)" :aria-label="ineligibleExpanded?'收起不符合条件保单':'展开不符合条件保单'" @click="toggleIneligible">
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M7.528584489477539,4.861835594475098C7.7889375894775394,4.601486161475098,8.21110248947754,4.601486161475098,8.47145558947754,4.861835594475098C8.47145558947754,4.861835594475098,13.80478908947754,10.195231424475097,13.80478908947754,10.195231424475097C14.065122089477539,10.455584524475098,14.065122089477539,10.877749424475098,13.80478908947754,11.138102524475098C13.544456089477539,11.398449424475098,13.12225008947754,11.398449424475098,12.861917089477538,11.138102524475098C12.861917089477538,11.138102524475098,7.999938489477539,6.276060924475098,7.999938489477539,6.276060924475098C7.999938489477539,6.276060924475098,3.138071489477539,11.138102524475098,3.138071489477539,11.138102524475098C2.877718149477539,11.398449424475098,2.4557125294775393,11.398449424475098,2.195363159477539,11.138102524475098C1.935013726477539,10.877749424475098,1.935013726477539,10.455584524475098,2.195363159477539,10.195231424475097C2.195363159477539,10.195231424475097,7.528584489477539,4.861835594475098,7.528584489477539,4.861835594475098Z" fill-rule="evenodd" fill="currentColor" :transform="ineligibleExpanded?'':'rotate(180 8 8)'"/></svg>
        </button>
      </header>
      <div v-show="ineligibleExpanded" class="result-panel-body">
        <template v-if="ineligibleList.length"><article v-for="policy in ineligibleList" :key="entryKey(policy)" class="result-policy"><PolicyHeader :policy="ineligibleHeader(policy)" :privacy-masked="false" :show-duration="type==='loan'" :show-product-tag="type==='loan'" :show-status="false" :show-responsibility="false" :expandable="false" @feedback="$emit('feedback',$event)" /><PolicyFields :fields="ineligibleFields(policy)" :privacy-masked="ineligiblePrivacyMasked" /></article></template>
        <p v-else class="ineligible-empty">暂无不符合条件保单信息</p>
      </div>
    </section>
  </main>
</template>

<script setup>
import { ref, computed } from 'vue'
import { asset } from '../asset'
import PolicyHeader from './PolicyHeader.vue'
import PolicyFields from './PolicyFields.vue'
import PrivacyToggle from './PrivacyToggle.vue'
import { calculationTypes, getSurrenderSample, getCalculationFields, getCalculationSummary, getReinstatementSample, getReinstatementFields, getReinstatementSummary } from '../data/retention'
import { getLoanSample, getLoanFields, getLoanSummary } from '../data/loanCalculation'
import { splitCalcData, unitEligible, policyEligible } from '../utils/calcSplit'
const props = defineProps({ policies: { type: Array, required: true }, allPolicies: { type: Array, default: () => [] }, type: { type: String, default: 'surrender', validator: value => ['surrender','reinstatement','loan'].includes(value) }, scenario: { type: Object, default: null } })
const state = (props.scenario && props.scenario.initialState) || {}
const privacyMasked = ref(state.privacyMasked == null ? true : state.privacyMasked)
// 各模块小眼睛独立控制自己的脱敏，互不影响
const authorizationPrivacyMasked = ref(state.privacyMasked == null ? true : state.privacyMasked)
const ineligiblePrivacyMasked = ref(state.privacyMasked == null ? true : state.privacyMasked)
const ineligibleExpanded = ref(false)
const operatorLabels = { equal:'等于', plus:'加', minus:'减' }
const icons = { equal: asset('合计等于-白底.svg'), plus: asset('合计加-白底.svg'), minus: asset('合计减-白底.svg') }
const alwaysExpanded = true
const pageTitle = computed(() => calculationTypes[props.type].title)
// 按「选中的保单明细列表」分组：贷款 isLoan/isHkFlag/authFlag，复效 isReinst（保留给需授权/不符合条件面板）
const splitData = computed(() => splitCalcData(props.policies, props.type))
// 可测保单：主险或任一附险可测即纳入（保证主险不支持、附险支持时顶部保单号仍显示）
const eligiblePolicies = computed(() => props.policies.filter(policy => policyEligible(policy, props.type)))
// 可测单元：主险 + 可测附险，仅渲染这些卡片
const mainEligible = policy => unitEligible(policy, props.type)
// 可测附险单元（带原始 index，便于按 sample.addons 取对应测算数据）
const addonUnits = policy => (policy.addons || []).map((unit, index) => ({ unit, index })).filter(entry => unitEligible(entry.unit, props.type))
const authorizationPolicies = computed(() => props.type === 'loan' ? splitData.value.needAuth : [])
// 不符合条件保单：接口返回的数组（模拟）。字段与截图一致：
//   policyNo 保单号 / className 险种名称 / insuredName 被保险人 / noReinstdesc 不可符合条件原因。
// 贷款与复效共用同一套字段，不再靠 isLoan/isReinst 本地筛选。
const ineligibleMockList = [
  { policyNo: 'P2020000123003', className: '不可贷款·不可复效·不可退保金测算', insuredName: '郑爽', noReinstdesc: '险种不支持贷款/复效' },
  { policyNo: 'P2022000123004', className: '可贷款·不可复效·可退保金测算', insuredName: '孙丽', noReinstdesc: '保障期满，不支持复效' },
  { policyNo: 'P2019000123006', className: '不可贷款·不可复效·不可退保金测算', insuredName: '冯刚', noReinstdesc: '保单失效，超过申请期限' }
]
const ineligibleList = ref([])
// 点击箭头：加载（模拟）数组并切换展开；真实接口接入点：把下面的模拟赋值换成接口返回数组即可。
function toggleIneligible () {
  if (!ineligibleExpanded.value) loadIneligiblePolicies()
  ineligibleExpanded.value = !ineligibleExpanded.value
}
function loadIneligiblePolicies () {
  // TODO: 真实接口接入点 —— 接口返回数组后赋值，字段：policyNo/className/insuredName/noReinstdesc
  ineligibleList.value = ineligibleMockList.slice()
}
const totals = computed(() => { if (props.scenario && props.scenario.summary) return props.scenario.summary; if (props.type === 'loan') return getLoanSummary(eligiblePolicies.value, props.allPolicies, props.policies); return props.type === 'surrender' ? getCalculationSummary(eligiblePolicies.value) : getReinstatementSummary(eligiblePolicies.value) })
const totalTitle = computed(() => props.type === 'loan' ? '合计贷款本息' : props.type === 'reinstatement' ? '合计金额：' : '合计：')
const totalItems = computed(() => {
  if (props.type === 'loan') return [
    { label:'', value:totals.value.balance }, { label:'贷款本金', value:totals.value.principal, operator:'equal' }, { label:'贷款利息', value:totals.value.interest, operator:'plus' }
  ]
  if (props.type === 'reinstatement') return [
    { label:'', value:totals.value.actual }, { label:'复效金额', value:totals.value.amount, operator:'equal' }, { label:'实际利息', value:totals.value.interest, operator:'plus' }
  ]
  return [
    { label:'', value:totals.value.actual }, { label:'实际退保金', value:totals.value.actualSurrender, operator:'equal' }, { label:'被保人待领取', value:totals.value.receivable, operator:'plus' },
    { label:'暂存金余额', value:totals.value.temporaryBalance, operator:'plus' },
    { label:'保单欠款', value:totals.value.debt, operator:'minus' }
  ]
})
const entryKey = policy => policy.id || policy.number || policy.policyNo
const togglePrivacy = () => { privacyMasked.value = !privacyMasked.value }
const toggleAuthorizationPrivacy = () => { authorizationPrivacyMasked.value = !authorizationPrivacyMasked.value }
const toggleIneligiblePrivacy = () => { ineligiblePrivacyMasked.value = !ineligiblePrivacyMasked.value }
// 数值是否为「有值」：0、空、--、非正常数值均视为无值。
function hasMeaningfulAmount (value) {
  if (value == null || value === '') return false
  const str = String(value).trim().replace(/,/g, '')
  if (!str || str === '--' || str === '-') return false
  const num = Number(str)
  return Number.isFinite(num) && num !== 0
}
// 文档 4.4.3：退保金测算「被保人待领取」「暂存金余额」若没有则不显示此字段。
// 只隐藏字段行；底部合计公式按文档 4.4.3.4（保单欠款为减项），不在此处改动。
const OPTIONAL_SURRENDER_FIELDS = ['被保人待领取', '暂存金余额']
function visibleCalculationFields (fields) {
  return fields.filter(item => !OPTIONAL_SURRENDER_FIELDS.includes(item.label) || hasMeaningfulAmount(item.value))
}
const fieldContext = (policy, part) => 'result.'+props.type+'.'+entryKey(policy)+'.'+part
// 按附险原始 index 取对应测算样例：退保样例带 addons 数组，贷款/复效样例只有单个 addon（回退）
function addonSample (policy, index) {
  const data = sample(policy)
  const list = data && data.addons
  return (Array.isArray(list) && list[index]) || (data && data.addon) || {}
}
function tipContext (policy, part, addonUnit, addonIndex) {
  const data = sample(policy)
  return { page:'result', business:props.type, entryId:entryKey(policy), policyId:addonUnit ? addonUnit.number : policy.number, part, data:addonUnit ? addonSample(policy, addonIndex) : data }
}
const sample = policy => { if (props.type === 'loan') return getLoanSample(policy); return props.type === 'surrender' ? getSurrenderSample(policy) : getReinstatementSample(policy) }
const resultHeader = policy => props.type==='surrender' ? {...policy,product:sample(policy).product || policy.product} : policy
const summaryFields = policy => { if (props.type === 'loan') return getLoanFields(sample(policy)).slice(0,4); return props.type === 'surrender' ? getCalculationFields(policy, sample(policy)) : getReinstatementFields(policy, sample(policy)).slice(0,4) }
const detailFields = policy => { if (props.type === 'loan') return getLoanFields(sample(policy)).slice(4); return props.type === 'surrender' ? [] : getReinstatementFields(policy, sample(policy)).slice(4) }
const resultAddon = (policy, addonUnit, addonIndex) => {
  // 展示用保单状态取真实状态，不要把测算样例的 eligible/ineligible 覆盖上去（会被渲染成保单状态标签）
  return { ...(addonUnit || policy.addon) }
}
const addonFields = (policy, addonUnit, addonIndex) => {
  const addon = { ...(addonUnit || policy.addon), insured: policy.insured }
  const s = addonSample(policy, addonIndex)
  if (props.type === 'loan') return getLoanFields(s).slice(0,4)
  return props.type === 'surrender' ? getCalculationFields(addon, s) : getReinstatementFields(addon, s).slice(0,4)
}
const addonDetailFields = (policy, addonUnit, addonIndex) => {
  const s = addonSample(policy, addonIndex)
  const addon = { ...(addonUnit || policy.addon), insured: policy.insured }
  if (props.type === 'loan') return getLoanFields(s).slice(4)
  return props.type === 'surrender' ? [] : getReinstatementFields(addon, s).slice(4)
}
// 不符合条件保单条目直接来自模拟接口数组的 4 个字段；映射成 PolicyHeader 需要的结构。
// 接口字段：policyNo / className / insuredName / noReinstdesc（贷款、复效字段名一致）。
const ineligibleHeader = policy => ({ ...policy, number:policy.policyNo, product:policy.className, duration:policy.duration || { value:'--', unit:'' } })
const ineligibleFields = policy => [
  { label:'被保险人', value:policy.insuredName || '--' },
  { label:props.type === 'loan' ? '不可贷款原因' : '不可复效原因', value:policy.noReinstdesc || '--' }
]
</script>

<style lang="scss">
.retention-upgrade .surrender-results-page{flex:1;min-height:0;overflow:auto;padding:24px;overscroll-behavior:contain;scrollbar-width:none}
.retention-upgrade .surrender-results-page::-webkit-scrollbar{width:0}
.retention-upgrade .result-panel{max-width:1150px;margin:auto;background:#fff;border-radius:16px;overflow:hidden}
.retention-upgrade .result-panel-head{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:14px 16px;border-bottom:1px solid #ebedf0}
.retention-upgrade .result-heading{display:flex;align-items:center;gap:16px}
.retention-upgrade .result-panel-head h1,.retention-upgrade .result-panel-head h2{position:relative;margin:0;padding-left:11px;color:#17204d;font-size:18px;line-height:24px;font-weight:600;white-space:nowrap}
.retention-upgrade .result-panel-head h1::before,.retention-upgrade .result-panel-head h2::before{content:'';position:absolute;left:0;top:4px;width:5px;height:16px;border-radius:4px;background:linear-gradient(180deg,#025cea,#07a6fc)}
.retention-upgrade .result-panel-head small{margin-left:8px;font-size:16px;line-height:22px;color:#7e849f;font-weight:400}
.retention-upgrade .result-panel-head p{margin:0;font-size:15px;line-height:21px;font-weight:400;color:#7e849f}
.retention-upgrade .result-panel-body{padding:16px}
.retention-upgrade .result-policy{display:flex;flex-direction:column;gap:12px;padding-bottom:16px;border-bottom:1px solid #ebedf0}
.retention-upgrade .result-policy+.result-policy{padding-top:16px}
.retention-upgrade .result-total{display:flex;align-items:center;gap:12px;margin-top:16px;padding:16px;border:1px solid rgba(255,82,87,.2);border-radius:10px;background:rgba(255,82,87,.09);white-space:nowrap}
.retention-upgrade .result-total>strong{font-size:18px;line-height:24px;font-weight:600}
.retention-upgrade .result-total>div{display:flex;align-items:center;gap:8px;min-width:0}
.retention-upgrade .result-total span{font-size:15px;line-height:21px}
.retention-upgrade .result-total b{font-family:"DIN Alternate Local",sans-serif;font-size:20px;line-height:24px;font-weight:700;font-synthesis:none}
.retention-upgrade .result-total .result-actual{color:#ff5257}
.retention-upgrade .result-total>img{width:24px;height:24px;flex:none}
.retention-upgrade .result-total.is-surrender-total{display:grid;grid-template-columns:max-content minmax(0,1fr);align-items:start;gap:12px}
.retention-upgrade .is-surrender-total .result-total-leading{display:flex;align-items:center;gap:12px;white-space:nowrap}
.retention-upgrade .result-total-leading strong{font-size:18px;line-height:24px;font-weight:600}
.retention-upgrade .result-total.is-surrender-total>.result-total-formula{display:flex;align-items:center;flex-wrap:wrap;gap:12px;min-width:0}
.retention-upgrade .result-total-term{display:inline-flex;align-items:center;gap:12px;flex:none;white-space:nowrap}
.retention-upgrade .result-total-term>img{width:24px;height:24px;flex:none}
.retention-upgrade .result-total-value{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
.retention-upgrade .is-reinstatement .result-panel-head p{font-size:16px;line-height:22px}
.retention-upgrade .ineligible-panel{margin-top:16px}
.retention-upgrade .ineligible-toggle{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex:none;padding:0;border:0;border-radius:6px;background:transparent;color:#0256ff;cursor:pointer;transition:background .18s,color .18s}
.retention-upgrade .ineligible-toggle:hover{background:rgba(2,86,255,.08)}
.retention-upgrade .ineligible-toggle svg{width:18px;height:18px;display:block}
.retention-upgrade .ineligible-panel .result-policy:last-child{border-bottom:0;padding-bottom:0}
.retention-upgrade .ineligible-empty{margin:0;padding:24px 8px;color:#7e849f;font-size:14px;line-height:20px;text-align:center}
.retention-upgrade .loan-other-total{display:flex;align-items:center;gap:8px;margin-top:16px;color:#17204d;font-size:15px;line-height:21px}
.retention-upgrade .loan-other-total b{font-family:"DIN Alternate Local",sans-serif;font-size:20px;line-height:24px;font-weight:700;font-synthesis:none}
@media(max-width:1100px){.retention-upgrade .result-total{gap:8px}.retention-upgrade .result-total>div{gap:6px}}
@media(max-width:900px){.retention-upgrade .surrender-results-page{padding-right:14px;padding-left:14px}.retention-upgrade .result-panel-head{flex-wrap:wrap;gap:8px}.retention-upgrade .result-total{flex-wrap:wrap;white-space:normal}}
@media(max-width:700px){.retention-upgrade .surrender-results-page{padding:16px 10px}.retention-upgrade .result-panel-head h1{font-size:16px}.retention-upgrade .result-panel-head small{font-size:14px}.retention-upgrade .result-panel-body{padding:12px}}
@media(max-width:600px){.retention-upgrade .result-total.is-surrender-total{grid-template-columns:minmax(0,1fr)}}
</style>

/*
 * retention.js —— 退保挽留业务数据聚合层（对外统一出口）
 * 职责：从 mockData.js 汇总保单/测算数据，补充计算类型、复效样例、温馨提示等，并提供字段/汇总生成函数。
 * 主要导出：policies、calculationTypes、calculationSamples、reinstatementSamples、calculationSummary、
 *          loanRecords、warmNoticeItems，以及 getReinstatementSample/getCalculationFields/getCalculationSummary 等。
 * 被引用：App.vue、SurrenderResults.vue、PolicyDetail.vue。
 */
// 数据统一来自用户提供的四份文件，字段含义见 data/mockData.js 与 data/policyFieldMap.txt
import { policies, initialPolicySelection, initialPolicyExpansion, calculationSamples, reinstatementSamples, calculationSummary, loanRecords, MAIN_POLICY_NO } from './mockData'
import { unitEligible } from '../utils/calcSplit'
export { policies, initialPolicySelection, initialPolicyExpansion, calculationSamples, reinstatementSamples, calculationSummary, loanRecords }

const field = (label, value, tip) => ({ label, value, tip })
const moneyField = (label, value, tip) => ({ ...field(label, value, tip), amount: true })
// 原设计快照字段（主险/附加险明细、已保障天数等）已改由 data/mockData.js 按用户数据生成。
// 下方仅保留页面文案、提示和测算字段组装函数。

export const calculationTypes = {
  surrender: { label: '退保金测算', title: '退保金测算结果' },
  reinstatement: { label: '复效测算', title: '复效测算结果' },
  loan: { label: '贷款测算', title: '贷款测算结果' }
}

// 退保金测算样例：优先取真实数据适配器写入的 calculations.surrender，再回退 mock 样例。
export function getSurrenderSample (policy) {
  return (policy && policy.calculations && policy.calculations.surrender) || calculationSamples[policy.number] || {}
}

export function getReinstatementSample (policy) {
  return (policy.calculations && policy.calculations.reinstatement) || reinstatementSamples[policy.number] || { eligible: false, reason: '--', eligibilityPending: true, source: 'mock-pending' }
}

export function getReinstatementFields (policy, sample) {
  const data = sample || {}
  return [
    field('被保险人', policy.insured), field('失效日期', data.lapseDate), moneyField('期交保费', data.premium), field('复效期数', data.periods),
    field('复效利率', data.rate), moneyField('复效金额', data.amount), moneyField('实际利息', data.interest, 'reinstatement-interest'), moneyField('合计金额', data.actual)
  ]
}

export function getReinstatementSummary (eligiblePolicies) {
  if (!eligiblePolicies.length) return { actual: '0.00', amount: '0.00', interest: '0.00' }
  const num = value => Number(String(value == null || value === '' ? 0 : value).replace(/,/g, '')) || 0
  const money = value => value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  // 与结果页渲染一致：主险 + 每张附险逐单元累计（主险不可测不计主险，可测附险照常计入）。
  // 字段来自截图真实口径：复效金额 jfamount / 实际利息 realRateAmount。
  let amount = 0
  let interest = 0
  eligiblePolicies.forEach(policy => {
    const sample = getReinstatementSample(policy)
    if (unitEligible(policy, 'reinstatement')) {
      amount += num(sample.amount)
      interest += num(sample.interest)
    }
    ;(sample.addons || []).forEach((addonSample, index) => {
      const addonUnit = (policy.addons || [])[index]
      if (addonUnit && unitEligible(addonUnit, 'reinstatement')) {
        amount += num(addonSample.amount)
        interest += num(addonSample.interest)
      }
    })
  })
  // 合计金额 = 复效金额累计 + 实际利息累计
  return { actual: money(amount + interest), amount: money(amount), interest: money(interest) }
}

export function getCalculationFields (policy, sample) {
  const data = sample || {}
  const next = policy.baseFields.find(item => item.label === '下次交费日期')
  return [
    field('被保险人', data.insured || policy.insured), field('终止类型', data.termination), field('下次交费日期', data.nextDate || (next ? next.value : '')), field('退保金', data.surrender),
    field('实际退保金', data.actual), field('被保人待领取', data.receivable), field('暂存金余额', data.temporaryBalance), field('保单欠款', data.debt, 'debt'),
    field('累计交费', data.cumulativePaid), field('责任起期', data.responsibilityStart)
  ]
}

// 退保金测算汇总：按结果页实际渲染的主险 + 可测附险逐单元累计。
// 合计 = 实际退保金累计 + 被保人待领取累计 + 暂存金余额累计 - 保单欠款累计（文档 4.4.3.4：保单欠款为减项）。
export function getCalculationSummary (policies = []) {
  const list = Array.isArray(policies) ? policies : []
  const empty = { actual: '0.00', actualSurrender: '0.00', receivable: '0.00', temporaryBalance: '0.00', debt: '0.00' }
  if (!list.length) return empty
  const num = value => Number(String(value == null || value === '' ? 0 : String(value).replace(/,/g, ''))) || 0
  const money = value => value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  let actualSurrender = 0
  let receivable = 0
  let temporaryBalance = 0
  let debt = 0
  const add = sample => {
    actualSurrender += num(sample.actual)
    receivable += num(sample.receivable)
    temporaryBalance += num(sample.temporaryBalance)
    debt += num(sample.debt)
  }
  list.forEach(policy => {
    const sample = getSurrenderSample(policy)
    if (unitEligible(policy, 'surrender')) add(sample)
    ;(sample.addons || []).forEach((addonSample, index) => {
      const addonUnit = (policy.addons || [])[index]
      if (addonUnit && unitEligible(addonUnit, 'surrender')) add(addonSample)
    })
  })
  return {
    actual: money(actualSurrender + receivable + temporaryBalance - debt),
    actualSurrender: money(actualSurrender),
    receivable: money(receivable),
    temporaryBalance: money(temporaryBalance),
    debt: money(debt)
  }
}

// 温馨提示接口模拟返回（结构对齐真实接口）：requestId + items[].scripts[].content。
// 真实项目在 loadWarmNotice 里换成接口返回即可，解析统一走 buildWarmNoticeItems。
export const warmNoticeResponse = {
  requestId: 'xxx',
  items: [
    {
      policyNo: '644118833815720',
      scripts: [
        { type: 'PRODUCT_FEATURE', typeName: '产品特点', riskCode: '28020100', content: '产品特色正文……' },
        { type: 'WARM_TIP', typeName: '温馨提示', tipCode: 'T13', content: '最高贷款金额为1000元……' }
      ]
    }
  ]
}

// mock 兜底（接口未接入/无数据时使用）
export const warmNoticeItems = [
  '仅剩2年即可缴清全部保费，缴清后无需再缴费，保障持续有效',
  '本单支持减保，可降保额减保费，保留部分保障无需全额退保',
  '万能账户当前余额12342元，可按需领取，无需退保主'
]

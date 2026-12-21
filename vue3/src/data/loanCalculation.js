/*
 * loanCalculation.js —— 贷款测算数据
 * 职责：提供贷款测算样例、字段定义与汇总，getLoanSample/getLoanFields/getLoanSummary 供测算结果页渲染。
 * 被引用：SurrenderResults.vue（type=loan 时）。
 */
// 贷款测算字段含义来自用户数据：
// loan.canLoan 是否支持贷款测算 / maxLoanAmt 可贷款金额 / rate 贷款利率 /
// amount 未还本金 / repRateAmount 未还利息 / allAmount 当前贷款本息未还 /
// beginDate 贷款起期 / endDate 贷款终期 / externalRate 逾期利率 / externalRateAmount 逾期利息
import { rawPolicy, MAIN_POLICY_NO, mockPolicyBases } from './mockData'
import { unitEligible } from '../utils/calcSplit'

// 字段值原样透传：后端给什么显示什么，空值不填 '--'（需求没要求兜底）。
const field = (label, value, amount = false) => ({ label, value, amount })
const money = value => Number(value == null || value === '' ? 0 : value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
// 利率统一口径：后端数值原样拼 %，不 ×100；空值 --；已带 % 不重复拼。
const percent = value => {
  if (value == null || value === '') return '--'
  const str = String(value)
  return str.trim().endsWith('%') ? str : `${str}%`
}
const text = value => (value == null || value === '' ? '--' : String(value))

// 模块级取值：真实接口各模块与 base 同级；兼容旧嵌套 mock（base 内）与一层平铺。
function moduleField (policy, module, field, fallback = '') {
  const p = policy || {}
  const b = p.base || {}
  const sources = module === 'base' ? [b, p] : [p[module], b[module], b, p]
  for (const source of sources) {
    if (source && source[field] !== undefined && source[field] !== null && source[field] !== '') return source[field]
  }
  return fallback
}

// 单元级贷款样例：主险、每张附加险各自用自己的 loan 字段生成，避免附险卡片误取主险值。
// 字段口径按后端确认：loanType 测算类型 / csMaxLoanAmt 最高可贷 / 测算期限固定 6 个月 /
// csNewRate 测算利率 / csInterest 预估利息 / loanAmountAndRate 贷款本息 /
// loanAmount 贷款本金 / loanAllRate 贷款利息 /
// externalRateAmount 逾期利息 / externalRate 逾期利率（用户截图确认的真实字段）。
function loanUnitSample (unit) {
  const get = (module, field) => moduleField(unit, module, field)
  return {
    status: get('loan', 'canLoan') === true ? 'eligible' : 'ineligible',
    calculation: get('loan', 'loanType') || '贷款', // 测算类型：贷款/续贷
    maximum: money(get('loan', 'csMaxLoanAmt')), // 最高可贷款金额
    term: '6个月', // 测算期限：固定展示 6 个月（不取字段）
    rate: percent(get('loan', 'csNewRate')), // 测算利率
    estimatedInterest: money(get('loan', 'csInterest')), // 预估利息
    balance: money(get('loan', 'loanAmountAndRate')), // 贷款本息
    loanRate: percent(get('loan', 'csNewRate')), // 贷款利率（截图同取 csNewRate）
    principal: money(get('loan', 'loanAmount')), // 贷款本金
    interest: money(get('loan', 'loanAllRate')), // 贷款利息
    overdueInterest: money(get('loan', 'externalRateAmount')), // 逾期利息 <- loan.externalRateAmount
    overdueRate: percent(get('loan', 'externalRate')) // 逾期利率 <- loan.externalRate
  }
}
function loanSample (policy) {
  const get = (module, field) => moduleField(policy, module, field)
  const addonSamples = (policy.additionalInsuranceList || []).map(loanUnitSample)
  return {
    ...loanUnitSample(policy),
    status: get('loan', 'canLoan') === true ? 'eligible' : 'ineligible', // 是否支持贷款测算
    source: 'user-mock-保单明细全数据',
    reason: get('loan', 'noLondesc'), // 贷款测算不符合原因
    addon: addonSamples[0], // 兼容原有单附加险展示（现取第一张附险自身数据）
    addons: addonSamples // 全部附加险各自样例
  }
}

export const loanSamples = {
  [MAIN_POLICY_NO]: loanSample(rawPolicy)
}
// 模拟保单同样带贷款样例，勾选后测算不为空（同级结构：保单号在 base.policyNo）
mockPolicyBases.forEach(base => { loanSamples[base.base.policyNo] = loanSample(base) })

// 兼容原有预览场景的汇总字段，值同样来自用户数据。
export const loanDesignSummary = {
  balance: money(moduleField(rawPolicy, 'loan', 'loanAmountAndRate')),
  principal: money(moduleField(rawPolicy, 'loan', 'loanAmount')),
  interest: money(moduleField(rawPolicy, 'loan', 'loanAllRate')),
  other: '0.00'
}

export function getLoanSample (policy) {
  if (policy.calculations && policy.calculations.loan) return policy.calculations.loan
  if (loanSamples[policy.number]) return loanSamples[policy.number]
  // 真实项目自行组装 policies 时可能没有 calculations.loan：直接从保单原始 loan 字段现场生成，
  // 保证「有值却不显示」不再发生；附险同样各自取自己的字段，供汇总累计。
  const raw = policy.raw || policy
  const sample = loanUnitSample(raw)
  const units = policy.additionalInsuranceList || policy.addons || (raw.additionalInsuranceList || [])
  sample.addons = units.map(unit => loanUnitSample(unit && (unit.raw || unit)))
  return sample
}

export function getLoanFields (sample) {
  const data = sample || {}
  const fields = [
    field('测算类型', data.calculation), field('最高可贷', data.maximum, true), field('测算期限', data.term), field('测算利率', data.rate),
    field('预估利息', data.estimatedInterest, true)
  ]
  // 用户数据提供了本息/本金/利息等字段，有值时即展示完整明细，不再限定“续贷”类型。
  if (data.balance == null) return fields
  return fields.concat([
    field('贷款本息', data.balance, true), field('贷款利率', data.loanRate), field('贷款本金', data.principal, true),
    field('贷款利息', data.interest, true), field('逾期利息', data.overdueInterest, true), field('逾期利率', data.overdueRate)
  ])
}

// 汇总口径（截图确认）：贷款本金累计=列表贷款本金合计；贷款利息累计=列表贷款利息合计；
// 合计贷款本息=贷款本金+贷款利息；其他未勾选保单贷款本息未还合计=保单明细未勾选主附险 loan.extLoanAmt 累计。
// allPolicies 为全量保单（主险带 addons），用于计算未勾选部分；不传时 other 为 0.00。
function num (value) { return Number(String(value == null || value === '' ? 0 : value).replace(/,/g, '')) || 0 }
function moneyText (value) { return num(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
function readModule (unit, module, field) {
  const raw = unit && (unit.raw || unit)
  if (!raw) return undefined
  const mod = raw[module] || (raw.base && raw.base[module])
  return mod ? mod[field] : undefined
}
export function getLoanSummary (eligiblePolicies, allPolicies = [], selectedPolicies = eligiblePolicies) {
  if (!eligiblePolicies.length) return { balance: '0.00', principal: '0.00', interest: '0.00', other: '0.00' }
  // 汇总与结果页渲染一致：主险 + 每张附险逐单元累计（主险不可测时不计主险，可测附险照常计入）。
  let principal = 0
  let interest = 0
  eligiblePolicies.forEach(policy => {
    const sample = getLoanSample(policy)
    if (unitEligible(policy, 'loan')) {
      principal += num(sample.principal)
      interest += num(sample.interest)
    }
    ;(sample.addons || []).forEach((addonSample, index) => {
      const addonUnit = (policy.addons || [])[index]
      if (addonUnit && unitEligible(addonUnit, 'loan')) {
        principal += num(addonSample.principal)
        interest += num(addonSample.interest)
      }
    })
  })
  const balance = principal + interest
  // 未勾选 = 全量保单中不在本次勾选保单号集合里的；主险 + 每张附险都计入 extLoanAmt
  const selected = new Set(selectedPolicies.map(policy => policy.number))
  let other = 0
  allPolicies.forEach(policy => {
    if (selected.has(policy.number)) return
    other += num(readModule(policy, 'loan', 'extLoanAmt'))
    ;(policy.addons || []).forEach(addon => { other += num(readModule(addon, 'loan', 'extLoanAmt')) })
  })
  return { balance: moneyText(balance), principal: moneyText(principal), interest: moneyText(interest), other: moneyText(other) }
}

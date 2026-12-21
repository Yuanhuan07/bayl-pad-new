/*
 * previewScenarios.js —— 预览/演示场景数据
 * 职责：为顶部“更多操作”里的演示入口（预览测算/明细/退保原因）预置保单选中态、测算变体与场景数据，
 *       createXxxPreview 生成可直接驱动页面切换的视图模型。
 * 主要导出：previewCalculationActions、previewSurrenderVariants、createCalculationPreview、
 *          createDetailPreview、createReasonPreview。
 * 被引用：App.vue（previewScenario 处理）。
 */
import { policies, initialPolicySelection, initialPolicyExpansion, calculationSummary, getReinstatementSummary } from './retention'
import { loanSamples, loanDesignSummary } from './loanCalculation'

// 只用于预览初始化。每次生成全新副本，不写回用户勾选的业务保单或计算状态。
const clone = value => JSON.parse(JSON.stringify(value))
// 用户数据只有一张主保单；预览场景借用主保单生成不同身份示例，id 唯一即可。
const policy = (index, id, overrides = {}) => ({ ...clone(policies[Math.min(index, policies.length - 1)]), id, ...overrides })
// 预览场景按「选中的保单明细列表」的资格字段分组，给示例保单补上 loan/reinst 的 isLoan/authFlag/isReinst 等字段。
const withEligibility = (p, { loan = {}, reinst = {} } = {}) => {
  const raw = p.raw || {}
  return { ...p, raw: { ...raw, loan: { ...(raw.loan || {}), ...loan }, reinst: { ...(raw.reinst || {}), ...reinst } } }
}
const designPrivacy = () => ({ privacyMasked: true, numberPrivacyMasked: false })

export const previewCalculationActions = {
  'calculation-result': 'surrender',
  'reinstatement-result': 'reinstatement',
  'loan-result': 'loan'
}

export const previewSurrenderVariants = {
  'calculation-no-dividend': 'no-special-dividend',
  'calculation-large-amount': 'large-amount'
}

export function createCalculationPreview (type, variant = '') {
  const common = { type, selectionIds: initialPolicySelection.slice(), initialState: designPrivacy() }
  if (type === 'surrender') {
    const summary = clone(calculationSummary)
    // 保留原预览action，场景字段与新版汇总同步；只做已明确的加减展示。
    if (variant === 'no-special-dividend') Object.assign(summary,{temporaryBalance:'0.00',actual:'13,730.00'})
    if (variant === 'large-amount') Object.assign(summary,{receivable:'600,160.00',temporaryBalance:'100,160.00',actual:'713,450.00'})
    return {
    ...common,
    policies: [
      policy(0, 'preview-surrender-main', { product: '利赢年年年金保险（分红型）C款' }),
      policy(1, 'preview-surrender-second', { insured: '**艳' })
    ],
    initialState: designPrivacy(),
    summary,
    layoutExample: variant || null
    }
  }
  if (type === 'reinstatement') return {
    ...common,
    policies: [
      withEligibility(policy(0, 'preview-reinstatement-main'), { reinst: { isReinst: '1' } }),
      withEligibility(policy(1, 'preview-reinstatement-ineligible', { insured: '**艳' }), { reinst: { isReinst: '0', noReinstdesc: '不支持复效' } })
    ],
    summary: getReinstatementSummary([policies[0]])
  }
  if (type === 'loan') {
    const renewal = clone(loanSamples[policies[0].number])
    return {
      ...common,
      policies: [
        withEligibility(policy(0, 'preview-loan-renewal', { calculations: { loan: renewal } }), { loan: { isLoan: '1', authFlag: '0' } }),
        withEligibility(policy(1, 'preview-loan-new', { product: '金佑人生终身寿险（分红型）B款', productTag: '', calculations: { loan: { status: 'eligible', source: 'design-20261130', calculation: '贷款', maximum: renewal.maximum, term: renewal.term, rate: renewal.rate, estimatedInterest: renewal.estimatedInterest } } }), { loan: { isLoan: '0', isHkFlag: '1', authFlag: '0' } }),
        withEligibility(policy(1, 'preview-loan-authorization', { insured: '**艳', calculations: { loan: { status: 'authorization', source: 'design-20261130' } } }), { loan: { isLoan: '0', isHkFlag: '0', authFlag: '1' } }),
        withEligibility(policy(1, 'preview-loan-ineligible', { insured: '**艳', calculations: { loan: { status: 'ineligible', reason: '未交保费，已失效', source: 'design-20261130' } } }), { loan: { isLoan: '0', isHkFlag: '0', authFlag: '0', noLondesc: '未交保费，已失效' } })
      ],
      summary: clone(loanDesignSummary)
    }
  }
  return null
}

export function createDetailPreview () {
  return { ...designPrivacy(), selectedIds: initialPolicySelection.slice(), expandedIds: initialPolicyExpansion.slice(), addonExpandedIds: initialPolicyExpansion.slice() }
}

export function createReasonPreview () {
  return { selectedReasons: ['61', '1', '80'], otherDescription: '' }
}

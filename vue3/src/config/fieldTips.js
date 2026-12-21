/*
 * config/fieldTips.js —— 字段说明文案配置
 * 职责：集中存放各字段id对应的气泡标题/说明/示例（fieldTips），支持带 {占位符} 的文案；
 *       getFieldTip(field, binding) 按字段id取文案并用 binding 数据填充占位符，未配置时返回 defaultFieldTip。
 * 被引用：FieldTip.vue、services/fieldTips.js。
 */
export const defaultFieldTip = {
  text: '当前字段的计算口径及相关业务规则待确认，具体说明将在后续完善，此处仅作演示参考。'
}

const dividendAccountTip = {
  text: '根据保险合同约定，若您的保单具备分红功能，公司将根据实际经营状况向您分配红利。这部分金额会逐年累积，形成红利账户余额，是您享有的保单增值收益。',
  note: '温馨提示：您当前的分红余额仅涵盖红利领取方式为累积生息的账户金额，其他资金或红利保额不在统计范畴，请注意区分查看。'
}
// 需求 4.4.1.7 三个账户余额问号释义（原文），补齐后不再回退占位文案。
const survivalAccountTip = {
  text: '当保单约定的生存保险金给付条件达成（如被保险人达到特定年龄或生存满一定年限），保险公司将发放生存金。这部分资金若未领取，会自动留存于生存金账户，持续累积生息。'
}
const universalAccountTip = {
  text: '万能险保险单设有独立的个人账户，您缴纳的保费扣除初始费用、风险保障成本后，剩余资金进入该账户。账户价值将根据实际结算利率（通常按月复利计息）动态增长，同时您可按需部分领取或追加资金。'
}
// 需求原文（以原始需求截图为准）：账户价值通过 "持有单位数 × 最近一期单位价格" + 账户余额计算得出
const investmentAccountTip = {
  text: '投资连结保险（投连险）将资金投向不同的投资账户（如股票、债券、货币基金等）。其账户价值通过"持有单位数 × 最近一期单位价格" + 账户余额计算得出，因市场波动，价值可能产生浮动，兼具投资收益潜力与风险属性。'
}
// 需求 4.4.1.4 短险问号释义（按需求截图原文）
const shortTermTip = {
  text: '一年期以下有效短险（含一年期）累计已交总保费'
}
// 需求 4.4.1.6 传统给付金问号释义（原文，当前已领取/当前可领取共用）
const traditionalPayoutTip = {
  text: '无累积生息功能的传统给付金 + 现金红利'
}
// 需求 4.4.8 未来可领取问号释义（原文为弹窗底部提示）
const futureTip = {
  text: '未来收益测算仅支持部分险种，具体以产品条款为准'
}
// 需求 4.4.10.2 红利四种分红方式释义（原文），动态问号直接读配置，不依赖 mock 数据。
const dividendAccumulatedTip = { text: '指由保险人保留红利，每年合同生效日对应日按保险人年初公布的累积利率以复利方式累积生息，并于红利领取方式变更或合同终止时给付' }
const dividendCashTip = { text: '分红险红利分配的一种方式，指在红利分配日保单所有人以现金方式领取红利' }
const dividendPaidupTip = { text: '分红险红利分配的一种方式，指根据被保险人当时的年龄，以当年度红利作为一次交清保险费，购买交清增额保险，交清增额部分不参加分红（本方式不适用于次标准体）' }
const dividendBritishTip = { text: '英式分红红利分配的一种方式，红利是以增加保险合同的保险金额的方式进行分派，增额部分也参加以后各年度的红利分配' }
const availableFormula = '当前可领取=传统给付金＋生存金账户余额＋红利账户余额＋万能账户余额＋投连险账户余额'
const debtFormula = '保单欠款=贷款本息 + 垫交本息'
const interestFormula = '实际利息=复效利息−优惠利息'
const totalExplanation = '本项合计按当前保单本次退保测算结果展示；已计入实际退保金的金额不重复累计。'
const totalFormula = '合计=实际退保金＋未计入实际退保金的其他资格人待领取给付金'

export const fieldTips = {
  'premium.long-term': { label: '长险' },
  'premium.long-term.paid': { label: '长险已交保费合计' },
  'premium.long-term.annual': { label: '当年应交保费' },
  'premium.short-term': { label: '短险', ...shortTermTip },
  'payout.future': { label: '未来可领取', ...futureTip },
  'payout.received.traditional': { label: '传统给付金', ...traditionalPayoutTip },
  'payout.received.survival': { label: '生存金账户领取', ...survivalAccountTip },
  'payout.received.dividend': { label: '红利账户领取', ...dividendAccountTip },
  'payout.received.universal': { label: '万能账户领取', ...universalAccountTip },
  'payout.received.investment': { label: '投连险账户领取', ...investmentAccountTip },
  'payout.available.traditional': { label: '传统给付金', ...traditionalPayoutTip },
  'payout.available.survival': { label: '生存金账户余额', ...survivalAccountTip },
  'payout.available.dividend': { label: '红利账户余额', ...dividendAccountTip },
  'payout.available.universal': { label: '万能账户余额', ...universalAccountTip },
  'payout.available.investment': { label: '投连险账户余额', ...investmentAccountTip },
  'result.surrender.receivable': { label: '当前可领取', text: availableFormula },
  'result.surrender.debt': { label: '保单欠款', text: debtFormula },
  'result.surrender.total': { label: '合计', text: totalFormula },
  'result.reinstatement.reinstatement-interest': { label: '实际利息', text: interestFormula },
  'overview.payout.available': { label: '当前可领取', text: availableFormula }
}

// 仅校验同一业务上下文内的分项是否可解释页面值，不计算或回写页面金额。
const cents = value => {
  if (value == null) return null
  const raw = String(value).replace(/[,，\s]/g,'')
  if (!/^[+-]?\d+(?:\.\d{1,2})?$/.test(raw)) return null
  const number = Number(raw)
  return Number.isFinite(number) ? Math.round(number*100) : null
}
const currentValueText = (label,value) => cents(value) == null ? '' : label+'：'+String(value)+'元'

function formulaTip (label, text, values, value, note, subtract = false) {
  const parts = values.map(cents), total = cents(value)
  const result = { label, text, formulaLines: [], valueText: currentValueText('当前显示金额',value) }
  if (total == null) return result
  // 分项未提供时仅代入当前字段的结果，保留符号公式，不反推出虚构分项。
  if (parts.some(part=>part == null)) return {label,text,formulaLines:['='+String(value)]}
  const explained = subtract ? parts[0]-parts[1] : parts.reduce((sum,part)=>sum+part,0)
  if (explained !== total) return result
  return { label, text, formulaLines: ['='+values.map(String).join(subtract?'−':'＋'), '='+String(value)] }
}

function payoutParts (data) {
  const keys = ['traditional','survival','dividend','universal','investment']
  if (data.payoutBreakdown) return keys.map(key=>data.payoutBreakdown[key])
  const items = data.payouts || []
  return keys.map(key => {
    const item = items.find(item=>item.helpField==='payout.available.'+key)
    return item && item.value
  })
}
const availableTip = binding => formulaTip('当前可领取',availableFormula,payoutParts(binding.data || {}),binding.value,'各账户可领取分项以当前保单或当前成员的测算明细为准。')
const debtTip = binding => {
  // 按截图：三行公式「保单欠款=贷款本息 + 垫交本息 / =贷款本息值+垫交本息值 / =合计」。
  // 分项取绑定 sample 的 debtBreakdown（loanAmountAndRate / extPadAmt 真实字段），合计由两项直接相加，
  // 不与「保单欠款」字段值（extLoanAmt）做相等校验——业务上这两个口径本就不同。
  const data = binding.data || {}, parts = data.debtBreakdown || {}
  const loanBalance = parts.loanBalance, advanceBalance = parts.advanceBalance
  if (cents(loanBalance) == null || cents(advanceBalance) == null) {
    return { label: '保单欠款', text: debtFormula }
  }
  const sum = cents(loanBalance) + cents(advanceBalance)
  const totalText = (sum / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return {
    label: '保单欠款',
    text: debtFormula,
    formulaLines: ['='+String(loanBalance)+'+'+String(advanceBalance), '='+totalText]
  }
}
const totalTip = binding => {
  const data = binding.data || {}, parts = data.totalBreakdown
  // 未明确排除已包含金额时，不把“当前可领取”或其他款项再次加到实际退保金上。
  if (parts && parts.actualExcludesOtherReceivable === true) {
    return formulaTip('合计',totalFormula,
      [data.actual,parts.otherReceivable],binding.value,'其他资格人待领取金额的纳入口径以本次退保测算结果为准。')
  }
  return formulaTip('合计',totalFormula,[undefined,undefined],binding.value,totalExplanation)
}
const interestTip = binding => {
  const parts = (binding.data || {}).interestBreakdown || {}
  return formulaTip('实际利息',interestFormula,[parts.rateAmount,parts.discountRateAmount],binding.value,'复效利息与优惠利息明细以本次测算结果为准。',true)
}
const dividendMethodTip = tip => binding => ({label:binding.label, ...tip})
const dynamicTips = {
  'payout-modal.investment.account-value': () => ({label:'账户价值合计',text:'账户价值=持有单位数×最近一期单位价格+账户余额'}),
  'payout-modal.dividend.accumulated': dividendMethodTip(dividendAccumulatedTip),
  'payout-modal.dividend.cash': dividendMethodTip(dividendCashTip),
  'payout-modal.dividend.paidup': dividendMethodTip(dividendPaidupTip),
  'payout-modal.dividend.british': dividendMethodTip(dividendBritishTip),
  'result.surrender.receivable': availableTip,
  'result.surrender.insured-receivable': binding => ({label:'被保人待领取',text:'本项为被保险人在本次退保测算中的待领取金额，按当前保单及险种展示。',valueText:currentValueText('被保人待领取',binding.value)}),
  'result.surrender.debt': debtTip,
  'result.surrender.total': totalTip,
  'result.reinstatement.reinstatement-interest': interestTip,
  'overview.payout.available': availableTip,
  'overview.debt.total': debtTip
}

export function getFieldTip (field, binding = null) {
  const scope = binding ? [binding.page,binding.business,binding.fieldId].join('.') : ''
  const exact = binding && field.startsWith('result.') ? null : fieldTips[field]
  const content = dynamicTips[scope] ? dynamicTips[scope](binding) : { ...exact, ...fieldTips[scope] }
  return {
    ...defaultFieldTip, label:binding && binding.label || '字段', ...content,
    contextKey: binding ? [binding.page,binding.business,binding.entryId || binding.policyId || binding.memberId || '',binding.part || '',binding.fieldId].join(':') : field
  }
}

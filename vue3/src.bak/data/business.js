import payoutSamples from './payoutDetails.mock.json'
import detailApi from './policyDetail.api.js'
import { money } from './policies.js'

const base = detailApi.base

export const calculationTypes = {
  surrender: { label: '退保金测算', title: '退保金测算结果' },
  reinstatement: { label: '复效测算', title: '复效测算结果' },
  loan: { label: '贷款测算', title: '贷款测算结果' }
}

const field = (label, value, extra = {}) => ({ label, value: String(value ?? '--'), ...extra })

// 退保/复效/贷款的展示字段全部取自保单明细真实数据
export function calculationFields (type, raw) {
  const surr = raw.surr || {}
  const reinst = raw.reinst || {}
  const loan = raw.loan || {}
  if (type === 'reinstatement') {
    return [
      field('失效日期', reinst.invdate), field('期交保费', money(reinst.bllngAmnt)),
      field('复效期数', `${reinst.period ?? 0}期`), field('复效利率', `${Number(reinst.revrate || 0) * 100}%`),
      field('复效金额', money(reinst.jfamount)), field('实际利息', money(reinst.realRateAmount)),
      field('合计金额', money(reinst.realAmount))
    ]
  }
  if (type === 'loan') {
    return [
      field('贷款本息', money(loan.allAmount)), field('未还本金', money(loan.amount)),
      field('未还利息', money(loan.repRateAmount)), field('最高可贷', money(loan.maxLoanAmt)),
      field('贷款利率', `${Number(loan.rate || 0) * 100}%`), field('贷款起期', loan.beginDate),
      field('贷款终期', loan.endDate), field('到期利息', money(loan.inRateAmount))
    ]
  }
  return [
    field('终止类型', surr.endtype), field('退保金', money(surr.retAmt)), field('红利', money(surr.redAdm)),
    field('当前可领取', money(surr.holderUnpaidAmt)), field('保单欠款', money(surr.oweloanamt)),
    field('垫交本息', money(surr.owepadamt)), field('实际退保金额', money(surr.sjTbAmt)),
    field('下次交费日期', surr.nextPayDate)
  ]
}

export function calculationSummary (type) {
  const surr = base.surr || {}
  const reinst = base.reinst || {}
  const loan = base.loan || {}
  if (type === 'reinstatement') {
    return {
      title: '合计金额：',
      items: [
        { label: '', value: money(reinst.realAmount), highlight: true },
        { label: '复效金额', value: money(reinst.jfamount), operator: '=' },
        { label: '实际利息', value: money(reinst.realRateAmount), operator: '+' }
      ]
    }
  }
  if (type === 'loan') {
    return {
      title: '合计贷款本息：',
      items: [
        { label: '', value: money(loan.allAmount), highlight: true },
        { label: '未还本金', value: money(loan.amount), operator: '=' },
        { label: '未还利息', value: money(loan.repRateAmount), operator: '+' }
      ]
    }
  }
  const total = Number(surr.sjTbAmt || 0) + Number(surr.holderUnpaidAmt || 0) + Number(surr.otherUnpaidAmt || 0) + Number(surr.tsredAmt || 0) - Number(surr.oweloanamt || 0) - Number(surr.owepadamt || 0)
  return {
    title: '合计：',
    items: [
      { label: '', value: money(total), highlight: true },
      { label: '退保金', value: money(surr.sjTbAmt), operator: '=' },
      { label: '当前可领取', value: money(Number(surr.holderUnpaidAmt || 0) + Number(surr.otherUnpaidAmt || 0)), operator: '+' },
      ...(Number(surr.tsredAmt || 0) ? [{ label: '特殊红利', value: money(surr.tsredAmt), operator: '+' }] : []),
      { label: '保单欠款', value: money(surr.oweloanamt), operator: '-' }
    ]
  }
}

export const loanRecords = (base.loan?.hasLoan === '1') ? [
  { date: '2026/03/02', type: '贷款', amount: money(48000), rate: '3.5%', channel: 'App', policy: base.policyNo },
  { date: '2025/03/02', type: '续贷', amount: money(2000), rate: '3.5%', channel: '云柜面', policy: base.policyNo },
  { date: '2024/03/02', type: '还款', amount: money(12000), rate: '3.5%', channel: '小程序', policy: base.policyNo },
  { date: '2023/03/02', type: '贷款', amount: money(10000), rate: '3.5%', channel: 'GPS', policy: base.policyNo }
] : []

export const advanceRecords = [
  { date: '2026/06/30', amount: money(1000), rate: '5.55%', policy: base.policyNo },
  { date: '2025/06/30', amount: money(1200), rate: '5.55%', policy: base.policyNo }
]

export const cashValueRows = [
  ['第2保单年度', '1,000.00'], ['第3保单年度', '2,000.00'], ['第4保单年度', '2,010.00'],
  ['第5保单年度', '2,020.00'], ['第6保单年度', '2,300.00'], ['第7保单年度', '2,400.00'],
  ['第8保单年度', '2,500.00'], ['第9保单年度', '3,000.00'], ['第10保单年度', money(base.coverage.cashValue)]
]

export const noticeItems = [
  '仅剩2年即可缴清全部保费，缴清后无需再缴费，保障持续有效',
  '本单支持减保，可降保额减保费，保留部分保障无需全额退保',
  '万能账户当前余额可按需领取，无需退保主险'
]

export const surrenderReasons = [
  '产品性价比低', '业务员曲解', '家庭纠纷', '服务不理想', '理赔不满',
  '其他投资渠道', '经济困难', '客户拒绝告知', '红利实现率波动', '其他'
]

export const modalTitles = {
  loan: '贷款记录',
  'advance-records': '垫交记录',
  'cash-value': '现金价值演示表',
  'advance-interest': '垫交本息明细',
  'loan-interest': '贷款本息明细',
  notice: '温馨提示',
  reason: '请选择退保原因',
  received: '已领取给付金',
  future: '未来可领取',
  traditional: '传统给付金明细',
  survival: '生存金账户明细',
  dividend: '红利账户明细',
  universal: '万能账户明细',
  investment: '投连账户明细',
  beneficiary: '生存金受益人账户'
}

export function payoutDetail (dataId) {
  const sample = payoutSamples[dataId]
  if (!sample) return null
  return JSON.parse(JSON.stringify(sample))
}

export function loanInterestSections () {
  const loan = base.loan || {}
  return [
    {
      title: '贷款',
      fields: [
        field('贷款起期', loan.beginDate), field('贷款终期', loan.endDate),
        field('贷款本息(元)', money(loan.allAmount)), field('贷款金额(元)', money(loan.amount)),
        field('贷款利率', `${Number(loan.rate || 0) * 100}%`), field('贷款利息', money(loan.repRateAmount)),
        field('逾期利息(元)', money(loan.externalRateAmount)), field('逾期利率', `${Number(loan.externalRate || 0) * 100}%`)
      ]
    },
    {
      title: '续贷贷款',
      fields: [
        field('续贷起期', loan.extendBeginDate || '--'), field('续贷终期', loan.extendEndDate || '--'),
        field('续贷本息(元)', money(loan.extendAmount)), field('续贷金额(元)', money(loan.extendAmount)),
        field('续贷利率', `${Number(loan.extendRate || 0) * 100}%`), field('续贷利息', money(loan.extendRepRateAmount))
      ]
    }
  ]
}

export function advanceInterestSections () {
  const loan = base.loan || {}
  return [{
    title: '垫交本息',
    fields: [
      field('垫交日期', loan.padDt || '--'), field('垫交金额(元)', money(loan.padAmt)),
      field('垫交利率', `${Number(loan.padRate || 0) * 100}%`), field('交款人', loan.cust || '--')
    ]
  }]
}

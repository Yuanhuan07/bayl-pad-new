import detailApi from './policyDetail.api.js'

// 字段口径：保单明细.txt —— 主险/附加险均取自同一份接口返回结构
export const policyFieldSpec = [
  { key: 'policyNo', label: '保单号' },
  { key: 'yibaozhang', label: '已保障' },
  { key: 'className', label: '险种名称' },
  { key: 'status', label: '保单状态' },
  { key: 'insuredName', label: '被保险人' },
  { key: 'coveragePeriod', label: '保障期限' },
  { key: 'issueDate', label: '生效日期' },
  { key: 'nextPayDate', label: '下次交费日期' },
  { key: 'payTM', label: '交费年限' },
  { key: 'curBllngPrem', label: '期交保费' },
  { key: 'notPayPeriod', label: '剩余交费期数' },
  { key: 'amt', label: '主险保额' },
  { key: 'cashValue', label: '现金价值' },
  { key: 'yilinfjfj', label: '已领给付金' },
  { key: 'lipeishifu', label: '理赔实付' },
  { key: 'daikuanbenxi', label: '贷款本息' },
  { key: 'extPadAmt', label: '垫交本息' },
  { key: 'shenguer', label: '身故受益人' }
]

const number = value => Number(value || 0)
export const money = value => number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const field = (key, value, extra = {}) => ({ key, label: policyFieldSpec.find(item => item.key === key)?.label || key, value: String(value ?? '--'), ...extra })

export function insuredDays (issueDate) {
  const start = new Date(String(issueDate || '').replace(/-/g, '/'))
  if (Number.isNaN(start.getTime())) return { value: '--', unit: '', text: '--' }
  const days = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000))
  if (days < 365) return { value: String(days), unit: '天', text: `${days}天` }
  const years = Math.floor(days / 365)
  return { value: String(years), unit: '年', text: `${years}年` }
}

function mapUnit (base, addon = false) {
  const coverage = base.coverage || {}
  const payment = base.payment || {}
  const loan = base.loan || {}
  const claim = base.claim || {}
  const income = base.income || {}
  const surr = base.surr || {}
  const relation = base.relation || {}
  const duration = insuredDays(base.issueDate)
  const values = {
    policyNo: base.policyNo,
    yibaozhang: duration.text,
    className: base.className,
    status: base.status,
    insuredName: relation.insuredName,
    coveragePeriod: coverage.coveragePeriod,
    issueDate: String(base.issueDate || '').replace(/-/g, '/'),
    nextPayDate: String(surr.nextPayDate || '').replace(/-/g, '/') || '--',
    payTM: payment.paytm,
    curBllngPrem: money(payment.curBllngPrem),
    notPayPeriod: `${payment.notPayPeriod ?? 0}期`,
    amt: money(coverage.amt),
    cashValue: money(coverage.cashValue),
    yilinfjfj: money(income.yilinfjfj),
    lipeishifu: money(claim.lipeishifu),
    daikuanbenxi: money(surr.oweloanamt),
    extPadAmt: money(surr.owepadamt || loan.extPadAmt),
    shenguer: base.shenguer
  }
  const allFields = policyFieldSpec.map(spec => field(spec.key, values[spec.key]))
  const quickKeys = ['insuredName', 'coveragePeriod', 'issueDate', 'nextPayDate', 'status', 'policyNo', 'yibaozhang']
  const baseFields = allFields.filter(item => quickKeys.includes(item.key))
  const detailFields = allFields.filter(item => !quickKeys.includes(item.key)).map(item => {
    if (['cashValue', 'daikuanbenxi', 'extPadAmt'].includes(item.key)) {
      return { ...item, action: item.key === 'cashValue' ? 'cash-value' : item.key === 'daikuanbenxi' ? 'loan-interest' : 'advance-interest' }
    }
    return item
  })
  return {
    number: base.policyNo,
    product: base.className,
    productTag: addon ? '附加险' : base.appfName,
    status: base.status,
    insured: relation.insuredName,
    holder: relation.ownerName,
    duration,
    addon,
    baseFields,
    detailFields,
    allFields,
    raw: base
  }
}

const main = detailApi.base
const addons = (main.additionalInsuranceList || []).map(item => mapUnit(item.base, true))

// 接口返回结构为 { base, additionalInsuranceList }，页面按主险 + 附加险组织为保单卡片
export const policies = [{
  id: main.policyNo,
  ...mapUnit(main),
  addons,
  addon: addons[0] || null
}]

export const initialSelection = [main.policyNo]
export const initialExpansion = [main.policyNo]

export const allPolicyUnits = policies.flatMap(policy => [policy, ...(policy.addons || [])])

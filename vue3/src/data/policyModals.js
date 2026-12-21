/*
 * policyModals.js —— 保单类贴底弹窗数据
 * 职责：为保单详情/现金价值/垫交记录等贴底弹窗提供标题、列定义、样例数据与现金价值说明，
 *       getPolicyModalData(kind, context) 按弹窗类型返回渲染数据。
 * 主要导出：policyModalTitles、advanceRecordColumns/advanceRecords、cashValueNote、getPolicyModalData。
 * 被引用：BusinessModal.vue、App.vue（openPolicyModal 等）。
 */
// 本对话成功读取的 MasterGo 指定节点快照；历史记录不等同于页面当前总额。
// 保单号改用用户提供数据中的保单号；明细行为设计演示 mock，后续可替换。
import { MAIN_POLICY_NO } from './mockData'
import { buildAdvanceInterestSections, buildCashValueData, buildLoanInterestSections } from '../utils/dataAdapter'
export const policyModalTitles = {
  'advance-records': '垫交记录',
  'cash-value': '现金价值演示表',
  'advance-interest': '垫交本息明细',
  'loan-interest': '贷款本息明细'
}

export const advanceRecordColumns = [
  { key: 'number', label: '保单号', width: 166 },
  { key: 'product', label: '险种名称', width: 178 },
  // 按用户确认的表头命名，保留原列宽和记录。
  { key: 'date', label: '垫交日期' },
  { key: 'amount', label: '垫交金额(元)' },
  { key: 'rate', label: '垫交利率' }
]
export const advanceRecords = Array.from({ length: 4 }, (_, index) => ({
  id: 'advance-record-'+index, policyNo: MAIN_POLICY_NO,
  className: '金佑人生终身寿险（分红型）B款（2017版）',
  paddt: '2026/06/30', padamt: '1,000.00', payRatePercent: '5.55', shaded: index === 1,
  source: 'MasterGo-23:49943'
}))

// ===== 垫交记录真实数据注入（接口 queryAdvancePaymentDetails，返回一个列表） =====
// 后端字段：policyNo 保单号 / className 险种名称 / paddt 垫交日期 / padamt 垫交金额(元) / payRatePercent 垫交利率。
// 用法：setAdvancePaymentDetails(res || []) 注入真实列表；空数组时弹窗显示空态；未注入时走 mock。
// 适配：后端字段 → 表格列 key（number/product/date/amount/rate），一律取真实字段名，不做旧字段兜底。
let realAdvancePaymentDetails = null
export function setAdvancePaymentDetails (list) {
  realAdvancePaymentDetails = Array.isArray(list) ? list : null
}
export function getAdvanceRecords () {
  const source = realAdvancePaymentDetails || advanceRecords
  return source.map((row, index) => {
    const rawRate = row.payRatePercent ?? ''
    return {
      ...row,
      id: row.id || `advance-record-${index}`,
      number: row.policyNo ?? '',
      product: row.className ?? '',
      date: row.paddt ?? '',
      amount: row.padamt ?? '',
      // 利率原值直拼 %，不做 ×100 换算；已带 % 的值不重复拼；空值显示 --
      rate: rawRate === '' || rawRate == null ? '--' : (String(rawRate).trim().endsWith('%') ? String(rawRate) : `${rawRate}%`)
    }
  })
}

const field = (label, value) => ({ label, value })
const cashRows = [
  ['第2保单年度','1,000.00',false], ['第3保单年度','2,000.00',true],
  ['第4保单年度','2,010.00',false], ['第5保单年度','2,020.00',true],
  ['第6保单年度','2,300.00',false], ['第7保单年度','2,400.00',true],
  ['第8保单年度','2,500.00',true], ['第9保单年度','3,000.00',true],
  ['第10保单年度','4,000.00',true]
].map(([year,amount,shaded]) => ({ year, amount, shaded }))

// 仅该主险有明确设计记录；其他保单/附加险不复制主险记录或按当前金额反推。
export const policyModalSamples = {
  [MAIN_POLICY_NO + ':main']: {
    holder: '**艳',
    'cash-value': { source: 'MasterGo-23:53248', rows: cashRows },
    'advance-interest': { source: 'MasterGo-23:47125', sections: [
      { id: 'advance', title: '垫交本息', fields: [field('垫交日期','2026/06/30'), field('垫交金额(元)','1,000.00'), field('垫交利率','5.55%')] }
    ] },
    'loan-interest': { source: 'MasterGo-23:46909', sections: [
      { id: 'loan', title: '贷款', fields: [
        field('贷款起期','2025/12/12'), field('贷款终期','2026/6/12'),
        field('贷款本息(元)','14,350.00'), field('贷款金额(元)','10,000.00'),
        field('贷款利率','3.5%'), field('贷款利息','4,350.00'),
        field('逾期利息(元)','0'), field('逾期利率','8.0%')
      ] },
      { id: 'renewal', title: '续贷贷款', fields: [
        field('续贷起期','2026/05/06'), field('续贷终期','2026/11/06'),
        field('续贷本息(元)','10,100.00'), field('续贷金额(元)','10,000.00'),
        field('续贷利率','3.5%'), field('续贷利息','100.00'),
        field('续贷逾期利息(元)','0'), field('续贷逾期利率','8.0%')
      ] }
    ] }
  }
}

export const cashValueNote = '*在保单有效的情况下进行现金价值测算，若当年度派发过生存金会导致现金价值明显下降。'

// 4.4.7 贷款本息明细：字段「有则显示，无不显示」。
// 无值口径与前面隐藏规则一致：空/null/'--'/'-'、0（0.00 / 0%）都算无值；日期等非数值字符串按有值保留。
function hasLoanFieldValue (value) {
  if (value == null || value === '') return false
  const str = String(value).trim().replace(/,/g, '')
  if (!str || str === '--' || str === '-') return false
  const num = Number(str.replace(/%$/, ''))
  return !Number.isFinite(num) || num !== 0
}
// 逐字段过滤；某模块（贷款 / 续贷贷款）字段全部无值时，整个模块不显示。
function visibleLoanSections (sections) {
  return (sections || [])
    .map(section => ({ ...section, fields: (section.fields || []).filter(item => hasLoanFieldValue(item.value)) }))
    .filter(section => section.fields.length)
}

export function getPolicyModalData (kind, context) {
  const sample = policyModalSamples[context && context.unitId] || {}
  const data = sample[kind] || {}
  // 垫交本息明细：真实数据优先取当前保单单元（主险/附险各自 raw）的 loan.padDt/padAmt/padRate；
  // 取不到时回退演示数据，保持 mock 预览不变。
  const realAdvance = kind === 'advance-interest' && context && context.rawUnit
    ? buildAdvanceInterestSections(context.rawUnit)
    : []
  // 现金价值演示表：真实数据优先取当前保单单元（主险/附险各自 raw）的 relation.ownerName +
  // coverage.cashValueByPolicyYearCashValueList（保单年度 policyYear / 现金价值 cashValue）；
  // 取不到时回退演示数据，保持 mock 预览不变。
  const realCash = kind === 'cash-value' && context && context.rawUnit
    ? buildCashValueData(context.rawUnit)
    : null
  const realCashRows = realCash && realCash.rows.length ? realCash.rows : []
  // 贷款本息明细：真实数据优先取当前保单单元（主险/附险各自 raw）的 loan.beginDate/endDate/
  // allAmount/amount/rate/repRateAmount/externalRateAmount/externalRate 及对应 extendXxx 字段；
  // 取不到时回退演示数据，保持 mock 预览不变。
  const hasRealLoanUnit = kind === 'loan-interest' && !!(context && context.rawUnit)
  const realLoan = hasRealLoanUnit ? buildLoanInterestSections(context.rawUnit) : []
  let sectionSource = data.sections || []
  if (realAdvance.length) sectionSource = realAdvance
  // 传入了当前保单单元就以真实数据为准：即使真实数据全无值，也不回退演示模块，
  // 否则会出现「真实无值却显示了模拟贷款/续贷数据」。
  if (hasRealLoanUnit) sectionSource = realLoan
  // 贷款本息明细：无值字段不显示；贷款/续贷模块全部无值则整个模块不显示。
  if (kind === 'loan-interest') sectionSource = visibleLoanSections(sectionSource)
  const sections = sectionSource.map(section => ({ ...section, fields: section.fields.map(item => ({ ...item })) }))
  return {
    ...data,
    holder: (realCash && realCash.holder) || sample.holder || (context && context.holder) || '',
    rows: (realCashRows.length ? realCashRows : data.rows || []).map(row => ({ ...row })),
    sections,
    pending: !sections.length && !(realCashRows.length || (data.rows || []).length),
    emptyText: (policyModalTitles[kind] || '明细')+'：暂无对应数据'
  }
}

import policyRetentionApi from '@/apis/pad/policyRetention'
import { useGlobalStore } from '@/view-accept/stores/global'

// 每次发起请求时读取当前客户和操作员，避免切换客户后沿用上一次的入参。
async function queryAccountDetail (method, params) {
  const { customerInfo, loginUserInfo } = useGlobalStore()
  const commonParams = {
    acceptNumber: customerInfo.acceptNumber,
    certNo: customerInfo.certNo,
    oprNo: loginUserInfo.operatorId,
    oprBranchCode: loginUserInfo.branchId
  }
  const { code, data, msg } = await policyRetentionApi[method]({ ...commonParams, ...params })
  if (Number(code) === 200) return data
  throw new Error(msg || '账户详情查询失败')
}

function dateParams ({ begDate, endDate } = {}) {
  return begDate && endDate ? { begDate, endDate } : {}
}

// 账户详情接口
export function loadUniversalDetail (context) {
  return queryAccountDetail('queryUniversalAccountDetail', dateParams(context))
}

export function loadSurvivalDetail (context) {
  return queryAccountDetail('querySurvivalAccountDetail', dateParams(context))
}

export function loadSurvivalBeneficiaryDetail (context) {
  return queryAccountDetail('querySurvivalBeneficiaryDetail', {
    scBenefitInsuranceName: context.scBenefitInsuranceName,
    scBenefitPolicyNo: context.scBenefitPolicyNo,
    scBenefitAccountBalance: context.scBenefitAccountBalance,
    scBenefitName: context.scBenefitName,
    scBenefitKey: context.scBenefitKey
  })
}

export function loadInvestmentDetail (context) {
  return queryAccountDetail('queryInvestmentLinkedAccountDetail', dateParams(context))
}

export function loadDividendDetail (context) {
  return queryAccountDetail('queryBonusAccountDetail', dateParams(context))
}

export const accountLoaders = {
  universal: loadUniversalDetail,
  survival: loadSurvivalDetail,
  beneficiary: loadSurvivalBeneficiaryDetail,
  investment: loadInvestmentDetail,
  dividend: loadDividendDetail
}

// 万能账户和生存金账户共用的交易明细
const transactionColumns = [
  { key: 'transactionType', label: '交易类型', width: 120 },
  { key: 'transactionTime', label: '交易时间', width: 136 },
  { key: 'transactionAmount', label: '交易金额(元)', width: 144 },
  { key: 'settlementRate', label: '结算利率', width: 112 },
  { key: 'summary', label: '摘要', width: 160 }
]

// 生存金受益人信息
const beneficiaryColumns = [
  { key: 'name', label: '姓名', width: 126 },
  { key: 'accountBalance', label: '账户余额(元)', width: 128 },
  { key: 'designatedAccount', label: '指定领取账户', width: 180 },
  { key: 'designatedDate', label: '指定领取日期', width: 136 },
  { key: 'upgradePolicyNo', label: '升级转入保单号', width: 166 }
]

// 生存金受益人账户领取明细
const beneficiaryDetailColumns = [
  { key: 'transactionType', label: '交易类型', width: 120 },
  { key: 'transactionTime', label: '交易时间', width: 136 },
  { key: 'transactionAmount', label: '交易金额(元)', width: 144 },
  { key: 'dividendPeriod', label: '分红期次', width: 112 },
  { key: 'settlementRate', label: '结算利率', width: 112 }
]

// 投连账户价值
const investmentColumns = [
  { key: 'tradeType', label: '交易类型', width: 110 },
  { key: 'tradeTime', label: '交易时间', width: 136 },
  { key: 'bizType', label: '业务类型', width: 120 },
  { key: 'tradeAmt', label: '交易金额(元)', width: 132 },
  { key: 'unitPrice', label: '单位价格', width: 110 },
  { key: 'unitCount', label: '单位数', width: 120 },
  { key: 'totalUnitCount', label: '单位数合计', width: 130 },
  { key: 'accountBalance', label: '账户余额(元)', width: 136 },
  { key: 'summary', label: '摘要', width: 160 }
]

// 红利账户余额
const dividendColumns = [
  { key: 'businessType', label: '交易类型', width: 110 },
  { key: 'transactionTime', label: '交易时间', width: 136 },
  { key: 'transactionAmountAmt', label: '交易金额(元)', width: 128 },
  { key: 'settlementRate', label: '结算利率(%)', width: 114 },
  { key: 'annualInterestAmt', label: '年度利息(元)', width: 128 },
  { key: 'accountBalanceAmt', label: '账户余额(元)', width: 132 }
]

// 通用格式处理
function list (items) {
  if (!Array.isArray(items)) return []
  return items.filter(item => item && typeof item === 'object' && Object.keys(item).length)
}

function table (columns, items, timeKey) {
  const rows = list(items).map((row, id) => ({ ...row, id }))
  if (timeKey) {
    rows.sort((a, b) => String(b[timeKey] ?? '').localeCompare(
      String(a[timeKey] ?? ''), 'zh-CN', { numeric: true }
    ))
  }
  return { columns, rows }
}

function withUnit (value, unit) {
  return value == null || value === '' || value === '--' ? value : value + unit
}

function queryRange (data, dates) {
  return {
    start: data?.begDate || dates?.begDate || '',
    end: data?.endDate || dates?.endDate || ''
  }
}

// 各账户的保单信息和交易明细
export function buildUniversalDetail (data, dates, originalSummary) {
  const text = value => String(value ?? '').trim() || '--'
  const total = text(data?.totalAmt)
  const records = list(data?.records).map((record, index) => ({
    id: 'universal-' + index,
    product: text(record.insuranceName),
    number: text(record.policyNo),
    meta: [{ label: '账户余额(元)：', value: record.accountBalance }],
    expanded: index === 0,
    table: {
      columns: transactionColumns,
      rows: list(record.details).map((row, id) => ({
        id,
        transactionType: text(row.transactionType),
        transactionTime: text(row.transactionTime),
        transactionAmount: text(row.transactionAmount),
        settlementRate: text(row.settlementRate),
        summary: text(row.summary)
      })).sort((a, b) => b.transactionTime.localeCompare(a.transactionTime, 'zh-CN', { numeric: true }))
    }
  }))
  return {
    summary: originalSummary ?? { label: '账户余额合计', value: total === '--' ? total : total + '元' },
    date: queryRange(data, dates),
    groups: records.length ? [{ id: 'universal', records }] : []
  }
}

function survivalRecord (record) {
  const beneficiaries = list(record.beneficiaryDetails).map(row => ({
    ...row,
    designatedAccount: String(row.designatedAccount ?? '').replace(/^(.{3}).+(.{4})$/, '$1****$2')
  }))
  return {
    meta: [{ label: '账户金额(元)：', value: record.accountBalance }],
    tabs: [
      { id: 'account', label: '保单账户信息', table: table(transactionColumns, record.accountDetails, 'transactionTime') },
      { id: 'beneficiaries', label: '生存金受益人信息', table: table(beneficiaryColumns, beneficiaries) }
    ]
  }
}

function beneficiaryRecord (record) {
  return {
    beneficiaryName: record.survivalBeneficiary,
    meta: [{ label: '账户余额(元)：', value: record.accountBalance }],
    table: table(beneficiaryDetailColumns, record.details, 'transactionTime')
  }
}

function investmentRecord (record) {
  return {
    meta: [
      { label: '账户价值(元)：', value: record.accountValueAmt },
      { label: '账户余额(元)：', value: record.accountBalanceAmt },
      { label: '单位数合计：', value: record.totalUnits },
      { label: '最近交易日单价：', value: record.latestUnitPriceAmt }
    ],
    table: table(investmentColumns, record.details, 'tradeTime')
  }
}

function dividendRecord (record) {
  return {
    meta: [{ label: '账户余额(元)：', value: record.accountBalance }],
    table: table(dividendColumns, record.details, 'transactionTime')
  }
}

const recordBuilders = {
  survival: survivalRecord,
  beneficiary: beneficiaryRecord,
  investment: investmentRecord,
  dividend: dividendRecord
}

// 日期查询只替换保单及流水，保留首次查询的余额合计。
export function buildAccountDetail (type, data, dates, previous) {
  if (type === 'universal') return buildUniversalDetail(data, dates, previous?.summary)

  const date = type === 'beneficiary' ? null : queryRange(data, dates)
  const source = type === 'dividend' ? data?.cumulativeInterestGroup : data
  const records = list(source?.records).map((record, index) => ({
    id: type + '-' + index,
    product: record.insuranceName,
    number: record.policyNo,
    expanded: type !== 'dividend' && index === 0,
    ...recordBuilders[type](record)
  }))

  if (type === 'dividend') {
    const initialBalance = previous?.groups?.[0]?.meta?.find(item => item.label === '账户余额合计：')
    const group = {
      id: 'accumulated',
      title: '累积生息',
      records,
      meta: [
        initialBalance ?? { label: '账户余额合计：', value: withUnit(source?.totalAccountBalance, '元') },
        { label: '保单数量：', value: withUnit(source?.policyCount, '张') }
      ]
    }
    return { date, groups: [group] }
  }

  return {
    date,
    summary: previous?.summary ?? { label: '账户余额合计', value: withUnit(data?.totalAmt, '元') },
    groups: records.length ? [{ id: type, records }] : []
  }
}

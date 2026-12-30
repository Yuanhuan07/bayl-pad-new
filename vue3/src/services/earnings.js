// 每次点击只调用对应账户方法。请求参数由项目接口契约确定，context.memberId 为当前成员。
// 万能账户返回原始业务对象，其他账户返回弹窗视图数据 { summary?, date?, notice?, groups: [{ id, records }] }。
// records 每项含 id、product、number、insured、table: { columns, rows, dateKey } 或 tabs。
// 无记录返回 null，失败抛错。不要在这里引入预览数据。
function notConnected () {
  throw Object.assign(new Error('账户详情接口尚未接入'), { code: 'NOT_CONNECTED' })
}

export async function loadUniversalDetail ({ begDate, endDate }) {
  // TODO 接口替换：万能账户余额详情 /customer/policyView/queryUniversalAccountDetail
  // 将 dateParams 合入保单详情入参，返回包含 totalAmt、records 的业务对象。
  const dateParams = begDate && endDate ? { begDate, endDate } : {}
  // return await queryUniversalAccountDetail({ ...policyParams, ...dateParams })
  return notConnected(dateParams)
}

const universalColumns = [
  { key: 'transactionType', label: '交易类型', width: 120 },
  { key: 'transactionTime', label: '交易时间', width: 136 },
  { key: 'transactionAmount', label: '交易金额(元)', width: 144 },
  { key: 'settlementRate', label: '结算利率', width: 112 },
  { key: 'summary', label: '摘要', width: 160 }
]

export function buildUniversalDetail (data, dates, originalSummary) {
  const text = value => String(value ?? '').trim() || '--'
  const list = items => Array.isArray(items) ? items.filter(item => item && typeof item === 'object' && Object.keys(item).length) : []
  const total = text(data?.totalAmt)
  const records = list(data?.records).map((record, index) => ({
    id: 'universal-' + index,
    product: text(record.insuranceName),
    number: text(record.policyNo),
    meta: [{ label: '账户余额(元)：', value: text(record.accountBalance) }],
    expanded: index === 0,
    table: {
      columns: universalColumns,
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
    date: { start: data?.begDate || dates?.begDate || '', end: data?.endDate || dates?.endDate || '' },
    groups: records.length ? [{ id: 'universal', records }] : []
  }
}

export async function loadSurvivalDetail (context) {
  // TODO 接口替换：生存金账户余额详情（受益人下钻时带 beneficiaryId 和 parentPolicyId）
  return notConnected()
}

export async function loadInvestmentDetail (context) {
  // TODO 接口替换：投连账户价值详情
  return notConnected()
}

export async function loadDividendDetail (context) {
  // TODO 接口替换：红利账户余额详情
  return notConnected()
}

export const accountLoaders = {
  universal: loadUniversalDetail,
  survival: loadSurvivalDetail,
  beneficiary: loadSurvivalDetail,
  investment: loadInvestmentDetail,
  dividend: loadDividendDetail
}

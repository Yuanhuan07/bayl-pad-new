/*
 * payoutDetails.js —— 给付金详情数据访问层
 * 职责：把触发字段id映射到弹窗类型（payoutDetailEntries），按类型给出标题（payoutModalTitles），
 *       并按上下文（成员/账户/保单/受益人）从 payoutDetails.mock.json 取对应明细；对象不匹配时返回空态。
 * 数据来源：payoutDetails.mock.json（各给付类型的表格与日期数据，含模拟值）。
 * 被引用：App.vue（openPayoutDetail 映射入口）、BusinessModal.vue（标题）、PayoutDetails.vue（取明细）。
 */
import samples from './payoutDetails.mock.json'
import { rawPolicy, mockPolicyBases } from './mockData'

const money = n => Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// 真实项目注入的未来可领取保单明细（主险 + 附险的原始保单单元，已 flatMap 展开）。
// 未设置时保持 mock 回退，模拟预览不受影响。真实页面在 buildPageData 后调用 setFuturePolicies(futureRawList)。
let realFuturePolicies = null
export function setFuturePolicies (policies) {
  realFuturePolicies = Array.isArray(policies) ? policies : null
}

// 未来可领取详情：按保单明细取数。
// 金额 = 保单明细（主险 + 附险）income.futureSumPaidAmt 的累计（与保障一览「未来可领取」同口径）；
// 列表 = 保单明细 income.futureList；每张保单卡的「派发金额合计(元)」= 该保单主附险 futureSumPaidAmt 之和。
// 明细金额用 meta「派发金额合计(元)：」展示，与保单号/保障对象同一 grid、同一 <b> 样式（对齐设计稿）。
function policyUnits (policy) {
  const raw = (policy && (policy.raw || policy)) || {}
  return [raw, ...(Array.isArray(raw.additionalInsuranceList) ? raw.additionalInsuranceList : [])]
}
// 当前可领取的传统给付金：主附险分别展示，合计只累计各自的 totalAmount。
function buildTraditionalDetail (policies) {
  const columns = [
    { key: 'benefitType', label: '权益类型', width: 120 },
    { key: 'payableDate', label: '应付日期', width: 136 },
    { key: 'dispatchAmt', label: '派发金额(元)', width: 152 },
    { key: 'receiveFrequency', label: '领取频率', width: 120 },
    { key: 'benefitPeriodNo', label: '给付期数', width: 120 }
  ]
  const records = []
  let total = 0
  const units = Array.isArray(policies) ? policies.flatMap(policyUnits) : []
  for (const unit of units) {
    const item = unit?.receive?.traditional
    if (!item || typeof item !== 'object') continue
    const amount = Number(String(item.totalAmount ?? '').replace(/[,，]/g, ''))
    if (Number.isFinite(amount)) total += amount
    const rows = Array.isArray(item.detailInfos) ? item.detailInfos.filter(row => row && typeof row === 'object') : []
    if (!rows.length) continue
    const id = 'traditional-' + records.length
    records.push({
      id, product: item.insuranceName, number: item.policyNo, insured: item.insuredName,
      expanded: true,
      table: {
        columns,
        rows: rows.map((row, index) => ({
          ...row, id: id + '-row-' + index
        }))
      }
    })
  }
  return {
    title: '传统给付金',
    summary: { label: '可领取金额合计：', value: money(total) + '元' },
    notice: records.length ? '' : '暂无传统给付金明细',
    groups: [{ id: 'traditional', records }]
  }
}

function buildFutureDetail (context) {
  // 数据源优先级：setFuturePolicies 注入（真实项目）> context.futurePolicies（demo App.vue 透传）> mock。
  // 注入的 futureRawList 已 flatMap 展开主险+附险，直接逐单展示，不能再展开一次 additionalInsuranceList（会重复）。
  const injected = realFuturePolicies && realFuturePolicies.length
    ? realFuturePolicies
    : (context && Array.isArray(context.futurePolicies) && context.futurePolicies.length ? context.futurePolicies : null)
  const preExpanded = !!(realFuturePolicies && realFuturePolicies.length)
  const policies = injected || [rawPolicy, ...mockPolicyBases]
  const columns = [
    { key: 'benefitName', label: '权益类型', width: 136 },
    { key: 'payDate', label: '应付日期', width: 160 },
    { key: 'payoutAmt', label: '派发金额(元)', width: 168 },
    { key: 'unit', label: '给付期数', width: 160 }
  ]
  const built = policies.map((policy, index) => {
    // 注入的已展开单元逐条成卡；demo mock / context 传的主险保单才展开其附险。
    const units = preExpanded ? [(policy && (policy.raw || policy)) || {}] : policyUnits(policy)
    const raw = units[0] || {}
    const base = raw.base || {}
    // 每张保单派发金额合计：该保单主险 + 附险 futureSumPaidAmt 之和
    const amount = units.reduce((sum, unit) => {
      const income = (unit && unit.income) || {}
      return sum + (Number(income.futureSumPaidAmt) || 0)
    }, 0)
    // 列表：该保单主险 + 附险 futureList 合并
    const list = units.reduce((arr, unit) => {
      const income = (unit && unit.income) || {}
      return arr.concat(Array.isArray(income.futureList) ? income.futureList : [])
    }, [])
    return {
      amount,
      rowCount: list.length,
      record: {
        id: 'future-' + index,
        product: base.className || '',
        number: base.policyNo || '',
        // 派发金额合计：放在 meta 里，与保单号/保障对象同一 grid、同一 <b> 样式；label 已带(元)，值不加「元」
        meta: [{ label: '派发金额合计(元)：', value: money(amount) }],
        insured: (raw.relation && raw.relation.insuredName) || '',
        expanded: false,
        table: {
          columns,
          rows: list.map((row, i) => ({
            id: `future-${index}-row-${i}`,
            benefitName: row.benefitName || '',
            payDate: row.payDate || '',
            payoutAmt: row.payoutAmt != null ? money(row.payoutAmt) : '',
            unit: row.unit || ''
          })),
          dateKey: null
        }
      }
    }
  })
  // 派发金额合计为 0 的保单卡片不显示（对齐设计稿：只列有金额的未来可领取保单）
  const visible = built.filter(item => item.amount !== 0)
  const total = visible.reduce((sum, item) => sum + item.amount, 0)
  const totalRows = visible.reduce((sum, item) => sum + item.rowCount, 0)
  return {
    title: '未来可领取',
    summary: {
      label: totalRows <= 1 ? '未来可领取金额：' : '未来可领取金额合计：',
      value: money(total) + '元'
    },
    footer: '*未来收益测算仅支持部分险种，具体以产品条款为准',
    groups: [{ id: 'future', records: visible.map(item => item.record) }]
  }
}

// 触发字段ID → 弹窗类型 → 独立业务演示数据。两个人员/红利入口已经用户确认。
export const payoutDetailEntries = {
  'payout.received': { kind:'payout-received', dataId:'received' },
  'payout.received.traditional': { kind:'payout-received', dataId:'received' },
  'payout.received.survival': { kind:'payout-survival', dataId:'survival' },
  'payout.received.dividend': { kind:'payout-dividend', dataId:'dividend' },
  'payout.received.universal': { kind:'payout-universal', dataId:'universal' },
  'payout.received.investment': { kind:'payout-investment', dataId:'investment' },
  'payout.future': { kind:'payout-future', dataId:'future' },
  'payout.available.traditional': { kind:'payout-traditional', dataId:'traditional' },
  'payout.available.survival': { kind:'payout-survival', dataId:'survival' },
  'payout.available.dividend': { kind:'payout-dividend', dataId:'dividend' },
  'payout.available.universal': { kind:'payout-universal', dataId:'universal' },
  'payout.available.investment': { kind:'payout-investment', dataId:'investment' },
  'payout.survival.beneficiary': { kind:'payout-beneficiary', dataId:'beneficiary' }
}
const kinds = Object.fromEntries(Object.values(payoutDetailEntries).map(entry=>[entry.kind,entry.dataId]))
export const payoutModalTitles = Object.fromEntries(Object.entries(kinds).map(([kind,id])=>[kind,samples[id].title]))
const clone = value => JSON.parse(JSON.stringify(value))

export function getPayoutDetail (kind, context = null) {
  if (kind === 'payout-traditional') return buildTraditionalDetail(context?.traditionalPolicies || [])
  // 未来可领取详情：始终按保单明细取数（income.futureSumPaidAmt 累计 + income.futureList）。
  if (kind === 'payout-future') return buildFutureDetail(context)
  const sample = samples[kinds[kind]]
  if (!sample) return null
  const identity = context || {}
  const pending = () => ({ title:sample.title, groups:[], pending:true, objectLabel:identity.beneficiaryName || '', emptyText:'暂无该业务对象的明细数据' })
  // 只提供了默认成员的独立设计样例；其他对象不回退到这一份记录。
  if (identity.memberId != null && String(identity.memberId) !== '1') return pending()
  if (kind === 'payout-beneficiary' && identity.beneficiaryId != null && identity.beneficiaryId !== sample.beneficiaryId) return pending()
  const detail = clone(sample)
  if (identity.accountId || identity.policyId) {
    const records = detail.groups.flatMap(group=>group.records)
    const match = records.filter(record=>identity.accountId ? record.id===identity.accountId : record.number===identity.policyId)
    if (!match.length) return pending()
    // 保留设计中的全量列表和合计，定位对象仅控制初始展开，不重算汇总。
    records.forEach(record=>{ record.expanded=match.some(item=>item.id===record.id) })
  }
  return detail
}

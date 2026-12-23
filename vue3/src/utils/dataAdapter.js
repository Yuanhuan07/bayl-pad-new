// ============================================================================
// utils/dataAdapter.js —— 真实数据入口（纯方法：不发请求、不含 mock 数据）
//
// 你只负责调自己的真实接口，把返回数据传给下面三个方法，页面模型由这里转换：
//   1. destructurePolicyDetail(raw)              解构真实保单明细接口返回的数据
//   2. flattenPolicyUnits(raw)                   把主险 + 附险展平成平铺数组
//   3. buildPageData(customer, family, policy)   公共方法：三块真实数据一次性转成页面模型
//
// 【重要】真实接口一条保单的模块全部同级（来自用户实际解构）：
//   const { base, relation, coverage, payment, loan, claim, income, reinst, surr, other } = policy
// 即：base 里只放基本信息，relation/coverage/loan/... 与 base 平级，不是嵌在 base 里。
// 本文件的取值统一走 moduleField(policy, 模块, 字段)，兼容三种结构：
//   ① 真实同级：policy.loan.loanAmountAndRate
//   ② 旧 mock 嵌套：policy.base.loan.loanAmountAndRate
//   ③ 一层平铺：policy.base.loanAmountAndRate / policy.loanAmountAndRate
// 返回结构与页面当前使用的完全一致：{ customer, people, records, policies }
//   policies 仍是「主险 + 内嵌 addons」的嵌套结构，页面渲染不用改。
// ============================================================================
import { asset } from '../asset'

// ---------------- 内部辅助（不对外暴露） ----------------
const money = value => {
  if (value == null || value === '') return (0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  // 后端金额可能带千分位逗号（如 "120,000.00"）：先剔除逗号再转数值，避免 Number("120,000.00") => NaN。
  const normalized = String(value).replace(/,/g, '').trim()
  const number = Number(normalized)
  // 非数值文本（如「已缴清」）原样返回，后端返回啥就是啥，不制造 NaN。
  if (!Number.isFinite(number)) return String(value)
  return number.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
// 利率统一口径：后端返回数值原样拼 %，不做 ×100、不做 toFixed；空值显示 --；已带 % 不重复拼。
const percent = value => {
  const str = String(value ?? '').trim()
  if (!str || str === '--') return '--'
  return str.endsWith('%') ? str : `${str}%`
}

// 贷款测算只格式化有效数字，空值与服务端占位文本原样保留。
export function formatLoanAmount(value) {
  const normalized = String(value ?? '').replace(/[,，]/g, '').trim()
  if (!normalized || !Number.isFinite(Number(normalized))) return value
  return money(normalized)
}

function formatLoanRate(value) {
  const str = String(value ?? '').trim()
  return str && Number.isFinite(Number(str)) ? `${str}%` : value
}

export function loanField(unit, key) {
  for (const source of [unit?.loan, unit?.base?.loan, unit?.base, unit]) {
    if (source && Object.prototype.hasOwnProperty.call(source, key)) return source[key]
  }
}

const text = value => (value == null || value === '' ? '--' : String(value))

// 温馨提示接口适配：按截图结构 {requestId, items:[{policyNo, scripts:[{type,typeName,...,content}]}]}，
// 取 items[].scripts[].content，按顺序摊平成一维数组（弹窗用 index+1 展示序号）。兼容 {code,data} 外层包装。
export function buildWarmNoticeItems(res) {
  const source = (res && res.data) ? res.data : res
  const items = (source && Array.isArray(source.items)) ? source.items : []
  return items.reduce((list, item) => {
    const scripts = (item && Array.isArray(item.scripts)) ? item.scripts : []
    scripts.forEach(script => {
      const content = script && script.content
      if (content != null && content !== '') list.push(content)
    })
    return list
  }, [])
}

// 已保障：优先取后端字段 base.nowCoverageYears（形如 "364天" / "1年"），拆成数值 + 单位。
// 字段缺失时回退到按 base.issueDate 距当天计算（满 365 天折算整年）。
function buildDuration(policy) {
  const raw = moduleField(policy, 'base', 'nowCoverageYears')
  const text = raw == null ? '' : String(raw).trim()
  const match = text.match(/^(\d+)\s*(年|天)$/)
  if (match) return { value: match[1], unit: match[2] }
  const issueDate = moduleField(policy, 'base', 'issueDate')
  if (!issueDate) return { value: '0', unit: '天' }
  const time = new Date(String(issueDate).replace(/-/g, '/')).getTime()
  if (!Number.isFinite(time)) return { value: '0', unit: '天' }
  const days = Math.max(0, Math.floor((Date.now() - time) / 86400000))
  return days >= 365 ? { value: String(Math.floor(days / 365)), unit: '年' } : { value: String(days), unit: '天' }
}

// 安全多路径取值：按顺序尝试每个路径，取第一个有效值；都没有则返回 fallback。
function pick(source, paths, fallback = 0) {
  for (const path of paths) {
    let value = source
    for (const key of path.split('.')) {
      if (value == null) { value = undefined; break }
      value = value[key]
    }
    if (value !== undefined && value !== null && value !== '') return value
  }
  return fallback
}

// 模块级取值：真实接口各模块（relation/coverage/payment/loan/claim/income/reinst/surr/other）与 base 同级。
// ① 同级 policy[module][field] → ② 旧 mock policy.base[module][field] → ③ 一层平铺 policy.base[field] / policy[field]
function moduleField(policy, module, field, fallback = '') {
  const p = policy || {}
  const b = p.base || {}
  const sources = module === 'base'
    ? [b, p]
    : [p[module], b[module], b, p]
  for (const source of sources) {
    if (source && source[field] !== undefined && source[field] !== null && source[field] !== '') return source[field]
  }
  return fallback
}

// ---------------- 退保金测算：真实字段 + 缺失模拟兜底 ----------------
// 只认用户确认过的真实字段；接口没给时用这里的模拟值兜底，避免页面出现空白。
const SURRENDER_SIMULATED = {
  insured: '**',
  termination: '退保',
  nextDate: '--',
  surrender: 0,
  actual: 0,
  receivable: 0,
  temporaryBalance: 0,
  debt: 0,
  cumulativePaid: 0,
  responsibilityStart: '--'
}
const fallbackValue = (value, fallback) => (value === '' || value == null ? fallback : value)

// 单个主险/附险单元 → 退保金测算卡片数据。
// 字段严格按用户确认：relation.insuredName / surr.endtype / surr.nextPayDate /
// surr.retAmt / surr.sjTbAmt / surr.otherUnpaidAmt / surr.trans_loan_amt /
// loan.extLoanAmt / surr.allpayamt / surr.zrqq。
export function buildSurrenderSample(unit, fallback = {}) {
  const read = (module, field) => moduleField(unit, module, field, '')
  const pick = (key, module, field) => fallbackValue(read(module, field), fallback[key] ?? SURRENDER_SIMULATED[key])
  const readNum = (module, field) => {
    const raw = read(module, field)
    return Number(String(raw == null || raw === '' ? 0 : String(raw).replace(/,/g, ''))) || 0
  }
  // 保单欠款 = 贷款本息 loan.loanAmountAndRate + 垫交本息 loan.extPadAmt（与问号气泡同源，按当前单元取值）
  const loanValue = readNum('loan', 'loanAmountAndRate')
  const advanceValue = readNum('loan', 'extPadAmt')
  return {
    source: 'real-surrender-fields',
    product: text(read('base', 'className')),
    status: text(read('base', 'status')),
    insured: pick('insured', 'relation', 'insuredName'),
    termination: pick('termination', 'surr', 'endtype'),
    nextDate: pick('nextDate', 'surr', 'nextPayDate'),
    surrender: money(pick('surrender', 'surr', 'retAmt')),
    actual: money(pick('actual', 'surr', 'sjTbAmt')),
    receivable: money(pick('receivable', 'surr', 'otherUnpaidAmt')),
    temporaryBalance: money(pick('temporaryBalance', 'surr', 'trans_loan_amt')),
    debt: money(loanValue + advanceValue),
    // 「保单欠款」问号气泡分项：贷款本息 loan.loanAmountAndRate + 垫交本息 loan.extPadAmt（当前单元真实字段）
    debtBreakdown: {
      loanBalance: money(loanValue),
      advanceBalance: money(advanceValue)
    },
    cumulativePaid: money(pick('cumulativePaid', 'surr', 'allpayamt')),
    responsibilityStart: text(pick('responsibilityStart', 'surr', 'zrqq'))
  }
}

// 一条保单（主险 + 附险）→ 结果页需要的完整测算样例；附险缺被保险人时回退主险姓名。
export function buildSurrenderCalculation(raw, addonRaws = [], fallback = {}) {
  const main = buildSurrenderSample(raw, fallback.main || fallback)
  const addonFallbacks = fallback.addons || []
  const addons = (addonRaws || []).map((item, index) => buildSurrenderSample(item, { insured: main.insured, ...(addonFallbacks[index] || {}) }))
  return { ...main, addon: addons[0], addons }
}

// ---------------- 复效测算：真实字段 reinst 模块 ----------------
// 字段严格按用户确认：relation.insuredName / reinst.invdate / bllngAmnt / period /
// revrate / jfamount / realRateAmount / realAmount / isReinst / noReinstdesc。
// 「实际利息」问号提示的复效利息 / 优惠利息取真实字段 reinst.rateAmount / reinst.discountRateAmount。
export function buildReinstatementSample(unit) {
  const get = (module, field) => moduleField(unit, module, field, '')
  return {
    source: 'real-reinst-fields',
    eligible: String(get('reinst', 'isReinst')) === '1',
    isReinst: get('reinst', 'isReinst'),
    status: text(moduleField(unit, 'base', 'status')),
    insured: text(get('relation', 'insuredName')),
    lapseDate: text(get('reinst', 'invdate')),
    premium: money(get('reinst', 'bllngAmnt')),
    periods: text(get('reinst', 'period')),
    rate: percent(get('reinst', 'revrate')),
    amount: money(get('reinst', 'jfamount')),
    interest: money(get('reinst', 'realRateAmount')),
    // 实际利息问号提示公式分项：真实字段 reinst.rateAmount（复效利息）/ reinst.discountRateAmount（优惠利息）
    interestBreakdown: {
      rateAmount: money(get('reinst', 'rateAmount')),
      discountRateAmount: money(get('reinst', 'discountRateAmount'))
    },
    actual: money(get('reinst', 'realAmount')),
    reason: get('reinst', 'noReinstdesc')
  }
}

// 贷款测算样例：主险 + 每张附险各自用自己的 loan 字段生成（真实同级结构，走 moduleField）。
// 字段口径与 loanCalculation.js 一致：loanType 测算类型 / csMaxLoanAmt 最高可贷 / 期限固定 6 个月 /
// csNewRate 测算利率 / csInterest 预估利息 / loanAmountAndRate 贷款本息 / loanAmount 贷款本金 /
// loanAllRate 贷款利息 / externalRateAmount 逾期利息 / externalRate 逾期利率。
// 可贷判断按真实字段 isLoan / isHkFlag（不使用遗留 canLoan）。
export function buildLoanSample (unit) {
  const get = field => loanField(unit, field)
  const eligible = String(get('isLoan')) === '1' || String(get('isHkFlag')) === '1'
  return {
    status: eligible ? 'eligible' : 'ineligible',
    calculation: get('loanType'),
    maximum: formatLoanAmount(get('csMaxLoanAmt')),
    term: '6个月',
    rate: formatLoanRate(get('csNewRate')),
    estimatedInterest: formatLoanAmount(get('csInterest')),
    balance: formatLoanAmount(get('loanAmountAndRate')),
    loanRate: formatLoanRate(get('csNewRate')),
    principal: formatLoanAmount(get('loanAmount')),
    interest: formatLoanAmount(get('loanAllRate')),
    overdueInterest: formatLoanAmount(get('externalRateAmount')),
    overdueRate: formatLoanRate(get('externalRate')),
    reason: get('noLondesc')
  }
}

// 一条保单（主险 + 附险）→ 贷款结果页完整样例；附险各自用自己的 loan 字段。
export function buildLoanCalculation (raw, addonRaws = []) {
  const main = buildLoanSample(raw)
  const addons = (addonRaws || []).map(item => buildLoanSample(item))
  return { ...main, addon: addons[0], addons }
}

// 一条保单（主险 + 附险）→ 复效结果页完整样例；附险各自用自己的 reinst 字段。
export function buildReinstatementCalculation(raw, addonRaws = []) {
  const main = buildReinstatementSample(raw)
  const addons = (addonRaws || []).map(item => buildReinstatementSample(item))
  return { ...main, addon: addons[0], addons }
}

// 字段映射：模块与字段全部按真实接口同级结构书写（模块--字段）
const FIELD_MAP = [
  { key: 'policyNo', label: '保单号', path: 'base.policyNo', section: 'header' },
  { key: 'yibaozhang', label: '已保障', path: 'base.nowCoverageYears（形如 364天 / 1年）', section: 'header' },
  { key: 'className', label: '险种名称', path: 'base.className', section: 'header' },
  { key: 'status', label: '保单状态', path: 'base.status', section: 'header' },
  { key: 'insuredName', label: '被保险人', path: 'relation.insuredName', section: 'base' },
  { key: 'coveragePeriod', label: '保障期限', path: 'coverage.coveragePeriod', section: 'base' },
  { key: 'issueDate', label: '生效日期', path: 'base.issueDate', section: 'base' },
  { key: 'nextPayDate', label: '下次交费日期', path: 'surr.nextPayDate', section: 'base' },
  { key: 'payTM', label: '交费年限', path: 'payment.paytm', section: 'detail' },
  { key: 'curBllngPrem', label: '期交保费', path: 'payment.curBllngPrem', section: 'detail', amount: true },
  { key: 'notPayPeriod', label: '剩余交费期数', path: 'payment.notPayPeriod', section: 'detail' },
  { key: 'amt', label: '主险保额', path: 'coverage.amt', section: 'detail', amount: true },
  { key: 'cashValue', label: '现金价值', path: 'coverage.cashValue', section: 'detail', amount: true, action: 'cash-value' },
  { key: 'distributedSumPaidAmt', label: '已领给付金', path: 'income.distributedSumPaidAmt', section: 'detail', amount: true },
  { key: 'realPayAmount', label: '理赔实付', path: 'claim.realPayAmount', section: 'detail', amount: true },
  { key: 'loanAmountAndRate', label: '贷款本息', path: 'loan.loanAmountAndRate', section: 'detail', amount: true, action: 'loan-interest' },
  { key: 'extPadAmt', label: '垫交本息', path: 'loan.extPadAmt', section: 'detail', amount: true, action: 'advance-interest' },
  { key: 'sgsyrName', label: '身故受益人', path: 'base.sgsyrName', section: 'detail' },
  { key: 'scsyrName', label: '生存受益人', path: 'base.scsyrName', section: 'detail' }
]
const FIELD_ACTION = { cashValue: 'cash-value', loanAmountAndRate: 'loan-interest', extPadAmt: 'advance-interest' }
const BASE_FIELDS = FIELD_MAP.filter(item => item.section === 'base')
const DETAIL_FIELDS = FIELD_MAP.filter(item => item.section === 'detail')

function readField(policy, key) {
  switch (key) {
    case 'policyNo': return moduleField(policy, 'base', 'policyNo')
    case 'yibaozhang': { const d = buildDuration(policy); return `${d.value}${d.unit}` }
    case 'className': return moduleField(policy, 'base', 'className')
    case 'status': return moduleField(policy, 'base', 'status')
    case 'insuredName': return moduleField(policy, 'relation', 'insuredName')
    case 'coveragePeriod': return moduleField(policy, 'coverage', 'coveragePeriod')
    case 'issueDate': return moduleField(policy, 'base', 'issueDate')
    case 'nextPayDate': return moduleField(policy, 'surr', 'nextPayDate')
    case 'payTM': return moduleField(policy, 'payment', 'paytm')
    case 'curBllngPrem': return moduleField(policy, 'payment', 'curBllngPrem')
    case 'notPayPeriod': return moduleField(policy, 'payment', 'notPayPeriod')
    case 'amt': return moduleField(policy, 'coverage', 'amt')
    case 'cashValue': return moduleField(policy, 'coverage', 'cashValue')
    case 'distributedSumPaidAmt': return moduleField(policy, 'income', 'distributedSumPaidAmt')
    case 'realPayAmount': return moduleField(policy, 'claim', 'realPayAmount')
    case 'loanAmountAndRate': return moduleField(policy, 'loan', 'loanAmountAndRate')
    case 'extPadAmt': return moduleField(policy, 'loan', 'extPadAmt')
    case 'sgsyrName': return moduleField(policy, 'base', 'sgsyrName')
    case 'scsyrName': return moduleField(policy, 'base', 'scsyrName')
    default: return undefined
  }
}

function displayField(meta, policy) {
  const value = readField(policy, meta.key)
  // 保单明细字段值原样透传：后端没给就显示空，不填 '--' 也不造 '0.00'。
  const empty = value == null || value === ''
  return {
    label: meta.label,
    key: meta.key,
    path: meta.path,
    value: empty ? '' : (meta.amount ? money(value) : meta.suffix ? `${value}${meta.suffix}` : String(value)),
    raw: value,
    ...(FIELD_ACTION[meta.key] ? { action: FIELD_ACTION[meta.key], link: true } : {})
  }
}

// 单个险种（主险/附险）→ 页面单元结构。input 传整条保单（含同级模块），raw 保留整条供测算页读取。
function buildUnit(input) {
  const policy = input || {}
  return {
    number: moduleField(policy, 'base', 'policyNo'),
    product: moduleField(policy, 'base', 'className'),
    status: moduleField(policy, 'base', 'status'),
    insured: moduleField(policy, 'relation', 'insuredName'),
    holder: moduleField(policy, 'relation', 'ownerName'),
    duration: buildDuration(policy),
    baseFields: BASE_FIELDS.map(meta => displayField(meta, policy)),
    detailFields: DETAIL_FIELDS.map(meta => displayField(meta, policy)),
    raw: policy
  }
}

// 垫交本息明细（保单明细/附险点击「垫交本息」弹出的明细框）：
// 从单个保单单元取真实 loan 字段，主险/附险各取自己的 raw。
// 字段：loan.padDt 垫交日期 / loan.padAmt 垫交金额 / loan.padRate 垫交利率。
// 有真实值时返回 sections；没有真实值返回 []，由调用方回退到演示数据，保证 mock 预览不受影响。
export function buildAdvanceInterestSections(unit) {
  const raw = (unit && (unit.raw || unit)) || {}
  const padDt = moduleField(raw, 'loan', 'padDt')
  const padAmt = moduleField(raw, 'loan', 'padAmt')
  const padRate = moduleField(raw, 'loan', 'padRate')
  const hasReal = [padDt, padAmt, padRate].some(value => value !== '' && value != null)
  if (!hasReal) return []
  const rateText = `${padRate}%`
  return [{
    id: 'advance',
    title: '垫交本息',
    fields: [
      { label: '垫交日期', value: text(padDt) },
      { label: '垫交金额(元)', value: padAmt === '' || padAmt == null ? '--' : money(padAmt) },
      { label: '垫交利率', value: rateText }
    ]
  }]
}

// 一条保单原始数据 → 平铺的保单明细单元（主险 + 附险），用于保障一览逐单累计
function toOverviewUnits(raw) {
  const detail = destructurePolicyDetail(raw)
  const units = [detail.raw]
  for (const addon of detail.additionalInsuranceList || []) {
    // 保留完整附加险对象（同级结构下 payment/loan 等模块与 base 平级，只取 base 会丢模块字段）
    units.push(addon)
  }
  return units
}

// 跨全部保单明细单元累计同名字段
function sumField(units, module, field) {
  return units.reduce((total, unit) => {
    const value = Number(moduleField(unit, module, field))
    return total + (Number.isFinite(value) ? value : 0)
  }, 0)
}

// 长险已交保费合计：只累计「longinDicator=1 或 isSyFlag=1」的保单单元的 payment.payPrem
function isLongTermUnit(unit) {
  return String(moduleField(unit, 'base', 'longinDicator')) === '1'
    || String(moduleField(unit, 'base', 'isSyFlag')) === '1'
}
function sumLongTermPaidPrem(units) {
  return units.reduce((total, unit) => {
    if (!isLongTermUnit(unit)) return total
    const value = Number(moduleField(unit, 'payment', 'payPrem'))
    return total + (Number.isFinite(value) ? value : 0)
  }, 0)
}

// 短险已交保费合计：只累计「longinDicator=2 且 isSyFlag!=1」的保单单元的 payment.payPrem
function isShortTermUnit(unit) {
  return String(moduleField(unit, 'base', 'longinDicator')) === '2'
    && String(moduleField(unit, 'base', 'isSyFlag')) !== '1'
}
function sumShortTermPaidPrem(units) {
  return units.reduce((total, unit) => {
    if (!isShortTermUnit(unit)) return total
    const value = Number(moduleField(unit, 'payment', 'payPrem'))
    return total + (Number.isFinite(value) ? value : 0)
  }, 0)
}

// 现金价值演示表：取当前保单单元（主险/附险各自 raw）的真实字段
//   relation.ownerName                          投保人姓名
//   coverage.cashValueByPolicyYearCashValueList 列表：policyYear 保单年度 / cashValue 现金价值(元)
// 接口没给列表时返回空 rows，由调用方回退 mock。
export function buildCashValueData(unit) {
  const raw = (unit && (unit.raw || unit)) || {}
  const holder = moduleField(raw, 'relation', 'ownerName')
  const list = moduleField(raw, 'coverage', 'cashValueByPolicyYearCashValueList')
  const rows = Array.isArray(list) ? list.map((item, index) => {
    const year = item.policyYear == null || item.policyYear === '' ? '' : String(item.policyYear)
    return {
      year: !year || /保单年度/.test(year) ? year : `第${year}保单年度`,
      amount: money(item.cashValue),
      shaded: index % 2 === 1
    }
  }).filter(row => row.year) : []
  return { holder, rows }
}

// 贷款本息明细弹窗：从当前单元 raw 的 loan 模块取真实字段（主险/附险各自单元）。
// 贷款：beginDate 起期 / endDate 终期 / allAmount 本息 / amount 金额 / rate 利率 /
//       repRateAmount 利息 / externalRateAmount 逾期利息 / externalRate 逾期利率。
// 续贷：extendBeginDate / extendEndDate / extendAllAmount / extendAmount / extendRate /
//       extendRepRateAmount / extendExternalRateAmount / extendExternalRate。
export function buildLoanInterestSections(unit) {
  const raw = (unit && (unit.raw || unit)) || {}
  const get = name => moduleField(raw, 'loan', name)
  const amount = value => (value === '' || value == null ? '--' : money(value))
  const rate = percent // 利率统一口径：后端数值原样拼 %，不 ×100
  const loanFields = [
    { label: '贷款起期', value: text(get('beginDate')) },
    { label: '贷款终期', value: text(get('endDate')) },
    { label: '贷款本息(元)', value: amount(get('allAmount')) },
    { label: '贷款金额(元)', value: amount(get('amount')) },
    { label: '贷款利率', value: rate(get('rate')) },
    { label: '贷款利息', value: amount(get('repRateAmount')) },
    { label: '逾期利息(元)', value: amount(get('externalRateAmount')) },
    { label: '逾期利率', value: rate(get('externalRate')) }
  ]
  const extendFields = [
    { label: '续贷起期', value: text(get('extendBeginDate')) },
    { label: '续贷终期', value: text(get('extendEndDate')) },
    { label: '续贷本息(元)', value: amount(get('extendAllAmount')) },
    { label: '续贷金额(元)', value: amount(get('extendAmount')) },
    { label: '续贷利率', value: rate(get('extendRate')) },
    { label: '续贷利息', value: amount(get('extendRepRateAmount')) },
    { label: '续贷逾期利息(元)', value: amount(get('extendExternalRateAmount')) },
    { label: '续贷逾期利率', value: rate(get('extendExternalRate')) }
  ]
  // 两组全为空（接口未给 loan 模块）时返回空数组，上层回退演示数据。
  if (![...loanFields, ...extendFields].some(item => item.value !== '--')) return []
  return [
    { id: 'loan', title: '贷款', fields: loanFields },
    { id: 'renewal', title: '续贷贷款', fields: extendFields }
  ]
}

// 保障一览：每个值都是「累计全部保单明细对应字段」的结果（后端确认的取值字段名）
// 有/无逾期：保单明细里只要有一张保单有欠款（loan.isExternal=1）即为有逾期，全部为 0 才无逾期
function buildOverviewRecord(units = []) {
  const v = (module, field) => money(sumField(units, module, field))
  // 理赔实付金额：全部保单明细累计 claim.realPayAmount；没有理赔实付（合计为 0）时显示 '--'
  const claimTotal = sumField(units, 'claim', 'realPayAmount')
  return {
    paid: money(sumLongTermPaidPrem(units)),           // 长险已交保费合计 <- 仅 longinDicator=1 或 isSyFlag=1 的保单，累计 payment.payPrem
    shortPaid: money(sumShortTermPaidPrem(units)),     // 短险已交保费合计 <- 仅 longinDicator=2 且 isSyFlag!=1 的保单，累计 payment.payPrem
    value: v('coverage', 'cashValue'),                 // 保单现有价值 <- coverage.cashValue
    claim: claimTotal > 0 ? money(claimTotal) : '--', // 理赔实付金额 <- claim.realPayAmount（合计为0显示'--'）
    debt: v('loan', 'loanAmountAndRate'),              // 贷款本息 <- loan.loanAmountAndRate
    loan: v('surr', 'oweloanamt'),                     // 未偿还贷款本息 <- surr.oweloanamt
    surrender: v('surr', 'actsrdamt'),                 // 退保金额 <- surr.actsrdamt
    principal: v('loan', 'loanAmount'),                // 贷款未还本金 <- loan.loanAmount
    interest: v('loan', 'loanRate'),                   // 贷款未还利息 <- loan.loanRate
    advanceDebt: v('loan', 'extPadAmt'),               // 垫交本息 <- loan.extPadAmt
    advancePrincipal: v('loan', 'extPadBalance'),      // 垫交未还本金 <- loan.extPadBalance（mock 数据未提供，见 mockData.js）
    advanceInterest: v('loan', 'extPadInterest'),      // 垫交未还利息 <- loan.extPadInterest（mock 数据未提供，见 mockData.js）
    overdue: units.some(unit => String(moduleField(unit, 'loan', 'isExternal')) === '1'),
    available: v('income', 'receivableSumPaidAmt'),    // 当前可领取 <- income.receivableSumPaidAmt（顶层值直接取该字段，不再由明细相加）
    received: v('income', 'receivedSumPaidAmt'),       // 当前已领取 <- income.receivedSumPaidAmt
    future: v('income', 'futureSumPaidAmt'),           // 未来可领取 <- income.futureSumPaidAmt
    payouts: [
      { name: '传统给付金', value: v('income', 'receivableSumPaidAmt'), helpField: 'payout.available.traditional' },
      { name: '生存金账户余额', value: v('income', 'scjAcctAmt'), helpField: 'payout.available.survival' },
      { name: '红利账户余额', value: v('income', 'hlAcctAmt'), helpField: 'payout.available.dividend' },
      { name: '万能账户余额', value: v('income', 'wnxAcctAmt'), helpField: 'payout.available.universal' },
      { name: '投连险账户余额', value: v('income', 'tlxAcctAmt'), helpField: 'payout.available.investment' }
    ],
    receivedPayouts: [
      { name: '传统给付金', value: '0.00', helpField: 'payout.received.traditional', mock: true }, // 真实字段待确认，明细项暂固定 0.00，不累加；顶部「当前已领取」总额仍取 receivedSumPaidAmt
      { name: '生存金账户领取', value: v('income', 'distributedSumPaidAmt'), helpField: 'payout.received.survival' },
      { name: '红利账户领取', value: '0.00', helpField: 'payout.received.dividend', mock: true },
      { name: '万能账户领取', value: '0.00', helpField: 'payout.received.universal', mock: true },
      { name: '投连险账户领取', value: '0.00', helpField: 'payout.received.investment', mock: true }
    ]
  }
}

// 贷款记录：与其他字段一样，直接依据保单明细派生（主险 + 附加险逐单展开）。
// 每条保单明细的 loan 模块带 recordDate/recordType(1贷款,2续贷,3还款)/recordAmount/
// recordRate/recordChannel/recordPolicyNo；无贷款记录字段的单元自动过滤。
const LOAN_RECORD_TYPE = { '1': '贷款', '2': '续贷', '3': '还款', 1: '贷款', 2: '续贷', 3: '还款' }
function loanAmount(value) {
  if (value === '' || value == null) return text(value)
  return Number.isFinite(Number(value)) ? money(value) : String(value)
}
function loanRate(value) {
  return percent(value)
}
export function buildLoanRecords(policies = []) {
  return policies
    .flatMap(unit => [unit])
    .filter(unit => ['recordDate', 'recordType', 'recordAmount', 'recordRate', 'recordChannel'].some(field => moduleField(unit, 'loan', field) !== ''))
    .map(unit => {
      const rawType = moduleField(unit, 'loan', 'recordType')
      return {
        date: text(moduleField(unit, 'loan', 'recordDate')),
        type: LOAN_RECORD_TYPE[rawType] || text(rawType),
        amount: loanAmount(moduleField(unit, 'loan', 'recordAmount')),
        rate: loanRate(moduleField(unit, 'loan', 'recordRate')),
        channel: text(moduleField(unit, 'loan', 'recordChannel')),
        policy: text(moduleField(unit, 'loan', 'recordPolicyNo') || moduleField(unit, 'base', 'policyNo'))
      }
    })
}

function buildFamilyPeople(members = []) {
  return members.map((member, index) => {
    const insured = member && member.insured ? member.insured : {}
    const relation = insured.relation || ''
    return {
      id: index + 1,
      avatar: insured.gender === '女' ? asset('女') : asset('男'),
      name: insured.name,
      role: relation,
      meta: `${insured.gender || '--'} · ${insured.age || '--'}岁`,
      policies: member && member.policyCount,
      holder: member && member.ownerName,
      type: member && member.classType,
      coverage: '--',
      raw: member
    }
  })
}

// ---------------- 对外三个方法 ----------------

// 方法1：解构真实保单明细接口返回的数据
// 兼容：{ base } / { data:{ base } } / { policyDetail:{ base } } /
//       { policyInfo:{ base } } / 数组首项
// 返回：{ base, additionalInsuranceList, raw }；raw 是整条保单，各模块与 base 同级
export function destructurePolicyDetail(raw = {}) {
  const source = Array.isArray(raw) ? raw[0] : raw
  const policyData = source?.policyDetail || source?.policyInfo || source?.data || source || {}
  const base = policyData.base || policyData || {}
  const additionalInsuranceList = policyData.additionalInsuranceList || base.additionalInsuranceList || []
  return { base, additionalInsuranceList, raw: policyData }
}

// 方法2：把主险 + 附险展平成平铺数组
// 返回：[主险单元, 附险单元1, 附险单元2, ...]，每项已转成页面单元结构，
//       并带 part('main'|'addon') / isAddon / mainPolicyNo / appf 标记。
export function flattenPolicyUnits(raw = {}) {
  const detail = destructurePolicyDetail(raw)
  const base = detail.base
  const mainNo = base.policyNo || ''
  const main = { ...buildUnit(detail.raw), appf: base.appf ?? '0', part: 'main', isAddon: false, mainPolicyNo: mainNo }
  const addons = (detail.additionalInsuranceList || []).map(item => {
    const unitBase = item && item.base ? item.base : item || {}
    return {
      ...buildUnit(item),
      appf: unitBase.appf ?? '1',
      part: 'addon',
      isAddon: true,
      mainPolicyNo: mainNo
    }
  })
  return [main, ...addons]
}

// 客户信息展示字段：投诉标记透传 + 从保单明细按 base 统计三类保单数量。
// 兼容三种入参：原始保单 {base} / 页面模型 {raw} / 裸 base 对象。
export function buildCustomerFields(customerRaw = {}, policyRaw = []) {
  const flag = customerRaw && customerRaw.isMeComplaintFlag
  let activePolicies = 0
  let lapsedPolicies = 0
  let reinstatedPolicies = 0
  for (const item of toPolicyList(policyRaw)) {
    // isValid / isAfterFx 在 base 里；附加险不重复计数
    const base = (item && item.base) || (item && item.raw) || item || {}
    const isValid = String(base.isValid == null ? '' : base.isValid)
    if (isValid === '1') activePolicies++
    else if (isValid === '0') lapsedPolicies++
    if (String(base.isAfterFx == null ? '' : base.isAfterFx) === '1') reinstatedPolicies++
  }
  return {
    isMeComplaintFlag: flag === '1' || flag === 1 || flag === true,
    activePolicies,
    lapsedPolicies,
    reinstatedPolicies
  }
}

// 把保单明细的原始返回统一成「保单条目数组」：
// 兼容直接数组、{data:[...]}、{policyDetail:[...]}、{policyInfo:[...]}、{list:[...]}，以及单条 {base}
function toPolicyList(raw) {
  if (Array.isArray(raw)) return raw
  if (!raw || typeof raw !== 'object') return []
  for (const key of ['data', 'policyDetail', 'policyInfo', 'list', 'result']) {
    if (Array.isArray(raw[key])) return raw[key]
  }
  return [raw] // 单条保单（destructurePolicyDetail 会继续解包 base）
}

// 单条保单条目 → 页面保单单元（主险内嵌 addons）。传整条 item 给 buildUnit，保留同级模块供测算页读取。
function buildPolicyItem(item) {
  const detail = destructurePolicyDetail(item)
  const addons = (detail.additionalInsuranceList || []).map(entry => buildUnit(entry))
  const surrender = buildSurrenderCalculation(detail.raw, detail.additionalInsuranceList)
  const reinstatement = buildReinstatementCalculation(detail.raw, detail.additionalInsuranceList)
  const loan = buildLoanCalculation(detail.raw, detail.additionalInsuranceList)
  return {
    ...buildUnit(detail.raw),
    productTag: '',
    addon: addons[0] || null,
    addons,
    additionalInsuranceList: detail.additionalInsuranceList,
    calculations: { surrender, reinstatement, loan }
  }
}

// 方法3：公共方法 —— 三块真实数据一次性转成页面模型
export function buildPageData(customerRaw = {}, familyRaw = [], policyRaw = {}) {
  const list = toPolicyList(policyRaw)
  const customer = { ...customerRaw, ...buildCustomerFields(customerRaw, policyRaw) }
  const people = buildFamilyPeople(Array.isArray(familyRaw) ? familyRaw : [])
  const policies = list.map(buildPolicyItem)
  // 保障一览：累计全部保单明细（主险 + 附险）的对应字段，概览页两条记录共用同一份汇总
  const overviewUnits = list.flatMap(toOverviewUnits)
  const records = {}
  for (let i = 1; i <= 2; i++) records[i] = buildOverviewRecord(overviewUnits)
  // 贷款记录：依据保单明细（主险 + 附险）派生，随真实数据自动更新
  const loanRecords = buildLoanRecords(overviewUnits)
  return { customer, people, records, policies, loanRecords }
}

// 给付金概览接口 /queryReceiveInfo：只取当前已领取 receivedAmt / 当前可领取 receivableAmt 两组。
// 两组明细各 5 项：传统给付金 / 生存金账户余额 / 红利账户余额 / 万能账户余额 / 投连险账户余额。
// 未来可领取不走此接口：外层值与详情弹窗统一取保单明细 income.futureSumPaidAmt 累计（不读接口 futureReceivableAmt，避免覆盖成 0）。
// 入参可直接传接口完整返回 { code, msg, data }；无有效金额字段时返回 null，调用方保留 mock 数据。
// 返回的 payouts / receivedPayouts 字段名与页面模型一致，便于在 data 层直接合并覆盖。
export function buildReceiveInfo(res) {
  const source = res && typeof res === 'object' && res.data ? res.data : res
  if (!source || typeof source !== 'object' || (source.receivedAmt == null && source.receivableAmt == null)) return null
  const cell = value => (value === '' || value == null ? '--' : String(value))
  const detailRows = (detail, prefix) => {
    const row = detail || {}
    return [
      { name: '传统给付金', value: cell(row.traditionalPaymentAmt), helpField: prefix + '.traditional' },
      { name: '生存金账户余额', value: cell(row.survivalAccountBalance), helpField: prefix + '.survival' },
      { name: '红利账户余额', value: cell(row.bonusAccountBalance), helpField: prefix + '.dividend' },
      { name: '万能账户余额', value: cell(row.universalAccountBalance), helpField: prefix + '.universal' },
      { name: '投连险账户余额', value: cell(row.investmentLinkedAccountBalance), helpField: prefix + '.investment' }
    ]
  }
  return {
    received: cell(source.receivedAmt),
    available: cell(source.receivableAmt),
    receivedPayouts: detailRows(source.receivedDetail, 'payout.received'),
    payouts: detailRows(source.receivableDetail, 'payout.available')
  }
}

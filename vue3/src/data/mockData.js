// ============================================================================
// 用户提供的四份数据 → 页面视图模型
// 1) customerMock.js       客户信息.txt
// 2) familyMock.js         家庭保障.txt
// 3) policyMock.js         保单明细全数据.txt（真实接口返回结构）
// 4) policyFieldMap.js     保单明细.txt（字段含义映射）
// 所有 mock 值都保留用户原数据；页面展示字段按映射生成，字段含义写在数据旁。
// 后续替换真实接口时，只需替换上面四个原始数据文件，视图模型会自动跟着变。
// 主要导出：customerInfo/familyPeople（客户与家庭）、policies（保单明细）、overviewRecords（概览）、
//           calculationSamples/calculationSummary（退保测算）、reinstatementSamples（复效）、loanRecords（贷款记录）。
// 被引用：App.vue、data/retention.js（再转发给各组件）。
// ============================================================================
import customerInfo from './customerMock'
import familyMembers from './familyMock'
import policyMockData, { policyMockData as rawPolicy } from './policyMock'
import { asset } from '../asset'
import { buildSurrenderSample as buildSurrenderUnitSample } from '../utils/dataAdapter'

export { customerInfo, familyMembers, policyMockData, policyMockData as rawPolicy }

const money = value => {
  const number = Number(value == null || value === '' ? 0 : value)
  return number.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
// 利率统一口径：后端数值原样拼 %，不 ×100；空值 --；已带 % 不重复拼。
const percent = value => {
  if (value == null || value === '') return '--'
  const str = String(value)
  return str.trim().endsWith('%') ? str : `${str}%`
}
const text = value => (value == null || value === '' ? '--' : String(value))

// 已保障：优先取后端字段 base.nowCoverageYears（形如 "364天" / "1年"），拆成数值 + 单位。
// 字段缺失时回退到按 base.issueDate 距当天计算（满 365 天折算整年）。
function buildDuration (policy) {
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

// 模块级取值：真实接口各模块（relation/coverage/payment/loan/claim/income/reinst/surr/other）与 base 同级。
// ① 同级 policy[module][field] → ② 旧 mock 嵌套 policy.base[module][field] → ③ 一层平铺 policy.base[field]/policy[field]
function moduleField (policy, module, field, fallback = '') {
  const p = policy || {}
  const b = p.base || {}
  const sources = module === 'base' ? [b, p] : [p[module], b[module], b, p]
  for (const source of sources) {
    if (source && source[field] !== undefined && source[field] !== null && source[field] !== '') return source[field]
  }
  return fallback
}

// 保单明细字段映射：模块与字段全部按真实接口同级结构书写（模块--字段）
export const policyFieldMap = [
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

function readField (policy, key) {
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

function displayField (meta, policy) {
  const value = readField(policy, meta.key)
  // 保单明细字段值原样透传：后端没给就显示空，不填 '--' 也不造 '0.00'。
  const empty = value == null || value === ''
  return {
    label: meta.label, // 页面中文名：来自 保单明细.txt
    key: meta.key, // 用户原始数据字段名
    path: meta.path, // 原始接口路径，便于后续替换接口
    value: empty ? '' : (meta.amount ? money(value) : meta.suffix ? `${value}${meta.suffix}` : String(value)),
    raw: value,
    ...(FIELD_ACTION[meta.key] ? { action: FIELD_ACTION[meta.key], link: true } : {})
  }
}

const baseSectionFields = policyFieldMap.filter(item => item.section === 'base')
const detailSectionFields = policyFieldMap.filter(item => item.section === 'detail')

function buildUnit (policy) {
  return {
    number: moduleField(policy, 'base', 'policyNo'), // 保单号
    product: moduleField(policy, 'base', 'className'), // 险种名称
    status: moduleField(policy, 'base', 'status'), // 保单状态
    insured: moduleField(policy, 'relation', 'insuredName'), // 被保险人
    holder: moduleField(policy, 'relation', 'ownerName'), // 投保人
    duration: buildDuration(policy), // 已保障
    baseFields: baseSectionFields.map(meta => displayField(meta, policy)),
    detailFields: detailSectionFields.map(meta => displayField(meta, policy)),
    raw: policy // 原始接口数据，便于替换与排查
  }
}

export const MAIN_POLICY_NO = rawPolicy.base.policyNo
export const ADDON_POLICY_NOS = rawPolicy.additionalInsuranceList.map(item => item.base.policyNo)

// ===== 演示用模拟保单 =====
// 以下均为纯模拟数据；接真实接口时走 utils/dataAdapter.js 的入口，不读这里。
// 每张只写需要变化的字段，其余沿用真实保单结构，保证页面字段完整。
const clone = value => JSON.parse(JSON.stringify(value))
const mockPolicySeeds = [
  // 场景：需贷款授权 + 不可复效（无附险）
  {
    policyNo: 'P2024000299871', other: { amjMainPolicyNo: MAIN_POLICY_NO },
    className: '需授权·不可复效·可退保金测算', classType: '年金险',
    status: '有效', isValid: '1', issueDate: '2024-07-01', insuredName: '王建国', ownerName: '王建国',
    cashValue: 86000, amt: 150000, curBllngPrem: 20000, payPrem: 60000, nextPayDate: '2027-07-01',
    loan: { isLoan: '0', authFlag: '1', isHkFlag: '0', canLoan: false, noLondesc: '需贷款授权' },
    reinst: { canReinst: false, isReinst: '0', noReinstdesc: '不支持复效' },
    addons: []
  },
  // 场景 C：主险三项全不支持 + 附险三项全支持（三种测算通用：主不可、附可 → 顶部保留保单号，只渲染可测附险卡片）
  {
    policyNo: 'P2020000123003', className: '不可贷款·不可复效·不可退保金测算', classType: '健康险',
    status: '有效', isValid: '1', isAfterFx: '1', issueDate: '2020-11-11', insuredName: '郑爽', ownerName: '郑爽',
    cashValue: 38000, amt: 100000, curBllngPrem: 6000, payPrem: 30000, nextPayDate: '2027-11-11',
    surr: { canSurr: '0' },
    loan: { isLoan: '0', authFlag: '0', isHkFlag: '0', canLoan: false, noLondesc: '险种不支持贷款' },
    reinst: { canReinst: false, isReinst: '0', noReinstdesc: '险种不支持复效' },
    addons: [{
      policyNo: 'P2020000123003-01', className: '可贷款·可复效·可退保金测算', status: '有效',
      loan: { isLoan: '1', authFlag: '0', isHkFlag: '0', canLoan: true, noLondesc: '',
        loanType: '贷款', csMaxLoanAmt: 30000, csNewRate: 0.046, csInterest: 1380,
        loanAmountAndRate: 15000, loanAmount: 14000, loanAllRate: 1000,
        maxLoanAmt: 30000, beginDate: '2026-12-01', endDate: '2027-12-01', rate: 0.046,
        interest: 1380, allAmount: 15000, amount: 14000, repRateAmount: 1000, externalRate: 0.0005, externalRateAmount: 8 },
      reinst: { canReinst: true, isReinst: '1', noReinstdesc: '',
        invdate: '2025-08-15', bllngAmnt: 6000, period: 2, revrate: 0.05, jfamount: 12000, realRateAmount: 1500, realAmount: 13500,
        rateAmount: 2000, discountRateAmount: 500 }, // 复效利息 / 优惠利息：实际利息=2000−500=1500，供问号提示展示
      surr: { canSurr: '1', endtype: '退保', actsrdamt: 30500, sjTbAmt: 30000, holderUnpaidAmt: 500, allpayamt: 24000, zrqq: '2020-11-11', retAmt: 29000 }
    }]
  },
  // 场景：可贷款 + 不可复效（无附险）
  {
    policyNo: 'P2022000123004', className: '可贷款·不可复效·可退保金测算', classType: '寿险',
    status: '有效', isValid: '1', issueDate: '2022-02-14', insuredName: '孙丽', ownerName: '孙丽',
    cashValue: 64000, amt: 180000, curBllngPrem: 9000, payPrem: 45000, nextPayDate: '2027-02-14',
    loan: { isLoan: '1', authFlag: '0', isHkFlag: '0', canLoan: true, noLondesc: '' },
    loanRecord: { recordDate: '2023/05/12', recordType: '3', recordAmount: 12000, recordRate: 0.045, recordChannel: 'APP' },
    reinst: { canReinst: false, isReinst: '0', noReinstdesc: '保障期满不支持复效' },
    addons: []
  },
  // 场景：续贷 + 可复效（附险不可测）
  {
    policyNo: 'P2023000567890', className: '可贷款·可复效·可退保金测算', classType: '两全险',
    status: '有效', isValid: '1', issueDate: '2023-09-10', insuredName: '陈静', ownerName: '陈静',
    cashValue: 45500, amt: 80000, curBllngPrem: 8000, payPrem: 24000, nextPayDate: '2028-09-10',
    loan: { isLoan: '0', authFlag: '0', isHkFlag: '1', canLoan: true, loanType: '续贷', isExtend: '1', noLondesc: '' },
    loanRecord: { recordDate: '2026/03/18', recordType: '2', recordAmount: 15000, recordRate: 0.0385, recordChannel: '柜面' },
    reinst: { canReinst: true, isReinst: '1', noReinstdesc: '',
      invdate: '2024-06-20', bllngAmnt: 8000, period: 3, revrate: 0.05, jfamount: 24000, realRateAmount: 3600, realAmount: 27600,
      rateAmount: 4200, discountRateAmount: 600 }, // 复效利息 / 优惠利息：实际利息=4200−600=3600，供问号提示展示
    addons: [{ policyNo: 'P2023000567890-01', className: '不可贷款·不可复效·不可退保金测算', status: '有效' }]
  },
  // 场景 D：主险三项全不支持 + 附险三项全不支持（三种测算通用：主不可、附不可 → 整单不显示，进“不符合条件”列表）
  {
    policyNo: 'P2019000123006', className: '不可贷款·不可复效·不可退保金测算', classType: '寿险',
    status: '效力中止', isValid: '0', issueDate: '2019-03-08', insuredName: '冯刚', ownerName: '冯刚',
    cashValue: 2800, amt: 50000, curBllngPrem: 2000, payPrem: 12000, nextPayDate: '2021-03-08',
    surr: { canSurr: '0' },
    loan: { isLoan: '0', authFlag: '0', isHkFlag: '0', canLoan: false, noLondesc: '保单失效，不可贷款' },
    reinst: { canReinst: false, isReinst: '0', noReinstdesc: '超过复效申请期限' },
    addons: [{ policyNo: 'P2019000123006-01', className: '不可贷款·不可复效·不可退保金测算', status: '效力中止' }]
  }
]

// 贷款记录 6 字段：后端透传在 loan 模块。模拟保单 clone 自主保单，先清掉继承值，
// 再按各保单 seed.loanRecord / addon.loanRecord 写入；没配的单元保持空，派生时自动过滤。
const LOAN_RECORD_FIELDS = ['recordDate', 'recordType', 'recordAmount', 'recordRate', 'recordChannel', 'recordPolicyNo']
function clearLoanRecord (loan) {
  LOAN_RECORD_FIELDS.forEach(field => { loan[field] = '' })
  return loan
}
function buildMockBase (seed) {
  const policy = clone(rawPolicy) // 同级结构：base 基本信息 + 顶层各模块
  const base = policy.base
  policy.other = { ...seed.other } // 不继承模板的爱满家主从单关系
  base.policyNo = seed.policyNo
  base.className = seed.className
  base.classType = seed.classType
  base.status = seed.status
  base.isValid = seed.isValid
  base.isAfterFx = seed.isAfterFx || '0' // 曾复效标识：用于客户信息「曾复效保单」统计
  base.issueDate = seed.issueDate
  base.nowCoverageYears = seed.nowCoverageYears || '1年' // 已保障年限（后端透传，形如 364天 / 1年）
  policy.relation = { ...policy.relation, insuredName: seed.insuredName, ownerName: seed.ownerName }
  policy.coverage = { ...policy.coverage, cashValue: seed.cashValue, amt: seed.amt }
  policy.payment = { ...policy.payment, curBllngPrem: seed.curBllngPrem, payPrem: seed.payPrem }
  policy.surr = { ...policy.surr, nextPayDate: seed.nextPayDate, ...(seed.surr || {}) }
  policy.loan = { ...clearLoanRecord(policy.loan), ...seed.loan, ...(seed.loanRecord || {}) }
  policy.reinst = { ...policy.reinst, ...seed.reinst }
  const addonTemplate = rawPolicy.additionalInsuranceList[rawPolicy.additionalInsuranceList.length - 1]
  policy.additionalInsuranceList = (seed.addons || []).map(addon => {
    const item = clone(addonTemplate) // 附加险同样是同级结构
    item.other = { ...addon.other }
    item.base.policyNo = addon.policyNo
    item.base.className = addon.className
    item.base.status = addon.status
    item.loan = { ...clearLoanRecord(item.loan), ...(addon.loan || {}), ...(addon.loanRecord || {}) }
    item.reinst = { ...item.reinst, ...(addon.reinst || {}) }
    if (addon.surr) item.surr = { ...item.surr, ...addon.surr }
    return item
  })
  return policy
}

// 模拟保单原始数据（贷款样例等模块复用；真实接入时不用）
export const mockPolicyBases = mockPolicySeeds.map(buildMockBase)

// 传统给付金详情预览：主险和附加险各一组，避免其他复制的保单重复带入。
rawPolicy.receive = {
  traditional: {
    totalAmount: '5,000.00', insuranceName: '终身寿险（分红型）', policyNo: MAIN_POLICY_NO, insuredName: '张三',
    detailInfos: [
      { benefitType: '生存金', payableDate: '2026/02/12', dispatchAmt: '2,000.00', receiveFrequency: '年领', benefitPeriodNo: '第5期' },
      { benefitType: '生存金', payableDate: '2027/02/12', dispatchAmt: '3,000.00', receiveFrequency: '年领', benefitPeriodNo: '第6期' }
    ]
  }
}
rawPolicy.additionalInsuranceList[0].receive = {
  traditional: {
    totalAmount: 1000, insuranceName: '附加年金保险', policyNo: ADDON_POLICY_NOS[0], insuredName: '张三',
    detailInfos: [
      { benefitType: '年金', payableDate: '2026/05/01', dispatchAmt: '1,000.00', receiveFrequency: '年领', benefitPeriodNo: '第2期' }
    ]
  }
}

// 保单明细页：主险 + 用户数据里的全部附加险（原页面只渲染一个 addon，这里扩展为 addons 数组）
// policyMock.js 已是真实同级形态，直接取值，无需转换。
const buildPolicyUnit = policy => {
  const list = policy.additionalInsuranceList || []
  return {
    ...buildUnit(policy),
    productTag: '', // 用户数据未提供产品标签，留空避免误造字段
    addon: list.length ? buildUnit(list[0]) : null, // 兼容原有单附加险逻辑
    addons: list.map(item => buildUnit(item)),
    additionalInsuranceList: list
  }
}

export const policies = [buildPolicyUnit(rawPolicy), ...mockPolicyBases.map(buildPolicyUnit)]

export const initialPolicySelection = policies
  .filter(policy => policy.number === MAIN_POLICY_NO || policy.number === rawPolicy.other?.amjRiderPolicyNo)
  .map(policy => policy.number)
export const initialPolicyExpansion = [MAIN_POLICY_NO]

// 退保金测算：字段统一走 dataAdapter 的真实字段映射；mock 未提供的字段由 mapper 模拟兜底。
// 真实字段：relation.insuredName / surr.endtype / surr.nextPayDate / surr.retAmt /
// surr.sjTbAmt / surr.otherUnpaidAmt / surr.trans_loan_amt / loan.extLoanAmt /
// surr.allpayamt / surr.zrqq。
function surrenderSample (policy) {
  return buildSurrenderUnitSample(policy)
}

function buildSurrenderSample (policy) {
  const addonSurrenders = (policy.additionalInsuranceList || []).map(item => surrenderSample(item))
  return {
    ...surrenderSample(policy),
    addon: addonSurrenders[0], // 兼容原有单附加险展示
    addons: addonSurrenders // 全部附加险
  }
}
export const calculationSamples = {
  [MAIN_POLICY_NO]: buildSurrenderSample(rawPolicy)
}
// 模拟保单同样带退保样例，勾选后测算不为空
mockPolicyBases.forEach(policy => { calculationSamples[policy.base.policyNo] = buildSurrenderSample(policy) })

// 合计口径（用户确认）：实际退保金 + 被保人待领取 + 暂存金余额 + 保单欠款。
const summaryUnits = [surrenderSample(rawPolicy), ...(rawPolicy.additionalInsuranceList || []).map(item => surrenderSample(item))]
const sumSurrender = key => summaryUnits.reduce((total, item) => total + (Number(String(item[key] || 0).replace(/,/g, '')) || 0), 0)
const summaryActualSurrender = sumSurrender('actual')
const summaryReceivable = sumSurrender('receivable')
const summaryTemporaryBalance = sumSurrender('temporaryBalance')
const summaryDebt = sumSurrender('debt')
export const calculationSummary = {
  policyIds: [MAIN_POLICY_NO],
  actual: money(summaryActualSurrender + summaryReceivable + summaryTemporaryBalance + summaryDebt),
  actualSurrender: money(summaryActualSurrender),
  receivable: money(summaryReceivable),
  temporaryBalance: money(summaryTemporaryBalance),
  debt: money(summaryDebt)
}

// 复效测算：来自同级模块 reinst。主险、每张附险各自用自己的 reinst 字段生成样例。
function reinstatementUnitSample (unit) {
  const get = (module, field) => moduleField(unit, module, field)
  return {
    eligible: !!get('reinst', 'canReinst'), // 是否支持复效测算
    isReinst: get('reinst', 'isReinst'),
    status: moduleField(unit, 'base', 'status'),
    lapseDate: text(get('reinst', 'invdate')), // 失效时间
    premium: money(get('reinst', 'bllngAmnt')), // 期交保费
    periods: text(get('reinst', 'period')), // 复效期数
    rate: percent(get('reinst', 'revrate')), // 复效利率
    amount: money(get('reinst', 'jfamount')), // 复效金额
    interest: money(get('reinst', 'realRateAmount')), // 实际复效利息
    interestBreakdown: { rateAmount: money(get('reinst', 'rateAmount')), discountRateAmount: money(get('reinst', 'discountRateAmount')) },
    actual: money(get('reinst', 'realAmount')), // 实际复效金额合计
    reason: get('reinst', 'noReinstdesc') // 复效测算不符合原因
  }
}
function buildReinstatementSample (policy) {
  const addonSamples = (policy.additionalInsuranceList || []).map(reinstatementUnitSample)
  return {
    ...reinstatementUnitSample(policy),
    addon: addonSamples[0], // 兼容原有单附加险展示（现取第一张附险自身数据）
    addons: addonSamples // 全部附加险各自样例
  }
}
export const reinstatementSamples = {
  [MAIN_POLICY_NO]: buildReinstatementSample(rawPolicy)
}
// 模拟保单同样带复效样例，勾选后测算不为空
mockPolicyBases.forEach(policy => { reinstatementSamples[policy.base.policyNo] = buildReinstatementSample(policy) })

// ===== 贷款记录列表：与其他字段一样，直接依据保单明细派生（主险 + 附加险逐单展开） =====
// 保单明细每条（主险及其 additionalInsuranceList 里的附险）的 loan 模块带：
//   recordDate 日期 / recordType 类型(1贷款,2续贷,3还款) / recordAmount 金额(元) /
//   recordRate 贷款利率 / recordChannel 渠道 / 保单号取 base.policyNo。
// 展开规则：一条主险 + 两条附加险 = 三条记录；没有记录金额的单元自动过滤。
// 真实接入时保单明细换成真实数据，贷款记录随之变化（见 utils/dataAdapter.js 的同名派生）。
const LOAN_RECORD_TYPE = { '1': '贷款', '2': '续贷', '3': '还款', 1: '贷款', 2: '续贷', 3: '还款' }
const loanCell = (unit, field) => moduleField(unit, 'loan', field)
function asMoney (value) {
  if (value === '' || value == null) return text(value)
  return Number.isFinite(Number(value)) ? money(value) : String(value)
}
function asRate (value) {
  // 利率统一口径：后端数值原样拼 %，不 ×100；空值 --；已带 % 不重复拼。
  return percent(value)
}
function toLoanRecord (unit) {
  const rawType = loanCell(unit, 'recordType')
  return {
    date: text(loanCell(unit, 'recordDate')),
    type: LOAN_RECORD_TYPE[rawType] || text(rawType),
    amount: asMoney(loanCell(unit, 'recordAmount')),
    rate: asRate(loanCell(unit, 'recordRate')),
    channel: text(loanCell(unit, 'recordChannel')),
    policy: unit.base?.policyNo
  }
}
export function buildLoanRecords (policies) {
  return (policies || [])
    .flatMap(policy => [policy, ...(policy && policy.additionalInsuranceList ? policy.additionalInsuranceList : [])])
    .filter(unit => Number(String(unit?.loan?.recordAmount ?? '').replace(/[,，]/g, '')))
    .map(toLoanRecord)
}
// 与其他字段一致：贷款记录从全部保单明细派生（主险 + 各附加险），与保单明细 12 张对得上。
export const loanRecords = buildLoanRecords([rawPolicy, ...mockPolicyBases])

// 保障一览（首页）汇总：每个值 = 累计全部保单明细（主险 + 附险）对应字段。
// 后端确认但原始保单明细没有的字段：垫交未还本金 / 垫交未还利息，这里补 mock 演示值。
// 垫交三件套自洽：本息 = 未还本金 + 未还利息（extPadBalance / extPadInterest 保单明细未提供，故 mock）
const MOCK_ADVANCE_FIELDS = { extPadAmt: 8240, extPadBalance: 8000, extPadInterest: 240 }

// 全部保单明细单元（主险 + 附险），并补齐保单明细里缺失的垫交分项 mock 值。
const overviewUnits = [rawPolicy, ...mockPolicyBases]
  .flatMap(policy => [policy, ...(policy.additionalInsuranceList || [])])
  .map(unit => ({ ...unit, loan: { ...(unit.loan || {}), ...MOCK_ADVANCE_FIELDS } }))

function overviewRecord (units = []) {
  const sum = (module, field) => units.reduce((total, unit) => {
    const value = Number(moduleField(unit, module, field))
    return total + (Number.isFinite(value) ? value : 0)
  }, 0)
  const v = (module, field) => money(sum(module, field))
  // 理赔实付金额：累计 claim.realPayAmount；没有理赔实付（合计为 0）时显示 '--'
  const claimTotal = sum('claim', 'realPayAmount')
  // 长险已交保费合计：仅 longinDicator=1 或 isSyFlag=1 的保单，累计 payment.payPrem
  const paid = money(units.reduce((total, unit) => {
    const isLong = String(moduleField(unit, 'base', 'longinDicator')) === '1'
      || String(moduleField(unit, 'base', 'isSyFlag')) === '1'
    if (!isLong) return total
    const value = Number(moduleField(unit, 'payment', 'payPrem'))
    return total + (Number.isFinite(value) ? value : 0)
  }, 0))
  // 短险已交保费合计：仅 longinDicator=2 且 isSyFlag!=1 的保单，累计 payment.payPrem
  const shortPaid = money(units.reduce((total, unit) => {
    const isShort = String(moduleField(unit, 'base', 'longinDicator')) === '2'
      && String(moduleField(unit, 'base', 'isSyFlag')) !== '1'
    if (!isShort) return total
    const value = Number(moduleField(unit, 'payment', 'payPrem'))
    return total + (Number.isFinite(value) ? value : 0)
  }, 0))
  return {
    paid, // 长险已交保费合计 <- 仅长险保单累计 payment.payPrem
    shortPaid, // 短险已交保费合计 <- 仅 shortTerm 保单累计 payment.payPrem
    value: v('coverage', 'cashValue'), // 保单现有价值 <- coverage.cashValue
    claim: claimTotal > 0 ? money(claimTotal) : '--', // 理赔实付金额 <- claim.realPayAmount（合计为0显示'--'）
    debt: v('loan', 'loanAmountAndRate'), // 贷款本息 <- loan.loanAmountAndRate
    loan: v('surr', 'oweloanamt'), // 未偿还贷款本息 <- surr.oweloanamt
    surrender: v('surr', 'actsrdamt'), // 退保金额 <- surr.actsrdamt
    principal: v('loan', 'loanAmount'), // 贷款未还本金 <- loan.loanAmount
    interest: v('loan', 'loanRate'), // 贷款未还利息 <- loan.loanRate
    advanceDebt: v('loan', 'extPadAmt'), // 垫交本息 <- loan.extPadAmt
    advancePrincipal: v('loan', 'extPadBalance'), // 垫交未还本金 <- loan.extPadBalance（mock 数据未提供，已补）
    advanceInterest: v('loan', 'extPadInterest'), // 垫交未还利息 <- loan.extPadInterest（mock 数据未提供，已补）
    // 有/无逾期：任一保单明细有欠款（loan.isExternal=1）即为有逾期
    overdue: units.some(unit => String(moduleField(unit, 'loan', 'isExternal')) === '1'),
    available: v('income', 'receivableSumPaidAmt'), // 当前可领取 <- income.receivableSumPaidAmt（顶层值直接取该字段，不再由明细相加）
    received: v('income', 'receivedSumPaidAmt'), // 当前已领取 <- income.receivedSumPaidAmt
    future: v('income', 'futureSumPaidAmt'), // 未来可领取 <- income.futureSumPaidAmt
    payouts: [
      { name: '传统给付金', value: v('income', 'receivableSumPaidAmt'), helpField: 'payout.available.traditional' }, // 当前可申请给付金
      { name: '生存金账户余额', value: v('income', 'scjAcctAmt'), helpField: 'payout.available.survival' }, // 当前生存金账户余额
      { name: '红利账户余额', value: v('income', 'hlAcctAmt'), helpField: 'payout.available.dividend' }, // 当前红利账户余额
      { name: '万能账户余额', value: v('income', 'wnxAcctAmt'), helpField: 'payout.available.universal' }, // 当前万能险账户余额
      { name: '投连险账户余额', value: v('income', 'tlxAcctAmt'), helpField: 'payout.available.investment' } // 当前投连险估算账户余额
    ],
    receivedPayouts: [
      { name: '传统给付金', value: '0.00', helpField: 'payout.received.traditional', mock: true }, // 真实字段待确认，明细项固定 0.00 不累加；顶部总额仍取 receivedSumPaidAmt
      { name: '生存金账户领取', value: v('income', 'distributedSumPaidAmt'), helpField: 'payout.received.survival' }, // 已领给付金
      { name: '红利账户领取', value: '0.00', helpField: 'payout.received.dividend', mock: true }, // mock：原数据未提供已领取分项
      { name: '万能账户领取', value: '0.00', helpField: 'payout.received.universal', mock: true }, // mock：原数据未提供已领取分项
      { name: '投连险账户领取', value: '0.00', helpField: 'payout.received.investment', mock: true } // mock：原数据未提供已领取分项
    ]
  }
}

// 家庭保障只有两条用户数据；两条记录共用同一份全量保单汇总。
export const overviewRecords = {
  1: overviewRecord(overviewUnits),
  2: overviewRecord(overviewUnits)
}

// 家庭保障列表：字段含义来自 家庭保障.txt，头像只按性别取男/女图标（与客户信息头像一致）。
export const familyPeople = familyMembers.map((member, index) => ({
  id: index + 1,
  avatar: member.insured.gender === '女' ? asset('女') : asset('男'),
  name: member.insured.name, // 被保人
  role: member.insured.relation, // 关系
  meta: `${member.insured.gender || '--'} · ${member.insured.age}岁`, // 性别 · 年龄
  policies: member.policyCount, // 保单数量
  holder: member.ownerName, // 投保人
  type: member.classType, // 险类
  coverage: '--', // mock：用户数据未提供保额，后续替换
  raw: member
}))

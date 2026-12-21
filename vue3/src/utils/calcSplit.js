// ============================================================================
// utils/calcSplit.js —— 测算数据分组（纯方法：不发请求、不含 mock 数据）
// 根据「选中的保单明细列表」按贷款/复效的资格字段分类，规则与用户截图一致：
//   loan:   isLoan=='1' || isHkFlag=='1' → canLoan；authFlag=='1' → needAuth；其余 → ineligible
//   reinst: isReinst=='1' → results；其余 → ineligible
// 兼容字段位置：直接挂 item / item.loan / item.raw.loan / item.calculations.loan（复效同理）。
// 被引用：SurrenderResults.vue。
// ============================================================================

const asText = value => (value == null ? '' : String(value))

// 读取单条选中数据里的贷款资格字段
function readLoan (item) {
  if (!item) return {}
  if (item.isLoan != null || item.authFlag != null || item.isHkFlag != null) return item
  if (item.loan) return item.loan
  if (item.raw && item.raw.loan) return item.raw.loan
  if (item.calculations && item.calculations.loan) return item.calculations.loan
  return {}
}

// 读取单条选中数据里的复效资格字段
function readReinst (item) {
  if (!item) return {}
  if (item.isReinst != null) return item
  if (item.reinst) return item.reinst
  if (item.raw && item.raw.reinst) return item.raw.reinst
  if (item.calculations && item.calculations.reinstatement) return item.calculations.reinstatement
  return {}
}

// 读取单条选中数据里的退保资格字段（surr 与 base 同级，兼容嵌套）
function readSurr (item) {
  if (!item) return {}
  if (item.canSurr != null) return item
  if (item.surr) return item.surr
  if (item.raw && item.raw.surr) return item.raw.surr
  if (item.raw && item.raw.base && item.raw.base.surr) return item.raw.base.surr
  if (item.base && item.base.surr) return item.base.surr
  return {}
}

/**
 * 单元级可测判断：主险、每张附险各自判断（用于结果页卡片级显示）。
 * 口径与分组一致：贷款 isLoan/isHkFlag=='1'；复效 isReinst=='1'；退保 canSurr=='1'。
 * authFlag=='1' 属「需授权」，不算可测。
 * @param {Object} unit 单元（buildUnit 结果含 .raw，或裸 raw 数据）
 * @param {String} type 'loan' | 'reinstatement' | 'surrender'
 */
export function unitEligible (unit, type) {
  if (!unit) return false
  if (type === 'loan') {
    const loan = readLoan(unit)
    return asText(loan.isLoan) === '1' || asText(loan.isHkFlag) === '1'
  }
  if (type === 'reinstatement' || type === 'reinst') {
    return asText(readReinst(unit).isReinst) === '1'
  }
  if (type === 'surrender') {
    return asText(readSurr(unit).canSurr) === '1'
  }
  return false
}

/**
 * 保单级可测判断：主险或任一附险可测即视为这张保单可测（用于顶部保单号显示）。
 */
export function policyEligible (policy, type) {
  if (!policy) return false
  if (unitEligible(policy, type)) return true
  return (policy.addons || []).some(addon => unitEligible(addon, type))
}

/**
 * 按选中的保单明细列表分类测算数据
 * @param {Array}  list 选中的保单明细列表
 * @param {String} type 'loan' | 'reinst'（也兼容 'reinstatement'）
 * @returns {Object} loan → { canLoan, needAuth, ineligible }；reinst → { results, ineligible }
 */
export function splitCalcData (list = [], type = '') {
  const items = Array.isArray(list) ? list : []
  if (type === 'loan') {
    const canLoan = items.filter(item => {
      const loan = readLoan(item)
      return asText(loan.isLoan) === '1' || asText(loan.isHkFlag) === '1'
    })
    const needAuth = items.filter(item => asText(readLoan(item).authFlag) === '1')
    const ineligible = items.filter(item => {
      const loan = readLoan(item)
      return asText(loan.isLoan) !== '1' && asText(loan.isHkFlag) !== '1' && asText(loan.authFlag) !== '1'
    })
    return { canLoan, needAuth, ineligible }
  }
  if (type === 'reinst' || type === 'reinstatement') {
    const results = items.filter(item => asText(readReinst(item).isReinst) === '1')
    const ineligible = items.filter(item => asText(readReinst(item).isReinst) !== '1')
    return { results, ineligible }
  }
  return { canLoan: [], needAuth: [], ineligible: [], results: [] }
}

// 每次点击只调用对应账户方法。请求参数由项目接口契约确定，context.memberId 为当前成员。
// 返回弹窗视图数据 { summary?, date?, notice?, groups: [{ id, records }] }。
// records 每项含 id、product、number、insured、table: { columns, rows, dateKey } 或 tabs。
// 无记录返回 null，失败抛错。不要在这里引入预览数据。
function notConnected () {
  throw Object.assign(new Error('账户详情接口尚未接入'), { code: 'NOT_CONNECTED' })
}

export async function loadUniversalDetail (context) {
  // TODO 接口替换：万能账户余额详情
  return notConnected()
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

/*
 * customerMock.js —— 客户信息原始数据（mock）
 * 职责：保存用户提供的「客户信息.txt」字段值，每个字段后标注字段含义；替换真实接口时保持同名字段即可。
 * 导出：default customerInfo 对象（姓名/年龄/性别/客户等级/保单统计等）。
 * 被引用：data/mockData.js（再经 App.vue 展示于“客户信息”卡片）。
 */
// 数据来源：/Users/yuanjunju/Desktop/客户信息.txt
// 每个字段后的注释即用户提供的字段含义；后续替换为真实接口数据时保持同名字段即可。
const customerInfo = {
  name: '易烊千玺', // 姓名
  gender: '男', // 性别
  age: 26, // 年龄
  custLevel: '超级至尊', // 会员等级
  role: ' 投保人', // 投保人（原数据含前导空格，这里原样保留）
  youxiaobaodan: 9, // 有效保单（旧字段，保留兼容）
  shixiaobaodan: 3, // 失效保单（旧字段，保留兼容）
  cengfuxiaobaodan: 3, // 曾复效保单（旧字段，保留兼容）
  isMeComplaintFlag: '1', // 存在投诉记录：1 显示姓名旁投诉图标，0 不显示（取自客户信息接口同名字段）
  activePolicies: 9, // 有效保单：保单明细 base.isValid==='1' 的数量
  lapsedPolicies: 3, // 失效保单：保单明细 base.isValid==='0' 的数量
  reinstatedPolicies: 3, // 曾复效保单：保单明细 base.isAfterFx==='1' 的数量
}

export default customerInfo
/*
 * surrenderReasons.js —— 退保原因选项数据
 * 职责：定义退保原因多选列表（含“其它”及说明输入），validateSurrenderReasons 做选择校验。
 * 被引用：BusinessModal.vue（kind='reason' 弹窗）、previewScenarios.js（演示预置选择）。
 */
// 选项数据源：label 为展示文案，value 为业务原因编码（字符串），与设计稿枚举值一致。
// 顺序按截图逐行排列；“公司解约”“司法行政机关强制执行”在截图中为注释项，此处保留注释、暂不启用。
export const surrenderReasons = [
  { label:'产品性价比低', value:'61' },
  { label:'业务员曲解', value:'13' },
  { label:'家庭纠纷', value:'5' },
  { label:'服务不理想', value:'2' },
  { label:'理赔不满', value:'62' },
  { label:'其他投资渠道', value:'15' },
  { label:'经济困难', value:'1' },
  { label:'客户拒绝告知', value:'63' },
  // { label:'公司解约', value:'12' },
  // { label:'司法行政机关强制执行', value:'24' },
  { label:'红利实现率波动', value:'25' },
  { label:'其他', value:'80' }
]

export function validateSurrenderReasons (values, description) {
  if (!values.length) return '请选择退保原因'
  // 演示必填规则，正式业务是否必填待产品确认。
  if (values.includes('80') && !description.trim()) return '请填写其他原因说明'
  return ''
}

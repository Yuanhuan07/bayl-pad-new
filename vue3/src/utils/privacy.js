/*
 * utils/privacy.js —— 敏感信息脱敏工具
 * 职责：集中处理姓名/保单号的脱敏展示与还原，只改变展示值，不写回数据或影响筛选。
 * 主要导出：
 *   - displayName(value, masked)：姓名脱敏（只打码第一个字，如「李小丽」→「*小丽」），姓名来自后端，不内置姓名映射；
 *   - displayPolicyNumber(number, masked)：保单号中间打码；
 *   - displaySensitiveField(field, masked)：按字段名判断用哪种脱敏规则。
 * 被引用：App.vue、PolicyDetail.vue、PolicyHeader.vue、PolicyFields.vue、BusinessModal.vue、
 *         PayoutDetails.vue、PayoutRecordTable.vue。
 */
// 空值/占位值不脱敏：后端返回 '--' 时，闭眼状态也保持 '--'，不能变成 '*-*'。
const isEmptyDisplayValue = value => value == null || String(value).trim() === '' || String(value).trim() === '--'

// 姓名脱敏规则：只对后端返回的姓名打码第一个字，如「李小丽」→「*小丽」；只改变展示，不写回保单或筛选值。
// 不内置任何姓名映射：睁眼时原样展示后端值；若后端本身就返回脱敏值，则睁眼也仍是脱敏值。
export function displayName (value, masked = true) {
  if (isEmptyDisplayValue(value)) return value == null ? '' : String(value)
  return String(value).split(/([、，,;；]|\.{3}|…)/).map(part => {
    if (isEmptyDisplayValue(part) || /^[、，,;；.…]+$/.test(part)) return part
    return masked ? '*' + part.slice(1) : part
  }).join('')
}

export function displayPolicyNumber (number, masked = true) {
  const value = String(number == null ? '' : number)
  if (isEmptyDisplayValue(number)) return value
  return masked && value.length > 8 ? value.slice(0, 4) + '*'.repeat(value.length - 8) + value.slice(-4) : value
}

export function displaySensitiveField (field, masked) {
  if (isEmptyDisplayValue(field.value)) return field.value == null ? '' : String(field.value)
  if (/被保险人|投保人|受益人/.test(field.label)) return displayName(field.value, masked)
  if (/保单号/.test(field.label)) return displayPolicyNumber(field.value, masked)
  return field.value
}

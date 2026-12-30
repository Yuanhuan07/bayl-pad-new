// 按自然日比较，闰日的周年日取目标年份二月的最后一天。
function shiftYears (date, years) {
  const year = date.getFullYear() + years
  const month = date.getMonth()
  const lastDay = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(date.getDate(), lastDay))
}

export function defaultQueryDates (today = new Date()) {
  const format = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(n => String(n).padStart(2, '0')).join('/')
  return { begDate: format(shiftYears(today, -1)), endDate: format(today) }
}

export function queryDateError (start, end) {
  const day = date => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  const days = day(end) - day(start)
  if (days < 0) return '结束日期不可以小于开始日期'
  if (days > day(shiftYears(start, 10)) - day(start)) return '最大支持查询时间区间为 10 年'
  return ''
}

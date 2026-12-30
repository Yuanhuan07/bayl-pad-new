import { defaultQueryDates } from '../utils/queryDates'
import samples from '../data/payoutDetails.mock.json'

// 仅供本地演示。模拟概览与详情使用同一组账户余额。
export const previewAccounts = {
  receivableAmt: '18,025.00',
  receivableDetail: {
    universalAccountBalance: '4,000.00',
    survivalAccountBalance: '4,000.00',
    investmentLinkedAccountBalance: '8,000.00',
    bonusAccountBalance: '2,025.00'
  },
  async load ({ dataId, memberId, beneficiaryId, begDate, endDate }) {
    const detail = samples[dataId]
    if (memberId !== '1' || !detail) return null
    if (beneficiaryId && beneficiaryId !== detail.beneficiaryId) return null
    const result = JSON.parse(JSON.stringify(detail))
    const defaults = defaultQueryDates()
    if (result.date) result.date = { start: defaults.begDate, end: defaults.endDate }
    if (dataId === 'universal') {
      begDate = begDate || defaults.begDate
      endDate = endDate || defaults.endDate
      result.begDate = begDate
      result.endDate = endDate
      for (const record of result.records) {
        record.details = record.details.filter(row => row.transactionTime >= begDate && row.transactionTime <= endDate)
      }
      result.records = result.records.filter(record => record.details.length)
    }
    return result
  }
}

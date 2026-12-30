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
  async load ({ dataId, memberId, scBenefitKey, scBenefitName, begDate, endDate }) {
    const detail = samples[dataId]
    if (memberId !== '1' || !detail) return null
    if (dataId === 'beneficiary') {
      const account = detail[scBenefitKey]
      if (account?.records?.[0]?.survivalBeneficiary !== scBenefitName) return null
      return JSON.parse(JSON.stringify(account))
    }
    const result = JSON.parse(JSON.stringify(detail))
    const defaults = defaultQueryDates()
    result.begDate = begDate || defaults.begDate
    result.endDate = endDate || defaults.endDate
    const source = dataId === 'dividend' ? result.cumulativeInterestGroup : result
    const rowsKey = dataId === 'survival' ? 'accountDetails' : 'details'
    const timeKey = dataId === 'investment' ? 'tradeTime' : 'transactionTime'
    source.records = source.records.filter(record => {
      record[rowsKey] = record[rowsKey].filter(row => {
        const day = row[timeKey]
        return day >= result.begDate && day <= result.endDate
      })
      return record[rowsKey].length
    })
    if (dataId === 'dividend') source.policyCount = source.records.length
    return result
  }
}

// 保障一览：按设计稿/截图模拟的概览数据（数值与截图一致）
// 保单明细页仍使用 policyDetail.api.js 的真实接口数据
export const overview = {
  metrics: [
    { key: 'paid', label: '长险已交保费合计', value: '300,000.00', private: true, icon: 'premium' },
    { key: 'value', label: '保单现有价值', value: '229,080.00', private: true, icon: 'value' },
    { key: 'claim', label: '理赔实付金额', value: '0', empty: true, icon: 'claim' }
  ],
  premium: {
    longPaid: '300,000.00',
    shortPaid: '0'
  },
  debt: {
    loan: '21,825.66',
    principal: '20,000.00',
    interest: '1,825.66',
    advance: '21,825.66',
    advancePrincipal: '20,000.00',
    advanceInterest: '1,825.66',
    overdue: true
  },
  payout: {
    received: '120,000.00',
    current: '0',
    future: '1,200,000.00',
    available: [
      { key: 'traditional', name: '传统给付金', value: '120,000.00', dataId: 'traditional' },
      { key: 'survival', name: '生存金账户余额', value: '0', dataId: 'survival' },
      { key: 'dividend', name: '红利账户余额', value: '0', dataId: 'dividend' },
      { key: 'universal', name: '万能账户余额', value: '0', dataId: 'universal' },
      { key: 'investment', name: '投连账户余额', value: '0', dataId: 'investment' }
    ]
  }
}

export function displayValue (value, visible) {
  return visible ? value : '****'
}

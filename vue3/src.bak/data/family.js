// 家庭保障.txt：家庭保障模块接口返回数组（模拟）
// 字段口径沿用接口：ownerName / policyCount / classType / insured{name,age,gener,relation}
import avatarWoman from '../assets/icons/女.svg'
import avatarMan from '../assets/icons/男.svg'
import avatarBoy from '../assets/icons/男孩.svg'
import avatarOldMan from '../assets/icons/男老人.svg'

export const family = [
  {
    ownerName: '王小艳',
    policyCount: 2,
    classType: '分红型/普通型',
    insured: { name: '王小艳', age: 40, gener: '女', relation: '本人' }
  },
  {
    ownerName: '王小艳',
    policyCount: 3,
    classType: '普通型',
    insured: { name: '李志强', age: 42, gener: '男', relation: '配偶' }
  },
  {
    ownerName: '王小艳',
    policyCount: 2,
    classType: '少儿险',
    insured: { name: '李小恒', age: 10, gener: '男', relation: '儿子' }
  },
  {
    ownerName: '王小艳',
    policyCount: 2,
    classType: '普通型',
    insured: { name: '王福来', age: 72, gener: '男', relation: '父亲' }
  }
]

const avatars = {
  本人: avatarWoman,
  配偶: avatarMan,
  儿子: avatarBoy,
  父亲: avatarOldMan
}

export function familyMember (item, index) {
  return {
    id: index + 1,
    name: item.insured.name,
    gender: item.insured.gener,
    age: item.insured.age,
    relation: item.insured.relation,
    meta: `${item.insured.gener} · ${item.insured.age}岁`,
    policies: item.policyCount,
    holder: item.ownerName,
    type: item.classType,
    classType: item.classType,
    avatar: avatars[item.insured.relation] || avatarMan
  }
}

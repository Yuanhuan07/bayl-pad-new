/*
 * familyMock.js —— 家庭保障原始数据（mock）
 * 职责：保存用户提供的「家庭保障.txt」成员列表（投保人/被保人/关系/年龄/保单数等），字段含义就近标注。
 * 导出：default familyMembers 数组。
 * 被引用：data/mockData.js（生成 familyPeople，供 App.vue “家庭保障”列表展示）。
 */
// 数据来源：/Users/yuanjunju/Desktop/家庭保障.txt
// 每个字段后的注释即用户提供的字段含义；后续替换为真实接口数据时保持同名字段即可。
const familyMembers = [
  {
    ownerName: '易烊千玺', // 投保人
    policyCount: 16, // 保单数量
    classType: '分红型/普通型', // 险类
    insured: {
      name: '易烊千玺', // 被保人
      age: 26, // 年龄
      gender: '男', // 性别
      relation: '本人' // 关系
    }
  },
  {
    ownerName: '易烊千玺', // 投保人
    policyCount: 18, // 保单数量
    classType: '分红型/普通型/进阶型', // 险类
    insured: {
      name: '大吉大利', // 被保人
      age: 6, // 年龄
      gender: '男', // 性别
      relation: '儿子' // 关系
    }
  }
]

export default familyMembers
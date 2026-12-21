/*
 * asset.js —— 静态资源统一入口
 * 职责：显式 import 所有图片资源并用 ?inline 内联为 data URI，保证打包后 file:// 直接打开也不破图；
 *       对外暴露 asset(name) 按名称取资源，支持简名/带 .svg/.png 后缀回退。
 * 被引用：几乎所有组件（App.vue 及 components/*）通过 asset('xxx.svg') 取图标。
 */
// 显式资源映射：每个资源 import ?inline 强制内联为 data URI，保证 file:// 不破图
import a0 from './assets/保单现有价值@2x.png?inline'
import a1 from './assets/原因未选.svg?inline'
import a2 from './assets/运算加.svg?inline'
import a3 from './assets/原因关闭.svg?inline'
import a4 from './assets/男孩.svg?inline'
import a5 from './assets/搜索无结果.svg?inline'
import a6 from './assets/附加险向上.svg?inline'
import a7 from './assets/下拉.svg?inline'
import a8 from './assets/运算减.svg?inline'
import a9 from './assets/投诉记录@2x.png?inline'
import a10 from './assets/保单欠款@2x.png?inline'
import a11 from './assets/男老人.svg?inline'
import a12 from './assets/测算关闭.svg?inline'
import a13 from './assets/保单已选.svg?inline'
import a14 from './assets/去退保.svg?inline'
import a15 from './assets/搜索清空.svg?inline'
import a16 from './assets/方向一-2.svg?inline'
import a17 from './assets/原因已选.svg?inline'
import a18 from './assets/保单未选.svg?inline'
import a19 from './assets/不可见2-白色.svg?inline'
import a20 from './assets/battery.svg?inline'
import a21 from './assets/运算等.svg?inline'
import a22 from './assets/测算关闭-未选中.svg?inline'
import a23 from './assets/展开向上.svg?inline'
import a24 from './assets/不可见2-黑色.svg?inline'
import a25 from './assets/wifi.svg?inline'
import a26 from './assets/info.svg?inline'
import a27 from './assets/去贷款.svg?inline'
import a28 from './assets/搜索关闭-最新.svg?inline'
import a29 from './assets/无逾期.svg?inline'
import a30 from './assets/方向一.svg?inline'
import a31 from './assets/icon-rili.svg?inline'
import a32 from './assets/返回.svg?inline'
import a33 from './assets/退保金额@2x.png?inline'
import a34 from './assets/可贷金额@2x.png?inline'
import a35 from './assets/去给付.svg?inline'
import a36 from './assets/合计等于-白底.svg?inline'
import a37 from './assets/首页.svg?inline'
import a38 from './assets/女.svg?inline'
import a39 from './assets/理赔情况@2x.png?inline'
import a40 from './assets/贷款记录关闭.svg?inline'
import a41 from './assets/合计减-白底.svg?inline'
import a42 from './assets/温馨提示图标.png?inline'
import a43 from './assets/去复效.svg?inline'
import a44 from './assets/搜索.svg?inline'
import a45 from './assets/男.svg?inline'
import a46 from './assets/合计加-白底.svg?inline'
import a47 from './assets/可见状态-黑色.svg?inline'
import a48 from './assets/我不想退了-入口.svg?inline'
import a49 from './assets/可见状态-白色.svg?inline'
import a50 from './assets/紧凑筛选.svg?inline'
import a51 from './assets/提示关闭.svg?inline'
import a52 from './assets/help-circle.svg?inline'
import a53 from './assets/已交保费合计@2x.png?inline'
import a54 from './assets/有逾期.svg?inline'

const byName = {
  '保单现有价值@2x.png': a0,
  '原因未选.svg': a1,
  '运算加.svg': a2,
  '原因关闭.svg': a3,
  '男孩.svg': a4,
  '搜索无结果.svg': a5,
  '附加险向上.svg': a6,
  '下拉.svg': a7,
  '运算减.svg': a8,
  '投诉记录@2x.png': a9,
  '保单欠款@2x.png': a10,
  '男老人.svg': a11,
  '测算关闭.svg': a12,
  '保单已选.svg': a13,
  '去退保.svg': a14,
  '搜索清空.svg': a15,
  '方向一-2.svg': a16,
  '原因已选.svg': a17,
  '保单未选.svg': a18,
  '不可见2-白色.svg': a19,
  'battery.svg': a20,
  '运算等.svg': a21,
  '测算关闭-未选中.svg': a22,
  '展开向上.svg': a23,
  '不可见2-黑色.svg': a24,
  'wifi.svg': a25,
  'info.svg': a26,
  '去贷款.svg': a27,
  '搜索关闭-最新.svg': a28,
  '无逾期.svg': a29,
  '方向一.svg': a30,
  'icon-rili.svg': a31,
  '返回.svg': a32,
  '退保金额@2x.png': a33,
  '可贷金额@2x.png': a34,
  '去给付.svg': a35,
  '合计等于-白底.svg': a36,
  '首页.svg': a37,
  '女.svg': a38,
  '理赔情况@2x.png': a39,
  '贷款记录关闭.svg': a40,
  '合计减-白底.svg': a41,
  '温馨提示图标.png': a42,
  '去复效.svg': a43,
  '搜索.svg': a44,
  '男.svg': a45,
  '合计加-白底.svg': a46,
  '可见状态-黑色.svg': a47,
  '我不想退了-入口.svg': a48,
  '可见状态-白色.svg': a49,
  '紧凑筛选.svg': a50,
  '提示关闭.svg': a51,
  'help-circle.svg': a52,
  '已交保费合计@2x.png': a53,
  '有逾期.svg': a54,
}

export function asset (name) {
  if (byName[name]) return byName[name]
  // V2 中 svgAssets 使用简名 key（如 asset('女')），兼容简名回退
  if (byName[name + '.svg']) return byName[name + '.svg']
  if (byName[name + '.png']) return byName[name + '.png']
  if (byName[name + '@2x.png']) return byName[name + '@2x.png']
  return ''
}
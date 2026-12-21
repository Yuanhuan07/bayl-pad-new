<!--
  PrivacyToggle.vue —— 通用“小眼睛”脱敏切换按钮
  职责：根据 masked 显示闭眼/睁眼图标，点击切换敏感信息（姓名等）的脱敏状态；扩大点击热区便于触摸。
  props：
    - masked: Boolean，当前是否脱敏，默认 true
  emits：
    - toggle：点击按钮请求切换（父组件负责翻转自己的脱敏状态并 toast 提示）
  被引入：App.vue（客户信息、家庭保障标题）、SurrenderResults.vue（测算结果页）、
          PolicyDetail.vue（保单明细页）、BusinessModal.vue（现金价值弹窗投保人姓名）。
-->
<template>
  <button type="button" class="privacy-button retention-privacy-toggle" :aria-label="masked?'显示敏感信息':'隐藏敏感信息'" :aria-pressed="String(!masked)" @click.stop="$emit('toggle')"><img :src="masked?icons.hidden:icons.visible" alt=""></button>
</template>

<script setup>
import { asset } from '../asset'
defineProps({ masked: { type: Boolean, default: true } })
const emit = defineEmits(['toggle'])
const icons = { hidden: asset('不可见2-黑色.svg'), visible: asset('可见状态-黑色.svg') }
</script>

<style lang="scss" scoped>
.retention-privacy-toggle{position:relative;flex:none;margin:0}
.retention-privacy-toggle::before{content:'';position:absolute;inset:-9px}
</style>

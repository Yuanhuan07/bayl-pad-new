<!--
  FieldTip.vue —— 字段说明“小问号”触发器
  职责：渲染一个帮助图标按钮，点击时通过 services/fieldTips.js 打开全局气泡 TipsPopover；
        气泡文案由 config/fieldTips.js 的 getFieldTip(field, binding) 按字段id + 绑定数据生成。
  props：
    - field: String，字段标识，用于取对应说明文案（必填）
    - icon: String，帮助图标地址（必填）
    - size: Number，图标尺寸(px)，默认 16
    - binding: Object，动态绑定数据（显示值、成员id等），用于生成带占位符的文案，默认 null
  emits：无（点击直接调用气泡服务）
  被引入：App.vue（概览各指标）、PolicyFields.vue（带 tip 的保单字段）、PayoutDetails.vue（给付弹窗分组说明）。
-->
<template>
  <button ref="rootRef" type="button" class="overview-tip-trigger" :style="{width:size+'px',height:size+'px',flexBasis:size+'px'}" :aria-label="content.label+'字段说明'" aria-haspopup="dialog" :aria-expanded="String(open)" :aria-controls="open?'overview-field-tips':null" @click.stop="toggle">
    <img :src="icon" alt="帮助" :style="{width:size+'px',height:size+'px'}">
  </button>
</template>

<script setup>
import { computed, watch, onMounted, onBeforeUnmount, ref } from 'vue'
import { getFieldTip } from '../config/fieldTips'
import { tipsState, toggleFieldTip, refreshFieldTip, retainFieldTip, releaseFieldTip } from '../services/fieldTips'
const props = defineProps({ field: { type: String, required: true }, icon: { type: String, required: true }, size: { type: Number, default: 16 }, binding: { type: Object, default: null } })
const rootRef = ref(null)
const content = computed(() => getFieldTip(props.field, props.binding))
const open = computed(() => tipsState.field === props.field && tipsState.anchor === rootRef.value)
watch(content, value => refreshFieldTip(props.field, rootRef.value, value), { deep: true })
onMounted(() => retainFieldTip())
onBeforeUnmount(() => releaseFieldTip(rootRef.value))
const toggle = () => toggleFieldTip(props.field, rootRef.value, content.value)
</script>

<style lang="scss" scoped>
.overview-tip-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  vertical-align: middle;
  flex: 0 0 16px;
  width: 16px;
  height: 16px;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  line-height: 0;
  cursor: pointer;
  touch-action: manipulation;
  overflow: visible;
}
.overview-tip-trigger::before {
  content: '';
  position: absolute;
  inset: -14px;
}
.overview-tip-trigger img {
  display: block;
  width: 16px;
  height: 16px;
}
.overview-tip-trigger:focus-visible {
  outline: 2px solid #025cea;
  outline-offset: 3px;
  border-radius: 50%;
}
</style>

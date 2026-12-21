<!--
  PolicyFields.vue —— 保单字段列表（通用键值展示）
  职责：把一组字段 [{label,value,action,tip...}] 渲染成两列网格；敏感字段（被保险人/投保人/受益人/保单号）
        按 privacyMasked 脱敏；带 tip 的字段渲染 FieldTip 小问号；带 action 的字段渲染成可点击链接。
  props：
    - fields: Array，字段数组（必填）
    - context: String，提示气泡的业务上下文标识，默认 'result'
    - tipContext: Object，传给气泡的额外绑定数据，默认 null
    - privacyMasked: Boolean，字段值是否脱敏，默认 true
  emits：
    - field-action(action)：点击带 action 的字段，交由父组件打开对应业务
  被引入：PolicyDetail.vue、SurrenderResults.vue、BusinessModal.vue。
-->
<template>
  <div class="retention-fields">
    <div v-for="(field,index) in fields" :key="field.label+'-'+index" class="retention-field">
      <span>{{ field.label }}<FieldTip v-if="field.tip" :field="context+'.'+field.tip" :binding="tipBinding(field)" :icon="helpIcon" />：</span><button v-if="field.action" type="button" class="retention-field-link" @click="$emit('field-action',field.action)">{{ fieldValue(field) }}</button><b v-else :class="{'retention-field-link-visual':field.link}">{{ fieldValue(field) }}</b>
    </div>
  </div>
</template>

<script setup>
import { asset } from '../asset'
import FieldTip from './FieldTip.vue'
import { displaySensitiveField } from '../utils/privacy'
const props = defineProps({ fields: { type: Array, required: true }, context: { type: String, default: 'result' }, tipContext: { type: Object, default: null }, privacyMasked: { type: Boolean, default: true } })
defineEmits(['field-action'])
const helpIcon = asset('help-circle.svg')
const fieldValue = field => displaySensitiveField(field, props.privacyMasked)
const tipBinding = field => ({ ...props.tipContext, fieldId:field.tip, label:field.label, value:field.value })
</script>

<style lang="scss">
.retention-upgrade .retention-fields{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 16px}
.retention-upgrade .retention-field{min-width:0;display:flex;align-items:baseline;font-size:16px;line-height:22px;white-space:nowrap}
.retention-upgrade .retention-field>span{display:inline-flex;align-items:center;color:#7e849f;font-weight:400;flex:none;line-height:inherit}
.retention-upgrade .retention-field b{color:#17204d;font-family:inherit;font-weight:500}
.retention-upgrade .retention-field-link{margin:0;padding:0;border:0;background:none;color:#025cea;font:inherit;font-weight:500;cursor:pointer}
.retention-upgrade .retention-field b.retention-field-link-visual{color:#025cea}
.retention-upgrade .retention-field .overview-tip-trigger{margin-left:3px}
@media(max-width:900px){.retention-upgrade .retention-fields{column-gap:8px}.retention-upgrade .retention-field{font-size:14px}}
@media(max-width:700px){.retention-upgrade .retention-fields{grid-template-columns:repeat(2,minmax(0,1fr))}.retention-upgrade .retention-field{flex-wrap:wrap;white-space:normal}}
</style>

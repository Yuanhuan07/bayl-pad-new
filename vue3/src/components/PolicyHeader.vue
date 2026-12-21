<!--
  PolicyHeader.vue —— 单张保单的头部卡片
  职责：展示保单名称、有效期、保单号、状态、产品标签、保险责任入口与展开/收起按钮；
        保单号按 privacyMasked 脱敏，搜索关键字 keyword 高亮（utils/searchHighlight.js）。
  props：
    - policy: Object，单个保单数据（必填）
    - expanded: Boolean，是否展开明细
    - addon: Boolean，是否为附加险，默认 false
    - notice: Boolean，是否展示提示图标
    - expandable/showDuration/showStatus/showResponsibility/showProductTag: Boolean，各展示位开关，默认 true
    - privacyMasked: Boolean，保单号是否脱敏，默认 false
    - keyword: String，搜索关键字，用于高亮命中文本，默认 ''
  emits：
    - toggle：点击展开/收起
    - responsibility(policy)：点击“保险责任”，传出当前保单对象，接入方据此打开保险责任组件
    - feedback(message)：其他业务入口的轻量提示
  被引入：PolicyDetail.vue（主险与附加险头部）、SurrenderResults.vue（测算结果中的保单卡片）。
-->
<template>
  <div class="retention-policy-header" :class="{'is-addon':addon}">
    <div class="retention-policy-name">
      <div v-if="!addon" class="retention-policy-meta">
        <span class="retention-policy-number">保单号 {{ visibleNumber }}</span>
        <template v-if="!numberOnly">
          <span v-if="showDuration" class="retention-duration">已保障 <b>{{ policy.duration.value }}</b> {{ policy.duration.unit }}</span>
          <button v-if="notice" type="button" class="retention-notice-icon" aria-label="查看温馨提示" @click.stop="$emit('notice')"><img :src="icons.notice" alt=""></button>
        </template>
      </div>
      <div v-if="!numberOnly" class="retention-policy-title">
        <em v-if="addon" class="retention-addon-label">附加</em>
        <h2><template v-for="(part,index) in productParts" :key="index"><span v-if="part.match" class="retention-search-match">{{ part.text }}</span><template v-else>{{ part.text }}</template></template></h2>
        <span v-if="showProductTag&&policy.productTag" class="retention-product-tag">{{ policy.productTag }}</span>
        <span v-if="showStatus" class="retention-policy-status" :class="policy.status.startsWith('有效')?'valid':'invalid'">{{ policy.status }}</span>
        <button v-if="showResponsibility" type="button" class="retention-responsibility" @click="$emit('responsibility', policy)">保险责任 <img :src="icons.right" alt=""></button>
      </div>
    </div>
    <button v-if="expandable" type="button" class="retention-detail-toggle" :aria-expanded="String(expanded)" @click="$emit('toggle')">{{ expanded?'收起':'详情' }}<img :src="expanded?icons.up:icons.down" alt=""></button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { asset } from '../asset'
import { displayPolicyNumber } from '../utils/privacy'
import { highlightParts } from '../utils/searchHighlight'
const props = defineProps({ policy: { type: Object, required: true }, expanded: Boolean, addon: Boolean, notice: Boolean, numberOnly: Boolean, expandable: { type: Boolean, default: true }, showDuration: { type: Boolean, default: true }, showStatus: { type: Boolean, default: true }, showResponsibility: { type: Boolean, default: true }, showProductTag: { type: Boolean, default: true }, privacyMasked: { type: Boolean, default: false }, keyword: { type: String, default: '' } })
defineEmits(['toggle','notice','responsibility','feedback'])
const icons = { up: asset('展开向上.svg'), down: asset('下拉.svg'), right: asset('方向一-2.svg'), notice: asset('温馨提示图标.png') }
const visibleNumber = computed(() => displayPolicyNumber(props.policy.number, props.privacyMasked))
const productParts = computed(() => highlightParts(props.policy.product, props.keyword))
</script>

<style lang="scss">
.retention-upgrade .retention-policy-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.retention-upgrade .retention-policy-name{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px}
.retention-upgrade .retention-policy-meta{display:flex;align-items:center;gap:12px;min-height:24px}
.retention-upgrade .retention-policy-number,.retention-upgrade .retention-duration{padding:1px 8px;border-radius:4px;background:#ebf2fe;color:#7e849f;font-size:16px;line-height:22px;font-weight:400;white-space:nowrap}
.retention-upgrade .retention-duration b{color:#0045b1;font-weight:500}
.retention-upgrade .retention-policy-title{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.retention-upgrade .retention-policy-title h2{margin:0;color:#17204d;font-size:18px;line-height:24px;font-weight:500}
.retention-upgrade .retention-search-match{color:#025cea}
.retention-upgrade .retention-policy-status,.retention-upgrade .retention-product-tag{flex:none;padding:0 4px;border-radius:2px;font-size:14px;line-height:20px;font-weight:500;white-space:nowrap}
.retention-upgrade .retention-policy-status.valid{color:#1bc1a0;background:rgba(27,193,160,.1)}
.retention-upgrade .retention-policy-status.invalid{color:#ff752a;background:rgba(255,117,42,.1)}
.retention-upgrade .retention-product-tag{color:#025cea;background:#ebf2fe;font-weight:500}
.retention-upgrade .retention-responsibility{height:22px;display:flex;align-items:center;gap:4px;padding:0;border:0;background:transparent;color:#025cea;font-size:16px;line-height:22px;font-weight:500;white-space:nowrap;cursor:pointer}
.retention-upgrade .retention-responsibility img{width:18px;height:18px}
.retention-upgrade .retention-detail-toggle{display:flex;align-items:center;justify-content:center;gap:8px;flex:none;padding:6px 16px;border:1px solid #d0d2db;border-radius:36px;background:#fff;color:#17204d;font-size:16px;line-height:22px;cursor:pointer}
.retention-upgrade .retention-detail-toggle img{width:18px;height:18px}
.retention-upgrade .retention-addon-label{padding:0 4px;border:1px solid #ff752a;border-radius:2px;font-size:14px;line-height:18px;font-style:normal;color:#ff752a;white-space:nowrap}
.retention-upgrade .is-addon .retention-detail-toggle{padding:0;border:0;background:transparent}
.retention-upgrade .retention-notice-icon{display:flex;width:24px;height:24px;flex:none;padding:0;border:0;background:none;cursor:pointer}
.retention-upgrade .retention-notice-icon img{width:24px;height:24px;object-fit:contain}
@media(max-width:900px){.retention-upgrade .retention-policy-meta{gap:6px}.retention-upgrade .retention-policy-number,.retention-upgrade .retention-duration{font-size:13px}.retention-upgrade .retention-policy-title{gap:6px}.retention-upgrade .retention-policy-title h2{font-size:16px}.retention-upgrade .retention-detail-toggle{font-size:14px;padding:4px 10px}}
@media(max-width:700px){.retention-upgrade .retention-policy-meta{flex-wrap:wrap}.retention-upgrade .retention-policy-header{gap:8px}.retention-upgrade .retention-policy-title h2{font-size:15px}.retention-upgrade .retention-responsibility{font-size:14px}.retention-upgrade .retention-detail-toggle{padding:3px 6px}}
</style>

<script setup>
import { computed, ref } from 'vue'
import { showToast } from 'vant'
import { displayValue } from '../data/overview.js'
import avatarWoman from '../assets/icons/女.svg'
import complaintIcon from '../assets/icons/投诉记录@2x.png'
import invisibleIcon from '../assets/icons/不可见2-黑色.svg'
import visibleIcon from '../assets/icons/可见状态-黑色.svg'
import arrowIcon from '../assets/icons/方向一.svg'
import invisibleWhiteIcon from '../assets/icons/不可见2-白色.svg'
import visibleWhiteIcon from '../assets/icons/可见状态-白色.svg'
import metricPremiumIcon from '../assets/icons/已交保费合计@2x.png'
import metricValueIcon from '../assets/icons/保单现有价值@2x.png'
import metricClaimIcon from '../assets/icons/理赔情况@2x.png'
import helpIcon from '../assets/icons/help-circle.svg'
import noOverdueIcon from '../assets/icons/无逾期.svg'
import rightArrowIcon from '../assets/icons/方向一-2.svg'
import plusIcon from '../assets/icons/运算加.svg'

const props = defineProps({
  customer: { type: Object, required: true },
  members: { type: Array, required: true },
  activeMemberId: { type: Number, default: 1 },
  expanded: { type: Boolean, default: true },
  overview: { type: Object, required: true },
  privacyMasked: { type: Boolean, default: true },
  familyPrivacyMasked: { type: Boolean, default: true },
  metricVisibility: { type: Object, required: true }
})
const emit = defineEmits(['select-member', 'toggle-privacy', 'toggle-family-privacy', 'toggle-metric', 'open-payout', 'open-modal'])

const payoutOpen = ref(true)
const metricIcons = { premium: metricPremiumIcon, value: metricValueIcon, claim: metricClaimIcon }
const name = (value, masked) => {
  const text = String(value == null ? '' : value)
  return masked ? '**' + text.slice(-1) : text
}
const onEmpty = label => showToast(`当前成员暂无${label}数据`)
const counts = computed(() => [
  { label: '有效保单', value: props.customer.youxiaobaodan },
  { label: '失效保单', value: props.customer.shixiaobaodan },
  { label: '曾复效保单', value: props.customer.cengfuxiaobaodan }
])
</script>

<template>
  <aside class="sidebar scrollable">
    <section class="side-card customer-card customer">
      <header class="section-title">
        <h2>客户信息</h2>
        <button class="privacy-button" type="button" :aria-label="privacyMasked ? '显示客户姓名' : '隐藏客户姓名'" @click="emit('toggle-privacy')">
          <img :src="privacyMasked ? invisibleIcon : visibleIcon" alt="" />
        </button>
      </header>
      <div class="customer-row">
        <img class="customer-avatar" :src="avatarWoman" alt="客户头像" />
        <div class="customer-info">
          <div class="customer-name">
            <b>{{ name(customer.name, privacyMasked) }}</b>
            <button class="complaint-button" type="button" aria-label="查看投诉记录" @click="showToast('存在投诉记录，详情功能暂未开放')">
              <img :src="complaintIcon" alt="" />
            </button>
          </div>
          <span>{{ customer.gender }} · {{ customer.age }}岁</span>
        </div>
      </div>
      <div class="tags">
        <em>{{ customer.custLevel }}</em>
        <em>{{ customer.role }}</em>
      </div>
      <div class="family-total">
        <div v-for="item in counts" :key="item.label"><span>{{ item.label }}</span><b>{{ item.value }} 张</b></div>
      </div>
    </section>

    <section class="side-card family-card">
      <header class="section-title">
        <h2>家庭保障</h2>
        <button class="privacy-button" type="button" :aria-label="familyPrivacyMasked ? '显示家庭成员姓名' : '隐藏家庭成员姓名'" @click="emit('toggle-family-privacy')">
          <img :src="familyPrivacyMasked ? invisibleIcon : visibleIcon" alt="" />
        </button>
      </header>
      <button
        v-for="person in members"
        :key="person.id"
        type="button"
        class="person"
        :class="{ selected: person.id === activeMemberId }"
        @click="emit('select-member', person.id)"
      >
        <div class="person-head">
          <img class="member-avatar" :src="person.avatar" alt="" />
          <b>{{ name(person.name, familyPrivacyMasked) }}</b>
          <i>{{ person.relation }}</i>
          <img class="direction" :class="{ collapsed: !(person.id === activeMemberId && expanded) }" :src="arrowIcon" alt="展开状态" />
        </div>
        <div class="person-line">
          <span>{{ person.meta }}</span>
          <strong>{{ person.policies }} 张保单</strong>
        </div>
        <div v-if="person.id === activeMemberId && expanded" class="person-detail">
          <div class="person-holder"><span>投保人：</span><b>{{ name(person.holder, familyPrivacyMasked) }}</b></div>
          <div><span>险类：</span><b>{{ person.type }}</b></div>
        </div>
      </button>
    </section>
  </aside>

  <section class="content scrollable">
    <div class="metric-grid">
      <article v-for="(item, index) in overview.metrics" :key="item.label" class="metric" :class="['metric-' + index, { empty: item.empty }]" :title="item.empty ? '暂无相关数据' : ''" @click="item.empty && onEmpty(item.label)">
        <div class="metric-heading"><span>{{ item.label }}</span><small>（元）</small></div>
        <button v-if="item.private" class="metric-visibility" :aria-label="metricVisibility[item.key] ? '隐藏' + item.label : '显示' + item.label" :aria-pressed="String(metricVisibility[item.key])" @click.stop="emit('toggle-metric', item.key)">
          <img :src="metricVisibility[item.key] ? visibleWhiteIcon : invisibleWhiteIcon" alt="" />
        </button>
        <strong>{{ displayValue(item.value, !item.private || metricVisibility[item.key]) }}</strong>
        <img :src="metricIcons[item.icon]" :alt="item.label" />
      </article>
    </div>

    <section class="business card premium">
      <header class="business-title"><h2><span>保费明细</span><small>（元）</small></h2></header>
      <div class="premium-cols">
        <div class="long-term">
          <h3>长险</h3>
          <div class="data-row">
            <div><span>已交保费合计</span><div class="retention-premium-amount"><b>{{ overview.premium.longPaid }}</b><span>(含万能账户转入保费)</span></div></div>
          </div>
        </div>
        <div class="short-term">
          <h3>短险 <img :src="helpIcon" alt="提示" @click="showToast('仅展示有效保单近一期保费')" /></h3>
          <div><span>已交保费合计</span><div class="retention-premium-amount"><b>{{ overview.premium.shortPaid }}</b><span>(仅展示有效保单近一期保费)</span></div></div>
        </div>
      </div>
    </section>

    <section class="business card debt-card">
      <header class="business-title">
        <h2><span>保单欠款情况</span><small>（元）</small></h2>
        <img v-if="overview.debt.overdue" class="status-badge" :src="noOverdueIcon" alt="无逾期" />
      </header>
      <div class="debt-groups">
        <div class="debt-group">
          <div class="debt-total">
            <span>贷款本息</span>
            <div class="retention-loan-amount">
              <b>{{ overview.debt.loan }}</b>
              <button type="button" @click="emit('open-modal', 'loan')">贷款记录 <img :src="rightArrowIcon" alt="" /></button>
            </div>
          </div>
          <div class="debt-breakdown">
            <div><span>贷款未还本金</span><b>{{ overview.debt.principal }}</b></div>
            <img class="operator-icon" :src="plusIcon" alt="加" />
            <div><span>贷款未还利息</span><b>{{ overview.debt.interest }}</b></div>
          </div>
        </div>
        <div class="debt-divider"></div>
        <div class="debt-group">
          <div class="debt-total">
            <span>垫交本息</span>
            <div class="retention-loan-amount">
              <b>{{ overview.debt.advance }}</b>
              <button type="button" @click="emit('open-modal', 'advance-records')">垫交记录 <img :src="rightArrowIcon" alt="" /></button>
            </div>
          </div>
          <div class="debt-breakdown">
            <div><span>垫交未还本金</span><b>{{ overview.debt.advancePrincipal }}</b></div>
            <img class="operator-icon" :src="plusIcon" alt="加" />
            <div><span>垫交未还利息</span><b>{{ overview.debt.advanceInterest }}</b></div>
          </div>
        </div>
      </div>
    </section>

    <section class="business card payout">
      <header class="business-title"><h2><span>给付金</span><small>（元）</small></h2></header>
      <div class="payout-summary">
        <div>
          <span>当前已领取</span>
          <p><b>{{ overview.payout.received }}</b><button type="button" class="payout-received-detail" @click="emit('open-payout', 'received')">明细 <img class="down" :src="arrowIcon" alt="" /></button></p>
        </div>
        <div>
          <span>当前可领取</span>
          <p><b>{{ overview.payout.current }}</b><button type="button" :aria-expanded="String(payoutOpen)" @click="payoutOpen = !payoutOpen">{{ payoutOpen ? '收起' : '明细' }} <img :class="{ down: !payoutOpen }" :src="arrowIcon" alt="" /></button></p>
        </div>
        <div>
          <span class="retention-future-label">未来可领取 <img :src="helpIcon" alt="提示" @click="showToast('未来可领取金额为演示数据')" /></span>
          <p><b>{{ overview.payout.future }}</b><a @click="emit('open-payout', 'future')">详情 <img :src="rightArrowIcon" alt="" /></a></p>
        </div>
      </div>
      <div v-if="payoutOpen" class="payout-details">
        <div v-for="item in overview.payout.available" :key="item.name">
          <span>{{ item.name }} <img :src="helpIcon" alt="提示" @click="showToast(item.name + '金额为演示数据')" /></span>
          <div class="payout-amount-detail">
            <b>{{ item.value }}</b>
            <button type="button" class="payout-detail-link" @click="emit('open-payout', item.dataId)">详情 <img :src="rightArrowIcon" alt="" /></button>
          </div>
        </div>
      </div>
    </section>
  </section>
</template>

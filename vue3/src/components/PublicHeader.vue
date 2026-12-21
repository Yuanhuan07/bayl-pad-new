<!--
  PublicHeader.vue —— 顶部公共导航栏
  职责：渲染顶部标签页（概览/保单明细/测算结果）、激活下划线、更多操作菜单与测算类型切换；
        菜单浮层用 utils/dropdownPosition.js 计算定位，避免被裁切。
  props：
    - currentTab: String，当前页面标识，用于高亮导航项（必填）
    - resultType: String，测算类型（surrender/reinvest/loan 等），默认 'surrender'
    - tabs: Array，测算结果页的子标签列表（必填）
  导航按钮：
    - 返回：组件内部调用 router.back()
    - 首页：组件内部调用 router.replace({ path: '/pad/home' })
  emits：
    - navigate(page)：切换主页面（仅 overview/detail；返回/首页由组件内部 router 处理）
    - action(action)：触发更多操作（如隐私切换、贷款记录等）
    - select-result(type)：切换测算类型
    - close-result(type)：关闭测算结果
  被引入：App.vue（顶部 <PublicHeader ... />）。
-->
<template>
  <header class="topbar pad-header">
    <nav class="pad-navbar" aria-label="业务导航">
      <div class="pad-nav-primary">
        <button type="button" class="pad-image-button" aria-label="返回" @click="navigate('back')"
          ><van-icon name="arrow-left" color="#17204d" size="20"
        /></button>
        <button type="button" class="pad-image-button" aria-label="首页" @click="navigate('home')"
          ><img :src="icons.home" alt=""
        /></button>
        <div class="pad-main-tabs"><button v-for="item in pages" :key="item.key" type="button" :class="{active:currentTab===item.key}" :aria-current="currentTab===item.key?'page':null" @click="navigate(item.key)">{{ item.label }}</button></div>
        <div v-if="tabs.length" class="pad-calculation-tabs"><div v-for="tab in tabs" :key="tab.type" class="pad-calculation-tab" :class="{active:currentTab==='result'&&resultType===tab.type}"><button type="button" class="pad-calculation-label" :aria-current="currentTab==='result'&&resultType===tab.type?'page':null" @click="selectResult(tab.type)">{{ labels[tab.type] }}</button><button type="button" class="pad-calculation-close" :aria-label="'关闭'+labels[tab.type]" @click.stop="closeResult(tab.type)"><img :src="currentTab==='result'&&resultType===tab.type?icons.closeActive:icons.closeInactive" alt=""></button></div></div>
      </div>
      <div class="pad-header-actions"><button ref="more" type="button" class="pad-more-button" aria-haspopup="menu" :aria-expanded="String(menuOpen)" aria-controls="pad-more-menu" @click.stop="toggleMenu" @keydown.down.prevent="openMenu">更多操作<img :class="{expanded:menuOpen}" :src="icons.down" alt=""></button><button type="button" class="pad-stay-button" @click="activate('我不想退了')">我不想退了</button></div>
    </nav>
    <div v-show="menuOpen" id="pad-more-menu" ref="menu" class="pad-more-menu" role="menu" :style="menuStyle" @keydown="onMenuKeydown"><button v-for="item in actions" :key="item.name" type="button" role="menuitem" @click.stop="activate(item.name)"><img :src="item.icon" alt=""><span>{{ item.name }}</span></button></div>
  </header>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick, getCurrentInstance } from 'vue'
import { useRouter } from 'vue-router'
import { Icon as VanIcon } from 'vant'
import { asset } from '../asset'
import { getDropdownPosition } from '../utils/dropdownPosition'
const props = defineProps({ currentTab: { type: String, required: true }, resultType: { type: String, default: 'surrender' }, tabs: { type: Array, required: true } })
const emit = defineEmits(['navigate','select-result','close-result','action'])
const instance = getCurrentInstance()
const router = useRouter()
const more = ref(null), menu = ref(null)
const menuOpen = ref(false)
const menuPosition = ref(null)
const pages = [{ key:'overview',label:'保障一览' },{ key:'detail',label:'保单明细' }]
const labels = { surrender:'退保金测算', reinstatement:'复效测算', loan:'贷款测算' }
const icons = { home:asset('首页.svg'), down:asset('紧凑筛选.svg'), closeActive:asset('测算关闭.svg'), closeInactive:asset('测算关闭-未选中.svg') }
const actions = [{name:'去退保',icon:asset('去退保.svg')},{name:'去复效',icon:asset('去复效.svg')},{name:'去给付',icon:asset('去给付.svg')},{name:'去贷款',icon:asset('去贷款.svg')}]
const pageKey = computed(() => props.currentTab+':'+props.resultType)
const menuStyle = computed(() => { const p=menuPosition.value; return p ? {left:p.left+'px',top:p.top+'px',maxHeight:p.maxHeight+'px'} : {visibility:'hidden'} })
watch(pageKey, () => closeMenu())
watch(() => props.tabs, () => closeMenu())
function detachMenuEvents () { document.removeEventListener('pointerdown',onOutside,true);document.removeEventListener('keydown',onDocumentKeydown);window.removeEventListener('resize',updateMenuPosition);window.removeEventListener('scroll',updateMenuPosition,true) }
function closeMenu (focus=false) { menuOpen.value=false;detachMenuEvents();if(focus&&more.value&&more.value.isConnected)more.value.focus({preventScroll:true}) }
function navigate (page) {
  closeMenu()
  if (page === 'back') router.back()
  else if (page === 'home') router.replace({ path: '/pad/home' })
  else emit('navigate', page)
}
function selectResult (type) { closeMenu();emit('select-result',type) }
function closeResult (type) { closeMenu();emit('close-result',type) }
function activate (action) { closeMenu(true);emit('action',action) }
function toggleMenu () { if(menuOpen.value)closeMenu();else openMenu() }
function updateMenuPosition () {
  if(!menuOpen.value||!more.value)return
  const rect=more.value.getBoundingClientRect(), viewport=window.visualViewport
  const bounds={left:viewport?viewport.offsetLeft:0,top:viewport?viewport.offsetTop:0,right:viewport?viewport.offsetLeft+viewport.width:window.innerWidth,bottom:viewport?viewport.offsetTop+viewport.height:window.innerHeight}
  menuPosition.value=getDropdownPosition({anchor:{left:rect.left+(rect.width-160)/2,top:rect.top,bottom:rect.bottom},bounds,width:160,height:192,gap:6})
  if(!menuPosition.value)closeMenu()
}
function onOutside (event) { if(!more.value.contains(event.target)&&!menu.value.contains(event.target))closeMenu() }
function onDocumentKeydown (event) { if(event.key==='Escape'){event.preventDefault();closeMenu(true)} }
function attachMenuEvents () { document.addEventListener('pointerdown',onOutside,true);document.addEventListener('keydown',onDocumentKeydown);window.addEventListener('resize',updateMenuPosition);window.addEventListener('scroll',updateMenuPosition,true) }
function openMenu () {
  if(menuOpen.value)return
  menuOpen.value=true;updateMenuPosition();attachMenuEvents()
  nextTick(()=>{if(menuOpen.value&&menu.value)menu.value.querySelector('button').focus({preventScroll:true})})
}
function onMenuKeydown (event) {
  if(event.key==='Tab'){closeMenu();return}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return
  event.preventDefault()
  const items=Array.from(menu.value.querySelectorAll('button')),index=items.indexOf(document.activeElement)
  const next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length
  items[next].focus({preventScroll:true})
}
onMounted(() => { document.body.appendChild(menu.value) })
onBeforeUnmount(() => { detachMenuEvents();const m=menu.value;if(m&&m.parentNode)m.parentNode.removeChild(m) })
</script>

<style lang="scss">
.retention-upgrade .pad-image-button{display:flex;width:20px;height:20px;flex:none;margin:0;padding:0;border:0;background:none;color:#17204d;cursor:pointer}
.retention-upgrade .pad-image-button img{width:20px;height:20px}
.retention-upgrade .pad-image-button .van-icon{color:#17204d;font-size:20px}
.retention-upgrade .pad-navbar{display:flex;flex:none;height:auto;align-items:center;justify-content:space-between;gap:16px;padding:var(--pad-nav-padding-y,4px) 24px var(--pad-nav-padding-y,4px) 20px}
.retention-upgrade .pad-nav-primary{display:flex;align-items:center;gap:24px;min-width:0}
.retention-upgrade .pad-main-tabs{display:flex;align-items:flex-start;flex:none;height:36px}
.retention-upgrade .pad-main-tabs button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;height:36px;padding:6px 12px 0;border:0;background:transparent;color:#7e849f;font:500 18px/24px "PingFang SC","Microsoft YaHei",sans-serif;white-space:nowrap;cursor:pointer}
.retention-upgrade .pad-main-tabs button::after{content:'';position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:40px;height:3px;border-radius:2px;background:transparent}
.retention-upgrade .pad-main-tabs button.active{color:#17204d}.retention-upgrade .pad-main-tabs button.active::after{background:#025cea}
.retention-upgrade .pad-calculation-tabs{display:flex;align-items:center;gap:8px}
.retention-upgrade .pad-calculation-tab{display:flex;align-items:center;gap:6px;flex:none;padding:7px 12px;border-radius:24px;background:#eff3fd;color:#576999;font:400 16px/22px "PingFang SC","Microsoft YaHei",sans-serif;white-space:nowrap}
.retention-upgrade .pad-calculation-tab.active{background:linear-gradient(180deg,#2d55ff,#91a9ff);color:#fff}
.retention-upgrade .pad-calculation-label,.retention-upgrade .pad-calculation-close{display:flex;align-items:center;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer}
.retention-upgrade .pad-calculation-close,.retention-upgrade .pad-calculation-close img{width:18px;height:18px;flex:none}
.retention-upgrade .pad-header-actions{display:flex;align-items:center;gap:12px;flex:none}
.retention-upgrade .pad-more-button{display:flex;align-items:center;gap:4px;padding:0;border:0;background:none;color:#17204d;font:400 16px/22px "PingFang SC","Microsoft YaHei",sans-serif;white-space:nowrap;cursor:pointer}
.retention-upgrade .pad-more-button img{width:16px;height:16px;flex:none}.retention-upgrade .pad-more-button img.expanded{transform:rotate(180deg)}
.retention-upgrade .pad-stay-button{padding:8px 12px;border:0;border-radius:24px;background:rgba(2,92,234,.1);color:#025cea;font:500 16px/22px "PingFang SC","Microsoft YaHei",sans-serif;white-space:nowrap;cursor:pointer}
/* 菜单挂载到 body，脱离 .retention-upgrade 容器，故用组件独有类名 .pad-more-menu 限定作用域 */
.pad-more-menu{box-sizing:border-box;position:fixed;z-index:12001;overflow:auto;width:160px;margin:0;padding:0 16px;border-radius:16px;background:#fff;box-shadow:0 6px 16px rgba(0,0,0,.2);overscroll-behavior:contain}
.pad-more-menu button{display:flex;align-items:center;gap:8px;width:100%;height:48px;margin:0;padding:12px 0;border:0;border-bottom:1px solid #ebedf0;background:none;color:#17204d;font:400 16px/22px "PingFang SC","Microsoft YaHei",sans-serif;white-space:nowrap;text-align:left;cursor:pointer}
.pad-more-menu button:last-child{border-bottom:0}.pad-more-menu img{width:24px;height:24px;flex:none}
.pad-more-menu button:focus-visible{outline:2px solid #dce8ff;outline-offset:-2px}
@media(max-width:960px){.retention-upgrade .pad-nav-primary{flex:1;gap:16px;overflow:hidden}.retention-upgrade .pad-calculation-tabs{min-width:0;overflow-x:auto;scrollbar-width:none}.retention-upgrade .pad-calculation-tabs::-webkit-scrollbar{display:none}.retention-upgrade .pad-header-actions{margin-left:auto}}
</style>

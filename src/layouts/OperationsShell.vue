<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ChevronDownIcon,
  DashboardIcon,
  FileIcon,
  LogoutIcon,
  NotificationIcon,
  TaskChecked1Icon,
} from 'tdesign-icons-vue-next'
import OpsSearchField from '../components/ops/OpsSearchField.vue'
import { operationsAccountDisplayId } from '../services/displayIdentifiers'
import { useSessionStore } from '../stores/session'

const route = useRoute()
const router = useRouter()
const session = useSessionStore()
const expanded = ref(true)
const pregnancyExpanded = ref(true)
const inContent = computed(() => route.path.startsWith('/contents') || route.path.startsWith('/reviews'))
const inWorkbench = computed(() => route.path === '/workbench')
const roleLabel = computed(() => ({
  CONTENT_EDITOR: '内容运营',
  CONTENT_REVIEWER: '专业复核',
  PLATFORM_ADMIN: '平台管理员',
}[session.role ?? 'CONTENT_EDITOR']))
const accountDisplayId = computed(() => session.session?.accountDisplayId
  || operationsAccountDisplayId(session.session?.accountId))

function logout() {
  session.logout()
  router.push('/login')
}
</script>

<template>
  <div class="ops-layout">
    <aside class="ops-sidebar">
      <div class="brand-block">
        <div class="brand-mark" aria-hidden="true"><span>+</span></div>
        <div class="brand-copy"><strong>MCH</strong><b>运营后台</b><small>母婴健康服务平台</small></div>
      </div>
      <p class="nav-eyebrow">业务导航</p>
      <nav class="side-nav" aria-label="运营后台主导航">
        <router-link class="nav-item" :class="{ active: inWorkbench }" to="/workbench"><dashboard-icon /><span>业务工作台</span></router-link>
        <button
          class="nav-item nav-button"
          :class="{ active: inContent }"
          data-testid="content-nav-toggle"
          :aria-expanded="expanded"
          aria-controls="content-nav-tree"
          @click="expanded = !expanded"
        >
          <file-icon /><span>内容管理</span><chevron-down-icon :class="{ rotate: !expanded }" />
        </button>
        <div v-if="expanded" id="content-nav-tree" class="nav-level-2 nav-tree-transparent" data-testid="content-nav-tree">
          <button
            class="nav-level-title"
            data-testid="pregnancy-nav-toggle"
            :aria-expanded="pregnancyExpanded"
            aria-controls="pregnancy-nav-items"
            @click="pregnancyExpanded = !pregnancyExpanded"
          >
            <span>怀孕</span><chevron-down-icon :class="{ rotate: !pregnancyExpanded }" />
          </button>
          <div v-if="pregnancyExpanded" id="pregnancy-nav-items">
            <router-link class="nav-level-3 nav-leaf-transparent nav-hover-lift" :class="{ active: inContent }" to="/contents">每日变化</router-link>
          </div>
        </div>
      </nav>
      <div class="sidebar-note"><span class="sidebar-note-dot"></span><div>R1 运营切片<br><span>仅显示已准入业务</span></div></div>
    </aside>
    <div class="ops-main">
      <header class="ops-topbar fixed-topbar">
        <div class="topbar-title"><span>运营中心</span><strong>母婴儿童全周期健康服务</strong></div>
        <ops-search-field
          class="top-search"
          data-testid="reference-search"
          aria-label="全局搜索"
          label="全局搜索"
          placeholder="搜索内容标题或槽位"
        />
        <button class="icon-button" aria-label="通知" title="通知"><notification-icon /></button>
        <button class="icon-button" aria-label="待办" title="待办"><task-checked1-icon /></button>
        <div class="account-chip"><span class="avatar">{{ roleLabel.slice(0, 1) }}</span><div><b>{{ roleLabel }}</b><small>{{ accountDisplayId }}</small></div></div>
        <button class="icon-button logout-button" aria-label="退出登录" title="退出登录" @click="logout"><logout-icon /></button>
      </header>
      <main class="page-canvas" data-testid="business-content"><router-view /></main>
    </div>
  </div>
</template>

<style scoped>
:global(body:has(.ops-layout)) {
  min-width: 0;
  overflow-x: hidden;
}

.ops-layout {
  --shell-sidebar: clamp(220px, 16.25vw, 276px);
  --shell-gutter: clamp(20px, 2.2vw, 40px);
  display: grid;
  grid-template-columns: var(--shell-sidebar) minmax(0, 1fr);
  min-height: 100vh;
  isolation: isolate;
  background:
    radial-gradient(circle at 4% 4%, rgba(208, 179, 255, .28), transparent 31%),
    radial-gradient(circle at 96% 96%, rgba(255, 205, 194, .25), transparent 32%),
    #f8f6ff;
}

.ops-layout::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: linear-gradient(135deg, rgba(255,255,255,.48), rgba(255,255,255,.06));
}

.ops-sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  width: var(--shell-sidebar);
  z-index: 5;
  display: flex;
  flex-direction: column;
  padding: 22px 14px 18px;
  border-right: 1px solid rgba(255,255,255,.72);
  background: rgba(255, 251, 253, .64);
  box-shadow: 12px 0 46px rgba(84, 62, 105, .08);
  backdrop-filter: blur(28px) saturate(135%);
}

.brand-block {
  min-height: 72px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 10px 18px;
  color: #2b1d24;
}

.brand-mark {
  flex: 0 0 auto;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: linear-gradient(145deg, #a72c4a, #7f1832);
  color: white;
  box-shadow: 0 10px 24px rgba(147, 32, 58, .24), inset 0 1px 0 rgba(255,255,255,.35);
}

.brand-mark span {
  width: 23px;
  height: 23px;
  display: grid;
  place-items: center;
  border: 2px solid currentColor;
  border-radius: 7px;
  line-height: 1;
  font-weight: 800;
}

.brand-copy { min-width: 0; }
.brand-copy strong,
.brand-copy b { display: inline; font-family: Georgia, "Songti SC", serif; font-size: 16px; line-height: 1.15; }
.brand-copy b { margin-left: 5px; color: #93203a; }
.brand-copy small { display: block; margin-top: 5px; color: #88727b; font-size: 10px; letter-spacing: .02em; }

.nav-eyebrow {
  margin: 18px 13px 7px;
  color: #9a8790;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .16em;
}

.side-nav { display: grid; gap: 6px; padding: 0; }
.nav-item {
  width: 100%;
  min-height: 48px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: #675761;
  text-align: left;
  font-size: 14px;
  transition: color .18s ease, background .18s ease, border-color .18s ease, transform .18s ease;
}
.nav-item:hover { color: #93203a; background: rgba(255,255,255,.66); transform: translateX(2px); }
.nav-item.active,
.nav-item.router-link-active {
  border-color: rgba(255,255,255,.8);
  background: rgba(255,255,255,.86);
  color: #93203a;
  font-weight: 700;
  box-shadow: 0 9px 24px rgba(100, 67, 88, .09);
}
.nav-item :deep(svg) { width: 19px; height: 19px; flex: 0 0 auto; }
.nav-button span { flex: 1; }
.nav-button :deep(svg:last-child) { width: 15px; transition: transform .2s ease; }
.nav-button :deep(svg.rotate) { transform: rotate(-90deg); }
.nav-level-2 { margin: 0 5px 3px 21px; padding: 5px 0 6px 17px; border-left: 1px solid rgba(147,32,58,.17); }
.nav-level-title { width: 100%; min-height: 36px; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; border: 0; background: transparent; color: #71616a; font: inherit; font-size: 12px; text-align: left; cursor: pointer; }
.nav-level-title :deep(svg) { width: 13px; }
.nav-level-title :deep(svg.rotate) { transform: rotate(-90deg); }
.nav-level-title:focus-visible { outline: 3px solid rgba(147,32,58,.18); outline-offset: 1px; border-radius: 8px; }
.nav-level-3 { min-height: 38px; display: flex; align-items: center; margin-top: 2px; padding: 0 12px; border-radius: 10px; color: #806d76; font-size: 13px; }
.nav-level-3.active,
.nav-level-3.router-link-active { background: rgba(147,32,58,.09); color: #93203a; font-weight: 700; }

.nav-hover-lift {
  transition: color .18s ease, text-shadow .18s ease, transform .18s ease;
}
.nav-hover-lift:hover {
  background: transparent;
  color: #76172d;
  text-shadow: 0 5px 14px rgba(147, 32, 58, .26);
  transform: translateX(4px) translateY(-1px);
}

.nav-tree-transparent,
.nav-leaf-transparent,
.nav-leaf-transparent.active,
.nav-leaf-transparent.router-link-active {
  background: transparent;
  box-shadow: none;
}

.sidebar-note {
  margin: auto 5px 0;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 13px 14px;
  border: 1px solid rgba(255,255,255,.82);
  border-radius: 13px;
  background: rgba(255,255,255,.54);
  color: #6b555f;
  font-size: 11px;
  line-height: 1.55;
  box-shadow: 0 8px 22px rgba(83, 59, 77, .06);
}
.sidebar-note > div > span { color: #9b858e; }
.sidebar-note-dot { width: 7px; height: 7px; margin-top: 5px; border-radius: 50%; background: #28a27b; box-shadow: 0 0 0 4px rgba(40,162,123,.12); }

.ops-main { grid-column: 2; min-width: 0; }
.ops-topbar {
  position: sticky;
  top: 0;
  z-index: 4;
  min-height: 76px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 var(--shell-gutter);
  border-bottom: 1px solid rgba(255,255,255,.72);
  background: rgba(252, 249, 255, .69);
  box-shadow: 0 10px 36px rgba(92, 69, 105, .055);
  backdrop-filter: blur(24px) saturate(130%);
}
.topbar-title { min-width: 250px; margin-right: auto; }
.topbar-title span { display: block; margin-bottom: 3px; color: #9b838e; font-size: 10px; font-weight: 700; letter-spacing: .12em; }
.topbar-title strong { display: block; overflow: hidden; color: #2e2028; font-family: Georgia, "Songti SC", serif; font-size: clamp(16px, 1.15vw, 20px); white-space: nowrap; text-overflow: ellipsis; }
.top-search {
  width: clamp(210px, 22vw, 360px);
  height: 40px;
}
.icon-button {
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  border: 1px solid transparent;
  border-radius: 11px;
  background: transparent;
  color: #74616a;
}
.icon-button:hover { border-color: rgba(255,255,255,.8); background: rgba(255,255,255,.7); color: #93203a; }
.icon-button :deep(svg) { width: 18px; height: 18px; }
.account-chip { display: flex; align-items: center; gap: 9px; margin-left: 3px; padding: 5px 7px; border-radius: 13px; }
.account-chip .avatar { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 50%; background: linear-gradient(145deg, #3b2c34, #8f6173); color: white; font-size: 12px; font-weight: 700; box-shadow: 0 6px 16px rgba(65,43,53,.18); }
.account-chip b,
.account-chip small { display: block; max-width: 96px; overflow: hidden; font-size: 11px; white-space: nowrap; text-overflow: ellipsis; }
.account-chip small { margin-top: 2px; color: #9b858e; font-size: 9px; }
.logout-button { color: #93203a; }
.page-canvas { width: 100%; max-width: 1800px; min-width: 0; margin: 0 auto; padding: clamp(22px, 2.1vw, 40px) var(--shell-gutter) 48px; overflow-x: auto; }

@media (max-width: 1180px) {
  .ops-layout { --shell-sidebar: 214px; --shell-gutter: 22px; }
  .topbar-title { min-width: 210px; }
  .top-search { width: min(250px, 23vw); }
  .account-chip div { display: none; }
}

@media (max-width: 820px) {
  .ops-layout { grid-template-columns: 76px minmax(0, 1fr); --shell-sidebar: 76px; --shell-gutter: 18px; }
  .ops-sidebar { padding-inline: 9px; }
  .brand-block { justify-content: center; padding-inline: 0; }
  .brand-copy,
  .nav-eyebrow,
  .nav-item span,
  .nav-level-2,
  .sidebar-note { display: none; }
  .nav-item { justify-content: center; padding: 0; }
  .nav-button :deep(svg:last-child) { display: none; }
  .ops-topbar { min-height: 66px; }
  .topbar-title { min-width: 0; }
  .topbar-title span { display: none; }
  .topbar-title strong { max-width: 210px; font-size: 15px; }
  .top-search { width: 42px; padding: 0; }
  .top-search :deep(.ops-search-control) { justify-content: center; padding: 0; }
  .top-search :deep(input) { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
  .account-chip { display: none; }
  .page-canvas { padding-top: 20px; }
}

@media (max-width: 560px) {
  .ops-layout { grid-template-columns: 62px minmax(0, 1fr); --shell-sidebar: 62px; --shell-gutter: 12px; }
  .brand-mark { width: 36px; height: 36px; }
  .topbar-title strong { max-width: 135px; font-size: 13px; }
  .top-search,
  .ops-topbar .icon-button:not(.logout-button) { display: none; }
  .page-canvas { padding-bottom: 28px; }
}

@media (prefers-reduced-motion: reduce) {
  .nav-item,
  .nav-button :deep(svg:last-child),
  .nav-hover-lift { transition: none; }
}
</style>

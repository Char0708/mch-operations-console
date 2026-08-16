<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ErrorCircleIcon, LockOnIcon, UserIcon } from 'tdesign-icons-vue-next'
import Lightfall from '../components/login/Lightfall.vue'
import LoginLoadingRings from '../components/login/LoginLoadingRings.vue'
import { useSessionStore } from '../stores/session'

const username = ref('')
const password = ref('')
const error = ref('')
const submitting = ref(false)
const route = useRoute()
const router = useRouter()
const session = useSessionStore()

async function submit() {
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = '请输入账号和密码。'
    return
  }
  submitting.value = true
  try {
    await session.login(username.value.trim(), password.value)
    await router.push(typeof route.query.redirect === 'string' ? route.query.redirect : '/workbench')
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '登录失败，请重试。'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="login-page login-page-immersive">
    <Lightfall
      class="login-lightfall"
      aria-hidden="true"
      :colors="['#A6C8FF', '#5227FF', '#FF9FFC']"
      background-color="#0A29FF"
      :speed="0.5"
      :streak-count="2"
      :streak-width="1"
      :streak-length="1"
      :glow="1"
      :density="0.6"
      :twinkle="1"
      :zoom="3"
      :background-glow="0.5"
      :opacity="1"
      :mouse-interaction="true"
      :mouse-strength="1"
      :mouse-radius="0.6"
    />
    <div class="login-content">
      <section class="login-intro">
        <h1 class="login-title">母婴儿童全周期健康服务平台</h1>
      </section>
      <form class="login-card login-card-glass" @submit.prevent="submit">
        <div v-if="error" class="login-error-banner" role="alert"><error-circle-icon />{{ error }}</div>
        <label>
          <span>运营账号</span>
          <div class="login-input"><user-icon /><input v-model="username" autocomplete="username" placeholder="请输入运营账号" /></div>
        </label>
        <label>
          <span>密码</span>
          <div class="login-input"><lock-on-icon /><input v-model="password" autocomplete="current-password" type="password" placeholder="请输入密码" /></div>
        </label>
        <button class="login-submit" type="submit" :disabled="submitting">
          <LoginLoadingRings v-if="submitting" class="login-loading" />
          <span>{{ submitting ? '正在登录' : '登录' }}</span>
        </button>
        <p class="login-footnote">运营账户与群众自然人身份相互隔离</p>
      </form>
    </div>
  </main>
</template>

<style scoped>
.login-page-immersive {
  position: relative;
  isolation: isolate;
  min-height: 100svh;
  overflow: hidden;
  padding: clamp(24px, 6vh, 64px) 20px;
  display: grid;
  place-items: center;
  background: #0a29ff;
}

.login-lightfall { position: absolute; inset: 0; z-index: -2; }
.login-page-immersive::after { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(135deg, rgba(3, 8, 65, .18), rgba(82, 39, 255, .06) 45%, rgba(255, 159, 252, .18)); pointer-events: none; }
.login-content { width: min(100%, 760px); display: grid; justify-items: center; }
.login-intro { color: white; text-align: center; text-shadow: 0 2px 22px rgba(2, 6, 50, .38); }
.login-title { margin: 0; color: #fff; font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", Arial, sans-serif; font-size: 36px; font-weight: 900; line-height: 1.25; letter-spacing: .02em; text-shadow: 0 3px 2px rgba(15,4,92,.82), 0 0 16px rgba(255,255,255,.42), 0 0 34px rgba(82,39,255,.82); }
.login-card-glass { position: relative; width: min(100%, 410px); display: grid; gap: 16px; margin-top: 25px; padding: 27px 32px 24px; border: 5px solid rgba(255,255,255,.88); border-radius: 40px; background: linear-gradient(0deg, rgba(255,255,255,.96), rgba(244,247,251,.92)); box-shadow: rgba(82,75,165,.58) 0 30px 30px -20px; backdrop-filter: blur(18px); }
.login-card label { display: grid; gap: 8px; color: #243066; font-weight: 750; }
.login-input { min-height: 52px; display: flex; align-items: center; gap: 10px; padding: 0 17px; border: 2px solid transparent; border-radius: 20px; background: white; box-shadow: #cbd8ff 0 10px 10px -6px; transition: border-color .2s, box-shadow .2s; }
.login-input:focus-within { border-inline-color: #5227ff; box-shadow: rgba(82,39,255,.2) 0 10px 18px -7px; }
.login-input svg { flex: 0 0 auto; color: #6652ca; }
.login-input input { width: 100%; min-width: 0; height: 48px; border: 0; outline: none; background: transparent; color: #17205a; font: inherit; }
.login-input input::placeholder { color: #9ca2bc; }
.login-submit { min-height: 54px; width: 100%; margin-top: 4px; display: flex; align-items: center; justify-content: center; gap: 10px; border: 0; border-radius: 20px; background: linear-gradient(45deg, #5227ff 0%, #0a7cff 56%, #c75bff 100%); box-shadow: rgba(82,39,255,.55) 0 20px 12px -15px; color: white; font: inherit; font-weight: 800; transition: transform .2s ease, box-shadow .2s ease, opacity .2s ease; }
.login-submit:hover:not(:disabled) { transform: scale(1.025); box-shadow: rgba(82,39,255,.55) 0 23px 14px -17px; }
.login-submit:active:not(:disabled) { transform: scale(.97); }
.login-submit:disabled { cursor: wait; opacity: .88; }
.login-loading { width: 32px; height: 32px; }
.login-error-banner { display: flex; align-items: flex-start; gap: 8px; padding: 11px 13px; border-radius: 14px; background: #fff0f3; color: #a41938; font-size: 14px; line-height: 1.45; }
.login-error-banner svg { flex: 0 0 auto; margin-top: 2px; }
.login-footnote { margin: 1px 0 0; color: #69708f; font-size: 12px; line-height: 1.5; text-align: center; }

@media (max-width: 480px) {
  .login-page-immersive { align-items: center; overflow-y: auto; padding: 20px 12px; }
  .login-content { width: min(100%, 370px); }
  .login-title { font-size: clamp(27px, 8.5vw, 36px); }
  .login-card-glass { padding: 24px 20px 21px; border-width: 4px; border-radius: 32px; }
}

@media (max-height: 650px) and (min-width: 481px) {
  .login-page-immersive { align-items: start; overflow-y: auto; padding-block: 24px; }
  .login-card-glass { margin-top: 15px; padding-block: 22px 19px; }
}

@media (prefers-reduced-motion: reduce) {
  .login-submit { transition: none; }
  .login-submit:hover:not(:disabled), .login-submit:active:not(:disabled) { transform: none; }
}
</style>

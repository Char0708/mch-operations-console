import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { opsApi, tokenKey } from '../services/api'
import type { AuthResult, OpsRole } from '../services/contracts'
import { operationsAccountDisplayId } from '../services/displayIdentifiers'

function storedSession(): AuthResult | null {
  try {
    const stored = JSON.parse(localStorage.getItem(tokenKey) ?? 'null') as AuthResult | null
    if (!stored) return null
    return {
      ...stored,
      accountDisplayId: stored.accountDisplayId || operationsAccountDisplayId(stored.accountId),
    }
  } catch {
    return null
  }
}

export const useSessionStore = defineStore('session', () => {
  const session = ref<AuthResult | null>(storedSession())
  const isAuthenticated = computed(() => Boolean(session.value?.sessionToken))
  const role = computed<OpsRole | null>(() => session.value?.role ?? null)
  const canEdit = computed(() => role.value === 'CONTENT_EDITOR' || role.value === 'PLATFORM_ADMIN')
  const canReview = computed(() => role.value === 'CONTENT_REVIEWER' || role.value === 'PLATFORM_ADMIN')

  async function login(username: string, password: string) {
    const result = await opsApi.login(username, password)
    session.value = result
    localStorage.setItem(tokenKey, JSON.stringify(result))
  }

  function logout() {
    session.value = null
    localStorage.removeItem(tokenKey)
  }

  return { session, isAuthenticated, role, canEdit, canReview, login, logout }
})

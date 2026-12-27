import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api } from '@/lib/api'

interface User {
  id: string
  email: string
  name: string | null
}

interface AuthSession {
  accessToken: string
  user: User
}

const TOKEN_STORAGE_KEY = 'template-creation:token'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_STORAGE_KEY))
  const user = ref<User | null>(null)

  const isAuthenticated = computed(() => token.value !== null)

  async function login(email: string, password: string): Promise<void> {
    const session = await api.post<AuthSession>('/auth/login', { email, password })
    setSession(session)
  }

  async function register(email: string, password: string, name: string): Promise<void> {
    const session = await api.post<AuthSession>('/auth/register', {
      email,
      password,
      name: name || undefined,
    })
    setSession(session)
  }

  async function fetchCurrentUser(): Promise<void> {
    if (!token.value) return
    try {
      user.value = await api.get<User>('/auth/me', token.value)
    } catch {
      logout()
    }
  }

  function logout(): void {
    token.value = null
    user.value = null
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }

  function setSession(session: AuthSession): void {
    token.value = session.accessToken
    user.value = session.user
    localStorage.setItem(TOKEN_STORAGE_KEY, session.accessToken)
  }

  return { token, user, isAuthenticated, login, register, logout, fetchCurrentUser }
})

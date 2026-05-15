import type { Data } from '@api-starter-kit/backend/data'
import { AUTH_TOKEN_KEY } from './useApi'

export type User = Data.User

interface AuthState {
  user: User | null
  token: string | null
}

export function useAuth() {
  const api = useApi()
  const state = useState<AuthState>('auth', () => ({
    user: null,
    token: null,
  }))

  const isAuthenticated = computed(() => !!state.value.user)
  const isGuest = computed(() => !state.value.user)
  const user = computed(() => state.value.user)

  function persistToken(token: string) {
    state.value.token = token
    if (!import.meta.server) {
      localStorage.setItem(AUTH_TOKEN_KEY, token)
    }
  }

  function setUser(next: User) {
    state.value.user = next
  }

  async function init() {
    if (import.meta.server) return

    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY)
    if (storedToken) {
      state.value.token = storedToken
      try {
        await fetchProfile()
      } catch {
        logout()
      }
    }
  }

  async function fetchProfile() {
    state.value.user = (await api.request('account.profile.show', {})).data
  }

  async function login(email: string, password: string) {
    const result = (await api.request('auth.access_token.store', {
      body: { email, password },
    })).data

    setUser(result.user)
    persistToken(result.token)

    return result
  }

  async function signup(data: {
    email: string
    password: string
    passwordConfirmation: string
    fullName?: string | null
  }) {
    const result = (await api.request('auth.new_account.store', {
      body: {
        email: data.email,
        password: data.password,
        passwordConfirmation: data.passwordConfirmation,
        fullName: data.fullName ?? null,
      },
    })).data

    setUser(result.user)
    persistToken(result.token)

    return result
  }

  async function loginWithGoogle(credential: string) {
    const result = (await api.request('auth.google_auth.store', {
      body: { credential },
    })).data

    setUser(result.user)
    persistToken(result.token)

    return result
  }

  function logout() {
    state.value.user = null
    state.value.token = null

    if (!import.meta.server) {
      localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  }

  return {
    user,
    isAuthenticated,
    isGuest,
    init,
    login,
    signup,
    loginWithGoogle,
    logout,
    fetchProfile,
    setUser,
  }
}

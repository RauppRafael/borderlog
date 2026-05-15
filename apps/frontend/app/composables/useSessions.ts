export interface Session {
  id: string
  name: string | null
  createdAt: string | null
  lastUsedAt: string | null
  expiresAt: string | null
  current: boolean
}

export function useSessions() {
  const api = useApi()
  const sessions = useState<Session[]>('account.sessions', () => [])
  const loading = ref(false)

  async function fetchSessions() {
    loading.value = true
    try {
      const result = (await api.request('account.sessions.index', {})).data
      sessions.value = result.sessions
    } finally {
      loading.value = false
    }
  }

  async function revokeSession(id: string) {
    await api.request('account.sessions.destroy', {
      params: { id },
    })
    sessions.value = sessions.value.filter(session => session.id !== id)
  }

  return { sessions, loading, fetchSessions, revokeSession }
}

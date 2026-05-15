import { createTuyau } from '@tuyau/core/client'
import { registry } from '@api-starter-kit/backend/registry'

export const AUTH_TOKEN_KEY = 'borderlog_auth_token'

export function getStoredAuthToken(): string | null {
  if (import.meta.server) return null
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

let _client: ReturnType<typeof createTuyau<typeof registry>> | null = null

export function useApi() {
  if (!_client) {
    _client = createTuyau({
      baseUrl: useRuntimeConfig().public.apiBase,
      registry,
      hooks: {
        beforeRequest: [
          (request) => {
            const token = getStoredAuthToken()
            if (token) {
              request.headers.set('Authorization', `Bearer ${token}`)
            }
          },
        ],
      },
    })
  }
  return _client
}

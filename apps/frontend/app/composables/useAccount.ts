import { getStoredAuthToken } from '~/composables/useApi'
import type { User } from '~/composables/useAuth'

/**
 * Account-management operations for the authenticated user.
 * All of these require a valid auth token (enforced by the backend
 * middleware), except the public password-reset and email-confirmation
 * endpoints which intentionally live here for proximity.
 */
export function useAccount() {
  const api = useApi()
  const auth = useAuth()

  async function updateProfile(data: { fullName: string | null }) {
    const result = (await api.request('account.update_profile.update', {
      body: { fullName: data.fullName },
    })).data
    auth.setUser(result)
    return result
  }

  async function updatePassword(data: {
    currentPassword?: string
    newPassword: string
    newPasswordConfirmation: string
  }) {
    const result = (await api.request('account.update_password.update', {
      body: {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        newPasswordConfirmation: data.newPasswordConfirmation,
      },
    })).data
    auth.setUser(result)
    return result
  }

  async function requestEmailChange(data: { email: string, currentPassword?: string }) {
    return (await api.request('account.update_email.store', {
      body: { email: data.email, currentPassword: data.currentPassword },
    })).data
  }

  async function confirmEmailChange(token: string) {
    const result = (await api.request('auth.update_email.update', {
      body: { token },
    })).data
    auth.setUser(result)
    return result
  }

  async function uploadAvatar(file: File) {
    const formData = new FormData()
    formData.append('avatar', file)

    // Tuyau's generated schema types the avatar body as an empty object,
    // so we fall back to $fetch for the multipart upload and reuse the
    // shared auth-token helper so both paths stay in sync.
    const token = getStoredAuthToken()
    const runtimeConfig = useRuntimeConfig()
    const response = await $fetch<{ data: User }>('/v1/account/avatar', {
      baseURL: runtimeConfig.public.apiBase,
      method: 'POST',
      body: formData,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })

    auth.setUser(response.data)
    return response.data
  }

  async function deleteAvatar() {
    const result = (await api.request('account.avatar.destroy', {})).data
    auth.setUser(result)
    return result
  }

  async function unlinkGoogle() {
    const result = (await api.request('account.unlink_google.destroy', {})).data
    auth.setUser(result)
    return result
  }

  async function deleteAccount(data: { currentPassword?: string }) {
    const result = (await api.request('account.delete_account.destroy', {
      body: { currentPassword: data.currentPassword },
    })).data
    auth.logout()
    return result
  }

  async function forgotPassword(email: string) {
    return (await api.request('auth.forgot_password.store', {
      body: { email },
    })).data
  }

  async function resetPassword(data: {
    token: string
    password: string
    passwordConfirmation: string
  }) {
    return (await api.request('auth.forgot_password.update', {
      body: data,
    })).data
  }

  return {
    updateProfile,
    updatePassword,
    requestEmailChange,
    confirmEmailChange,
    uploadAvatar,
    deleteAvatar,
    unlinkGoogle,
    deleteAccount,
    forgotPassword,
    resetPassword,
  }
}

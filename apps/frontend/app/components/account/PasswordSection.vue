<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const { user } = useAuth()
const { updatePassword } = useAccount()

const hasPassword = computed(() => user.value?.hasPassword ?? true)

const currentPassword = ref('')
const newPassword = ref('')
const newPasswordConfirmation = ref('')
const loading = ref(false)
const error = ref<string | null>(null)

async function handleSubmit() {
  error.value = null

  const passwordError = validatePasswordRules(newPassword.value, newPasswordConfirmation.value, t)
  if (passwordError) {
    error.value = passwordError
    return
  }

  loading.value = true
  try {
    await updatePassword({
      currentPassword: currentPassword.value || undefined,
      newPassword: newPassword.value,
      newPasswordConfirmation: newPasswordConfirmation.value,
    })
    toast.add({
      title: hasPassword.value
        ? t('settings.toasts.passwordUpdated')
        : t('settings.toasts.passwordSet'),
      icon: 'i-lucide-check',
    })
    currentPassword.value = ''
    newPassword.value = ''
    newPasswordConfirmation.value = ''
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.invalidCredentials'))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section>
    <header class="mb-4">
      <h2 class="text-lg font-semibold">
        {{ hasPassword ? $t('settings.sections.password') : $t('settings.sections.passwordSet') }}
      </h2>
      <p class="text-sm text-muted">
        {{ hasPassword ? $t('settings.sections.passwordDesc') : $t('settings.sections.passwordSetDesc') }}
      </p>
    </header>

    <form
      class="space-y-4"
      @submit.prevent="handleSubmit"
    >
      <!-- Hidden username field so password managers associate the
           credential with this specific account. -->
      <input
        type="email"
        autocomplete="username"
        :value="user?.email ?? ''"
        readonly
        tabindex="-1"
        aria-hidden="true"
        class="sr-only"
      >

      <UFormField
        v-if="hasPassword"
        :label="$t('settings.fields.currentPassword')"
        required
      >
        <UInput
          v-model="currentPassword"
          type="password"
          icon="i-lucide-lock"
          autocomplete="current-password"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('settings.fields.newPassword')"
        required
      >
        <UInput
          v-model="newPassword"
          type="password"
          icon="i-lucide-lock"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('settings.fields.newPasswordConfirm')"
        required
      >
        <UInput
          v-model="newPasswordConfirmation"
          type="password"
          icon="i-lucide-lock"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>

      <UAlert
        v-if="error"
        color="error"
        variant="soft"
        icon="i-lucide-alert-circle"
        :title="error"
        @close="error = null"
      />

      <div class="flex justify-end">
        <UButton
          type="submit"
          :loading="loading"
        >
          {{ hasPassword ? $t('settings.actions.changePassword') : $t('settings.actions.setPassword') }}
        </UButton>
      </div>
    </form>
  </section>
</template>

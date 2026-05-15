<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const { user } = useAuth()
const { requestEmailChange } = useAccount()

const newEmail = ref('')
const currentPassword = ref('')
const loading = ref(false)
const error = ref<string | null>(null)

const needsPassword = computed(() => user.value?.hasPassword ?? true)

async function handleSubmit() {
  error.value = null
  loading.value = true
  try {
    await requestEmailChange({
      email: newEmail.value,
      currentPassword: currentPassword.value || undefined,
    })
    toast.add({ title: t('settings.toasts.emailPending'), icon: 'i-lucide-mail-check' })
    newEmail.value = ''
    currentPassword.value = ''
  } catch (submitError: unknown) {
    error.value = extractErrorMessage(submitError, t('errors.updateFailed'))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section>
    <header class="mb-4">
      <h2 class="text-lg font-semibold">
        {{ $t('settings.sections.email') }}
      </h2>
      <p class="text-sm text-muted">
        {{ $t('settings.sections.emailDesc') }}
      </p>
    </header>

    <div class="mb-4 text-sm">
      <span class="text-muted">{{ $t('form.email') }}:</span>
      <span class="font-medium ml-2">{{ user?.email }}</span>
    </div>

    <form
      class="space-y-4"
      @submit.prevent="handleSubmit"
    >
      <UFormField
        :label="$t('settings.fields.newEmail')"
        required
      >
        <UInput
          v-model="newEmail"
          type="email"
          :placeholder="$t('form.emailPlaceholder')"
          icon="i-lucide-mail"
          autocomplete="email"
          class="w-full"
        />
      </UFormField>

      <UFormField
        v-if="needsPassword"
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
          {{ $t('settings.actions.changeEmail') }}
        </UButton>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const { user } = useAuth()
const { updateProfile } = useAccount()

const fullName = ref(user.value?.fullName ?? '')
const loading = ref(false)
const error = ref<string | null>(null)

watch(user, (next) => {
  if (next) fullName.value = next.fullName ?? ''
}, { immediate: true })

async function handleSubmit() {
  error.value = null
  loading.value = true
  try {
    await updateProfile({ fullName: fullName.value.trim() || null })
    toast.add({ title: t('settings.toasts.profileSaved'), icon: 'i-lucide-check' })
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
        {{ $t('settings.sections.profile') }}
      </h2>
      <p class="text-sm text-muted">
        {{ $t('settings.sections.profileDesc') }}
      </p>
    </header>

    <form
      class="space-y-4"
      @submit.prevent="handleSubmit"
    >
      <UFormField :label="$t('settings.fields.fullName')">
        <UInput
          v-model="fullName"
          :placeholder="$t('form.namePlaceholder')"
          icon="i-lucide-user"
          autocomplete="name"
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
          {{ $t('settings.actions.saveProfile') }}
        </UButton>
      </div>
    </form>
  </section>
</template>

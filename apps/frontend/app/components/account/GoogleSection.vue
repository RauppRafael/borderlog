<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const { user } = useAuth()
const { unlinkGoogle } = useAccount()

const loading = ref(false)
const error = ref<string | null>(null)

const linked = computed(() => user.value?.hasGoogle ?? false)
const canUnlink = computed(() => linked.value && (user.value?.hasPassword ?? false))

async function handleUnlink() {
  error.value = null
  loading.value = true
  try {
    await unlinkGoogle()
    toast.add({ title: t('settings.toasts.googleUnlinked'), icon: 'i-lucide-check' })
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.signupFailed'))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section>
    <header class="mb-4 flex items-center gap-2">
      <UIcon
        name="i-simple-icons-google"
        class="size-5"
      />
      <h2 class="text-lg font-semibold">
        {{ $t('settings.sections.google') }}
      </h2>
    </header>

    <p class="text-sm mb-4">
      <span
        v-if="linked"
        class="text-muted"
      >
        {{ $t('settings.sections.googleLinked', { email: user?.email }) }}
      </span>
      <span
        v-else
        class="text-muted"
      >
        {{ $t('settings.sections.googleUnlinked') }}
      </span>
    </p>

    <div
      v-if="linked"
      class="space-y-3"
    >
      <UAlert
        v-if="!canUnlink"
        color="warning"
        variant="soft"
        icon="i-lucide-info"
        :title="$t('settings.sections.passwordSetDesc')"
      />
      <div class="flex justify-end">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-unlink"
          :disabled="!canUnlink"
          :loading="loading"
          @click="handleUnlink"
        >
          {{ $t('settings.actions.unlinkGoogle') }}
        </UButton>
      </div>
    </div>

    <UAlert
      v-if="error"
      class="mt-3"
      color="error"
      variant="soft"
      icon="i-lucide-alert-circle"
      :title="error"
      @close="error = null"
    />
  </section>
</template>

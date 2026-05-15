<script setup lang="ts">
const { t } = useI18n()

definePageMeta({
  layout: false,
})

useSeoMeta({
  title: () => t('auth.forgotTitle'),
  robots: 'noindex, nofollow',
})

const { forgotPassword } = useAccount()

const email = ref('')
const loading = ref(false)
const sent = ref(false)
const error = ref<string | null>(null)

async function handleSubmit() {
  error.value = null
  loading.value = true

  try {
    await forgotPassword(email.value)
    sent.value = true
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.signupFailed'))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="relative overflow-hidden flex items-center justify-center px-4 min-h-[calc(100dvh-var(--ui-header-height)-5rem)] lg:min-h-[calc(100dvh-var(--ui-header-height))]">
    <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-[0.04] dark:opacity-[0.06]">
      <UIcon
        name="i-lucide-globe"
        class="size-[40rem] text-primary"
      />
    </div>

    <UCard class="relative w-full max-w-md shadow-xl ring-1 ring-stone-200 dark:ring-stone-800">
      <template #header>
        <div class="text-center">
          <h1 class="text-2xl font-bold">
            {{ $t('auth.forgotTitle') }}
          </h1>
          <p class="text-muted mt-1">
            {{ $t('auth.forgotSubtitle') }}
          </p>
        </div>
      </template>

      <div
        v-if="sent"
        class="space-y-4"
      >
        <UAlert
          color="success"
          variant="soft"
          icon="i-lucide-mail-check"
          :title="$t('auth.forgotSent')"
        />
        <UButton
          :to="useLocalePath()('/auth/login')"
          block
          variant="outline"
        >
          {{ $t('auth.forgotBackToLogin') }}
        </UButton>
      </div>

      <form
        v-else
        class="space-y-4"
        @submit.prevent="handleSubmit"
      >
        <UFormField
          :label="$t('form.email')"
          required
        >
          <UInput
            v-model="email"
            type="email"
            :placeholder="$t('form.emailPlaceholder')"
            icon="i-lucide-mail"
            autocomplete="email"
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

        <UButton
          type="submit"
          block
          size="lg"
          :loading="loading"
        >
          {{ $t('auth.forgotSubmit') }}
        </UButton>

        <p class="text-center text-sm">
          <NuxtLinkLocale
            to="/auth/login"
            class="text-muted hover:text-default hover:underline"
          >
            {{ $t('auth.forgotBackToLogin') }}
          </NuxtLinkLocale>
        </p>
      </form>
    </UCard>
  </div>
</template>

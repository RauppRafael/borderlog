<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()

definePageMeta({
  layout: false,
})

useSeoMeta({
  title: () => t('auth.resetTitle'),
  robots: 'noindex, nofollow',
})

const { resetPassword } = useAccount()

const token = computed(() => {
  const raw = route.query.token
  return typeof raw === 'string' ? raw : ''
})

const password = ref('')
const passwordConfirmation = ref('')
const loading = ref(false)
const done = ref(false)
const error = ref<string | null>(null)

async function handleSubmit() {
  error.value = null

  const passwordError = validatePasswordRules(password.value, passwordConfirmation.value, t)
  if (passwordError) {
    error.value = passwordError
    return
  }
  if (!token.value) {
    error.value = t('auth.resetMissingToken')
    return
  }

  loading.value = true
  try {
    await resetPassword({
      token: token.value,
      password: password.value,
      passwordConfirmation: passwordConfirmation.value,
    })
    done.value = true
  } catch (submitError: unknown) {
    error.value = extractErrorMessage(submitError, t('auth.resetInvalid'))
  } finally {
    loading.value = false
  }
}

function goToLogin() {
  router.push(localePath('/auth/login'))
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
            {{ $t('auth.resetTitle') }}
          </h1>
          <p class="text-muted mt-1">
            {{ $t('auth.resetSubtitle') }}
          </p>
        </div>
      </template>

      <template v-if="done">
        <UAlert
          color="success"
          variant="soft"
          icon="i-lucide-check-circle"
          :title="$t('auth.resetSuccess')"
        />
        <UButton
          block
          size="lg"
          class="mt-4"
          @click="goToLogin"
        >
          {{ $t('nav.signin') }}
        </UButton>
      </template>

      <form
        v-else
        class="space-y-4"
        @submit.prevent="handleSubmit"
      >
        <!-- Hidden username field: lets password managers associate the
             new password with the correct account. The user isn't signed
             in here, so we leave the value empty. -->
        <input
          type="email"
          autocomplete="username"
          tabindex="-1"
          aria-hidden="true"
          class="sr-only"
        >
        <UFormField
          :label="$t('form.password')"
          required
        >
          <UInput
            v-model="password"
            type="password"
            :placeholder="$t('form.passwordPlaceholder')"
            icon="i-lucide-lock"
            autocomplete="new-password"
            class="w-full"
          />
        </UFormField>

        <UFormField
          :label="$t('form.confirmPassword')"
          required
        >
          <UInput
            v-model="passwordConfirmation"
            type="password"
            :placeholder="$t('form.passwordPlaceholder')"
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

        <UButton
          type="submit"
          block
          size="lg"
          :loading="loading"
        >
          {{ $t('auth.resetSubmit') }}
        </UButton>
      </form>
    </UCard>
  </div>
</template>

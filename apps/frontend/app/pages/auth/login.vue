<script setup lang="ts">
const { t } = useI18n()

definePageMeta({
  layout: false,
})

useSeoMeta({
  title: () => t('seo.loginTitle'),
  description: () => t('seo.loginDescription'),
  robots: 'noindex, nofollow',
})

const { login, loginWithGoogle, isAuthenticated } = useAuth()
const { importGuestEntries } = useEntries()
const guestStorage = useGuestStorage()
const router = useRouter()
const localePath = useLocalePath()
const { isConfigured: googleEnabled } = useGoogleSignIn()

const email = ref('')
const password = ref('')
const importData = ref(true)
const loading = ref(false)
const error = ref<string | null>(null)

const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

const hasLocalEntries = computed(() => {
  if (!mounted.value) return false
  return guestStorage.hasEntries()
})

// Redirect if already authenticated
watch(isAuthenticated, (value) => {
  if (value) {
    router.push(localePath('/dashboard'))
  }
}, { immediate: true })

async function finishAuth() {
  if (importData.value && hasLocalEntries.value) {
    await importGuestEntries()
  }
  router.push(localePath('/dashboard'))
}

async function handleSubmit() {
  error.value = null
  loading.value = true

  try {
    await login(email.value, password.value)
    await finishAuth()
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.invalidCredentials'))
  } finally {
    loading.value = false
  }
}

async function handleGoogleCredential(credential: string) {
  error.value = null
  loading.value = true
  try {
    await loginWithGoogle(credential)
    await finishAuth()
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.invalidCredentials'))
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
            {{ $t('auth.welcomeBack') }}
          </h1>
          <p class="text-muted mt-1">
            {{ $t('auth.signInToAccount') }}
          </p>
        </div>
      </template>

      <div
        v-if="googleEnabled"
        class="space-y-4"
      >
        <AuthGoogleSignInButton
          @credential="handleGoogleCredential"
          @error="error = t('auth.invalidCredentials')"
        />
        <div class="relative flex items-center">
          <div class="flex-1 h-px bg-stone-200 dark:bg-stone-800" />
          <span class="px-3 text-xs uppercase tracking-wider text-muted">
            {{ $t('auth.orContinueWith') }}
          </span>
          <div class="flex-1 h-px bg-stone-200 dark:bg-stone-800" />
        </div>
      </div>

      <form
        class="space-y-4"
        :class="{ 'mt-4': googleEnabled }"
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

        <UFormField
          :label="$t('form.password')"
          required
        >
          <UInput
            v-model="password"
            type="password"
            :placeholder="$t('form.passwordPlaceholder')"
            icon="i-lucide-lock"
            autocomplete="current-password"
            class="w-full"
          />
          <template #hint>
            <NuxtLinkLocale
              to="/auth/forgot-password"
              class="text-xs text-primary hover:underline"
            >
              {{ $t('auth.forgotPasswordLink') }}
            </NuxtLinkLocale>
          </template>
        </UFormField>

        <UCheckbox
          v-if="hasLocalEntries"
          v-model="importData"
          :label="$t('auth.importLocalEntries')"
          :description="$t('auth.foundLocalDevice')"
        />

        <UAlert
          v-if="error"
          color="error"
          variant="soft"
          icon="i-lucide-alert-circle"
          :title="error"
          :close-button="{ icon: 'i-lucide-x', color: 'error', variant: 'link' }"
          @close="error = null"
        />

        <UButton
          type="submit"
          block
          size="lg"
          :loading="loading"
        >
          {{ $t('nav.signin') }}
        </UButton>

        <p class="text-center text-sm text-muted">
          {{ $t('auth.noAccount') }}
          <NuxtLinkLocale
            to="/auth/signup"
            class="text-primary font-medium hover:underline"
          >
            {{ $t('nav.signup') }}
          </NuxtLinkLocale>
        </p>
      </form>
    </UCard>
  </div>
</template>

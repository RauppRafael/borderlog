<script setup lang="ts">
const { t } = useI18n()

definePageMeta({
  layout: false,
})

useSeoMeta({
  title: () => t('seo.signupTitle'),
  description: () => t('seo.signupDescription'),
  ogTitle: () => `${t('seo.signupTitle')} | BorderLog`,
  ogDescription: () => t('seo.signupDescription'),
  robots: 'noindex, nofollow',
})

const { signup, loginWithGoogle, isAuthenticated } = useAuth()
const { importGuestEntries } = useEntries()
const guestStorage = useGuestStorage()
const router = useRouter()
const localePath = useLocalePath()
const { isConfigured: googleEnabled } = useGoogleSignIn()

const fullName = ref('')
const email = ref('')
const password = ref('')
const passwordConfirmation = ref('')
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

const localEntryCount = computed(() => {
  if (!mounted.value) return 0
  return guestStorage.getEntries().length
})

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

  const passwordError = validatePasswordRules(password.value, passwordConfirmation.value, t)
  if (passwordError) {
    error.value = passwordError
    return
  }

  loading.value = true

  try {
    await signup({
      fullName: fullName.value || null,
      email: email.value,
      password: password.value,
      passwordConfirmation: passwordConfirmation.value,
    })
    await finishAuth()
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.signupFailed'))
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
            {{ $t('auth.createAccount') }}
          </h1>
          <p class="text-muted mt-1">
            {{ $t('auth.trackTravels') }}
          </p>
        </div>
      </template>

      <div
        v-if="googleEnabled"
        class="space-y-4"
      >
        <AuthGoogleSignInButton
          @credential="handleGoogleCredential"
          @error="error = t('auth.signupFailed')"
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
        <UFormField :label="$t('form.name')">
          <UInput
            v-model="fullName"
            :placeholder="$t('form.namePlaceholder')"
            icon="i-lucide-user"
            autocomplete="name"
            class="w-full"
          />
        </UFormField>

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
          v-if="hasLocalEntries"
          color="primary"
          variant="soft"
          icon="i-lucide-cloud-upload"
        >
          <template #title>
            {{ $t('auth.foundLocalEntries', { count: localEntryCount }, localEntryCount) }}
          </template>
          <template #description>
            <UCheckbox
              v-model="importData"
              :label="$t('auth.importToNewAccount')"
              class="mt-2"
            />
          </template>
        </UAlert>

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
          {{ $t('auth.createFreeAccount') }}
        </UButton>

        <p class="text-center text-sm text-muted">
          {{ $t('auth.hasAccount') }}
          <NuxtLinkLocale
            to="/auth/login"
            class="text-primary font-medium hover:underline"
          >
            {{ $t('nav.signin') }}
          </NuxtLinkLocale>
        </p>
      </form>
    </UCard>
  </div>
</template>

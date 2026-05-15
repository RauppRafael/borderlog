<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()

definePageMeta({
  layout: false,
})

useSeoMeta({
  title: () => t('auth.confirmingEmail'),
  robots: 'noindex, nofollow',
})

const { confirmEmailChange } = useAccount()

type Status = 'pending' | 'success' | 'error'
const status = ref<Status>('pending')
const errorMessage = ref<string | null>(null)

onMounted(async () => {
  const raw = route.query.token
  const token = typeof raw === 'string' ? raw : ''
  if (!token) {
    status.value = 'error'
    errorMessage.value = t('auth.emailConfirmFailed')
    return
  }

  try {
    await confirmEmailChange(token)
    status.value = 'success'
    setTimeout(() => router.push(localePath('/account/settings')), 1600)
  } catch (e: unknown) {
    status.value = 'error'
    errorMessage.value = extractErrorMessage(e, t('auth.emailConfirmFailed'))
  }
})
</script>

<template>
  <div class="relative overflow-hidden flex items-center justify-center px-4 min-h-[calc(100dvh-var(--ui-header-height)-5rem)] lg:min-h-[calc(100dvh-var(--ui-header-height))]">
    <UCard class="relative w-full max-w-md shadow-xl ring-1 ring-stone-200 dark:ring-stone-800 text-center">
      <div class="py-6">
        <UIcon
          v-if="status === 'pending'"
          name="i-lucide-loader-2"
          class="size-8 text-primary mx-auto animate-spin"
        />
        <UIcon
          v-else-if="status === 'success'"
          name="i-lucide-check-circle-2"
          class="size-10 text-primary mx-auto"
        />
        <UIcon
          v-else
          name="i-lucide-alert-circle"
          class="size-10 text-primary mx-auto"
        />

        <p class="mt-4 text-lg font-medium">
          {{ status === 'pending'
            ? $t('auth.confirmingEmail')
            : status === 'success'
              ? $t('auth.emailConfirmed')
              : errorMessage || $t('auth.emailConfirmFailed') }}
        </p>

        <UButton
          v-if="status !== 'pending'"
          :to="localePath('/account/settings')"
          class="mt-6"
          variant="outline"
        >
          {{ $t('settings.breadcrumb') }}
        </UButton>
      </div>
    </UCard>
  </div>
</template>

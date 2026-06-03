<script setup lang="ts">
const { t } = useI18n()
const { showBanner, init, accept, reject } = useCookieConsent()

onMounted(() => {
  init()
})
</script>

<template>
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    leave-active-class="transition-all duration-200 ease-in"
    enter-from-class="opacity-0 translate-y-4"
    leave-to-class="opacity-0 translate-y-4"
  >
    <div
      v-if="showBanner"
      class="fixed z-[60] inset-x-3 bottom-3 lg:inset-x-auto lg:right-4 lg:bottom-4 lg:max-w-sm"
      role="dialog"
      aria-modal="false"
      :aria-label="t('cookieConsent.title')"
    >
      <div class="bg-(--ui-bg) border border-default rounded-xl shadow-lg p-4 lg:p-5">
        <div class="flex items-start gap-3 mb-3">
          <UIcon
            name="i-lucide-cookie"
            class="size-5 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 class="font-semibold text-sm mb-1">
              {{ t('cookieConsent.title') }}
            </h2>
            <p class="text-sm text-muted leading-relaxed">
              {{ t('cookieConsent.body') }}
            </p>
          </div>
        </div>

        <div class="flex items-center justify-between gap-2 mt-4">
          <NuxtLinkLocale
            to="/privacy"
            class="text-xs text-muted hover:text-default underline underline-offset-2"
          >
            {{ t('cookieConsent.learnMore') }}
          </NuxtLinkLocale>
          <div class="flex items-center gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              @click="reject"
            >
              {{ t('cookieConsent.reject') }}
            </UButton>
            <UButton
              size="sm"
              @click="accept"
            >
              {{ t('cookieConsent.accept') }}
            </UButton>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

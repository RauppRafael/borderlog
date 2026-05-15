<script setup lang="ts">
const { isGuest } = useAuth()
const guestStorage = useGuestStorage()
const route = useRoute()

const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

const hasLocalEntries = computed(() => {
  if (!mounted.value) return false
  return guestStorage.hasEntries()
})

const visible = computed(
  () => isGuest.value && hasLocalEntries.value && !route.path.includes('/auth/'),
)
</script>

<template>
  <div
    v-if="visible"
    class="bg-elevated border-b border-default"
  >
    <UContainer class="py-1.5 sm:py-2">
      <div class="flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-center flex-wrap">
        <UIcon
          name="i-lucide-cloud-off"
          class="size-3.5 sm:size-4 text-muted shrink-0"
        />
        <span class="text-muted">{{ $t('guest.savedLocally') }}</span>
        <NuxtLinkLocale
          to="/auth/signup"
          class="font-medium text-primary underline hover:no-underline"
        >
          {{ $t('guest.createAccount') }}
        </NuxtLinkLocale>
        <span class="text-muted">{{ $t('guest.syncDevices') }}</span>
      </div>
    </UContainer>
  </div>
</template>

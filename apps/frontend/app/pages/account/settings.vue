<script setup lang="ts">
const { t } = useI18n()
const router = useRouter()
const localePath = useLocalePath()
const { user, isAuthenticated, init } = useAuth()

useSeoMeta({
  title: () => t('settings.pageTitle'),
  robots: 'noindex, nofollow',
})

onMounted(async () => {
  await init()
  if (!isAuthenticated.value) {
    router.push(localePath('/auth/login'))
  }
})

const advancedItems = computed(() => [
  {
    label: t('settings.sections.advanced'),
    slot: 'danger' as const,
    icon: 'i-lucide-triangle-alert',
  },
])
</script>

<template>
  <div>
    <UContainer class="py-6 sm:py-10 max-w-4xl">
      <header class="mb-10">
        <h1 class="text-2xl sm:text-3xl font-bold">
          {{ $t('settings.pageTitle') }}
        </h1>
        <p class="text-muted mt-1">
          {{ $t('settings.pageDescription') }}
        </p>
      </header>

      <div
        v-if="user"
        class="space-y-10"
      >
        <!-- Identity: avatar + name + email, inline-editable -->
        <div class="pb-10 border-b border-default">
          <AccountIdentitySection />
        </div>

        <!-- Password -->
        <div class="pb-10 border-b border-default">
          <AccountPasswordSection />
        </div>

        <!-- Connected accounts + sessions -->
        <div
          class="grid grid-cols-1 gap-10 pb-10 border-b border-default"
          :class="user.hasGoogle ? 'lg:grid-cols-2' : ''"
        >
          <AccountGoogleSection v-if="user.hasGoogle" />
          <AccountSessionsSection />
        </div>

        <!-- Advanced (account deletion lives here — tucked away and
             visually de-emphasized so it doesn't draw the eye). The
             muted/opaque styling sits on the accordion item itself via
             the `ui` prop so it doesn't conflict with the content
             collapse animation. -->
        <UAccordion
          :items="advancedItems"
          :ui="{
            item: 'opacity-60 hover:opacity-100 focus-within:opacity-100 data-[state=open]:opacity-100 transition-opacity',
            trigger: 'text-muted',
          }"
        >
          <template #danger>
            <!-- Wrapper clips any visual bleed from the accordion's own
                 close animation and isolates the focus/outline chain
                 so it can't paint past the accordion's bounds. -->
            <div class="overflow-hidden rounded-lg isolate">
              <AccountDangerZone />
            </div>
          </template>
        </UAccordion>
      </div>
    </UContainer>
  </div>
</template>

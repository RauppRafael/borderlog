<script setup lang="ts">
const { t } = useI18n()
const { user, isAuthenticated } = useAuth()
const router = useRouter()
const route = useRoute()
const localePath = useLocalePath()
const { isOpen: showEntryForm } = useEntryFormPanel()
const { items: profileItems } = useProfileMenu()

const isLanding = computed(() => {
  // Match both `/` and locale-prefixed `/es`, `/fr` etc
  return route.path === '/' || /^\/[a-z]{2}(-[A-Z]{2})?\/?$/.test(route.path)
})

const isDashboard = computed(() => {
  // Match `/dashboard` and locale-prefixed `/es/dashboard`, `/pt-BR/dashboard` etc
  return /^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?dashboard\/?$/.test(route.path)
})

const isSchengen = computed(() => {
  return /^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?schengen\/?$/.test(route.path)
})

function handleEntryCreated() {
  showEntryForm.value = false
  // If we just added an entry from the landing page, take the user to the dashboard
  // so they can see the new entry instead of being stuck on the marketing page
  if (isLanding.value) {
    router.push(localePath('/dashboard'))
  }
}

// Close panel when the path changes (but not on query/hash changes,
// so the landing CTA can flip the state and then navigate without it
// being immediately undone).
watch(() => route.path, () => {
  showEntryForm.value = false
})

const moreItems = computed(() => [
  {
    label: t('nav.blog'),
    icon: 'i-lucide-book-open',
    onSelect: () => router.push(localePath('/blog')),
  },
  {
    label: t('nav.countries'),
    icon: 'i-lucide-map',
    onSelect: () => router.push(localePath('/countries')),
  },
  {
    type: 'separator' as const,
  },
  {
    label: t('nav.contact'),
    icon: 'i-lucide-mail',
    onSelect: () => window.open('mailto:hi@borderlog.com'),
  },
  {
    label: t('nav.privacy'),
    icon: 'i-lucide-shield-check',
    onSelect: () => router.push(localePath('/privacy')),
  },
  {
    label: t('nav.github'),
    icon: 'i-simple-icons-github',
    onSelect: () => window.open('https://github.com/RauppRafael/borderlog', '_blank', 'noopener'),
  },
])
</script>

<template>
  <!-- Bottom bar (mobile only) -->
  <div class="fixed bottom-0 inset-x-0 lg:hidden z-50">
    <nav class="bg-(--ui-bg) border-t border-(--ui-border) flex items-end justify-around h-16 px-6">
      <!-- Global -->
      <NuxtLinkLocale
        to="/dashboard"
        class="flex flex-col items-center gap-0.5 pb-2 min-w-12"
        @click="showEntryForm = false"
      >
        <UIcon
          name="i-lucide-earth"
          class="size-6"
          :class="isDashboard ? 'text-primary' : 'text-muted'"
        />
        <span
          class="text-[10px]"
          :class="isDashboard ? 'text-primary font-medium' : 'text-muted'"
        >
          {{ $t('nav.dashboard') }}
        </span>
      </NuxtLinkLocale>

      <!-- Schengen -->
      <NuxtLinkLocale
        to="/schengen"
        class="flex flex-col items-center gap-0.5 pb-2 min-w-12"
        @click="showEntryForm = false"
      >
        <UIcon
          name="i-lucide-shield"
          class="size-6"
          :class="isSchengen ? 'text-primary' : 'text-muted'"
        />
        <span
          class="text-[10px]"
          :class="isSchengen ? 'text-primary font-medium' : 'text-muted'"
        >
          {{ $t('nav.schengen') }}
        </span>
      </NuxtLinkLocale>

      <!-- Add Entry FAB -->
      <button
        class="flex flex-col items-center gap-0.5 pb-2 min-w-16"
        :aria-label="showEntryForm ? $t('common.close') : $t('entries.addEntry')"
        @click="showEntryForm = !showEntryForm"
      >
        <div class="size-14 rounded-full bg-primary text-inverted flex items-center justify-center shadow-lg ring-4 ring-(--ui-bg) active:scale-95 transition-transform">
          <UIcon
            :name="showEntryForm ? 'i-lucide-x' : 'i-lucide-plus'"
            class="size-7"
          />
        </div>
        <span class="text-[10px] font-medium text-primary">
          {{ showEntryForm ? $t('common.close') : $t('entries.addEntry') }}
        </span>
      </button>

      <!-- Profile (authenticated) -->
      <UDropdownMenu
        v-if="isAuthenticated && user"
        :items="profileItems"
        :content="{ align: 'end', side: 'top' }"
      >
        <button
          class="flex flex-col items-center gap-0.5 pb-2 min-w-16"
          @click="showEntryForm = false"
        >
          <UAvatar
            v-if="user.avatarUrl"
            :src="user.avatarUrl"
            :alt="user.fullName || user.email"
            size="2xs"
          />
          <div
            v-else
            class="size-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-medium"
          >
            {{ user.initials }}
          </div>
          <span class="text-[10px] text-muted">{{ $t('nav.profile') }}</span>
        </button>
      </UDropdownMenu>

      <!-- Profile (guest) -->
      <NuxtLinkLocale
        v-else
        to="/auth/login"
        class="flex flex-col items-center gap-0.5 pb-2 min-w-12"
        @click="showEntryForm = false"
      >
        <UIcon
          name="i-lucide-user"
          class="size-6 text-muted"
        />
        <span class="text-[10px] text-muted">{{ $t('nav.signin') }}</span>
      </NuxtLinkLocale>

      <!-- More menu -->
      <UDropdownMenu
        :items="moreItems"
        :content="{ align: 'end', side: 'top' }"
      >
        <button
          class="flex flex-col items-center gap-0.5 pb-2 min-w-12"
          @click="showEntryForm = false"
        >
          <UIcon
            name="i-lucide-ellipsis"
            class="size-6 text-muted"
          />
          <span class="text-[10px] text-muted">{{ $t('nav.more') }}</span>
        </button>
      </UDropdownMenu>
    </nav>
  </div>

  <!-- Mobile entry form panel (slides up between header and bottom bar) -->
  <Transition
    enter-active-class="transition-transform duration-300 ease-out"
    leave-active-class="transition-transform duration-300 ease-in"
    enter-from-class="translate-y-full"
    leave-to-class="translate-y-full"
  >
    <div
      v-if="showEntryForm"
      class="fixed inset-x-0 top-16 bottom-16 lg:hidden z-40 bg-(--ui-bg) overflow-y-auto flex items-center justify-center px-4 py-4"
    >
      <div class="w-full">
        <UButton
          icon="i-lucide-chevron-left"
          :label="$t('common.back')"
          variant="ghost"
          color="neutral"
          size="sm"
          class="mb-2 text-muted"
          @click="showEntryForm = false"
        />
        <EntriesEntryForm @created="handleEntryCreated" />
      </div>
    </div>
  </Transition>
</template>

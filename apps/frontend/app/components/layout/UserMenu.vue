<script setup lang="ts">
const { user, isAuthenticated } = useAuth()
const localePath = useLocalePath()
const { items: menuItems } = useProfileMenu()
</script>

<template>
  <UDropdownMenu
    v-if="isAuthenticated && user"
    :items="menuItems"
  >
    <UButton
      color="neutral"
      variant="ghost"
      class="gap-2"
    >
      <UAvatar
        v-if="user.avatarUrl"
        :src="user.avatarUrl"
        :alt="user.fullName || user.email"
        size="xs"
      />
      <div
        v-else
        class="size-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium"
      >
        {{ user.initials }}
      </div>
      <span class="hidden sm:inline">{{ user.fullName || user.email.split('@')[0] }}</span>
      <UIcon
        name="i-lucide-chevron-down"
        class="size-4"
      />
    </UButton>
  </UDropdownMenu>

  <div
    v-else
    class="flex items-center gap-2"
  >
    <UButton
      :to="localePath('/auth/login')"
      color="neutral"
      variant="ghost"
    >
      {{ $t('nav.login') }}
    </UButton>
    <UButton
      :to="localePath('/auth/signup')"
      color="primary"
    >
      {{ $t('nav.signup') }}
    </UButton>
  </div>
</template>

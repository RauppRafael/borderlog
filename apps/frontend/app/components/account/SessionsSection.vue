<script setup lang="ts">
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

const { t } = useI18n()
const toast = useToast()
const { sessions, loading, fetchSessions, revokeSession } = useSessions()

const revoking = ref<Record<string, boolean>>({})

onMounted(() => {
  fetchSessions()
})

function relative(date: string | null): string {
  if (!date) return t('settings.sessions.never')
  return dayjs(date).fromNow()
}

async function handleRevoke(id: string) {
  revoking.value[id] = true
  try {
    await revokeSession(id)
    toast.add({ title: t('settings.toasts.sessionRevoked'), icon: 'i-lucide-check' })
  } finally {
    revoking.value[id] = false
  }
}
</script>

<template>
  <section>
    <header class="mb-4">
      <h2 class="text-lg font-semibold">
        {{ $t('settings.sections.sessions') }}
      </h2>
      <p class="text-sm text-muted">
        {{ $t('settings.sections.sessionsDesc') }}
      </p>
    </header>

    <div
      v-if="loading && sessions.length === 0"
      class="text-sm text-muted"
    >
      {{ $t('common.loading') }}
    </div>

    <ul
      v-else
      class="divide-y divide-stone-200 dark:divide-stone-800"
    >
      <li
        v-for="session in sessions"
        :key="session.id"
        class="flex items-center justify-between py-3"
      >
        <div>
          <div class="flex items-center gap-2">
            <UIcon
              name="i-lucide-monitor"
              class="size-4"
            />
            <span class="font-medium text-sm">
              {{ session.name || 'Session' }}
            </span>
            <UBadge
              v-if="session.current"
              size="xs"
              color="primary"
              variant="subtle"
            >
              {{ $t('settings.sessions.current') }}
            </UBadge>
          </div>
          <div class="text-xs text-muted mt-1">
            {{ $t('settings.sessions.lastUsed', { relative: relative(session.lastUsedAt) }) }}
            <span class="mx-1">·</span>
            {{ $t('settings.sessions.created', { relative: relative(session.createdAt) }) }}
          </div>
        </div>

        <UButton
          v-if="!session.current"
          size="xs"
          variant="outline"
          color="neutral"
          :loading="revoking[session.id]"
          @click="handleRevoke(session.id)"
        >
          {{ $t('settings.actions.revoke') }}
        </UButton>
      </li>
    </ul>
  </section>
</template>

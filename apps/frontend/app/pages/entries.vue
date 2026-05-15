<script setup lang="ts">
const { t } = useI18n()

useSeoMeta({
  title: () => t('seo.entriesTitle'),
  description: () => t('seo.entriesDescription'),
  robots: 'noindex, nofollow',
})

const { init } = useAuth()
const { fetchEntries, entries } = useEntries()

onMounted(async () => {
  await init()
  await fetchEntries()
})
</script>

<template>
  <UContainer class="py-8">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold">
          {{ $t('entries.pageTitle') }}
        </h1>
        <p class="text-muted">
          {{ $t('entries.totalCount', { count: entries.length }, entries.length) }}
        </p>
      </div>
      <UButton
        to="/"
        variant="ghost"
        icon="i-lucide-arrow-left"
      >
        {{ $t('nav.backToDashboard') }}
      </UButton>
    </div>

    <UCard>
      <EntriesEntryList />
    </UCard>
  </UContainer>
</template>

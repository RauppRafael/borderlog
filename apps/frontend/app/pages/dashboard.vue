<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const router = useRouter()

useSeoMeta({
  title: () => t('seo.dashboardTitle'),
  description: () => t('seo.dashboardDescription'),
  ogTitle: () => `${t('seo.dashboardTitle')} | BorderLog`,
  ogDescription: () => t('seo.dashboardDescription'),
})

const { init } = useAuth()
const { fetchEntries } = useEntries()
const { open: openEntryFormPanel } = useEntryFormPanel()

onMounted(async () => {
  await init()
  await fetchEntries()

  // If we arrived from the landing CTA, auto-open the mobile slide-up panel.
  // On desktop the form sits right at the top of the page so no panel needed.
  if (route.query.addEntry && window.innerWidth < 1024) {
    openEntryFormPanel()
  }

  // Clean the query param so back-nav doesn't re-trigger this on a refresh
  if (route.query.addEntry) {
    const { addEntry: _, ...rest } = route.query
    router.replace({ query: rest })
  }
})
</script>

<template>
  <div>
    <UContainer class="py-6 sm:py-8">
      <!-- Desktop: Full-width entry form -->
      <div class="hidden lg:block mb-6">
        <EntriesEntryForm />
      </div>

      <!-- Analysis grid -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <!-- Summary table -->
        <SummaryTable />

        <!-- Recent entries -->
        <UCard>
          <template #header>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <UIcon
                  name="i-lucide-history"
                  class="size-5 text-primary"
                />
                <h2 class="font-semibold">
                  {{ $t('dashboard.recentEntries') }}
                </h2>
              </div>
            </div>
          </template>

          <EntriesEntryList
            :limit="5"
            show-view-all
          />
        </UCard>
      </div>
    </UContainer>
  </div>
</template>

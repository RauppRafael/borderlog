<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
const { entries } = useEntries()
const hasEntries = computed(() => entries.value.length > 0)

useSeoMeta({
  title: () => t('blogPage.seoTitle'),
  description: () => t('blogPage.seoDescription'),
  ogTitle: () => `${t('blogPage.seoTitle')} | BorderLog`,
  ogDescription: () => t('blogPage.seoDescription'),
})

useSchemaOrg([
  defineWebPage({
    name: () => t('blogPage.heading'),
    description: () => t('blogPage.seoDescription'),
  }),
])

const { data: posts } = await useAsyncData('blog-posts', () =>
  queryCollection('blog')
    .order('date', 'DESC')
    .all(),
)

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}
</script>

<template>
  <UContainer class="py-12 sm:py-16 lg:py-20">
    <div class="max-w-3xl mx-auto">
      <h1 class="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">
        {{ $t('blogPage.heading') }}
      </h1>
      <p class="text-lg text-muted mb-10">
        {{ $t('blogPage.subheading') }}
      </p>

      <div
        v-if="posts && posts.length"
        class="space-y-8"
      >
        <article
          v-for="post in posts"
          :key="post.path"
        >
          <NuxtLink
            :to="post.path"
            class="group block"
          >
            <h2 class="text-xl sm:text-2xl font-bold group-hover:text-primary transition-colors mb-2">
              {{ post.title }}
            </h2>
            <p class="text-muted mb-2">
              {{ post.description }}
            </p>
            <time
              v-if="post.date"
              class="text-sm text-muted"
            >
              {{ formatDate(post.date) }}
            </time>
          </NuxtLink>
        </article>
      </div>

      <div
        v-else
        class="text-muted text-center py-12"
      >
        {{ $t('blogPage.noPosts') }}
      </div>

      <!-- CTA -->
      <div class="mt-16 text-center">
        <p class="text-muted mb-4">
          {{ hasEntries ? t('landing.ctaPromptReturning') : t('landing.ctaPrompt') }}
        </p>
        <UButton
          :to="localePath('/dashboard')"
          size="xl"
          :icon="hasEntries ? 'i-lucide-layout-dashboard' : 'i-lucide-plus'"
        >
          {{ hasEntries ? t('landing.ctaButtonReturning') : t('landing.ctaButton') }}
        </UButton>
      </div>
    </div>
  </UContainer>
</template>

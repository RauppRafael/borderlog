<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { entries } = useEntries()
const hasEntries = computed(() => entries.value.length > 0)

const { data: post } = await useAsyncData(`blog-${route.path}`, () =>
  queryCollection('blog')
    .path(route.path)
    .first(),
)

if (!post.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found' })
}

useSeoMeta({
  title: computed(() => post.value?.title ?? ''),
  description: computed(() => post.value?.description ?? ''),
  ogTitle: computed(() => `${post.value?.title} | BorderLog`),
  ogDescription: computed(() => post.value?.description ?? ''),
  ogType: 'article',
})

useSchemaOrg([
  defineBreadcrumb({
    itemListElement: computed(() => [
      { name: t('blogPage.breadcrumbLabel'), item: localePath('/blog') },
      { name: post.value?.title ?? '' },
    ]),
  }),
  defineArticle({
    headline: computed(() => post.value?.title ?? ''),
    description: computed(() => post.value?.description ?? ''),
    datePublished: computed(() => post.value?.date ?? ''),
    author: {
      name: 'BorderLog',
      url: 'https://www.borderlog.com',
    },
  }),
])

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}
</script>

<template>
  <UContainer class="py-12 sm:py-16 lg:py-20">
    <article class="max-w-3xl mx-auto">
      <!-- Breadcrumb -->
      <nav class="mb-8">
        <UBreadcrumb
          :items="[
            { label: $t('blogPage.breadcrumbLabel'), to: localePath('/blog') },
            { label: post?.title ?? '' },
          ]"
        />
      </nav>

      <!-- Header -->
      <header class="mb-10">
        <h1 class="text-3xl sm:text-4xl font-bold mb-4">
          {{ post?.title }}
        </h1>
        <div class="flex items-center gap-4 text-muted">
          <time v-if="post?.date">
            {{ formatDate(post.date) }}
          </time>
          <div
            v-if="post?.tags"
            class="flex flex-wrap gap-2"
          >
            <UBadge
              v-for="tag in post.tags"
              :key="tag"
              color="neutral"
              variant="subtle"
              size="sm"
            >
              {{ tag }}
            </UBadge>
          </div>
        </div>
      </header>

      <!-- Content -->
      <div class="prose prose-lg dark:prose-invert max-w-none">
        <ContentRenderer
          v-if="post"
          :value="post"
        />
      </div>

      <!-- CTA -->
      <UCard class="mt-12">
        <div class="text-center py-4">
          <h2 class="text-xl font-bold mb-2">
            {{ hasEntries ? $t('blogPage.ctaHeadingReturning') : $t('blogPage.ctaHeading') }}
          </h2>
          <p class="text-muted mb-6">
            {{ $t('blogPage.ctaBody') }}
          </p>
          <UButton
            :to="localePath('/dashboard')"
            size="xl"
            :icon="hasEntries ? 'i-lucide-layout-dashboard' : 'i-lucide-plus'"
          >
            {{ hasEntries ? t('landing.ctaButtonReturning') : t('landing.ctaButton') }}
          </UButton>
        </div>
      </UCard>

      <!-- Back to blog -->
      <div class="mt-8">
        <UButton
          :to="localePath('/blog')"
          variant="ghost"
          color="neutral"
          icon="i-lucide-arrow-left"
        >
          {{ $t('blogPage.allPosts') }}
        </UButton>
      </div>
    </article>
  </UContainer>
</template>

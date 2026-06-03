<script setup lang="ts">
const { t, tm, rt } = useI18n()

useSeoMeta({
  title: () => t('privacyPage.seoTitle'),
  description: () => t('privacyPage.seoDescription'),
  ogTitle: () => `${t('privacyPage.seoTitle')} | BorderLog`,
  ogDescription: () => t('privacyPage.seoDescription'),
})

useSchemaOrg([
  defineWebPage({
    name: () => t('privacyPage.seoTitle'),
    description: () => t('privacyPage.seoDescription'),
  }),
])

const tldr = computed(() => tm('privacyPage.tldr') as string[])
const rights = computed(() => tm('privacyPage.rights') as string[])
const subprocessors = computed(() => tm('privacyPage.subprocessors') as string[])

const effectiveDate = '2026-05-26'
</script>

<template>
  <UContainer class="py-8 sm:py-12 lg:py-16">
    <article class="max-w-3xl mx-auto">
      <header class="mb-10">
        <h1 class="text-3xl sm:text-4xl font-bold mb-3">
          {{ t('privacyPage.heading') }}
        </h1>
        <p class="text-sm text-muted">
          {{ t('privacyPage.effective', { date: effectiveDate }) }}
        </p>
      </header>

      <p class="text-base text-default mb-10 leading-relaxed">
        {{ t('privacyPage.intro') }}
      </p>

      <section class="mb-10 p-5 rounded-lg bg-elevated border border-default">
        <h2 class="text-lg font-semibold mb-3">
          {{ t('privacyPage.tldrHeading') }}
        </h2>
        <ul class="space-y-2 text-sm leading-relaxed">
          <li
            v-for="(item, i) in tldr"
            :key="i"
            class="flex gap-2"
          >
            <UIcon
              name="i-lucide-check"
              class="size-4 text-primary shrink-0 mt-0.5"
            />
            <span>{{ rt(item) }}</span>
          </li>
        </ul>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-4">
          {{ t('privacyPage.collectHeading') }}
        </h2>
        <div class="space-y-4 text-base leading-relaxed">
          <div>
            <h3 class="font-semibold mb-1">
              {{ t('privacyPage.collectAccountTitle') }}
            </h3>
            <p>{{ t('privacyPage.collectAccountBody') }}</p>
          </div>
          <div>
            <h3 class="font-semibold mb-1">
              {{ t('privacyPage.collectEntriesTitle') }}
            </h3>
            <p>{{ t('privacyPage.collectEntriesBody') }}</p>
          </div>
          <div>
            <h3 class="font-semibold mb-1">
              {{ t('privacyPage.collectTechnicalTitle') }}
            </h3>
            <p>{{ t('privacyPage.collectTechnicalBody') }}</p>
          </div>
          <div>
            <h3 class="font-semibold mb-1">
              {{ t('privacyPage.collectAnalyticsTitle') }}
            </h3>
            <p>{{ t('privacyPage.collectAnalyticsBody') }}</p>
          </div>
        </div>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.guestHeading') }}
        </h2>
        <p class="text-base leading-relaxed">
          {{ t('privacyPage.guestBody') }}
        </p>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.storageHeading') }}
        </h2>
        <p class="text-base leading-relaxed">
          {{ t('privacyPage.storageBody') }}
        </p>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.subprocessorsHeading') }}
        </h2>
        <p class="text-base leading-relaxed mb-3">
          {{ t('privacyPage.subprocessorsBody') }}
        </p>
        <ul class="space-y-2 text-base leading-relaxed list-disc pl-5">
          <li
            v-for="(item, i) in subprocessors"
            :key="i"
          >
            {{ rt(item) }}
          </li>
        </ul>
        <p class="text-base leading-relaxed mt-3 font-medium">
          {{ t('privacyPage.subprocessorsAfter') }}
        </p>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.rightsHeading') }}
        </h2>
        <p class="text-base leading-relaxed mb-3">
          {{ t('privacyPage.rightsBody') }}
        </p>
        <ul class="space-y-2 text-base leading-relaxed list-disc pl-5">
          <li
            v-for="(item, i) in rights"
            :key="i"
          >
            {{ rt(item) }}
          </li>
        </ul>
        <p class="text-base leading-relaxed mt-3">
          {{ t('privacyPage.rightsAfter') }}
        </p>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.retentionHeading') }}
        </h2>
        <p class="text-base leading-relaxed">
          {{ t('privacyPage.retentionBody') }}
        </p>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.securityHeading') }}
        </h2>
        <p class="text-base leading-relaxed">
          {{ t('privacyPage.securityBody') }}
        </p>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.childrenHeading') }}
        </h2>
        <p class="text-base leading-relaxed">
          {{ t('privacyPage.childrenBody') }}
        </p>
      </section>

      <section class="mb-10">
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.changesHeading') }}
        </h2>
        <p class="text-base leading-relaxed">
          {{ t('privacyPage.changesBody') }}
        </p>
      </section>

      <section>
        <h2 class="text-xl font-semibold mb-3">
          {{ t('privacyPage.contactHeading') }}
        </h2>
        <p class="text-base leading-relaxed">
          {{ t('privacyPage.contactBody') }}
        </p>
      </section>
    </article>
  </UContainer>
</template>

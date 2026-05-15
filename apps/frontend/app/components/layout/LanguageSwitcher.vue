<script setup lang="ts">
const { locale, locales, setLocale } = useI18n()

// Map locale code -> circle flag icon (covers the 15 supported locales)
const localeFlags: Record<string, string> = {
  'en': 'i-circle-flags-us',
  'es': 'i-circle-flags-es',
  'pt-BR': 'i-circle-flags-br',
  'fr': 'i-circle-flags-fr',
  'de': 'i-circle-flags-de',
  'it': 'i-circle-flags-it',
  'ru': 'i-circle-flags-ru',
  'zh-CN': 'i-circle-flags-cn',
  'ja': 'i-circle-flags-jp',
  'ko': 'i-circle-flags-kr',
  'ar': 'i-circle-flags-sa',
  'hi': 'i-circle-flags-in',
  'tr': 'i-circle-flags-tr',
  'nl': 'i-circle-flags-nl',
  'pl': 'i-circle-flags-pl',
}

const items = computed(() =>
  locales.value.map(l => ({
    label: l.name ?? l.code,
    icon: localeFlags[l.code] ?? 'i-lucide-globe',
    onSelect: () => setLocale(l.code),
  })),
)

const currentFlag = computed(() => localeFlags[locale.value] ?? 'i-lucide-globe')
</script>

<template>
  <UDropdownMenu
    :items="items"
    :content="{ align: 'end' }"
  >
    <UButton
      color="neutral"
      variant="ghost"
      :icon="currentFlag"
      :aria-label="$t('language.label')"
    />
  </UDropdownMenu>
</template>

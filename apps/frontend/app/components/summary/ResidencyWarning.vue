<script setup lang="ts">
const { t } = useI18n()

const props = defineProps<{
  periodLabel?: string
}>()

const description = computed(() =>
  t('insights.noResidencyDesc', {
    period: props.periodLabel || t('insights.noResidencyDescDefault'),
  }),
)
</script>

<template>
  <UAlert
    color="primary"
    variant="soft"
    icon="i-lucide-info"
    :title="t('insights.noResidencyTitle')"
  >
    <template #description>
      {{ description }}
    </template>
  </UAlert>
</template>

import { computeInsights } from '~/utils/insights'

export function useInsights() {
  const { entries } = useEntries()

  const insights = computed(() => computeInsights(entries.value))

  const alertCount = computed(() =>
    insights.value.filter(i => !i.isResident).length,
  )

  function getInsight(countryCode: string) {
    return insights.value.find(i => i.countryCode === countryCode) ?? null
  }

  return {
    insights,
    alertCount,
    getInsight,
  }
}

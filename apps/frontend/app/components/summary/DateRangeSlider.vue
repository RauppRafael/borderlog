<script setup lang="ts">
import dayjs from 'dayjs'
import { parseDate } from '@internationalized/date'
import type { Entry } from '~/composables/useEntries'
import { isDateValue, dateValueToString } from '~/utils/date'

const { locale } = useI18n()
const { getFlagIcon } = useCountries()

const WINDOW_DAYS = 365 // window is always 365 days

const props = defineProps<{
  entries: Entry[]
  from: string
  to: string
}>()

const emit = defineEmits<{
  'update:range': [from: string, to: string]
}>()

const fromCalendarOpen = ref(false)
const toCalendarOpen = ref(false)

// Total timeline the 365-day window slides across.
// Always at least WINDOW_DAYS + padding wide so the window has somewhere to live.
const timeline = computed(() => {
  const today = dayjs()
  const padding = 14
  let start: dayjs.Dayjs
  let end: dayjs.Dayjs

  if (props.entries.length === 0) {
    start = today.subtract(WINDOW_DAYS - 1, 'day').subtract(padding, 'day')
    end = today.add(padding, 'day')
  } else {
    const sorted = [...props.entries].sort((a, b) => a.entryDate.localeCompare(b.entryDate))
    const firstEntry = sorted[0]
    const lastEntry = sorted[sorted.length - 1]
    if (!firstEntry || !lastEntry) {
      start = today.subtract(WINDOW_DAYS - 1, 'day').subtract(padding, 'day')
      end = today.add(padding, 'day')
    } else {
      start = dayjs(firstEntry.entryDate).subtract(padding, 'day')
      const latestEntry = dayjs(lastEntry.entryDate)
      end = (latestEntry.isAfter(today) ? latestEntry : today).add(padding, 'day')
    }
  }

  // Ensure timeline is at least WINDOW_DAYS + padding wide
  const minWidth = WINDOW_DAYS + padding
  if (end.diff(start, 'day') < minWidth) {
    start = end.subtract(minWidth, 'day')
  }

  return { start, end, totalDays: end.diff(start, 'day') }
})

// Window endpoint as days-from-timeline-start (the slider's "value").
// No clamping — the underlying value can be off-timeline; the visual bar is
// clipped by the track's overflow-hidden.
const windowEndDays = computed({
  get: () => dayjs(props.to).diff(timeline.value.start, 'day'),
  set: (val: number) => {
    const newTo = timeline.value.start.add(val, 'day').format('YYYY-MM-DD')
    const newFrom = timeline.value.start.add(val - (WINDOW_DAYS - 1), 'day').format('YYYY-MM-DD')
    if (newFrom !== props.from || newTo !== props.to) {
      emit('update:range', newFrom, newTo)
    }
  },
})

// True (unclamped) bar position — may be negative or > 100%. The track has
// overflow-hidden so the bar is visually clipped at the edges.
const windowStartPercent = computed(() => {
  const startDays = windowEndDays.value - (WINDOW_DAYS - 1)
  return (startDays / timeline.value.totalDays) * 100
})

const windowWidthPercent = computed(() => (WINDOW_DAYS / timeline.value.totalDays) * 100)

// Drag state
const trackEl = useTemplateRef<HTMLDivElement>('trackEl')
let dragStartX = 0
let dragStartEndDays = 0

function onWindowPointerDown(e: PointerEvent) {
  if (!trackEl.value) return
  e.preventDefault()
  dragStartX = e.clientX
  dragStartEndDays = windowEndDays.value
  const target = e.target as HTMLElement
  target.setPointerCapture(e.pointerId)

  const handleMove = (ev: PointerEvent) => {
    if (!trackEl.value) return
    const trackRect = trackEl.value.getBoundingClientRect()
    const dxPx = ev.clientX - dragStartX
    const dxDays = (dxPx / trackRect.width) * timeline.value.totalDays
    windowEndDays.value = Math.round(dragStartEndDays + dxDays)
  }

  const handleUp = (ev: PointerEvent) => {
    target.releasePointerCapture(ev.pointerId)
    target.removeEventListener('pointermove', handleMove)
    target.removeEventListener('pointerup', handleUp)
    target.removeEventListener('pointercancel', handleUp)
  }

  target.addEventListener('pointermove', handleMove)
  target.addEventListener('pointerup', handleUp)
  target.addEventListener('pointercancel', handleUp)
}

// Click on the empty track:
// - clicking to the LEFT of the bar sets the window's START at the click
// - clicking to the RIGHT of the bar sets the window's END at the click
function onTrackClick(e: MouseEvent) {
  if (!trackEl.value) return
  if (e.target !== trackEl.value) return
  const trackRect = trackEl.value.getBoundingClientRect()
  const fraction = (e.clientX - trackRect.left) / trackRect.width
  const clickDays = fraction * timeline.value.totalDays
  const currentStartDays = windowEndDays.value - (WINDOW_DAYS - 1)
  if (clickDays < currentStartDays) {
    // Click is left of the bar — set window start at click position
    windowEndDays.value = Math.round(clickDays + (WINDOW_DAYS - 1))
  } else {
    // Click is right of the bar — set window end at click position
    windowEndDays.value = Math.round(clickDays)
  }
}

const fromFormatted = computed(() => dayjs(props.from).locale(locale.value.toLowerCase()).format('MMM D, YYYY'))
const toFormatted = computed(() => dayjs(props.to).locale(locale.value.toLowerCase()).format('MMM D, YYYY'))
const fromCalendarValue = computed(() => parseDate(props.from))
const toCalendarValue = computed(() => parseDate(props.to))

function onFromCalendarChange(value: unknown) {
  if (!isDateValue(value)) return
  const newFrom = dayjs(dateValueToString(value))
  const newTo = newFrom.add(WINDOW_DAYS - 1, 'day').format('YYYY-MM-DD')
  emit('update:range', newFrom.format('YYYY-MM-DD'), newTo)
  fromCalendarOpen.value = false
}

function onToCalendarChange(value: unknown) {
  if (!isDateValue(value)) return
  const newTo = dayjs(dateValueToString(value))
  const newFrom = newTo.subtract(WINDOW_DAYS - 1, 'day').format('YYYY-MM-DD')
  emit('update:range', newFrom, newTo.format('YYYY-MM-DD'))
  toCalendarOpen.value = false
}

// Entry markers
const entryMarkers = computed(() => {
  const sorted = [...props.entries].sort((a, b) => a.entryDate.localeCompare(b.entryDate))
  const total = timeline.value.totalDays || 1
  return sorted.map(entry => ({
    position: (dayjs(entry.entryDate).diff(timeline.value.start, 'day') / total) * 100,
    icon: getFlagIcon(entry.countryCode),
  }))
})

// Timestamp labels
const timeLabels = computed(() => {
  const { start, totalDays } = timeline.value
  const count = Math.min(5, Math.max(3, Math.floor(totalDays / 60)))
  return Array.from({ length: count }, (_, i) => {
    const days = Math.round((i / (count - 1)) * totalDays)
    return { label: start.add(days, 'day').locale(locale.value.toLowerCase()).format('MMM YYYY') }
  })
})
</script>

<template>
  <div class="space-y-3">
    <!-- Date display -->
    <div class="flex items-center justify-between text-xs">
      <UPopover v-model:open="fromCalendarOpen">
        <button
          type="button"
          class="font-medium hover:text-primary cursor-pointer"
        >
          {{ fromFormatted }}
        </button>
        <template #content>
          <UCalendar
            :model-value="fromCalendarValue"
            class="p-2"
            @update:model-value="onFromCalendarChange"
          />
        </template>
      </UPopover>
      <span class="text-dimmed">{{ $t('summary.window365d') }}</span>
      <UPopover v-model:open="toCalendarOpen">
        <button
          type="button"
          class="font-medium hover:text-primary cursor-pointer"
        >
          {{ toFormatted }}
        </button>
        <template #content>
          <UCalendar
            :model-value="toCalendarValue"
            class="p-2"
            @update:model-value="onToCalendarChange"
          />
        </template>
      </UPopover>
    </div>

    <!-- Slider with markers -->
    <div class="relative pt-7 pb-8 px-2">
      <!-- Entry flag markers -->
      <div class="absolute top-0 left-2 right-2 h-6 pointer-events-none">
        <UIcon
          v-for="(marker, i) in entryMarkers"
          :key="i"
          :name="marker.icon"
          class="size-5 absolute"
          :style="{ left: `${marker.position}%`, transform: 'translate(-50%, -50%)', top: '50%' }"
        />
      </div>

      <!-- Custom track + draggable window bar -->
      <div
        ref="trackEl"
        class="relative h-2 bg-(--ui-bg-elevated) rounded-full cursor-pointer overflow-hidden"
        @click="onTrackClick"
      >
        <div
          class="absolute top-0 h-full bg-primary cursor-grab active:cursor-grabbing select-none touch-none"
          :style="{ left: `${windowStartPercent}%`, width: `${windowWidthPercent}%` }"
          @pointerdown="onWindowPointerDown"
        />
      </div>

      <!-- Timestamp labels -->
      <div class="absolute bottom-0 left-2 right-2 flex justify-between pointer-events-none">
        <span
          v-for="(tl, i) in timeLabels"
          :key="i"
          class="text-[10px] text-dimmed"
        >
          {{ tl.label }}
        </span>
      </div>
    </div>
  </div>
</template>

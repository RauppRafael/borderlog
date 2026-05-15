<script setup lang="ts">
const emit = defineEmits<{
  credential: [token: string]
  error: [error: unknown]
}>()

const { isConfigured, renderButton } = useGoogleSignIn()
const container = ref<HTMLElement | null>(null)

// Google's button is an iframe with a fixed pixel width set at render
// time. If the container resizes (rotation, responsive breakpoint) we
// need to re-render to match the new width.
let resizeObserver: ResizeObserver | null = null
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let lastWidth = 0

async function render() {
  if (!container.value) return
  const rect = container.value.getBoundingClientRect()
  if (rect.width < 1) return
  // Ignore sub-pixel jitter (pinch-zoom, iOS momentum scrolling).
  if (Math.abs(rect.width - lastWidth) < 4) return
  lastWidth = rect.width

  container.value.innerHTML = ''
  try {
    await renderButton(container.value, (credential) => {
      emit('credential', credential)
    })
  } catch (error) {
    emit('error', error)
  }
}

function scheduleRender() {
  if (resizeTimer) clearTimeout(resizeTimer)
  // Debounce so a burst of resize events (rotation, keyboard, pinch)
  // collapses into a single re-init of Google Sign-In after the layout
  // has actually settled.
  resizeTimer = setTimeout(render, 200)
}

onMounted(async () => {
  if (!isConfigured.value || !container.value) return

  await nextTick()
  await render()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleRender)
    resizeObserver.observe(container.value)
  }
})

onBeforeUnmount(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeObserver?.disconnect()
})
</script>

<template>
  <div
    v-if="isConfigured"
    class="flex justify-center"
  >
    <div
      ref="container"
      class="w-full flex justify-center min-h-[44px] overflow-hidden"
    />
  </div>
</template>

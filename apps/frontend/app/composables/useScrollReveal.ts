/**
 * Reveal a section as it scrolls into view.
 *
 * SSR-safe: the element renders fully visible on the server and during initial
 * client render. After mount, if the element is below the fold, we hide it
 * (instantly, no transition) and observe it. The first time it intersects the
 * viewport, we animate it back in.
 *
 * Above-the-fold elements are skipped entirely so the hero never flashes.
 * Honors `prefers-reduced-motion`.
 */
export function useScrollReveal() {
  const target = ref<HTMLElement | null>(null)

  onMounted(() => {
    const el = target.value
    if (!el) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    const rect = el.getBoundingClientRect()
    const isAboveFold = rect.top < window.innerHeight - 100
    if (isAboveFold) return

    // Hide instantly (no transition yet)
    el.style.opacity = '0'
    el.style.transform = 'translateY(2rem)'

    // Enable transition on the next frame so the hide above doesn't animate
    requestAnimationFrame(() => {
      el.style.transition = 'opacity 0.7s ease-out, transform 0.7s ease-out'
    })

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.style.opacity = '1'
            el.style.transform = 'translateY(0)'
            observer.disconnect()
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -50px 0px' },
    )

    observer.observe(el)

    onUnmounted(() => observer.disconnect())
  })

  return { target }
}

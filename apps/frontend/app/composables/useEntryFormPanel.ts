/**
 * Shared state for the mobile slide-up entry form panel.
 *
 * Lives as `useState` so any component can flip it. Notably, the landing CTA
 * button needs to navigate to /dashboard and then open the panel; this gives
 * it a way to do that without ref-passing or new props on BottomBar.
 *
 * On desktop the panel is hidden via `lg:hidden` regardless of state, so
 * setting `isOpen = true` from desktop is a no-op visually.
 */
export function useEntryFormPanel() {
  const isOpen = useState('entryFormPanel', () => false)

  function open() {
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  function toggle() {
    isOpen.value = !isOpen.value
  }

  return { isOpen, open, close, toggle }
}

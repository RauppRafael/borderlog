/**
 * Geo-gated analytics consent.
 *
 * EU/EEA/UK visitors must opt in before Google Analytics loads (ePrivacy /
 * GDPR consent requirement). Everyone else is auto-accepted on first visit
 * and can still opt out via the cookie banner if they re-trigger it by
 * clearing the storage key.
 *
 * The EU check uses the browser timezone (Europe/*) as a soft signal — it's
 * imprecise (Moscow, Istanbul, Kyiv all match) but the failure mode of an
 * extra banner is much cheaper than missing one.
 */

const STORAGE_KEY = 'borderlog_cookie_consent'

type Decision = 'accepted' | 'rejected' | null

function isLikelyEU(): boolean {
  if (typeof Intl === 'undefined') return true
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone.startsWith('Europe/')
  } catch {
    return true
  }
}

export function useCookieConsent() {
  const decision = useState<Decision>('cookie-consent-decision', () => null)
  const showBanner = useState<boolean>('cookie-consent-banner', () => false)

  function apply(next: Decision) {
    // GA runs in manual init mode (see nuxt.config gtag.initMode), so it only
    // loads once we call initialize(). Rejecting just never loads it. Guarded
    // so the composable still works in tests where the module isn't loaded.
    if (next !== 'accepted') return
    try {
      useGtag().initialize()
    } catch {
      // module unavailable; no-op
    }
  }

  function init() {
    if (import.meta.server) return

    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'accepted' || stored === 'rejected') {
      decision.value = stored
      showBanner.value = false
      apply(stored)
      return
    }

    if (isLikelyEU()) {
      showBanner.value = true
      return
    }

    // Non-EU: auto-accept on first visit. User can still revoke by clearing
    // borderlog_cookie_consent in their browser to bring the banner back.
    decision.value = 'accepted'
    localStorage.setItem(STORAGE_KEY, 'accepted')
    apply('accepted')
  }

  function accept() {
    decision.value = 'accepted'
    localStorage.setItem(STORAGE_KEY, 'accepted')
    showBanner.value = false
    apply('accepted')
  }

  function reject() {
    decision.value = 'rejected'
    localStorage.setItem(STORAGE_KEY, 'rejected')
    showBanner.value = false
    apply('rejected')
  }

  return { decision, showBanner, init, accept, reject }
}

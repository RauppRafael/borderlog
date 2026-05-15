interface GoogleCredentialResponse {
  credential: string
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    ux_mode?: 'popup' | 'redirect'
    auto_select?: boolean
  }) => void
  renderButton: (container: HTMLElement, options: Record<string, unknown>) => void
  prompt: () => void
  cancel: () => void
}

interface GoogleGlobal {
  accounts: { id: GoogleAccountsId }
}

declare global {
  interface Window {
    google?: GoogleGlobal
  }
}

const SCRIPT_ID = 'google-identity-services'
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

let scriptPromise: Promise<void> | null = null

function loadScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In requires a browser'))
  }
  if (window.google?.accounts?.id) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID)
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('Failed to load Google script')))
      return
    }
    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = SCRIPT_SRC
    script.async = true
    script.defer = true
    script.addEventListener('load', () => resolve())
    script.addEventListener('error', () => reject(new Error('Failed to load Google script')))
    document.head.appendChild(script)
  })

  return scriptPromise
}

export function useGoogleSignIn() {
  const runtimeConfig = useRuntimeConfig()
  const clientId = runtimeConfig.public.googleClientId

  const isConfigured = computed(() => !!clientId)

  async function renderButton(
    container: HTMLElement,
    onCredential: (credential: string) => void,
    options: Record<string, unknown> = {},
  ) {
    if (!clientId) throw new Error('Google client ID not configured')

    await loadScript()

    const gsi = window.google?.accounts.id
    if (!gsi) throw new Error('Google Sign-In script did not initialize')

    gsi.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response.credential) onCredential(response.credential)
      },
      ux_mode: 'popup',
    })

    // Google's button only accepts widths between 200 and 400 pixels.
    // Outside that range it ignores the value and picks its own size,
    // which is what causes the overflow on narrow screens.
    const rawWidth = container.getBoundingClientRect().width || 300
    const width = Math.min(400, Math.max(200, Math.floor(rawWidth)))

    gsi.renderButton(container, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      width,
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      ...options,
    })
  }

  return { isConfigured, renderButton }
}

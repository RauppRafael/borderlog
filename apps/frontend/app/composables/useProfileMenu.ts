/**
 * Profile dropdown items shared between the desktop UserMenu
 * (`LayoutUserMenu`) and the mobile BottomBar. Keeps the two menus
 * in sync — any change to sections here (settings, sign out, future
 * account links) shows up in both places.
 */
export function useProfileMenu() {
  const { t } = useI18n()
  const { user, logout } = useAuth()
  const router = useRouter()
  const localePath = useLocalePath()

  function handleLogout() {
    logout()
    router.push(localePath('/'))
  }

  const items = computed(() => [
    {
      label: user.value?.email || t('nav.profile'),
      slot: 'header' as const,
      disabled: true,
    },
    { type: 'separator' as const },
    {
      label: t('nav.settings'),
      icon: 'i-lucide-settings',
      to: localePath('/account/settings'),
    },
    {
      label: t('nav.signout'),
      icon: 'i-lucide-log-out',
      onSelect: handleLogout,
    },
  ])

  return { items, handleLogout }
}

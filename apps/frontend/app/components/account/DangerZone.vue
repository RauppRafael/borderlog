<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const router = useRouter()
const localePath = useLocalePath()
const { user } = useAuth()
const { deleteAccount } = useAccount()

const modalOpen = ref(false)
const currentPassword = ref('')
const confirmText = ref('')
const loading = ref(false)
const error = ref<string | null>(null)

const needsPassword = computed(() => user.value?.hasPassword ?? true)
const canConfirm = computed(() => confirmText.value.trim() === 'DELETE')

async function handleDelete() {
  if (!canConfirm.value) return

  error.value = null
  loading.value = true
  try {
    await deleteAccount({ currentPassword: currentPassword.value || undefined })
    toast.add({ title: t('settings.toasts.accountDeleted'), icon: 'i-lucide-check' })
    modalOpen.value = false
    router.push(localePath('/'))
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.invalidCredentials'))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="border border-red-500/30 rounded-lg p-4 bg-red-500/5">
    <header class="mb-3">
      <h2 class="text-lg font-semibold text-red-600 dark:text-red-400">
        {{ $t('settings.sections.danger') }}
      </h2>
      <p class="text-sm text-muted">
        {{ $t('settings.sections.dangerDesc') }}
      </p>
    </header>

    <div class="flex justify-end">
      <UButton
        color="error"
        variant="outline"
        icon="i-lucide-trash-2"
        @click="modalOpen = true"
      >
        {{ $t('settings.actions.delete') }}
      </UButton>
    </div>

    <UModal v-model:open="modalOpen">
      <template #content>
        <div class="p-6 space-y-4">
          <h3 class="text-lg font-semibold text-red-600 dark:text-red-400">
            {{ $t('settings.deleteConfirm.title') }}
          </h3>
          <UAlert
            color="error"
            variant="soft"
            icon="i-lucide-alert-triangle"
            :title="$t('settings.deleteConfirm.warning')"
          />

          <UFormField
            v-if="needsPassword"
            :label="$t('settings.fields.currentPassword')"
            required
          >
            <!-- Hidden username field for password managers. -->
            <input
              type="email"
              autocomplete="username"
              :value="user?.email ?? ''"
              readonly
              tabindex="-1"
              aria-hidden="true"
              class="sr-only"
            >
            <UInput
              v-model="currentPassword"
              type="password"
              icon="i-lucide-lock"
              autocomplete="current-password"
              class="w-full"
            />
          </UFormField>

          <UFormField :label="$t('settings.deleteConfirm.typeToConfirm')">
            <UInput
              v-model="confirmText"
              placeholder="DELETE"
              class="w-full"
            />
          </UFormField>

          <UAlert
            v-if="error"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="error"
            @close="error = null"
          />

          <div class="flex justify-end gap-2">
            <UButton
              variant="ghost"
              color="neutral"
              @click="modalOpen = false"
            >
              {{ $t('common.cancel') }}
            </UButton>
            <UButton
              color="error"
              :loading="loading"
              :disabled="!canConfirm"
              @click="handleDelete"
            >
              {{ $t('settings.deleteConfirm.cta') }}
            </UButton>
          </div>
        </div>
      </template>
    </UModal>
  </section>
</template>

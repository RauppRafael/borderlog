<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const { user } = useAuth()
const { uploadAvatar, deleteAvatar } = useAccount()

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const removing = ref(false)
const error = ref<string | null>(null)
const dragging = ref(false)

// Tracks nested dragenter/dragleave events so flickering children don't
// prematurely drop the active state.
let dragDepth = 0

function openFilePicker() {
  fileInput.value?.click()
}

async function uploadFile(file: File) {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    error.value = t('settings.sections.avatarInvalidType')
    return
  }

  error.value = null
  uploading.value = true
  try {
    await uploadAvatar(file)
    toast.add({ title: t('settings.toasts.avatarUploaded'), icon: 'i-lucide-check' })
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.signupFailed'))
  } finally {
    uploading.value = false
  }
}

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) await uploadFile(file)
  input.value = ''
}

function handleDragEnter(event: DragEvent) {
  if (!event.dataTransfer?.types.includes('Files')) return
  dragDepth++
  dragging.value = true
}

function handleDragLeave() {
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) dragging.value = false
}

function handleDragOver(event: DragEvent) {
  if (!event.dataTransfer?.types.includes('Files')) return
  event.dataTransfer.dropEffect = 'copy'
}

async function handleDrop(event: DragEvent) {
  dragDepth = 0
  dragging.value = false
  const file = event.dataTransfer?.files[0]
  if (file) await uploadFile(file)
}

async function handleRemove() {
  error.value = null
  removing.value = true
  try {
    await deleteAvatar()
    toast.add({ title: t('settings.toasts.avatarRemoved'), icon: 'i-lucide-check' })
  } catch (e: unknown) {
    error.value = extractErrorMessage(e, t('auth.signupFailed'))
  } finally {
    removing.value = false
  }
}
</script>

<template>
  <section>
    <header class="mb-4">
      <h2 class="text-lg font-semibold">
        {{ $t('settings.sections.avatar') }}
      </h2>
      <p class="text-sm text-muted">
        {{ $t('settings.sections.avatarDesc') }}
      </p>
    </header>

    <div
      role="button"
      tabindex="0"
      :aria-label="$t('settings.sections.avatarDropHint')"
      class="relative flex items-center gap-4 p-4 rounded-lg border-2 border-dashed transition-colors cursor-pointer"
      :class="[
        dragging
          ? 'border-primary bg-primary/5'
          : 'border-default hover:border-primary/50 hover:bg-default/50',
      ]"
      @click="openFilePicker"
      @keydown.enter.prevent="openFilePicker"
      @keydown.space.prevent="openFilePicker"
      @dragenter.prevent="handleDragEnter"
      @dragleave.prevent="handleDragLeave"
      @dragover.prevent="handleDragOver"
      @drop.prevent="handleDrop"
    >
      <UAvatar
        v-if="user?.avatarUrl"
        :src="user.avatarUrl"
        :alt="user.fullName || user.email"
        size="xl"
      />
      <div
        v-else-if="user"
        class="size-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg font-semibold shrink-0"
      >
        {{ user.initials }}
      </div>

      <div class="flex-1 min-w-0">
        <p
          class="text-sm font-medium"
          :class="dragging ? 'text-primary' : 'text-default'"
        >
          {{ dragging ? $t('settings.sections.avatarDropHere') : $t('settings.sections.avatarDropHint') }}
        </p>
        <div
          class="flex flex-wrap gap-2 mt-2"
          @click.stop
        >
          <UButton
            size="xs"
            icon="i-lucide-upload"
            :loading="uploading"
            @click="openFilePicker"
          >
            {{ $t('settings.actions.upload') }}
          </UButton>
          <UButton
            v-if="user?.avatarUrl"
            size="xs"
            icon="i-lucide-trash-2"
            variant="outline"
            color="neutral"
            :loading="removing"
            @click="handleRemove"
          >
            {{ $t('settings.actions.remove') }}
          </UButton>
        </div>
      </div>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      class="hidden"
      @change="handleFileChange"
    >

    <UAlert
      v-if="error"
      class="mt-4"
      color="error"
      variant="soft"
      icon="i-lucide-alert-circle"
      :title="error"
      @close="error = null"
    />
  </section>
</template>

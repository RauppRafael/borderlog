<script setup lang="ts">
const { t } = useI18n()
const toast = useToast()
const { user } = useAuth()
const { updateProfile, requestEmailChange, uploadAvatar, deleteAvatar } = useAccount()

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type EditTarget = 'name' | 'email' | null
const editing = ref<EditTarget>(null)

const nameInput = ref<{ inputRef: HTMLInputElement } | null>(null)
const emailInput = ref<{ inputRef: HTMLInputElement } | null>(null)

// ── Name ─────────────────────────────────────────────────────────────
const nameDraft = ref('')
const nameSaving = ref(false)
const nameError = ref<string | null>(null)

function startEditName() {
  nameDraft.value = user.value?.fullName ?? ''
  nameError.value = null
  editing.value = 'name'
  nextTick(() => nameInput.value?.inputRef?.focus())
}

function cancelEditName() {
  editing.value = null
  nameError.value = null
}

async function saveName() {
  nameSaving.value = true
  nameError.value = null
  try {
    await updateProfile({ fullName: nameDraft.value.trim() || null })
    editing.value = null
    toast.add({ title: t('settings.toasts.profileSaved'), icon: 'i-lucide-check' })
  } catch (e: unknown) {
    nameError.value = extractErrorMessage(e, t('auth.signupFailed'))
  } finally {
    nameSaving.value = false
  }
}

// ── Email ────────────────────────────────────────────────────────────
const emailDraft = ref('')
const emailCurrentPassword = ref('')
const emailSaving = ref(false)
const emailSent = ref(false)
const emailError = ref<string | null>(null)

const needsPasswordForEmail = computed(() => user.value?.hasPassword ?? true)

function startEditEmail() {
  emailDraft.value = ''
  emailCurrentPassword.value = ''
  emailError.value = null
  emailSent.value = false
  editing.value = 'email'
  nextTick(() => emailInput.value?.inputRef?.focus())
}

function cancelEditEmail() {
  editing.value = null
  emailError.value = null
  emailSent.value = false
}

async function saveEmail() {
  emailSaving.value = true
  emailError.value = null
  try {
    await requestEmailChange({
      email: emailDraft.value,
      currentPassword: emailCurrentPassword.value || undefined,
    })
    emailSent.value = true
    toast.add({ title: t('settings.toasts.emailPending'), icon: 'i-lucide-mail-check' })
  } catch (e: unknown) {
    emailError.value = extractErrorMessage(e, t('auth.signupFailed'))
  } finally {
    emailSaving.value = false
  }
}

// ── Avatar ───────────────────────────────────────────────────────────
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const removing = ref(false)
const avatarError = ref<string | null>(null)
const dragging = ref(false)
let dragDepth = 0

function openFilePicker() {
  fileInput.value?.click()
}

async function uploadFile(file: File) {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    avatarError.value = t('settings.sections.avatarInvalidType')
    return
  }
  avatarError.value = null
  uploading.value = true
  try {
    await uploadAvatar(file)
    toast.add({ title: t('settings.toasts.avatarUploaded'), icon: 'i-lucide-check' })
  } catch (e: unknown) {
    avatarError.value = extractErrorMessage(e, t('auth.signupFailed'))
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

async function handleRemoveAvatar() {
  avatarError.value = null
  removing.value = true
  try {
    await deleteAvatar()
    toast.add({ title: t('settings.toasts.avatarRemoved'), icon: 'i-lucide-check' })
  } catch (e: unknown) {
    avatarError.value = extractErrorMessage(e, t('auth.signupFailed'))
  } finally {
    removing.value = false
  }
}
</script>

<template>
  <section v-if="user">
    <div class="flex flex-col lg:flex-row items-start gap-6">
      <!-- Avatar dropzone (dashed border, drag or click to upload) -->
      <div
        role="button"
        tabindex="0"
        :aria-label="$t('settings.sections.avatarDropHint')"
        class="relative flex items-center gap-4 p-4 rounded-lg border-2 border-dashed transition-colors cursor-pointer w-full lg:w-auto shrink-0"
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
          v-if="user.avatarUrl"
          :src="user.avatarUrl"
          :alt="user.fullName || user.email"
          size="xl"
        />
        <div
          v-else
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
              v-if="user.avatarUrl"
              size="xs"
              icon="i-lucide-trash-2"
              variant="outline"
              color="neutral"
              :loading="removing"
              @click="handleRemoveAvatar"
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

      <!-- Name + Email, inline-editable -->
      <div class="flex-1 min-w-0 w-full space-y-5">
        <!-- Name row -->
        <div>
          <p class="text-xs uppercase tracking-wide text-muted mb-1">
            {{ $t('settings.fields.fullName') }}
          </p>

          <div
            v-if="editing !== 'name'"
            class="flex items-center gap-2 min-h-9"
          >
            <span
              class="text-base font-medium truncate"
              :class="user.fullName ? 'text-default' : 'text-muted italic'"
            >
              {{ user.fullName || $t('settings.sections.noName') }}
            </span>
            <UButton
              icon="i-lucide-pencil"
              size="xs"
              color="neutral"
              variant="ghost"
              :aria-label="$t('common.edit')"
              @click="startEditName"
            />
          </div>

          <div
            v-else
            class="flex flex-col sm:flex-row gap-2"
          >
            <UInput
              ref="nameInput"
              v-model="nameDraft"
              :placeholder="$t('form.namePlaceholder')"
              class="flex-1"
              @keydown.enter="saveName"
              @keydown.esc="cancelEditName"
            />
            <div class="flex gap-2">
              <UButton
                icon="i-lucide-check"
                :loading="nameSaving"
                @click="saveName"
              >
                {{ $t('common.save') }}
              </UButton>
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                @click="cancelEditName"
              />
            </div>
          </div>

          <UAlert
            v-if="nameError"
            class="mt-2"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="nameError"
            @close="nameError = null"
          />
        </div>

        <!-- Email row -->
        <div>
          <p class="text-xs uppercase tracking-wide text-muted mb-1">
            {{ $t('form.email') }}
          </p>

          <div
            v-if="editing !== 'email'"
            class="flex items-center gap-2 min-h-9"
          >
            <span class="text-base font-medium truncate">{{ user.email }}</span>
            <UButton
              icon="i-lucide-pencil"
              size="xs"
              color="neutral"
              variant="ghost"
              :aria-label="$t('common.edit')"
              @click="startEditEmail"
            />
          </div>

          <div
            v-else-if="emailSent"
            class="space-y-2"
          >
            <UAlert
              color="success"
              variant="soft"
              icon="i-lucide-mail-check"
              :title="$t('settings.sections.emailChangePending')"
            />
            <UButton
              size="xs"
              variant="ghost"
              color="neutral"
              @click="cancelEditEmail"
            >
              {{ $t('common.close') }}
            </UButton>
          </div>

          <div
            v-else
            class="space-y-2"
          >
            <!-- Hidden username field for password managers. -->
            <input
              type="email"
              autocomplete="username"
              :value="user.email"
              readonly
              tabindex="-1"
              aria-hidden="true"
              class="sr-only"
            >
            <UInput
              ref="emailInput"
              v-model="emailDraft"
              type="email"
              :placeholder="$t('form.emailPlaceholder')"
              class="w-full"
              @keydown.esc="cancelEditEmail"
            />
            <UInput
              v-if="needsPasswordForEmail"
              v-model="emailCurrentPassword"
              type="password"
              :placeholder="$t('settings.fields.currentPassword')"
              autocomplete="current-password"
              class="w-full"
              @keydown.esc="cancelEditEmail"
            />
            <div class="flex gap-2">
              <UButton
                icon="i-lucide-mail"
                :loading="emailSaving"
                @click="saveEmail"
              >
                {{ $t('settings.actions.changeEmail') }}
              </UButton>
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                @click="cancelEditEmail"
              />
            </div>
          </div>

          <UAlert
            v-if="emailError"
            class="mt-2"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="emailError"
            @close="emailError = null"
          />
        </div>
      </div>
    </div>

    <UAlert
      v-if="avatarError"
      class="mt-4"
      color="error"
      variant="soft"
      icon="i-lucide-alert-circle"
      :title="avatarError"
      @close="avatarError = null"
    />
  </section>
</template>

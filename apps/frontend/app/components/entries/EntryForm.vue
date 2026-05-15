<script setup lang="ts">
import { today, getLocalTimeZone } from '@internationalized/date'
import type { DateValue } from 'reka-ui'
import type { Country } from '~/data/countries'
import { dateValueToString } from '~/utils/date'
import type { Entry } from '~/composables/useEntries'

const emit = defineEmits<{
  created: []
}>()

const { t } = useI18n()
const toast = useToast()
const localePath = useLocalePath()
const { entries, createEntry } = useEntries()
const { isGuest } = useAuth()

const selectedCountry = ref<Country | null>(null)
const city = ref<string | null>(null)
const entryDate = shallowRef<DateValue>(today(getLocalTimeZone()))
const loading = ref(false)
const error = ref<string | null>(null)

const showGuestPrompt = ref(false)

const conflictEntry = ref<Entry | null>(null)
const showReplaceModal = ref(false)

function todayDateValue(): DateValue {
  return today(getLocalTimeZone())
}

async function handleSubmit() {
  if (!selectedCountry.value) {
    error.value = t('form.selectACountry')
    return
  }

  if (!entryDate.value) {
    error.value = t('form.selectADate')
    return
  }

  error.value = null

  // The (user, date) pair is treated as unique. If something already lives
  // on that date, ask the user whether to replace it before submitting.
  const target = dateValueToString(entryDate.value)
  const existing = entries.value.find(entry => entry.entryDate === target) ?? null
  if (existing) {
    conflictEntry.value = existing
    showReplaceModal.value = true
    return
  }

  await performSubmit()
}

async function performSubmit() {
  if (!selectedCountry.value || !entryDate.value) return

  loading.value = true
  try {
    const { replaced } = await createEntry({
      countryCode: selectedCountry.value.code,
      countryName: selectedCountry.value.name,
      city: city.value,
      entryDate: dateValueToString(entryDate.value),
    })

    if (replaced) {
      toast.add({
        title: t('entries.toasts.entryReplaced', { date: replaced.entryDate }),
        icon: 'i-lucide-history',
      })
    } else {
      toast.add({
        title: t('entries.toasts.entryAdded'),
        icon: 'i-lucide-check',
      })
    }

    // Reset form
    selectedCountry.value = null
    city.value = null
    entryDate.value = todayDateValue()

    emit('created')

    // Show prompt for guest users
    if (isGuest.value) {
      showGuestPrompt.value = true
    }
  } catch (submitError: unknown) {
    error.value = extractErrorMessage(submitError, t('errors.saveEntryFailed'))
  } finally {
    loading.value = false
  }
}

function onConfirmReplace() {
  showReplaceModal.value = false
  void performSubmit()
}

function onCancelReplace() {
  showReplaceModal.value = false
  conflictEntry.value = null
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon
          name="i-lucide-map-pin"
          class="size-5 text-primary"
        />
        <h2 class="font-semibold">
          {{ $t('entries.addLocationEntry') }}
        </h2>
      </div>
    </template>

    <form
      @submit.prevent="handleSubmit"
    >
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-3 sm:gap-4 items-end">
        <UFormField
          :label="$t('form.country')"
          required
          class="sm:col-span-2 lg:col-span-1"
        >
          <PickersCountryPicker
            v-model="selectedCountry"
            :placeholder="$t('form.whereAreYou')"
          />
        </UFormField>

        <UFormField :label="$t('form.city')">
          <PickersCityPicker
            v-model="city"
            :country-code="selectedCountry?.code"
            :placeholder="$t('form.cityOptional')"
            class="w-full"
          />
        </UFormField>

        <UFormField
          :label="$t('form.date')"
          required
        >
          <PickersDatePicker v-model="entryDate" />
        </UFormField>

        <UButton
          type="submit"
          :loading="loading"
          icon="i-lucide-plus"
        >
          {{ $t('entries.addEntry') }}
        </UButton>
      </div>

      <UAlert
        v-if="error"
        color="error"
        variant="soft"
        icon="i-lucide-alert-circle"
        :title="error"
        :close-button="{ icon: 'i-lucide-x', color: 'error', variant: 'link' }"
        class="mt-4"
        @close="error = null"
      />
    </form>

    <EntriesReplaceConfirmModal
      v-model:open="showReplaceModal"
      :existing="conflictEntry"
      @confirm="onConfirmReplace"
      @cancel="onCancelReplace"
    />

    <!-- Guest Prompt Modal -->
    <UModal v-model:open="showGuestPrompt">
      <template #content>
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-cloud-off"
                class="size-5 text-primary"
              />
              <h3 class="font-semibold">
                {{ $t('guest.saveYourData') }}
              </h3>
            </div>
          </template>

          <p class="text-muted mb-4">
            {{ $t('guest.saveDescription') }}
          </p>

          <template #footer>
            <div class="flex gap-2 justify-end">
              <UButton
                color="neutral"
                variant="ghost"
                @click="showGuestPrompt = false"
              >
                {{ $t('guest.maybeLater') }}
              </UButton>
              <UButton
                :to="localePath('/auth/signup')"
                icon="i-lucide-user-plus"
              >
                {{ $t('auth.createFreeAccount') }}
              </UButton>
            </div>
          </template>
        </UCard>
      </template>
    </UModal>
  </UCard>
</template>

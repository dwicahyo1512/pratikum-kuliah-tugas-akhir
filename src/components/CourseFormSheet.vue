<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useTugasKuStore } from '@/stores/tugasku'
import type { CourseColor } from '@/types/tugasku'
import { COURSE_COLOR_SWATCHES } from '@/utils/formatters'

const store = useTugasKuStore()

const name = ref('')
const color = ref<CourseColor>('green')
const scheduleDay = ref('Kamis')
const scheduleTime = ref('10:00 - 11:40 WIB')
const room = ref('Lab AI / R. C301')
const error = ref('')

const isEdit = computed(() => Boolean(store.editingCourse?.id))

const days = [
  { short: 'Sen', full: 'Senin' },
  { short: 'Sel', full: 'Selasa' },
  { short: 'Rab', full: 'Rabu' },
  { short: 'Kam', full: 'Kamis' },
  { short: 'Jum', full: 'Jumat' },
  { short: 'Sab', full: 'Sabtu' },
]

watch(
  () => store.courseSheetOpen,
  (open) => {
    if (!open) return
    error.value = ''
    const c = store.editingCourse
    if (c) {
      name.value = c.name
      color.value = c.color
      scheduleDay.value = c.scheduleDay
      scheduleTime.value = c.scheduleTime
      room.value = c.room
    } else {
      name.value = ''
      color.value = 'green'
      scheduleDay.value = 'Kamis'
      scheduleTime.value = '10:00 - 11:40 WIB'
      room.value = 'R. C301'
    }
  },
)

/** Validasi dan simpan data mata kuliah baru atau hasil edit ke store & API, lalu tutup sheet. */
async function submit() {
  if (name.value.trim().length < 2) {
    error.value = 'Nama mata kuliah minimal 2 karakter.'
    return
  }
  await store.saveCourse({
    id: store.editingCourse?.id,
    name: name.value.trim(),
    color: color.value,
    scheduleDay: scheduleDay.value,
    scheduleTime: scheduleTime.value.trim() || '08:00 - 09:40 WIB',
    room: room.value.trim() || 'Ruang Kuliah',
  })
  store.courseSheetOpen = false
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="store.courseSheetOpen"
        class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
        @click.self="store.courseSheetOpen = false"
      >
        <div
          role="dialog"
          aria-modal="true"
          :aria-label="isEdit ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah'"
          class="max-h-[92dvh] w-full overflow-y-auto rounded-t-[24px] border border-[var(--tk-border)] bg-[var(--tk-card)] p-5 shadow-2xl sm:max-w-md sm:rounded-[24px]"
        >
          <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--tk-border)] sm:hidden" />

          <div class="mb-4 flex items-center justify-between">
            <h2 class="font-heading text-base font-bold text-[var(--tk-text)]">
              {{ isEdit ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah' }}
            </h2>
            <button
              type="button"
              class="rounded-full bg-[var(--tk-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]"
              @click="store.courseSheetOpen = false"
            >
              Tutup
            </button>
          </div>

          <form class="space-y-4" @submit.prevent="submit">
            <!-- Name -->
            <div class="space-y-1.5">
              <label for="course-name" class="block text-xs font-semibold text-[var(--tk-text)]">
                Nama Mata Kuliah
              </label>
              <input
                id="course-name"
                v-model="name"
                type="text"
                placeholder="Contoh: Kecerdasan Buatan"
                class="tk-subtle-input w-full px-3.5 py-2.5 text-sm"
              />
              <p v-if="error" class="text-[11px] font-medium text-[var(--tk-destructive)]">
                {{ error }}
              </p>
            </div>

            <!-- Color Swatches -->
            <div class="space-y-2">
              <span class="block text-xs font-semibold text-[var(--tk-text)]">Warna Badge</span>
              <div class="flex flex-wrap items-center gap-2.5">
                <button
                  v-for="sw in COURSE_COLOR_SWATCHES"
                  :key="sw.key"
                  type="button"
                  :aria-label="sw.label"
                  class="flex size-8 items-center justify-center rounded-full transition-transform duration-150"
                  :style="{ backgroundColor: sw.hex }"
                  :class="color === sw.key ? 'ring-2 ring-[var(--tk-text)] ring-offset-2 ring-offset-[var(--tk-card)]' : ''"
                  @click="color = sw.key"
                >
                  <UIcon v-if="color === sw.key" name="i-lucide-check" class="size-4 text-white" />
                </button>
              </div>
            </div>

            <!-- Schedule Picker -->
            <div class="space-y-2">
              <span class="block text-xs font-semibold text-[var(--tk-text)]">Jadwal Kuliah</span>
              <div class="grid grid-cols-6 gap-1.5">
                <button
                  v-for="d in days"
                  :key="d.full"
                  type="button"
                  class="rounded-xl py-2 text-xs font-semibold transition-colors"
                  :class="
                    scheduleDay === d.full
                      ? 'bg-[var(--tk-primary)] text-[var(--tk-on-primary)]'
                      : 'bg-[var(--tk-subtle)] text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]'
                  "
                  @click="scheduleDay = d.full"
                >
                  {{ d.short }}
                </button>
              </div>

              <div class="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                <input
                  v-model="scheduleTime"
                  type="text"
                  placeholder="10:00 - 11:40 WIB"
                  aria-label="Jam kuliah"
                  class="tk-subtle-input min-w-0 w-full px-3 py-2 text-xs"
                />
                <input
                  v-model="room"
                  type="text"
                  placeholder="Lab AI / R. C301"
                  aria-label="Ruang kuliah"
                  class="tk-subtle-input min-w-0 w-full px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              class="h-11 w-full rounded-xl bg-[var(--tk-primary)] text-sm font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
            >
              {{ isEdit ? 'Simpan Perubahan' : 'Simpan Mata Kuliah' }}
            </button>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

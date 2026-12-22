<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useTugasKuStore } from '@/stores/tugasku'
import type { TaskStatus } from '@/types/tugasku'
import {
  formatIndonesianDate,
  toDateInputValue,
  toTimeInputValue,
} from '@/utils/formatters'

const store = useTugasKuStore()

const title = ref('')
const course = ref('')
const status = ref<TaskStatus>('todo')
const dueDateStr = ref('')
const dueTimeStr = ref('23:59')
const description = ref('')
const notifyPush = ref(true)
const syncIcs = ref(true)
const activeQuickDate = ref<'today' | 'tomorrow' | 'weekend' | 'custom'>('tomorrow')
const touched = ref(false)
const isSubmitting = ref(false)

const isEditMode = computed(() => Boolean(store.editingTask?.id))

/** Mengisi field form modal dari data tugas yang diedit atau nilai default untuk tugas baru. */
function initForm() {
  touched.value = false
  const t = store.editingTask
  if (t && t.id) {
    title.value = t.title
    course.value = t.course
    status.value = t.status
    description.value = t.description
    notifyPush.value = t.notifyPush
    syncIcs.value = t.syncIcs
    if (t.dueAt) {
      dueDateStr.value = toDateInputValue(t.dueAt)
      dueTimeStr.value = toTimeInputValue(t.dueAt)
    } else {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      dueDateStr.value = toDateInputValue(tomorrow.getTime())
      dueTimeStr.value = '23:59'
    }
    activeQuickDate.value = 'custom'
  } else {
    title.value = ''
    course.value = t?.course || store.courses[0]?.name || 'Pemrograman Web'
    status.value = 'todo'
    description.value = ''
    notifyPush.value = true
    syncIcs.value = true
    applyQuickDate('tomorrow')
  }
}

watch(
  () => store.taskModalOpen,
  (open) => {
    if (open) initForm()
  },
)

/** Menerapkan pilihan tanggal cepat (Hari Ini, Besok, atau Akhir Pekan) dengan jam default 23:59. */
function applyQuickDate(preset: 'today' | 'tomorrow' | 'weekend') {
  activeQuickDate.value = preset
  const d = new Date()
  if (preset === 'tomorrow') {
    d.setDate(d.getDate() + 1)
  } else if (preset === 'weekend') {
    const day = d.getDay()
    const daysUntilSunday = day === 0 ? 7 : 7 - day
    d.setDate(d.getDate() + daysUntilSunday)
  }
  dueDateStr.value = toDateInputValue(d.getTime())
  dueTimeStr.value = '23:59'
}

const computedDueTimestamp = computed(() => {
  if (!dueDateStr.value) return null
  const [y, m, d] = dueDateStr.value.split('-').map(Number)
  const [hh, mm] = (dueTimeStr.value || '23:59').split(':').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d, hh ?? 23, mm ?? 59, 0, 0).getTime()
})

const titleError = computed(() => {
  if (!touched.value) return ''
  if (title.value.trim().length < 3) {
    return 'Judul tugas wajib diisi (minimal 3 karakter).'
  }
  return ''
})

const deadlineError = computed(() => {
  if (!touched.value || !computedDueTimestamp.value) return ''
  if (status.value !== 'done' && computedDueTimestamp.value < Date.now() - 60_000) {
    return 'Waktu deadline sudah terlewat dari hari ini.'
  }
  return ''
})

const errorCount = computed(() => {
  let c = 0
  if (titleError.value) c += 1
  if (deadlineError.value) c += 1
  return c
})

const canSubmit = computed(() => title.value.trim().length >= 3 && Boolean(course.value))

const statusOptions: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'Todo' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
]

/** Menutup modal form tambah/edit tugas. */
function close() {
  store.taskModalOpen = false
}

/** Validasi input form lalu simpan tugas baru atau perbarui tugas yang sedang diedit melalui store. */
async function handleSubmit() {
  touched.value = true
  if (title.value.trim().length < 3 || (status.value !== 'done' && deadlineError.value)) {
    return
  }

  isSubmitting.value = true
  try {
    const payload = {
      title: title.value.trim(),
      course: course.value,
      description: description.value.trim(),
      status: status.value,
      dueAt: computedDueTimestamp.value,
      checklist: store.editingTask?.checklist ?? [],
      notifyPush: notifyPush.value,
      syncIcs: syncIcs.value,
    }

    if (isEditMode.value && store.editingTask) {
      await store.updateTask(store.editingTask.id, payload, {
        toastLabel: 'Perubahan tugas disimpan',
      })
    } else {
      await store.createTask(payload)
    }
    close()
  } finally {
    isSubmitting.value = false
  }
}

/** Menutup modal edit dan membuka dialog konfirmasi hapus untuk tugas saat ini. */
function handleDeleteFromEdit() {
  if (!store.editingTask?.id) return
  const target = store.editingTask
  close()
  store.requestDeleteTask(target)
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
        v-if="store.taskModalOpen"
        class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        @click.self="close"
      >
        <div
          role="dialog"
          aria-modal="true"
          :aria-label="isEditMode ? 'Edit Tugas' : 'Tambah Tugas Baru'"
          class="max-h-[92dvh] w-full overflow-y-auto rounded-t-[24px] border border-[var(--tk-border)] bg-[var(--tk-bg)] p-5 shadow-2xl sm:max-w-lg sm:rounded-[24px] sm:bg-[var(--tk-card)] sm:p-6"
        >
          <!-- Header -->
          <div class="mb-4 flex items-center justify-between gap-2">
            <button
              type="button"
              class="rounded-full bg-[var(--tk-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--tk-text-secondary)] transition-colors hover:text-[var(--tk-text)]"
              @click="close"
            >
              Batal
            </button>
            <h2 class="font-heading text-base font-bold text-[var(--tk-text)]">
              {{ isEditMode ? 'Edit Tugas' : 'Tambah Tugas Baru' }}
            </h2>
            <button
              type="button"
              :disabled="isSubmitting"
              class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition-opacity"
              :class="
                canSubmit
                  ? 'bg-[var(--tk-primary)] text-[var(--tk-on-primary)] hover:opacity-90'
                  : 'bg-[var(--tk-subtle)] text-[var(--tk-text-muted)]'
              "
              @click="handleSubmit"
            >
              Simpan
            </button>
          </div>

          <!-- Validation Error Summary Banner (Screen 03 / 3. Form Validasi Error) -->
          <div
            v-if="errorCount > 0"
            role="alert"
            class="mb-4 flex items-center gap-2 rounded-xl bg-[var(--tk-destructive-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--tk-destructive)]"
          >
            <UIcon name="i-lucide-alert-circle" class="size-4 shrink-0" />
            <span>Periksa {{ errorCount }} kolom yang belum valid di bawah.</span>
          </div>

          <form class="space-y-4" @submit.prevent="handleSubmit">
            <!-- Judul Tugas -->
            <div class="space-y-1.5">
              <label for="task-title" class="block text-xs font-semibold text-[var(--tk-text)]">
                Judul Tugas <span class="text-[var(--tk-destructive)]">*</span>
              </label>
              <input
                id="task-title"
                v-model="title"
                type="text"
                placeholder="Contoh: Final Project UI dan API TugasKu..."
                class="tk-input w-full px-3.5 py-2.5 text-sm"
                :class="titleError ? '!border-[var(--tk-destructive)]' : ''"
              />
              <p v-if="titleError" class="text-[11px] font-medium text-[var(--tk-destructive)]">
                {{ titleError }}
              </p>
            </div>

            <!-- Mata Kuliah Picker -->
            <div class="space-y-2">
              <span class="block text-xs font-semibold text-[var(--tk-text)]">Mata Kuliah</span>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="c in store.courses"
                  :key="c.id"
                  type="button"
                  class="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150"
                  :class="
                    course === c.name
                      ? 'border-[var(--tk-primary)] bg-[var(--tk-primary)] text-[var(--tk-on-primary)]'
                      : 'border-[var(--tk-border)] bg-[var(--tk-card)] text-[var(--tk-text-secondary)] hover:border-[var(--tk-primary)]'
                  "
                  @click="course = c.name"
                >
                  {{ c.name }}
                </button>
              </div>
            </div>

            <!-- Status Pengerjaan -->
            <div class="space-y-2">
              <span class="block text-xs font-semibold text-[var(--tk-text)]">Status Pengerjaan</span>
              <div class="grid grid-cols-3 gap-1 rounded-xl bg-[var(--tk-subtle)] p-1">
                <button
                  v-for="opt in statusOptions"
                  :key="opt.value"
                  type="button"
                  class="rounded-lg py-2 text-xs font-semibold transition-colors"
                  :class="
                    status === opt.value
                      ? 'bg-[var(--tk-card)] text-[var(--tk-text)] shadow-xs'
                      : 'text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]'
                  "
                  @click="status = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>

            <!-- Deadline Picker -->
            <div class="space-y-2">
              <span class="block text-xs font-semibold text-[var(--tk-text)]">
                Batas Waktu / Deadline
              </span>

              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  class="rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors"
                  :class="
                    activeQuickDate === 'today'
                      ? 'border-[var(--tk-tab-active-bg)] bg-[var(--tk-tab-active-bg)] text-[var(--tk-tab-active-text)]'
                      : 'border-[var(--tk-border)] bg-[var(--tk-card)] text-[var(--tk-text-secondary)]'
                  "
                  @click="applyQuickDate('today')"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  class="rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors"
                  :class="
                    activeQuickDate === 'tomorrow'
                      ? 'border-[var(--tk-tab-active-bg)] bg-[var(--tk-tab-active-bg)] text-[var(--tk-tab-active-text)]'
                      : 'border-[var(--tk-border)] bg-[var(--tk-card)] text-[var(--tk-text-secondary)]'
                  "
                  @click="applyQuickDate('tomorrow')"
                >
                  Besok
                </button>
                <button
                  type="button"
                  class="rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors"
                  :class="
                    activeQuickDate === 'weekend'
                      ? 'border-[var(--tk-tab-active-bg)] bg-[var(--tk-tab-active-bg)] text-[var(--tk-tab-active-text)]'
                      : 'border-[var(--tk-border)] bg-[var(--tk-card)] text-[var(--tk-text-secondary)]'
                  "
                  @click="applyQuickDate('weekend')"
                >
                  Akhir Pekan
                </button>
              </div>

              <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  v-model="dueDateStr"
                  type="date"
                  aria-label="Tanggal deadline"
                  class="tk-input min-w-0 w-full px-3 py-2 text-xs font-medium"
                  :class="deadlineError ? '!border-[var(--tk-destructive)]' : ''"
                  @input="activeQuickDate = 'custom'"
                />
                <input
                  v-model="dueTimeStr"
                  type="time"
                  aria-label="Jam deadline"
                  class="tk-input min-w-0 w-full px-3 py-2 text-xs font-medium"
                  :class="deadlineError ? '!border-[var(--tk-destructive)]' : ''"
                  @input="activeQuickDate = 'custom'"
                />
              </div>
              <p v-if="computedDueTimestamp && !deadlineError" class="text-[11px] font-medium text-[var(--tk-on-primary-soft)]">
                {{ formatIndonesianDate(computedDueTimestamp) }} • {{ dueTimeStr }} WIB
              </p>
              <p v-if="deadlineError" class="text-[11px] font-medium text-[var(--tk-destructive)]">
                {{ deadlineError }}
              </p>
            </div>

            <!-- Catatan Kuliah -->
            <div class="space-y-1.5">
              <label for="task-desc" class="block text-xs font-semibold text-[var(--tk-text)]">
                Catatan Kuliah
              </label>
              <textarea
                id="task-desc"
                v-model="description"
                rows="3"
                placeholder="Ketentuan dosen, link referensi, atau detail pengumpulan..."
                class="tk-input w-full resize-none px-3.5 py-2.5 text-xs leading-relaxed"
              />
            </div>

            <!-- Pengingat Otomatis Card -->
            <div class="space-y-3 rounded-2xl border border-[var(--tk-border)] bg-[var(--tk-card)] p-4 sm:bg-[var(--tk-bg)]">
              <div class="text-xs font-semibold text-[var(--tk-text)]">Pengingat Otomatis</div>

              <label class="flex items-center justify-between gap-3">
                <div>
                  <div class="text-xs font-medium text-[var(--tk-text)]">Web Push Notification</div>
                  <div class="text-[10.5px] text-[var(--tk-text-secondary)]">
                    Kirim 24 jam &amp; 3 jam sebelum deadline
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="notifyPush"
                  class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200"
                  :class="notifyPush ? 'bg-[var(--tk-primary)]' : 'bg-[var(--tk-track)]'"
                  @click="notifyPush = !notifyPush"
                >
                  <span
                    class="inline-block size-4 rounded-full bg-white transition-transform duration-200"
                    :class="notifyPush ? 'translate-x-6' : 'translate-x-1'"
                  />
                </button>
              </label>

              <label class="flex items-center justify-between gap-3">
                <div>
                  <div class="text-xs font-medium text-[var(--tk-text)]">
                    Sinkron ke Kalender (.ics)
                  </div>
                  <div class="text-[10.5px] text-[var(--tk-text-secondary)]">
                    Otomatis muncul di Google / Apple Calendar
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="syncIcs"
                  class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200"
                  :class="syncIcs ? 'bg-[var(--tk-primary)]' : 'bg-[var(--tk-track)]'"
                  @click="syncIcs = !syncIcs"
                >
                  <span
                    class="inline-block size-4 rounded-full bg-white transition-transform duration-200"
                    :class="syncIcs ? 'translate-x-6' : 'translate-x-1'"
                  />
                </button>
              </label>
            </div>

            <!-- Footer CTA -->
            <div class="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                v-if="isEditMode"
                type="button"
                class="h-11 shrink-0 whitespace-nowrap rounded-xl bg-[var(--tk-destructive-soft)] px-4 text-xs font-semibold text-[var(--tk-destructive)] transition-opacity hover:opacity-90"
                @click="handleDeleteFromEdit"
              >
                Hapus Tugas
              </button>
              <button
                type="submit"
                :disabled="isSubmitting"
                class="h-11 min-w-[140px] flex-1 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-opacity"
                :class="
                  canSubmit
                    ? 'bg-[var(--tk-primary)] text-[var(--tk-on-primary)] hover:opacity-90'
                    : 'bg-[var(--tk-subtle)] text-[var(--tk-text-muted)]'
                "
              >
                {{ isEditMode ? 'Simpan Perubahan' : 'Simpan Tugas' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

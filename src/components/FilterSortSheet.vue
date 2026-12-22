<script setup lang="ts">
import { ref, watch } from 'vue'
import { useTugasKuStore } from '@/stores/tugasku'
import type { TaskSortBy, TaskTimeRange } from '@/types/tugasku'
import { getCourseColorClass } from '@/utils/formatters'

const store = useTugasKuStore()

const localSort = ref<TaskSortBy>('deadline')
const localRange = ref<TaskTimeRange>('all')
const localCourses = ref<string[]>([])

watch(
  () => store.filterSheetOpen,
  (open) => {
    if (open) {
      localSort.value = store.sortBy
      localRange.value = store.timeRange
      localCourses.value = [...store.selectedCourses]
    }
  },
)

const sortOptions: { value: TaskSortBy; label: string }[] = [
  { value: 'deadline', label: 'Deadline Terdekat' },
  { value: 'newest', label: 'Terbaru' },
  { value: 'status', label: 'Status' },
]

const rangeOptions: { value: TaskTimeRange; label: string }[] = [
  { value: 'week', label: 'Minggu Ini' },
  { value: 'soon', label: 'Hari Ini & Besok' },
  { value: 'all', label: 'Semua' },
]

/** Menambah atau menghapus mata kuliah dalam daftar filter lokal (multi-select). */
function toggleCourse(name: string) {
  if (localCourses.value.includes(name)) {
    localCourses.value = localCourses.value.filter((c) => c !== name)
  } else {
    localCourses.value = [...localCourses.value, name]
  }
}

/** Mengembalikan pilihan filter sementara di sheet ke pengaturan awal. */
function resetLocal() {
  localSort.value = 'deadline'
  localRange.value = 'all'
  localCourses.value = []
}

/** Menerapkan pilihan filter & urutan lokal ke store global lalu menutup sheet. */
function apply() {
  store.sortBy = localSort.value
  store.timeRange = localRange.value
  store.selectedCourses = [...localCourses.value]
  store.filterSheetOpen = false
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
        v-if="store.filterSheetOpen"
        class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
        @click.self="store.filterSheetOpen = false"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter dan Urutkan Tugas"
          class="max-h-[92dvh] w-full overflow-y-auto rounded-t-[24px] border border-[var(--tk-border)] bg-[var(--tk-card)] p-5 shadow-2xl sm:max-w-md sm:rounded-[24px]"
        >
          <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--tk-border)] sm:hidden" />

          <div class="mb-5 flex items-center justify-between">
            <h2 class="font-heading text-base font-bold text-[var(--tk-text)]">
              Filter &amp; Urutkan
            </h2>
            <button
              type="button"
              class="rounded-full bg-[var(--tk-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]"
              @click="resetLocal"
            >
              Reset
            </button>
          </div>

          <div class="space-y-5">
            <!-- Sort -->
            <div class="space-y-2">
              <div class="text-xs font-semibold text-[var(--tk-text)]">Urutkan Berdasarkan</div>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="opt in sortOptions"
                  :key="opt.value"
                  type="button"
                  class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
                  :class="
                    localSort === opt.value
                      ? 'bg-[var(--tk-primary)] text-[var(--tk-on-primary)]'
                      : 'bg-[var(--tk-subtle)] text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]'
                  "
                  @click="localSort = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>

            <!-- Time Range -->
            <div class="space-y-2">
              <div class="text-xs font-semibold text-[var(--tk-text)]">Rentang Waktu</div>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="opt in rangeOptions"
                  :key="opt.value"
                  type="button"
                  class="rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
                  :class="
                    localRange === opt.value
                      ? 'bg-[var(--tk-tab-active-bg)] text-[var(--tk-tab-active-text)]'
                      : 'bg-[var(--tk-subtle)] text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]'
                  "
                  @click="localRange = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>

            <!-- Multi-select Mata Kuliah -->
            <div class="space-y-2">
              <div class="text-xs font-semibold text-[var(--tk-text)]">
                Pilih Mata Kuliah (Multi-pilih)
              </div>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="c in store.courses"
                  :key="c.id"
                  type="button"
                  :class="getCourseColorClass(c.name, store.courses)"
                  class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
                  :style="
                    localCourses.includes(c.name)
                      ? 'background-color: var(--subj-bg); color: var(--subj-text)'
                      : 'background-color: var(--tk-subtle); color: var(--tk-text-secondary)'
                  "
                  @click="toggleCourse(c.name)"
                >
                  <span>{{ c.name }}</span>
                  <UIcon v-if="localCourses.includes(c.name)" name="i-lucide-check" class="size-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              class="h-11 w-full rounded-xl bg-[var(--tk-primary)] text-sm font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
              @click="apply"
            >
              Terapkan Filter{{
                localCourses.length > 0 ? ` (${localCourses.length} Matkul)` : ''
              }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

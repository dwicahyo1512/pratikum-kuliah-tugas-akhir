<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BentoSummary from '@/components/BentoSummary.vue'
import TaskDetailPanel from '@/components/TaskDetailPanel.vue'
import TaskRow from '@/components/TaskRow.vue'
import { useTugasKuStore } from '@/stores/tugasku'
import type { TaskItem, TaskStatus } from '@/types/tugasku'
import { getCourseColorClass } from '@/utils/formatters'

const route = useRoute()
const router = useRouter()
const store = useTugasKuStore()

const statusTabs: { value: 'all' | TaskStatus; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'todo', label: 'Todo' },
  { value: 'in_progress', label: 'Progress' },
  { value: 'done', label: 'Selesai' },
]

// Handle PWA App Shortcut queries like /?due=soon or /tasks/new
/** Menangani shortcut PWA dari URL query (misalnya /?due=soon) atau rute /tasks/new. */
function handleRouteShortcuts() {
  if (route.query.due === 'soon') {
    store.timeRange = 'soon'
  }
  if (route.path === '/tasks/new') {
    store.openCreateTaskModal()
    void router.replace('/')
  }
}

onMounted(handleRouteShortcuts)
watch(() => route.fullPath, handleRouteShortcuts)

const activeFiltered = computed(() => store.filteredTasks.filter((t) => t.status !== 'done'))
const doneFiltered = computed(() => store.filteredTasks.filter((t) => t.status === 'done'))

/** Memilih tugas yang diklik: pada layar mobile langsung buka halaman detail, pada desktop tampilkan di panel kanan. */
function handleSelectTask(task: TaskItem) {
  store.selectedTaskId = task.id
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    void router.push(`/tasks/${task.id}`)
  }
}
</script>

<template>
  <div class="space-y-4 md:space-y-5">
    <!-- Asymmetric Desktop Split / Mobile Stack -->
    <div class="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] md:items-start">
      <!-- LEFT COLUMN: Summary + Search + Filters + Task List -->
      <div class="space-y-3.5">
        <!-- Bento Summary -->
        <BentoSummary />

        <!-- Search + Filter Sheet Trigger -->
        <div class="flex items-center gap-2">
          <div class="relative min-w-0 flex-1">
            <UIcon
              name="i-lucide-search"
              class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--tk-text-muted)]"
            />
            <input
              v-model="store.searchQuery"
              type="search"
              placeholder="Cari judul tugas atau catatan kuliah..."
              aria-label="Cari tugas"
              class="tk-input h-10 w-full pr-3.5 pl-10 text-xs"
            />
          </div>

          <button
            type="button"
            aria-label="Buka filter dan urutkan"
            class="relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--tk-border)] bg-[var(--tk-card)] px-3 text-xs font-semibold text-[var(--tk-text-secondary)] transition-colors hover:border-[var(--tk-primary)] hover:text-[var(--tk-text)]"
            @click="store.filterSheetOpen = true"
          >
            <UIcon name="i-lucide-sliders-horizontal" class="size-3.5" />
            <span class="hidden sm:inline">Filter</span>
            <span
              v-if="store.activeFilterCount > 0"
              class="flex size-4 items-center justify-center rounded-full bg-[var(--tk-primary)] text-[10px] font-bold text-[var(--tk-on-primary)]"
            >
              {{ store.activeFilterCount }}
            </span>
          </button>
        </div>

        <!-- Status Tabs + Subject Filter Chips -->
        <div class="space-y-2">
          <div class="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              v-for="tab in statusTabs"
              :key="tab.value"
              type="button"
              class="shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition-colors duration-200"
              :class="
                store.statusFilter === tab.value
                  ? 'border-[var(--tk-tab-active-bg)] bg-[var(--tk-tab-active-bg)] text-[var(--tk-tab-active-text)]'
                  : 'border-[var(--tk-border)] bg-[var(--tk-tab-idle-bg)] text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]'
              "
              @click="store.statusFilter = tab.value"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              class="shrink-0 rounded-full px-3 py-1 text-[10.5px] font-semibold transition-colors"
              :class="
                store.selectedCourses.length === 0
                  ? 'bg-[var(--tk-subtle)] text-[var(--tk-text)] ring-1 ring-[var(--tk-border)]'
                  : 'bg-[var(--tk-card)] text-[var(--tk-text-secondary)] hover:bg-[var(--tk-subtle)]'
              "
              @click="store.toggleSingleCourseFilter(null)"
            >
              Semua Matkul
            </button>

            <button
              v-for="course in store.courses"
              :key="course.id"
              type="button"
              :class="getCourseColorClass(course.name, store.courses)"
              class="shrink-0 rounded-full px-3 py-1 text-[10.5px] font-semibold transition-opacity"
              :style="
                store.selectedCourses.includes(course.name)
                  ? 'background-color: var(--subj-bar); color: #FFFFFF'
                  : 'background-color: var(--subj-bg); color: var(--subj-text)'
              "
              @click="store.toggleSingleCourseFilter(course.name)"
            >
              {{ course.shortName }}
            </button>
          </div>
        </div>

        <!-- Loading Skeleton (Screen 04 / 3. Offline & Loading Skeleton) -->
        <div v-if="store.isLoading" class="space-y-3">
          <p class="text-[11px] font-medium text-[var(--tk-text-muted)]">
            Memuat tugas dari Cloudflare D1...
          </p>
          <div
            v-for="n in 3"
            :key="n"
            class="tk-card flex items-center justify-between gap-3 p-4"
          >
            <div class="flex-1 space-y-2">
              <div class="h-3 w-24 animate-pulse rounded-full bg-[var(--tk-subtle)]" />
              <div class="h-4 w-3/4 animate-pulse rounded-full bg-[var(--tk-track)]" />
              <div class="h-3 w-1/3 animate-pulse rounded-full bg-[var(--tk-subtle)]" />
            </div>
            <div class="size-8 animate-pulse rounded-full bg-[var(--tk-subtle)]" />
          </div>
        </div>

        <!-- Empty & Filter Kosong State (Screen 04 / 1. Empty & Filter Kosong) -->
        <div
          v-else-if="store.filteredTasks.length === 0"
          class="tk-card flex flex-col items-center px-6 py-10 text-center"
        >
          <div
            class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[var(--tk-primary-soft)] text-[var(--tk-on-primary-soft)]"
          >
            <UIcon name="i-lucide-clipboard-list" class="size-7" />
          </div>
          <h3 class="font-heading text-base font-bold text-[var(--tk-text)]">
            Tidak ada tugas yang cocok
          </h3>
          <p class="mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--tk-text-secondary)]">
            <template v-if="store.searchQuery">
              Belum ada tugas dengan kata kunci "{{ store.searchQuery }}". Coba reset filter atau
              buat tugas baru.
            </template>
            <template v-else>
              Daftar tugas untuk filter ini masih kosong. Coba ubah filter atau catat tugas baru.
            </template>
          </p>
          <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              class="rounded-full bg-[var(--tk-subtle)] px-4 py-2 text-xs font-semibold text-[var(--tk-text)] transition-colors hover:bg-[var(--tk-border)]"
              @click="store.resetFilters"
            >
              Reset Filter
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full bg-[var(--tk-primary)] px-4 py-2 text-xs font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
              @click="store.openCreateTaskModal()"
            >
              <UIcon name="i-lucide-plus" class="size-3.5" />
              <span>Tambah Tugas</span>
            </button>
          </div>
        </div>

        <!-- Grouped Task List (Screen 00 & Screen 02) -->
        <div v-else class="space-y-3">
          <!-- Active Tasks Card -->
          <div v-if="activeFiltered.length > 0" class="space-y-1.5">
            <div class="flex items-center justify-between px-1">
              <span class="text-[11px] font-semibold text-[var(--tk-text-secondary)]">
                Prioritas &amp; Tugas Aktif ({{ activeFiltered.length }})
              </span>
              <span
                v-if="store.timeRange !== 'all'"
                class="text-[10px] font-semibold text-[var(--tk-primary)]"
              >
                {{ store.timeRange === 'soon' ? 'Hari Ini & Besok' : 'Minggu Ini' }}
              </span>
            </div>

            <div class="tk-card overflow-hidden divide-y divide-[var(--tk-divider)]">
              <TaskRow
                v-for="task in activeFiltered"
                :key="task.id"
                :task="task"
                :selected="store.selectedTask?.id === task.id"
                show-description
                @select="handleSelectTask"
              />
            </div>
          </div>

          <!-- Completed Tasks Card -->
          <div v-if="doneFiltered.length > 0" class="space-y-1.5">
            <div class="px-1 text-[11px] font-semibold text-[var(--tk-text-muted)]">
              Selesai ({{ doneFiltered.length }})
            </div>
            <div class="tk-card overflow-hidden divide-y divide-[var(--tk-divider)]">
              <TaskRow
                v-for="task in doneFiltered"
                :key="task.id"
                :task="task"
                :selected="store.selectedTask?.id === task.id"
                @select="handleSelectTask"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT COLUMN (Desktop Only): Detail Tugas Panel + Course Quick Panel -->
      <aside class="hidden space-y-4 md:sticky md:top-20 md:block">
        <TaskDetailPanel v-if="store.selectedTask" :task="store.selectedTask" compact />

        <div v-else class="tk-card flex flex-col items-center px-6 py-10 text-center">
          <UIcon name="i-lucide-sparkles" class="mb-2 size-6 text-[var(--tk-primary)]" />
          <p class="text-xs font-semibold text-[var(--tk-text)]">Pilih tugas untuk melihat detail</p>
          <p class="mt-1 text-[11px] text-[var(--tk-text-secondary)]">
            Catatan kuliah dan checklist langkah pengerjaan tampil di sini.
          </p>
        </div>

        <!-- Quick Course Filter Overview (Matching Desktop Overview Frame 4/5) -->
        <div class="tk-card space-y-2.5 p-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-[var(--tk-text-secondary)]">
              Ringkasan Mata Kuliah
            </span>
            <RouterLink
              to="/courses"
              class="text-[11px] font-semibold text-[var(--tk-on-primary-soft)] hover:underline"
            >
              Lihat Semua
            </RouterLink>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <RouterLink
              v-for="c in store.courses"
              :key="c.id"
              :to="`/courses/${c.id}`"
              :class="getCourseColorClass(c.name, store.courses)"
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-opacity hover:opacity-85"
              style="background-color: var(--subj-bg); color: var(--subj-text)"
            >
              <span>{{ c.name }}</span>
            </RouterLink>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TaskRow from '@/components/TaskRow.vue'
import { useTugasKuStore } from '@/stores/tugasku'
import type { TaskItem } from '@/types/tugasku'

const route = useRoute()
const router = useRouter()
const store = useTugasKuStore()

const activeTab = ref<'tasks' | 'notes'>('tasks')
const newNoteTitle = ref('')
const newNoteContent = ref('')

const course = computed(() =>
  store.courses.find((c) => c.id === String(route.params.id)) ?? null,
)

const courseTasks = computed(() => {
  if (!course.value) return []
  return store.tasks.filter((t) => t.course === course.value?.name)
})

const courseNotes = computed(() => {
  if (!course.value) return []
  return store.notes.filter((n) => n.course === course.value?.name)
})

const doneCount = computed(() => courseTasks.value.filter((t) => t.status === 'done').length)
const activeCount = computed(() => courseTasks.value.length - doneCount.value)
const progressPct = computed(() =>
  courseTasks.value.length > 0 ? Math.round((doneCount.value / courseTasks.value.length) * 100) : 0,
)

/** Memilih tugas untuk ditampilkan pada halaman detail tugas (/tasks/:id). */
function openTask(task: TaskItem) {
  store.selectedTaskId = task.id
  void router.push(`/tasks/${task.id}`)
}

/** Validasi dan simpan catatan kuliah baru yang terikat dengan mata kuliah yang sedang dibuka. */
async function addNote() {
  if (!course.value || newNoteTitle.value.trim().length < 2 || !newNoteContent.value.trim()) return
  await store.createNote({
    course: course.value.name,
    title: newNoteTitle.value.trim(),
    content: newNoteContent.value.trim(),
  })
  newNoteTitle.value = ''
  newNoteContent.value = ''
}
</script>

<template>
  <div class="mx-auto w-full min-w-0 max-w-2xl space-y-4">
    <!-- Top Nav matching Screen 03 / 1. Detail 1 Mata Kuliah -->
    <div class="flex items-center justify-between gap-2">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full border border-[var(--tk-border)] bg-[var(--tk-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]"
        @click="router.push('/courses')"
      >
        <UIcon name="i-lucide-arrow-left" class="size-3.5" />
        <span>Kembali</span>
      </button>

      <h1 class="font-heading text-sm font-bold text-[var(--tk-text)]">Detail Matkul</h1>

      <button
        v-if="course"
        type="button"
        class="rounded-full bg-[var(--tk-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-on-primary-soft)] hover:opacity-85"
        @click="store.openCreateCourseSheet(course)"
      >
        Edit
      </button>
      <span v-else class="w-12" />
    </div>

    <template v-if="course">
      <!-- Course Banner -->
      <section :class="`subj-${course.color}`" class="tk-card space-y-3 p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span
            class="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style="background-color: var(--subj-bg); color: var(--subj-text)"
          >
            {{ course.shortName }}
          </span>
          <span class="text-[11px] font-medium text-[var(--tk-text-secondary)]">
            {{ course.scheduleDay }}, {{ course.scheduleTime }} • {{ course.room }}
          </span>
        </div>

        <h2 class="font-heading text-xl font-bold text-[var(--tk-text)]">{{ course.name }}</h2>

        <div class="h-2 w-full overflow-hidden rounded-full bg-[var(--tk-track)]">
          <div
            class="h-full rounded-full transition-all duration-300"
            :style="{ width: `${progressPct}%`, backgroundColor: 'var(--subj-bar)' }"
          />
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-[11px] font-medium text-[var(--tk-text-secondary)]">
            {{ activeCount }} tugas aktif, {{ doneCount }} selesai ({{ progressPct }}%)
          </p>
          <button
            type="button"
            class="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--tk-primary)] px-3 py-1 text-[11px] font-semibold text-[var(--tk-on-primary)] hover:opacity-90"
            @click="store.openCreateTaskModal(course.name)"
          >
            <UIcon name="i-lucide-plus" class="size-3" />
            <span>Tugas Baru</span>
          </button>
        </div>
      </section>

      <!-- Mini Tabs -->
      <div class="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--tk-subtle)] p-1">
        <button
          type="button"
          class="rounded-xl py-2 text-xs font-semibold transition-colors"
          :class="
            activeTab === 'tasks'
              ? 'bg-[var(--tk-card)] text-[var(--tk-text)] shadow-xs'
              : 'text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]'
          "
          @click="activeTab = 'tasks'"
        >
          Tugas ({{ courseTasks.length }})
        </button>
        <button
          type="button"
          class="rounded-xl py-2 text-xs font-semibold transition-colors"
          :class="
            activeTab === 'notes'
              ? 'bg-[var(--tk-card)] text-[var(--tk-text)] shadow-xs'
              : 'text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]'
          "
          @click="activeTab = 'notes'"
        >
          Catatan Kuliah ({{ courseNotes.length }})
        </button>
      </div>

      <!-- Tasks Tab -->
      <div v-if="activeTab === 'tasks'">
        <div
          v-if="courseTasks.length > 0"
          class="tk-card overflow-hidden divide-y divide-[var(--tk-divider)]"
        >
          <TaskRow
            v-for="t in courseTasks"
            :key="t.id"
            :task="t"
            show-description
            @select="openTask"
          />
        </div>
        <div v-else class="tk-card p-8 text-center">
          <p class="text-xs font-semibold text-[var(--tk-text)]">Belum ada tugas untuk mata kuliah ini</p>
          <button
            type="button"
            class="mt-3 rounded-full bg-[var(--tk-primary)] px-4 py-2 text-xs font-semibold text-[var(--tk-on-primary)]"
            @click="store.openCreateTaskModal(course.name)"
          >
            + Tambah Tugas
          </button>
        </div>
      </div>

      <!-- Notes Tab -->
      <div v-else class="space-y-3">
        <form class="tk-card space-y-2.5 p-4" @submit.prevent="addNote">
          <div class="text-xs font-semibold text-[var(--tk-text)]">Tambah Catatan Baru</div>
          <input
            v-model="newNoteTitle"
            type="text"
            placeholder="Contoh: Pertemuan 13: Optimasi Query"
            class="tk-subtle-input w-full px-3 py-2 text-xs"
          />
          <textarea
            v-model="newNoteContent"
            rows="2"
            placeholder="Tulis poin penting kuliah..."
            class="tk-subtle-input w-full resize-none px-3 py-2 text-xs"
          />
          <button
            type="submit"
            class="h-9 w-full rounded-xl bg-[var(--tk-primary)] text-xs font-semibold text-[var(--tk-on-primary)] hover:opacity-90"
          >
            Simpan Catatan
          </button>
        </form>

        <article
          v-for="note in courseNotes"
          :key="note.id"
          class="tk-card space-y-1 p-4"
        >
          <div class="flex items-center justify-between gap-2">
            <h3 class="min-w-0 font-sans text-xs font-semibold text-[var(--tk-text)]">{{ note.title }}</h3>
            <button
              type="button"
              aria-label="Hapus catatan"
              class="shrink-0 text-[var(--tk-text-muted)] hover:text-[var(--tk-destructive)]"
              @click="store.deleteNote(note.id)"
            >
              <UIcon name="i-lucide-trash-2" class="size-3.5" />
            </button>
          </div>
          <p class="text-[11.5px] leading-relaxed text-[var(--tk-text-secondary)]">
            {{ note.content }}
          </p>
        </article>
      </div>
    </template>

    <div v-else class="tk-card p-8 text-center">
      <p class="text-sm font-semibold text-[var(--tk-text)]">Mata kuliah tidak ditemukan</p>
      <RouterLink
        to="/courses"
        class="mt-3 inline-block rounded-full bg-[var(--tk-primary)] px-4 py-2 text-xs font-semibold text-[var(--tk-on-primary)]"
      >
        Kembali ke Daftar Matkul
      </RouterLink>
    </div>
  </div>
</template>

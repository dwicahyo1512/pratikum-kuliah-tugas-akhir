<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTugasKuStore } from '@/stores/tugasku'
import type { TaskItem, TaskStatus } from '@/types/tugasku'
import {
  formatShortDate,
  getCourseColorClass,
  getDeadlineBadge,
} from '@/utils/formatters'

const props = defineProps<{
  task: TaskItem
  compact?: boolean
}>()

const store = useTugasKuStore()
const newStepText = ref('')

const colorClass = computed(() => getCourseColorClass(props.task.course, store.courses))
const deadline = computed(() => getDeadlineBadge(props.task.dueAt, props.task.status))
const completedSteps = computed(() => props.task.checklist.filter((s) => s.done).length)

const statusOptions: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'Todo' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
]

const deadlinePillClass = computed(() => {
  if (deadline.value.tone === 'urgent') return 'bg-[var(--tk-urgent-soft)] text-[var(--tk-urgent)]'
  if (deadline.value.tone === 'warning') return 'bg-[var(--tk-warning-soft)] text-[var(--tk-warning)]'
  if (deadline.value.tone === 'done') return 'bg-[var(--tk-primary-soft)] text-[var(--tk-primary)]'
  return 'bg-[var(--tk-subtle)] text-[var(--tk-text-secondary)]'
})

/** Mengubah status pengerjaan tugas (Todo / In Progress / Done) dengan dukungan undo pada toast. */
function setStatus(status: TaskStatus) {
  if (status === props.task.status) return
  void store.updateTask(
    props.task.id,
    { status },
    {
      toastLabel:
        status === 'done'
          ? 'Tugas ditandai selesai'
          : status === 'in_progress'
            ? 'Status diubah ke In Progress'
            : 'Status diubah ke Todo',
      allowUndoStatus: props.task.status,
    },
  )
}

/** Menambahkan langkah checklist baru dari input cepat lalu mengosongkan kolom input. */
function submitStep() {
  if (!newStepText.value.trim()) return
  void store.addChecklistStep(props.task, newStepText.value)
  newStepText.value = ''
}
</script>

<template>
  <article :class="colorClass" class="tk-card flex flex-col gap-4 p-5">
    <!-- Top Badges -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span
        class="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold"
        style="background-color: var(--subj-bg); color: var(--subj-text)"
      >
        {{ task.course }}
      </span>
      <span
        class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
        :class="deadlinePillClass"
      >
        <UIcon name="i-lucide-clock" class="size-3" />
        {{ deadline.label }}
      </span>
    </div>

    <!-- Title & Metadata -->
    <div class="space-y-1">
      <h2 class="font-heading text-[19px] leading-snug font-bold text-[var(--tk-text)]">
        {{ task.title }}
      </h2>
      <p class="text-[11px] font-medium text-[var(--tk-text-muted)]">
        Dibuat {{ formatShortDate(task.createdAt) }}
        <span v-if="task.syncIcs"> • Sinkron ke .ics &amp; Widget</span>
      </p>
    </div>

    <!-- Status Segmented Control -->
    <div class="grid grid-cols-3 gap-1 rounded-xl bg-[var(--tk-subtle)] p-1">
      <button
        v-for="opt in statusOptions"
        :key="opt.value"
        type="button"
        class="rounded-lg py-1.5 text-[11px] font-semibold transition-colors duration-200"
        :class="
          task.status === opt.value
            ? 'bg-[var(--tk-primary)] text-[var(--tk-on-primary)]'
            : 'text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]'
        "
        @click="setStatus(opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>

    <!-- Catatan Kuliah -->
    <div class="space-y-1.5 rounded-2xl bg-[var(--tk-bg)] p-3.5">
      <div class="flex items-center gap-1.5 text-xs font-semibold text-[var(--tk-text)]">
        <UIcon name="i-lucide-file-text" class="size-3.5 text-[var(--tk-primary)]" />
        <span>Catatan Kuliah</span>
      </div>
      <p
        v-if="task.description"
        class="whitespace-pre-line text-xs leading-relaxed text-[var(--tk-text-secondary)]"
      >
        {{ task.description }}
      </p>
      <p v-else class="text-xs italic text-[var(--tk-text-muted)]">
        Belum ada catatan tambahan untuk tugas ini.
      </p>
    </div>

    <!-- Checklist / Langkah Pengerjaan -->
    <div class="space-y-2.5">
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold text-[var(--tk-text)]">Langkah Pengerjaan</span>
        <span class="text-xs font-semibold text-[var(--tk-on-primary-soft)]">
          {{ completedSteps }}/{{ task.checklist.length }}
        </span>
      </div>

      <div v-if="task.checklist.length > 0" class="space-y-1.5">
        <button
          v-for="step in task.checklist"
          :key="step.id"
          type="button"
          class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors duration-150"
          :class="
            step.done
              ? 'bg-[var(--tk-subtle)] text-[var(--tk-text-muted)]'
              : 'bg-[var(--tk-primary-soft)]/55 text-[var(--tk-text)] hover:bg-[var(--tk-primary-soft)]'
          "
          @click="store.toggleChecklistStep(task, step.id)"
        >
          <span
            class="flex size-4 shrink-0 items-center justify-center rounded-md border transition-colors"
            :class="
              step.done
                ? 'border-[var(--tk-primary)] bg-[var(--tk-primary)] text-[var(--tk-on-primary)]'
                : 'border-[var(--tk-border)] bg-[var(--tk-card)]'
            "
          >
            <UIcon v-if="step.done" name="i-lucide-check" class="size-3" />
          </span>
          <span :class="{ 'line-through': step.done }">{{ step.text }}</span>
        </button>
      </div>

      <!-- Quick Add Step -->
      <form class="flex gap-2" @submit.prevent="submitStep">
        <input
          v-model="newStepText"
          type="text"
          placeholder="Tambah langkah pengerjaan..."
          class="tk-subtle-input min-w-0 flex-1 px-3 py-1.5 text-xs"
        />
        <button
          type="submit"
          class="shrink-0 rounded-xl bg-[var(--tk-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--tk-text)] transition-colors hover:bg-[var(--tk-primary-soft)] hover:text-[var(--tk-on-primary-soft)]"
        >
          Tambah
        </button>
      </form>
    </div>

    <!-- Bottom Action Row -->
    <div class="flex flex-wrap items-center gap-2 pt-1">
      <button
        type="button"
        aria-label="Hapus tugas"
        class="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--tk-destructive-soft)] px-3.5 text-xs font-semibold text-[var(--tk-destructive)] transition-opacity hover:opacity-90"
        @click="store.requestDeleteTask(task)"
      >
        <UIcon name="i-lucide-trash-2" class="size-3.5 shrink-0" />
        <span v-if="!compact">Hapus</span>
      </button>

      <button
        type="button"
        class="inline-flex h-10 min-w-[110px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--tk-subtle)] px-3 text-xs font-semibold text-[var(--tk-text)] transition-colors hover:bg-[var(--tk-border)]"
        @click="store.openEditTaskModal(task)"
      >
        <UIcon name="i-lucide-pencil" class="size-3.5 shrink-0" />
        <span>Edit Tugas</span>
      </button>

      <button
        type="button"
        class="inline-flex h-10 min-w-[130px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--tk-primary)] px-3 text-xs font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
        @click="store.toggleTaskDone(task)"
      >
        <UIcon :name="task.status === 'done' ? 'i-lucide-rotate-ccw' : 'i-lucide-check'" class="size-4 shrink-0" />
        <span>{{ task.status === 'done' ? 'Buka Lagi' : 'Tandai Selesai' }}</span>
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTugasKuStore } from '@/stores/tugasku'
import type { TaskItem } from '@/types/tugasku'
import {
  formatStatusLabel,
  getCourseColorClass,
  getCourseShortName,
  getDeadlineBadge,
} from '@/utils/formatters'

const props = defineProps<{
  task: TaskItem
  selected?: boolean
  showDescription?: boolean
}>()

const emit = defineEmits<{
  select: [task: TaskItem]
}>()

const store = useTugasKuStore()

const colorClass = computed(() => getCourseColorClass(props.task.course, store.courses))
const shortCourse = computed(() => getCourseShortName(props.task.course, store.courses))
const statusLabel = computed(() => formatStatusLabel(props.task.status))
const deadline = computed(() => getDeadlineBadge(props.task.dueAt, props.task.status))
const isDone = computed(() => props.task.status === 'done')

const deadlinePillClass = computed(() => {
  if (deadline.value.tone === 'urgent') {
    return 'bg-[var(--tk-urgent-soft)] text-[var(--tk-urgent)]'
  }
  if (deadline.value.tone === 'warning') {
    return 'bg-[var(--tk-warning-soft)] text-[var(--tk-warning)]'
  }
  if (deadline.value.tone === 'done') {
    return 'bg-[var(--tk-primary-soft)] text-[var(--tk-primary)]'
  }
  return 'bg-[var(--tk-subtle)] text-[var(--tk-text-secondary)]'
})
</script>

<template>
  <div
    role="button"
    tabindex="0"
    :class="[
      colorClass,
      selected
        ? 'bg-[var(--tk-primary-soft)]/50'
        : 'hover:bg-[var(--tk-subtle)]/50',
    ]"
    class="group flex items-center gap-3 px-3.5 py-3 transition-colors duration-200"
    @click="emit('select', task)"
    @keydown.enter.prevent="emit('select', task)"
    @keydown.space.prevent="emit('select', task)"
  >
    <!-- 4px Subject Accent Bar -->
    <div
      class="w-1 self-stretch rounded-full"
      style="background-color: var(--subj-bar)"
    />

    <!-- Body -->
    <div class="min-w-0 flex-1 space-y-1.5">
      <div class="flex flex-wrap items-center gap-2">
        <span
          class="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold"
          style="background-color: var(--subj-bg); color: var(--subj-text)"
        >
          {{ shortCourse }}
        </span>
        <span class="text-[11px] font-medium text-[var(--tk-text-muted)]">
          {{ statusLabel }}
        </span>
        <span
          v-if="task.pendingSync"
          class="text-[10px] font-semibold text-[var(--tk-warning)]"
        >
          • Antrean Sinkron
        </span>
      </div>

      <h3
        class="truncate font-sans text-[13.5px] font-semibold tracking-normal transition-colors"
        :class="
          isDone
            ? 'text-[var(--tk-text-muted)] line-through'
            : 'text-[var(--tk-text)]'
        "
      >
        {{ task.title }}
      </h3>

      <p
        v-if="showDescription && task.description"
        class="line-clamp-1 text-[11.5px] text-[var(--tk-text-secondary)]"
      >
        {{ task.description }}
      </p>

      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
        <span
          class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
          :class="deadlinePillClass"
        >
          <UIcon
            :name="isDone ? 'i-lucide-check-circle-2' : 'i-lucide-clock'"
            class="size-3 shrink-0"
          />
          {{ deadline.label }}
        </span>

        <span
          v-if="task.checklist.length > 0"
          class="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--tk-text-muted)]"
        >
          <UIcon name="i-lucide-list-checks" class="size-3 shrink-0" />
          {{ task.checklist.filter((c) => c.done).length }}/{{ task.checklist.length }}
        </span>
      </div>
    </div>

    <!-- Quick Check Circle -->
    <button
      type="button"
      :aria-label="isDone ? 'Tandai belum selesai' : 'Tandai tugas selesai'"
      class="flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200"
      :class="
        isDone
          ? 'bg-[var(--tk-primary)] text-[var(--tk-on-primary)]'
          : 'border border-[var(--tk-border)] bg-[var(--tk-subtle)] text-[var(--tk-text-muted)] hover:border-[var(--tk-primary)] hover:text-[var(--tk-primary)]'
      "
      @click.stop="store.toggleTaskDone(task)"
    >
      <UIcon name="i-lucide-check" class="size-4" />
    </button>
  </div>
</template>

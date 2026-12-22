<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TaskDetailPanel from '@/components/TaskDetailPanel.vue'
import { useTugasKuStore } from '@/stores/tugasku'

const route = useRoute()
const router = useRouter()
const store = useTugasKuStore()

const task = computed(() =>
  store.tasks.find((t) => t.id === String(route.params.id)) ?? null,
)
</script>

<template>
  <div class="mx-auto w-full min-w-0 max-w-xl space-y-4">
    <!-- Top Nav matching Screen 02 / 3. Detail Tugas -->
    <div class="flex items-center justify-between gap-2">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full border border-[var(--tk-border)] bg-[var(--tk-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-text-secondary)] transition-colors hover:text-[var(--tk-text)]"
        @click="router.push('/')"
      >
        <UIcon name="i-lucide-arrow-left" class="size-3.5" />
        <span>Kembali</span>
      </button>

      <h1 class="font-heading text-sm font-bold text-[var(--tk-text)]">Detail Tugas</h1>

      <button
        v-if="task"
        type="button"
        class="rounded-full bg-[var(--tk-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-on-primary-soft)] transition-opacity hover:opacity-85"
        @click="store.openEditTaskModal(task)"
      >
        Edit
      </button>
      <span v-else class="w-12" />
    </div>

    <TaskDetailPanel v-if="task" :task="task" />

    <div v-else class="tk-card flex flex-col items-center px-6 py-12 text-center">
      <UIcon name="i-lucide-file-question" class="mb-3 size-8 text-[var(--tk-text-muted)]" />
      <h2 class="font-heading text-base font-bold text-[var(--tk-text)]">Tugas tidak ditemukan</h2>
      <p class="mt-1 text-xs text-[var(--tk-text-secondary)]">
        Tugas mungkin sudah dihapus atau tautan tidak valid.
      </p>
      <RouterLink
        to="/"
        class="mt-4 rounded-full bg-[var(--tk-primary)] px-4 py-2 text-xs font-semibold text-[var(--tk-on-primary)]"
      >
        Kembali ke Beranda
      </RouterLink>
    </div>
  </div>
</template>

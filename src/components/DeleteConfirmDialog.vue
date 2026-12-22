<script setup lang="ts">
import { useTugasKuStore } from '@/stores/tugasku'

const store = useTugasKuStore()

/** Menutup dialog konfirmasi hapus tanpa menghapus tugas. */
function cancel() {
  store.deleteTargetTask = null
}

/** Mengonfirmasi penghapusan tugas terpilih dari store dan database. */
async function confirmDelete() {
  const target = store.deleteTargetTask
  if (!target) return
  store.deleteTargetTask = null
  await store.deleteTask(target.id)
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
        v-if="store.deleteTargetTask"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        @click.self="cancel"
      >
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          class="w-full max-w-sm rounded-[24px] border border-[var(--tk-border)] bg-[var(--tk-card)] p-6 shadow-2xl"
        >
          <div
            class="mb-4 flex size-11 items-center justify-center rounded-2xl bg-[var(--tk-destructive-soft)] text-[var(--tk-destructive)]"
          >
            <UIcon name="i-lucide-trash-2" class="size-5" />
          </div>

          <h2 id="delete-dialog-title" class="font-heading text-lg font-bold text-[var(--tk-text)]">
            Hapus tugas ini?
          </h2>
          <p class="mt-1.5 text-xs leading-relaxed text-[var(--tk-text-secondary)]">
            <strong class="font-semibold text-[var(--tk-text)]">{{
              store.deleteTargetTask.title
            }}</strong>
            akan dihapus permanen dari database.
          </p>

          <div class="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              class="h-10 rounded-xl bg-[var(--tk-subtle)] text-xs font-semibold text-[var(--tk-text)] transition-colors hover:bg-[var(--tk-border)]"
              @click="cancel"
            >
              Batal
            </button>
            <button
              type="button"
              class="h-10 rounded-xl bg-[#DC2626] text-xs font-semibold text-white transition-opacity hover:opacity-90"
              @click="confirmDelete"
            >
              Hapus
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useTugasKuStore } from '@/stores/tugasku'

const store = useTugasKuStore()
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-3 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="store.toast"
        role="status"
        aria-live="polite"
        class="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md md:bottom-6"
      >
        <div
          class="flex items-center justify-between gap-3 rounded-2xl border border-[#21332A] bg-[#11221B] px-4 py-3 text-xs font-medium text-white shadow-xl"
        >
          <div class="flex min-w-0 items-center gap-2.5">
            <UIcon name="i-lucide-check-circle-2" class="size-4 shrink-0 text-[#34D399]" />
            <span class="truncate">{{ store.toast.message }}</span>
          </div>

          <button
            v-if="store.toast.canUndo"
            type="button"
            class="shrink-0 rounded-full bg-[#1E3A2C] px-3 py-1 text-[11px] font-semibold text-[#6EE7B7] transition-colors hover:bg-[#274B39]"
            @click="store.triggerUndo"
          >
            Urungkan
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

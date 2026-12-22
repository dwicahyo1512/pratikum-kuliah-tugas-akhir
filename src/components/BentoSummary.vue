<script setup lang="ts">
import { useTugasKuStore } from '@/stores/tugasku'

const store = useTugasKuStore()
</script>

<template>
  <section aria-label="Ringkasan progres minggu ini" class="grid grid-cols-[minmax(0,1fr)_88px] gap-2.5 sm:grid-cols-[minmax(0,1fr)_104px]">
    <!-- Summary Main Tile -->
    <div class="tk-card flex min-w-0 flex-col justify-between gap-2.5 px-3.5 py-3.5 sm:px-4">
      <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span class="font-heading text-[26px] leading-none font-bold text-[var(--tk-text)] sm:text-[28px]">
          {{ store.activeTaskCount }}
        </span>
        <span class="text-xs font-semibold text-[var(--tk-text)] sm:text-sm">Tugas Minggu Ini</span>
      </div>

      <!-- 5-Segment Progress Track -->
      <div class="grid grid-cols-5 gap-1.5" role="progressbar" :aria-valuenow="store.completionPercent" aria-valuemin="0" aria-valuemax="100">
        <div
          v-for="(filled, idx) in store.segmentStates"
          :key="idx"
          class="h-1.5 rounded-full transition-colors duration-300"
          :class="filled ? 'bg-[var(--tk-primary)]' : 'bg-[var(--tk-track)]'"
        />
      </div>

      <p class="text-[11px] font-medium text-[var(--tk-text-secondary)]">
        {{ store.doneTaskCount }} dari {{ store.totalTaskCount }} tugas selesai
      </p>
    </div>

    <!-- Completion Soft Matcha Tile -->
    <div
      class="flex flex-col items-center justify-center gap-0.5 rounded-[20px] border border-[var(--tk-border)] bg-[var(--tk-primary-soft)] px-3 py-3.5 text-center"
    >
      <span class="font-heading text-[22px] leading-tight font-bold text-[var(--tk-on-primary-soft)]">
        {{ store.completionPercent }}%
      </span>
      <span class="text-[11px] font-semibold text-[var(--tk-on-primary-soft)]">Selesai</span>
    </div>
  </section>
</template>

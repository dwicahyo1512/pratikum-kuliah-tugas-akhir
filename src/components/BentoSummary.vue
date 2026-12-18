<script setup lang="ts">
import { useTugasKuStore } from '@/stores/tugasku'

const store = useTugasKuStore()
</script>

<template>
  <section aria-label="Ringkasan progres minggu ini" class="grid grid-cols-[1fr_104px] gap-2.5">
    <!-- Summary Main Tile -->
    <div class="tk-card flex flex-col justify-between gap-2.5 px-4 py-3.5">
      <div class="flex items-baseline gap-2">
        <span class="font-heading text-[28px] leading-none font-bold text-[var(--tk-text)]">
          {{ store.activeTaskCount }}
        </span>
        <span class="text-sm font-semibold text-[var(--tk-text)]">Tugas Minggu Ini</span>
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

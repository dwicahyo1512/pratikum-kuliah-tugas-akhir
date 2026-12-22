<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useTugasKuStore } from '@/stores/tugasku'

const route = useRoute()
const store = useTugasKuStore()

const navItems = [
  { label: 'Tugas', to: '/', match: (p: string) => p === '/' || p.startsWith('/tasks') },
  { label: 'Matkul', to: '/courses', match: (p: string) => p.startsWith('/courses') },
  { label: 'Kalender', to: '/calendar', match: (p: string) => p.startsWith('/calendar') },
  { label: 'Integrasi', to: '/integrations', match: (p: string) => p.startsWith('/integrations') },
]
</script>

<template>
  <nav
    aria-label="Navigasi bawah mobile"
    class="fixed inset-x-0 bottom-0 z-40 px-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:px-4 md:hidden"
  >
    <div
      class="mx-auto flex h-[56px] max-w-md items-center justify-between gap-1.5 rounded-full border border-[var(--tk-nav-border)] bg-[var(--tk-nav-bg)] px-1.5 shadow-lg shadow-black/15 sm:px-2 sm:pl-2.5"
    >
      <div class="flex min-w-0 flex-1 items-center justify-around gap-0.5 sm:justify-start">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="whitespace-nowrap rounded-full px-2 py-2 text-[10px] font-semibold transition-colors duration-200 min-[360px]:px-2.5 min-[360px]:text-[11px] sm:px-3"
          :class="
            item.match(route.path)
              ? 'bg-[var(--tk-nav-active-bg)] text-[var(--tk-nav-active-text)]'
              : 'text-[var(--tk-nav-inactive-text)] hover:text-white'
          "
        >
          {{ item.label }}
        </RouterLink>
      </div>

      <button
        type="button"
        aria-label="Tambah tugas baru"
        class="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--tk-primary)] text-[var(--tk-on-primary)] transition-opacity duration-200 hover:opacity-90 sm:size-10"
        @click="store.openCreateTaskModal()"
      >
        <UIcon name="i-lucide-plus" class="size-5" />
      </button>
    </div>
  </nav>
</template>

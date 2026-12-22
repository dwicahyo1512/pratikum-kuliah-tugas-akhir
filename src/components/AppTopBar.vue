<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useTugasKuStore } from '@/stores/tugasku'
import { getInitials } from '@/utils/formatters'
import ThemeTogglePill from './ThemeTogglePill.vue'

const route = useRoute()
const store = useTugasKuStore()

const isHome = computed(() => route.path === '/' || route.path.startsWith('/tasks'))
const isAcademic = computed(() => route.path.startsWith('/courses') || route.path.startsWith('/calendar'))
const isIntegrations = computed(() => route.path.startsWith('/integrations'))
const initials = computed(() => getInitials(store.profile.name))
</script>

<template>
  <!-- Offline Warning Banner (Screen 04 / 3. Offline) -->
  <div
    v-if="!store.isOnline"
    class="border-b border-[var(--tk-border)] bg-[var(--tk-warning-soft)] px-4 py-2 text-center text-xs font-medium text-[var(--tk-warning)]"
  >
    <div class="mx-auto flex max-w-4xl items-center justify-center gap-2">
      <UIcon name="i-lucide-wifi-off" class="size-3.5 shrink-0" />
      <span>Mode Offline — Perubahan disimpan lokal &amp; akan disinkronkan saat online</span>
    </div>
  </div>

  <!-- Desktop Top Bar (max-w-4xl) -->
  <header
    class="sticky top-0 z-30 border-b border-[var(--tk-border)]/80 bg-[var(--tk-bg)]/90 backdrop-blur-md"
  >
    <div class="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4 md:px-6">
      <!-- Left: Logo + Brand + Desktop Nav -->
      <div class="flex min-w-0 items-center gap-3 lg:gap-5">
        <RouterLink to="/" class="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div
            class="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--tk-border)] bg-[#F6F7F5] p-1"
          >
            <img src="/logo-tugasku.png" alt="Logo TugasKu" class="size-full object-contain" />
          </div>
          <div class="min-w-0 leading-tight">
            <div class="truncate font-heading text-[16px] font-bold text-[var(--tk-text)] sm:text-[18px]">TugasKu</div>
            <div class="truncate text-[10.5px] font-medium text-[var(--tk-text-secondary)] sm:text-[11px] md:hidden">
              {{ store.profile.semester }}, Minggu {{ store.profile.week }}
            </div>
          </div>
        </RouterLink>

        <!-- Desktop Navigation Pills -->
        <nav aria-label="Navigasi utama" class="hidden items-center gap-1 md:flex">
          <RouterLink
            to="/"
            class="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 lg:px-3.5"
            :class="
              isHome
                ? 'bg-[var(--tk-primary-soft)] text-[var(--tk-on-primary-soft)]'
                : 'text-[var(--tk-text-secondary)] hover:bg-[var(--tk-subtle)] hover:text-[var(--tk-text)]'
            "
          >
            Beranda
          </RouterLink>
          <RouterLink
            to="/courses"
            class="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 lg:px-3.5"
            :class="
              isAcademic
                ? 'bg-[var(--tk-primary-soft)] text-[var(--tk-on-primary-soft)]'
                : 'text-[var(--tk-text-secondary)] hover:bg-[var(--tk-subtle)] hover:text-[var(--tk-text)]'
            "
          >
            Matkul &amp; Kalender
          </RouterLink>
          <RouterLink
            to="/integrations"
            class="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 lg:px-3.5"
            :class="
              isIntegrations
                ? 'bg-[var(--tk-primary-soft)] text-[var(--tk-on-primary-soft)]'
                : 'text-[var(--tk-text-secondary)] hover:bg-[var(--tk-subtle)] hover:text-[var(--tk-text)]'
            "
          >
            Integrasi
          </RouterLink>
        </nav>
      </div>

      <!-- Right: Status, Theme, Profile, Add Task CTA -->
      <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <!-- Mobile Offline Ready Pill -->
        <span
          class="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold sm:px-2.5 md:hidden"
          :class="
            store.isOnline
              ? 'bg-[var(--tk-primary-soft)] text-[var(--tk-on-primary-soft)]'
              : 'bg-[var(--tk-warning-soft)] text-[var(--tk-warning)]'
          "
        >
          <span
            class="size-1.5 shrink-0 rounded-full"
            :class="store.isOnline ? 'bg-[var(--tk-primary)]' : 'bg-[var(--tk-warning)]'"
          />
          <span class="hidden min-[380px]:inline">{{ store.isOnline ? 'Offline Siap' : 'Offline' }}</span>
          <span class="min-[380px]:hidden">{{ store.isOnline ? 'Siap' : 'Off' }}</span>
        </span>

        <ThemeTogglePill />

        <RouterLink
          to="/profile"
          aria-label="Profil dan Pengaturan Akun"
          class="flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--tk-border)] bg-[var(--tk-card)] text-xs font-bold text-[var(--tk-on-primary-soft)] transition-colors duration-200 hover:border-[var(--tk-primary)]"
          :class="
            route.path === '/profile'
              ? 'border-[var(--tk-primary)] bg-[var(--tk-primary-soft)]'
              : ''
          "
        >
          {{ initials }}
        </RouterLink>

        <button
          type="button"
          class="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--tk-primary)] px-3.5 text-xs font-semibold text-[var(--tk-on-primary)] transition-opacity duration-200 hover:opacity-90 md:inline-flex lg:px-4"
          @click="store.openCreateTaskModal()"
        >
          <UIcon name="i-lucide-plus" class="size-4 shrink-0" />
          <span>Tambah Tugas</span>
        </button>
      </div>
    </div>
  </header>
</template>

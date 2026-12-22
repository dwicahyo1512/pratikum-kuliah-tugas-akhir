<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useThemeMode } from '@/composables/useThemeMode'
import { useTugasKuStore } from '@/stores/tugasku'
import { getInitials } from '@/utils/formatters'

const router = useRouter()
const store = useTugasKuStore()
const { preference, cycle: cycleThemeMode } = useThemeMode()

const isEditingProfile = ref(false)
const editName = ref(store.profile.name)
const editEmail = ref(store.profile.email)

const initials = computed(() => getInitials(store.profile.name))
const semesters = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
]

/** Beralih antara mode lihat dan mode edit profil; saat disimpan langsung memperbarui data di store. */
function toggleEdit() {
  if (isEditingProfile.value) {
    store.updateProfile({
      name: editName.value.trim() || store.profile.name,
      email: editEmail.value.trim() || store.profile.email,
    })
    store.showToast('Profil berhasil diperbarui')
    isEditingProfile.value = false
  } else {
    editName.value = store.profile.name
    editEmail.value = store.profile.email
    isEditingProfile.value = true
  }
}

const themeModeLabel = computed(() => {
  if (preference.value === 'dark') return 'Dark Vislume'
  if (preference.value === 'light') return 'Light Nixtio'
  return 'Otomatis'
})

/** Menandai pengguna keluar (isAuthenticated: false) dan mengarahkan ke halaman login. */
function handleLogout() {
  store.updateProfile({ isAuthenticated: false })
  store.showToast('Anda telah keluar dari akun')
  void router.push('/login')
}
</script>

<template>
  <div class="mx-auto w-full min-w-0 max-w-xl space-y-4">
    <!-- Top Nav matching Screen 03 / 6. Profil & Pengaturan Akun -->
    <div class="flex items-center justify-between gap-2">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full border border-[var(--tk-border)] bg-[var(--tk-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]"
        @click="router.push('/')"
      >
        <UIcon name="i-lucide-arrow-left" class="size-3.5" />
        <span>Kembali</span>
      </button>

      <h1 class="font-heading text-sm font-bold text-[var(--tk-text)]">
        Profil &amp; Akun
      </h1>

      <button
        type="button"
        class="rounded-full bg-[var(--tk-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-on-primary-soft)] hover:opacity-85"
        @click="toggleEdit"
      >
        {{ isEditingProfile ? 'Simpan' : 'Edit' }}
      </button>
    </div>

    <!-- User Card -->
    <section class="tk-card flex items-center gap-4 p-5">
      <div
        class="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--tk-primary)] font-heading text-lg font-bold text-[var(--tk-on-primary)]"
      >
        {{ initials }}
      </div>

      <div v-if="!isEditingProfile" class="min-w-0 flex-1 space-y-1">
        <h2 class="truncate font-heading text-lg font-bold text-[var(--tk-text)]">
          {{ store.profile.name }}
        </h2>
        <p class="truncate text-xs text-[var(--tk-text-secondary)]">{{ store.profile.email }}</p>
        <span
          class="inline-flex rounded-full bg-[var(--tk-primary-soft)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--tk-on-primary-soft)]"
        >
          {{ store.profile.semester }} • Aktif
        </span>
      </div>

      <div v-else class="min-w-0 flex-1 space-y-2">
        <input
          v-model="editName"
          type="text"
          aria-label="Nama lengkap"
          class="tk-subtle-input w-full px-3 py-1.5 text-xs font-medium"
        />
        <input
          v-model="editEmail"
          type="email"
          aria-label="Email akun"
          class="tk-subtle-input w-full px-3 py-1.5 text-xs"
        />
      </div>
    </section>

    <!-- Stats Row -->
    <div class="grid grid-cols-2 gap-3">
      <div class="tk-card p-4 text-center">
        <div class="font-heading text-2xl font-bold text-[var(--tk-on-primary-soft)]">
          {{ store.doneTaskCount }}
        </div>
        <div class="text-xs font-medium text-[var(--tk-text-secondary)]">Tugas Selesai</div>
      </div>
      <div class="tk-card p-4 text-center">
        <div class="font-heading text-2xl font-bold text-[var(--tk-text)]">
          {{ store.courses.length }}
        </div>
        <div class="text-xs font-medium text-[var(--tk-text-secondary)]">Mata Kuliah</div>
      </div>
    </div>

    <!-- Account Settings -->
    <section class="tk-card divide-y divide-[var(--tk-divider)] px-5 py-2">
      <div class="py-2.5 text-[11px] font-semibold text-[var(--tk-text-muted)]">
        Akademik &amp; Keamanan
      </div>

      <!-- Active Semester -->
      <div class="flex flex-wrap items-center justify-between gap-3 py-3.5 sm:flex-nowrap">
        <div class="min-w-0 flex-1">
          <div class="text-xs font-semibold text-[var(--tk-text)]">Semester Aktif</div>
          <div class="text-[11px] text-[var(--tk-text-secondary)]">
            Ganti semester atau arsipkan semester lalu
          </div>
        </div>
        <select
          :value="store.profile.semester"
          aria-label="Pilih semester aktif"
          class="shrink-0 rounded-xl bg-[var(--tk-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--tk-text)]"
          @change="
            store.updateProfile({ semester: ($event.target as HTMLSelectElement).value })
          "
        >
          <option v-for="sem in semesters" :key="sem" :value="sem">{{ sem }}</option>
        </select>
      </div>

      <!-- Change Password -->
      <div class="flex flex-wrap items-center justify-between gap-3 py-3.5 sm:flex-nowrap">
        <div class="min-w-0 flex-1">
          <div class="text-xs font-semibold text-[var(--tk-text)]">Ubah Kata Sandi</div>
          <div class="text-[11px] text-[var(--tk-text-secondary)]">
            Terakhir diperbarui 14 hari lalu
          </div>
        </div>
        <RouterLink
          to="/reset-password"
          class="shrink-0 rounded-xl bg-[var(--tk-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-text)] transition-colors hover:bg-[var(--tk-border)]"
        >
          Ubah
        </RouterLink>
      </div>

      <!-- Theme Mode -->
      <div class="flex flex-wrap items-center justify-between gap-3 py-3.5 sm:flex-nowrap">
        <div class="min-w-0 flex-1">
          <div class="text-xs font-semibold text-[var(--tk-text)]">Mode Tampilan</div>
          <div class="text-[11px] text-[var(--tk-text-secondary)]">
            Light Nixtio / Dark Vislume
          </div>
        </div>
        <button
          type="button"
          class="shrink-0 rounded-xl bg-[var(--tk-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-on-primary-soft)] transition-opacity hover:opacity-85"
          @click="cycleThemeMode"
        >
          {{ themeModeLabel }}
        </button>
      </div>
    </section>

    <!-- Data Backup Card -->
    <section class="tk-card flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:flex-nowrap">
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-[var(--tk-text)]">Export Backup JSON</div>
        <div class="text-[11px] text-[var(--tk-text-secondary)]">
          Unduh seluruh tugas, catatan &amp; jadwal
        </div>
      </div>
      <button
        type="button"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--tk-primary-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--tk-on-primary-soft)] hover:opacity-85"
        @click="store.exportBackupJson"
      >
        <UIcon name="i-lucide-download" class="size-3.5" />
        <span>Unduh</span>
      </button>
    </section>

    <!-- Logout Button -->
    <button
      type="button"
      class="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--tk-destructive-soft)] text-xs font-semibold text-[var(--tk-destructive)] transition-opacity hover:opacity-90"
      @click="handleLogout"
    >
      <UIcon name="i-lucide-log-out" class="size-4" />
      <span>Keluar dari Akun</span>
    </button>
  </div>
</template>

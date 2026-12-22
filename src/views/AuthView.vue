<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ThemeTogglePill from '@/components/ThemeTogglePill.vue'
import { useTugasKuStore } from '@/stores/tugasku'
import { getDeadlineBadge } from '@/utils/formatters'

const route = useRoute()
const router = useRouter()
const store = useTugasKuStore()

type AuthMode = 'login' | 'register' | 'forgot' | 'reset'

const mode = computed<AuthMode>(() => {
  if (route.path === '/register') return 'register'
  if (route.path === '/forgot-password') return 'forgot'
  if (route.path === '/reset-password') return 'reset'
  return 'login'
})

// Form fields
const fullName = ref(store.profile.name)
const email = ref(store.profile.email)
const semester = ref(store.profile.semester)
const password = ref('')
const confirmPassword = ref('')
const forgotSent = ref(false)
const resendSeconds = ref(45)
const resetSuccess = ref(false)
let countdownTimer: ReturnType<typeof setInterval> | null = null

watch(mode, () => {
  forgotSent.value = false
  resetSuccess.value = false
  password.value = ''
  confirmPassword.value = ''
})

onBeforeUnmount(() => {
  if (countdownTimer) clearInterval(countdownTimer)
})

// Password strength (0..4)
const passwordScore = computed(() => {
  const p = password.value
  let score = 0
  if (p.length >= 8) score += 1
  if (/[A-Z]/.test(p)) score += 1
  if (/\d/.test(p)) score += 1
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) score += 1
  return score
})

const hasMinLength = computed(() => password.value.length >= 8)
const hasUpperAndNumber = computed(() => /[A-Z]/.test(password.value) && /\d/.test(password.value))
const passwordsMatch = computed(
  () => password.value.length > 0 && password.value === confirmPassword.value,
)

const previewTasks = computed(() => store.tasks.filter((t) => t.status !== 'done').slice(0, 2))

/** Memproses login simulasi: memperbarui status autentikasi di store dan mengarahkan ke Beranda. */
function handleLogin() {
  store.updateProfile({
    email: email.value.trim() || store.profile.email,
    isAuthenticated: true,
  })
  store.showToast('Selamat datang kembali di TugasKu')
  void router.push('/')
}

/** Memproses registrasi akun baru: menyimpan nama, email, dan semester ke store lalu membuka Beranda. */
function handleRegister() {
  store.updateProfile({
    name: fullName.value.trim() || 'Dwi Cahyo',
    email: email.value.trim() || 'dwicahyo@kampus.ac.id',
    semester: semester.value,
    isAuthenticated: true,
  })
  store.showToast('Akun TugasKu berhasil dibuat')
  void router.push('/')
}

/** Menampilkan konfirmasi pengiriman tautan reset kata sandi dan memulai hitung mundur kirim ulang. */
function handleForgotSubmit() {
  forgotSent.value = true
  resendSeconds.value = 45
  if (countdownTimer) clearInterval(countdownTimer)
  countdownTimer = setInterval(() => {
    if (resendSeconds.value > 0) {
      resendSeconds.value -= 1
    } else if (countdownTimer) {
      clearInterval(countdownTimer)
    }
  }, 1000)
}

/** Memvalidasi syarat kata sandi baru lalu menampilkan notifikasi sukses dan mengarahkan ke Beranda. */
function handleResetSubmit() {
  if (!hasMinLength.value || !hasUpperAndNumber.value || !passwordsMatch.value) return
  resetSuccess.value = true
  setTimeout(() => {
    void router.push('/')
  }, 1400)
}
</script>

<template>
  <div class="flex min-h-dvh flex-col items-center bg-[var(--tk-bg)] px-4 py-4 sm:py-8">
    <!-- Top Right Theme Toggle (in normal flow so it never overlaps mobile headers) -->
    <div class="mb-4 flex w-full max-w-4xl items-center justify-end gap-2">
      <RouterLink
        to="/"
        class="rounded-full border border-[var(--tk-border)] bg-[var(--tk-card)] px-3.5 py-2 text-xs font-semibold text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]"
      >
        Beranda
      </RouterLink>
      <ThemeTogglePill />
    </div>

    <div class="flex w-full flex-1 items-center justify-center">

    <!-- DESKTOP SPLIT FOR LOGIN (Screen 01 / 5. Desktop max-w-4xl — Login Split) -->
    <div
      v-if="mode === 'login'"
      class="grid w-full max-w-4xl grid-cols-1 gap-5 md:grid-cols-[0.95fr_1.05fr]"
    >
      <!-- Left Botanical Brand Panel (Desktop) -->
      <div
        class="hidden flex-col justify-between rounded-[24px] bg-[#11221B] p-8 text-[#ECFDF5] md:flex"
      >
        <div class="space-y-5">
          <div class="flex items-center gap-3">
            <div class="flex size-11 items-center justify-center rounded-2xl bg-[#F6F7F5] p-1.5">
              <img src="/logo-tugasku.png" alt="Logo TugasKu" class="size-full object-contain" />
            </div>
            <span class="rounded-full bg-[#1B3328] px-3 py-1 text-[11px] font-semibold text-[#6EE7B7]">
              TugasKu • Botanical Sage
            </span>
          </div>

          <h1 class="font-heading text-[28px] leading-tight font-bold">
            Tenang hadapi minggu deadline.
          </h1>
          <p class="text-[13px] leading-relaxed text-[#8FB3A1]">
            Catat tugas kuliah, pantau progres mingguan, sinkron ke kalender .ics, dan dapatkan
            pengingat otomatis.
          </p>
        </div>

        <!-- Live Preview Widget -->
        <div class="space-y-2.5 rounded-2xl border border-[#21332A] bg-[#172920] p-4">
          <div class="flex items-center justify-between">
            <span class="font-heading text-sm font-bold text-[#ECFDF5]">
              {{ store.activeTaskCount }} Tugas Minggu Ini
            </span>
            <span class="rounded-full bg-[#102E22] px-2.5 py-0.5 text-[10px] font-semibold text-[#34D399]">
              {{ store.completionPercent }}%
            </span>
          </div>
          <div
            v-for="(t, idx) in previewTasks"
            :key="t.id"
            class="truncate text-[11px] font-medium"
            :class="idx === 0 ? 'text-[#FDBA74]' : 'text-[#A7F3D0]'"
          >
            {{ t.title }} • {{ getDeadlineBadge(t.dueAt, t.status).label }}
          </div>
        </div>
      </div>

      <!-- Right Login Card -->
      <div class="tk-card flex flex-col justify-between gap-6 p-6 sm:p-8">
        <div class="space-y-5">
          <div class="flex items-center gap-2.5 md:hidden">
            <div class="flex size-9 items-center justify-center rounded-xl bg-[#F6F7F5] p-1">
              <img src="/logo-tugasku.png" alt="Logo TugasKu" class="size-full object-contain" />
            </div>
            <span class="font-heading text-lg font-bold text-[var(--tk-text)]">TugasKu</span>
          </div>

          <div class="space-y-1">
            <h2 class="font-heading text-[22px] font-bold text-[var(--tk-text)]">Masuk ke Akun</h2>
            <p class="text-xs text-[var(--tk-text-secondary)]">
              Kelola tugas, catatan kuliah, dan deadline dalam satu tempat yang tenang.
            </p>
          </div>

          <form class="space-y-4" @submit.prevent="handleLogin">
            <div class="space-y-1.5">
              <label for="login-email" class="block text-xs font-semibold text-[var(--tk-text)]">
                Email Kampus atau Pribadi
              </label>
              <input
                id="login-email"
                v-model="email"
                type="email"
                required
                placeholder="dwicahyo@kampus.ac.id"
                class="tk-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div class="space-y-1.5">
              <div class="flex items-center justify-between">
                <label for="login-pass" class="text-xs font-semibold text-[var(--tk-text)]">
                  Kata Sandi
                </label>
                <RouterLink
                  to="/forgot-password"
                  class="text-[11px] font-semibold text-[var(--tk-on-primary-soft)] hover:underline"
                >
                  Lupa kata sandi?
                </RouterLink>
              </div>
              <input
                id="login-pass"
                v-model="password"
                type="password"
                placeholder="••••••••••••"
                class="tk-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              class="h-11 w-full rounded-xl bg-[var(--tk-primary)] text-sm font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
            >
              Masuk
            </button>
          </form>

          <div class="flex items-center gap-3">
            <div class="h-px flex-1 bg-[var(--tk-border)]" />
            <span class="text-[11px] text-[var(--tk-text-muted)]">atau</span>
            <div class="h-px flex-1 bg-[var(--tk-border)]" />
          </div>

          <button
            type="button"
            class="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--tk-subtle)] text-xs font-semibold text-[var(--tk-text)] transition-colors hover:bg-[var(--tk-border)]"
            @click="handleLogin"
          >
            <UIcon name="i-lucide-chrome" class="size-4" />
            <span>Lanjutkan dengan Akun Google</span>
          </button>
        </div>

        <p class="text-center text-xs text-[var(--tk-text-secondary)]">
          Belum punya akun?
          <RouterLink
            to="/register"
            class="font-semibold text-[var(--tk-on-primary-soft)] hover:underline"
          >
            Daftar sekarang
          </RouterLink>
        </p>
      </div>
    </div>

    <!-- REGISTER (Screen 01 / 2. Daftar / Registrasi) -->
    <div v-else-if="mode === 'register'" class="w-full max-w-md space-y-5">
      <div class="flex items-center justify-between">
        <RouterLink
          to="/login"
          class="inline-flex items-center gap-1 rounded-full border border-[var(--tk-border)] bg-[var(--tk-card)] px-3 py-1.5 text-xs font-semibold text-[var(--tk-text-secondary)]"
        >
          <UIcon name="i-lucide-arrow-left" class="size-3.5" />
          <span>Kembali</span>
        </RouterLink>
        <div class="flex items-center gap-2">
          <div class="flex size-8 items-center justify-center rounded-xl bg-[#F6F7F5] p-1">
            <img src="/logo-tugasku.png" alt="Logo TugasKu" class="size-full object-contain" />
          </div>
          <span class="font-heading text-base font-bold text-[var(--tk-text)]">TugasKu</span>
        </div>
      </div>

      <div class="space-y-1">
        <h1 class="font-heading text-2xl font-bold text-[var(--tk-text)]">Buat Akun Baru</h1>
        <p class="text-xs text-[var(--tk-text-secondary)]">
          Sinkron tugas lintas HP, laptop, dan kalender.
        </p>
      </div>

      <form class="tk-card space-y-3.5 p-6" @submit.prevent="handleRegister">
        <div class="space-y-1">
          <label for="reg-name" class="block text-xs font-semibold text-[var(--tk-text)]">
            Nama Lengkap
          </label>
          <input
            id="reg-name"
            v-model="fullName"
            type="text"
            required
            class="tk-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div class="space-y-1">
          <label for="reg-email" class="block text-xs font-semibold text-[var(--tk-text)]">
            Email
          </label>
          <input
            id="reg-email"
            v-model="email"
            type="email"
            required
            class="tk-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div class="space-y-1">
          <label for="reg-sem" class="block text-xs font-semibold text-[var(--tk-text)]">
            Semester Saat Ini
          </label>
          <select id="reg-sem" v-model="semester" class="tk-input w-full px-3.5 py-2.5 text-sm">
            <option v-for="n in 8" :key="n" :value="`Semester ${n}`">Semester {{ n }}</option>
          </select>
        </div>

        <div class="space-y-1.5">
          <label for="reg-pass" class="block text-xs font-semibold text-[var(--tk-text)]">
            Kata Sandi
          </label>
          <input
            id="reg-pass"
            v-model="password"
            type="password"
            placeholder="Minimal 8 karakter & angka"
            class="tk-input w-full px-3.5 py-2.5 text-sm"
          />
          <div class="grid grid-cols-4 gap-1.5 pt-1">
            <div
              v-for="bar in 4"
              :key="bar"
              class="h-1.5 rounded-full transition-colors"
              :class="
                passwordScore >= bar ? 'bg-[var(--tk-primary)]' : 'bg-[var(--tk-track)]'
              "
            />
          </div>
          <p class="text-[10.5px] font-medium text-[var(--tk-on-primary-soft)]">
            {{
              passwordScore >= 3
                ? 'Kata sandi kuat • Minimal 8 karakter & angka'
                : 'Gunakan minimal 8 karakter, huruf besar & angka'
            }}
          </p>
        </div>

        <button
          type="submit"
          class="h-11 w-full rounded-xl bg-[var(--tk-primary)] text-sm font-semibold text-[var(--tk-on-primary)] hover:opacity-90"
        >
          Daftar Sekarang
        </button>
      </form>

      <p class="text-center text-xs text-[var(--tk-text-secondary)]">
        Sudah punya akun?
        <RouterLink to="/login" class="font-semibold text-[var(--tk-on-primary-soft)] hover:underline">
          Masuk di sini
        </RouterLink>
      </p>
    </div>

    <!-- FORGOT PASSWORD (Screen 01 / 3. Lupa Password & Cek Email) -->
    <div v-else-if="mode === 'forgot'" class="w-full max-w-md space-y-5">
      <div class="flex items-center justify-between">
        <RouterLink
          to="/login"
          class="inline-flex items-center gap-1 rounded-full border border-[var(--tk-border)] bg-[var(--tk-card)] px-3 py-1.5 text-xs font-semibold text-[var(--tk-text-secondary)]"
        >
          <UIcon name="i-lucide-arrow-left" class="size-3.5" />
          <span>Masuk</span>
        </RouterLink>
        <span class="font-heading text-base font-bold text-[var(--tk-text)]">TugasKu</span>
      </div>

      <div class="space-y-1">
        <h1 class="font-heading text-2xl font-bold text-[var(--tk-text)]">Lupa Kata Sandi?</h1>
        <p class="text-xs text-[var(--tk-text-secondary)]">
          Masukkan email akun TugasKu untuk mengirim tautan pemulihan kata sandi.
        </p>
      </div>

      <form class="tk-card space-y-4 p-6" @submit.prevent="handleForgotSubmit">
        <div class="space-y-1.5">
          <label for="forgot-email" class="block text-xs font-semibold text-[var(--tk-text)]">
            Email Terdaftar
          </label>
          <input
            id="forgot-email"
            v-model="email"
            type="email"
            required
            class="tk-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          class="h-11 w-full rounded-xl bg-[var(--tk-primary)] text-sm font-semibold text-[var(--tk-on-primary)] hover:opacity-90"
        >
          Kirim Tautan Reset
        </button>
      </form>

      <div v-if="forgotSent" class="tk-card flex flex-col items-center space-y-2.5 p-6 text-center">
        <div
          class="flex size-11 items-center justify-center rounded-2xl bg-[var(--tk-primary-soft)] text-[var(--tk-on-primary-soft)]"
        >
          <UIcon name="i-lucide-mail-check" class="size-5" />
        </div>
        <h2 class="font-heading text-sm font-bold text-[var(--tk-text)]">Tautan Reset Terkirim</h2>
        <p class="text-[11.5px] text-[var(--tk-text-secondary)]">
          Cek kotak masuk atau folder spam pada {{ email }}.
        </p>
        <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span class="rounded-full bg-[var(--tk-subtle)] px-3 py-1.5 text-[11px] font-medium text-[var(--tk-text-secondary)]">
            Kirim ulang dalam 00:{{ String(resendSeconds).padStart(2, '0') }}
          </span>
          <RouterLink
            to="/reset-password"
            class="rounded-full bg-[var(--tk-primary-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--tk-on-primary-soft)]"
          >
            Buka Form Reset
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- RESET PASSWORD (Screen 01 / 4. Atur Ulang Password) -->
    <div v-else class="w-full max-w-md space-y-5">
      <div class="flex items-center gap-2.5">
        <div class="flex size-9 items-center justify-center rounded-xl bg-[#F6F7F5] p-1">
          <img src="/logo-tugasku.png" alt="Logo TugasKu" class="size-full object-contain" />
        </div>
        <span class="font-heading text-lg font-bold text-[var(--tk-text)]">TugasKu</span>
      </div>

      <div class="space-y-1">
        <h1 class="font-heading text-2xl font-bold text-[var(--tk-text)]">Buat Kata Sandi Baru</h1>
        <p class="text-xs text-[var(--tk-text-secondary)]">
          Pastikan kata sandi baru mudah diingat dan aman.
        </p>
      </div>

      <form class="tk-card space-y-4 p-6" @submit.prevent="handleResetSubmit">
        <div class="space-y-1.5">
          <label for="new-pass" class="block text-xs font-semibold text-[var(--tk-text)]">
            Kata Sandi Baru
          </label>
          <input
            id="new-pass"
            v-model="password"
            type="password"
            placeholder="••••••••••••"
            class="tk-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div class="space-y-1.5">
          <label for="confirm-pass" class="block text-xs font-semibold text-[var(--tk-text)]">
            Konfirmasi Kata Sandi
          </label>
          <input
            id="confirm-pass"
            v-model="confirmPassword"
            type="password"
            placeholder="••••••••••••"
            class="tk-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div class="space-y-1.5 rounded-xl bg-[var(--tk-bg)] p-3.5 text-[11px]">
          <div
            class="flex items-center gap-2 font-medium"
            :class="hasMinLength ? 'text-[var(--tk-on-primary-soft)]' : 'text-[var(--tk-text-muted)]'"
          >
            <UIcon :name="hasMinLength ? 'i-lucide-check-circle-2' : 'i-lucide-circle'" class="size-3.5" />
            <span>Minimal 8 karakter</span>
          </div>
          <div
            class="flex items-center gap-2 font-medium"
            :class="
              hasUpperAndNumber ? 'text-[var(--tk-on-primary-soft)]' : 'text-[var(--tk-text-muted)]'
            "
          >
            <UIcon
              :name="hasUpperAndNumber ? 'i-lucide-check-circle-2' : 'i-lucide-circle'"
              class="size-3.5"
            />
            <span>Mengandung huruf besar &amp; angka</span>
          </div>
          <div
            class="flex items-center gap-2 font-medium"
            :class="passwordsMatch ? 'text-[var(--tk-on-primary-soft)]' : 'text-[var(--tk-text-muted)]'"
          >
            <UIcon :name="passwordsMatch ? 'i-lucide-check-circle-2' : 'i-lucide-circle'" class="size-3.5" />
            <span>Kedua kata sandi cocok</span>
          </div>
        </div>

        <button
          type="submit"
          class="h-11 w-full rounded-xl bg-[var(--tk-primary)] text-sm font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
        >
          Simpan Kata Sandi
        </button>
      </form>

      <div
        v-if="resetSuccess"
        class="flex items-center gap-2 rounded-2xl bg-[var(--tk-primary-soft)] px-4 py-3 text-xs font-semibold text-[var(--tk-on-primary-soft)]"
      >
        <UIcon name="i-lucide-check-circle-2" class="size-4 shrink-0" />
        <span>Kata sandi diperbarui. Mengarahkan ke Beranda...</span>
      </div>
    </div>
    </div>
  </div>
</template>

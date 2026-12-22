import { computed, ref } from 'vue'

export type ThemePreference = 'light' | 'dark' | 'auto'

const STORAGE_KEY = 'tugasku_theme_mode'

const preference = ref<ThemePreference>('auto')
const resolved = ref<'light' | 'dark'>('light')
let initialized = false

/**
 * Menerapkan tema ('light' atau 'dark') ke elemen <html>
 * berdasarkan preferensi pengguna atau pengaturan sistem operasi.
 */
function applyTheme() {
  if (typeof window === 'undefined') return
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const next: 'light' | 'dark' =
    preference.value === 'auto' ? (prefersDark ? 'dark' : 'light') : preference.value
  resolved.value = next
  document.documentElement.classList.toggle('dark', next === 'dark')
}

/**
 * Inisialisasi tema satu kali saat aplikasi berjalan:
 * membaca preferensi tersimpan dari localStorage lalu mendengarkan perubahan tema sistem.
 */
function initTheme() {
  if (initialized || typeof window === 'undefined') return
  initialized = true
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'auto') {
      preference.value = saved
    }
  } catch {
    // Ignore storage errors
  }
  applyTheme()
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (preference.value === 'auto') applyTheme()
  })
}

/**
 * Composable untuk mengelola mode tema (light, dark, atau auto).
 * Mengembalikan state reaktif dan fungsi untuk mengubah/mengganti tema.
 */
export function useThemeMode() {
  initTheme()

  const isDark = computed(() => resolved.value === 'dark')

  /** Menyimpan preferensi tema baru ke localStorage lalu menerapkannya. */
  function setPreference(next: ThemePreference) {
    preference.value = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore storage errors
    }
    applyTheme()
  }

  /** Beralih cepat antara mode terang dan mode gelap. */
  function toggle() {
    setPreference(isDark.value ? 'light' : 'dark')
  }

  /** Memutar preferensi tema secara berurutan: light -> dark -> auto. */
  function cycle() {
    if (preference.value === 'light') setPreference('dark')
    else if (preference.value === 'dark') setPreference('auto')
    else setPreference('light')
  }

  return {
    preference,
    resolved,
    isDark,
    setPreference,
    toggle,
    cycle,
  }
}

import { computed, ref } from 'vue'

export type ThemePreference = 'light' | 'dark' | 'auto'

const STORAGE_KEY = 'tugasku_theme_mode'

const preference = ref<ThemePreference>('auto')
const resolved = ref<'light' | 'dark'>('light')
let initialized = false

function applyTheme() {
  if (typeof window === 'undefined') return
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const next: 'light' | 'dark' =
    preference.value === 'auto' ? (prefersDark ? 'dark' : 'light') : preference.value
  resolved.value = next
  document.documentElement.classList.toggle('dark', next === 'dark')
}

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

export function useThemeMode() {
  initTheme()

  const isDark = computed(() => resolved.value === 'dark')

  function setPreference(next: ThemePreference) {
    preference.value = next
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore storage errors
    }
    applyTheme()
  }

  function toggle() {
    setPreference(isDark.value ? 'light' : 'dark')
  }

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

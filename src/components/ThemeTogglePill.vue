<script setup lang="ts">
import { useThemeMode } from '@/composables/useThemeMode'

defineProps<{
  showLabelAlways?: boolean
}>()

const { isDark, toggle } = useThemeMode()
</script>

<template>
  <button
    type="button"
    :aria-label="isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'"
    class="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--tk-border)] bg-[var(--tk-card)] text-xs font-medium text-[var(--tk-text-secondary)] transition-colors duration-200 hover:border-[var(--tk-primary)] hover:text-[var(--tk-text)]"
    :class="showLabelAlways ? 'px-3.5' : 'w-9 lg:w-auto lg:px-3.5'"
    @click="toggle"
  >
    <UIcon :name="isDark ? 'i-lucide-moon' : 'i-lucide-sun'" class="size-3.5 shrink-0" />
    <span :class="showLabelAlways ? 'inline' : 'hidden lg:inline'">
      {{ isDark ? 'Dark' : 'Light' }}
    </span>
  </button>
</template>

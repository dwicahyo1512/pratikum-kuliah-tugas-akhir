<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTugasKuStore } from '@/stores/tugasku'
import {
  formatDayHeader,
  formatMonthYear,
  formatTimeWib,
  getCourseColorClass,
  getCourseShortName,
  getDayNameIndonesian,
} from '@/utils/formatters'

const router = useRouter()
const store = useTugasKuStore()

const copiedIcs = ref(false)
const today = new Date()
const selectedDate = ref(new Date(today.getFullYear(), today.getMonth(), today.getDate()))

const weekDays = computed(() => {
  const base = selectedDate.value
  const dow = base.getDay()
  const mondayDiff = dow === 0 ? -6 : 1 - dow
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() + mondayDiff)
  const shortLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

  return shortLabels.map((label, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx)
    const isSelected =
      d.getDate() === selectedDate.value.getDate() &&
      d.getMonth() === selectedDate.value.getMonth() &&
      d.getFullYear() === selectedDate.value.getFullYear()
    return {
      label,
      dateNum: d.getDate(),
      date: d,
      isSelected,
    }
  })
})

const icsUrl = computed(() => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/api/calendar.ics`
  }
  return 'https://tugasku.app/api/calendar.ics'
})

/** Mengatur tanggal yang dipilih pada kalender kembali ke hari ini. */
function goToToday() {
  const now = new Date()
  selectedDate.value = new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

/** Menyalin URL feed kalender (.ics) ke clipboard untuk dilanggan di Google/Apple Calendar. */
async function copyIcs() {
  try {
    await navigator.clipboard.writeText(icsUrl.value)
    copiedIcs.value = true
    store.showToast('URL Kalender (.ics) disalin ke clipboard')
    setTimeout(() => {
      copiedIcs.value = false
    }, 2000)
  } catch {
    store.showToast('Gagal menyalin otomatis — silakan salin manual')
  }
}

interface TimelineEvent {
  id: string
  time: string
  title: string
  subtitle: string
  colorClass: string
  isDeadline: boolean
  taskId?: string
}

interface DayGroup {
  key: string
  label: string
  events: TimelineEvent[]
}

const dayGroups = computed<DayGroup[]>(() => {
  const groups: DayGroup[] = []

  // 1. Selected Day classes + deadlines
  const selDayName = getDayNameIndonesian(selectedDate.value)
  const selEvents: TimelineEvent[] = []

  for (const c of store.courses) {
    if (c.scheduleDay.toLowerCase() === selDayName.toLowerCase()) {
      selEvents.push({
        id: `cls-${c.id}`,
        time: c.scheduleTime.split(' ')[0] ?? '08:00',
        title: `${c.shortName}: Jadwal Kuliah`,
        subtitle: `${c.scheduleTime}, ${c.room}`,
        colorClass: `subj-${c.color}`,
        isDeadline: false,
      })
    }
  }

  for (const t of store.tasks) {
    if (!t.dueAt) continue
    const d = new Date(t.dueAt)
    if (
      d.getDate() === selectedDate.value.getDate() &&
      d.getMonth() === selectedDate.value.getMonth() &&
      d.getFullYear() === selectedDate.value.getFullYear()
    ) {
      selEvents.push({
        id: `dl-${t.id}`,
        time: formatTimeWib(t.dueAt).replace(' WIB', ''),
        title: `DEADLINE: ${t.title}`,
        subtitle: `${getCourseShortName(t.course, store.courses)} • ${t.status === 'done' ? 'Selesai' : 'Upload e-Learning'}`,
        colorClass: getCourseColorClass(t.course, store.courses),
        isDeadline: true,
        taskId: t.id,
      })
    }
  }

  groups.push({
    key: 'selected-day',
    label: formatDayHeader(selectedDate.value),
    events: selEvents,
  })

  // 2. Upcoming deadline days grouped by date
  const upcomingMap = new Map<string, { date: Date; events: TimelineEvent[] }>()
  for (const t of store.tasks) {
    if (!t.dueAt || t.status === 'done') continue
    const d = new Date(t.dueAt)
    const isSameAsSel =
      d.getDate() === selectedDate.value.getDate() &&
      d.getMonth() === selectedDate.value.getMonth() &&
      d.getFullYear() === selectedDate.value.getFullYear()
    if (isSameAsSel) continue

    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    const existing = upcomingMap.get(key) ?? { date: d, events: [] }
    existing.events.push({
      id: `up-${t.id}`,
      time: formatTimeWib(t.dueAt).replace(' WIB', ''),
      title: `DEADLINE: ${t.title}`,
      subtitle: `${getCourseShortName(t.course, store.courses)} • ${t.description.slice(0, 42) || 'Batas pengumpulan tugas'}`,
      colorClass: getCourseColorClass(t.course, store.courses),
      isDeadline: true,
      taskId: t.id,
    })
    upcomingMap.set(key, existing)
  }

  const sortedUpcoming = [...upcomingMap.entries()].sort(
    (a, b) => a[1].date.getTime() - b[1].date.getTime(),
  )
  for (const [key, item] of sortedUpcoming) {
    groups.push({
      key,
      label: formatDayHeader(item.date),
      events: item.events,
    })
  }

  return groups
})

/** Membuka halaman detail tugas jika event yang diklik merupakan deadline sebuah tugas. */
function handleEventClick(ev: TimelineEvent) {
  if (ev.taskId) {
    store.selectedTaskId = ev.taskId
    void router.push(`/tasks/${ev.taskId}`)
  }
}
</script>

<template>
  <div class="mx-auto w-full min-w-0 max-w-2xl space-y-4">
    <!-- Header matching Screen 02 / 5. Kalender & Feed (.ics) -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="min-w-0">
        <h1 class="font-heading text-xl font-bold text-[var(--tk-text)]">Kalender &amp; Feed</h1>
        <p class="text-[11px] font-medium text-[var(--tk-text-secondary)]">
          {{ formatMonthYear(selectedDate) }}, Minggu {{ store.profile.week }}
        </p>
      </div>

      <button
        type="button"
        class="shrink-0 rounded-full bg-[var(--tk-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-on-primary-soft)] transition-opacity hover:opacity-85"
        @click="goToToday"
      >
        Hari Ini
      </button>
    </div>

    <!-- ICS Feed Card -->
    <section class="tk-card w-full min-w-0 space-y-2.5 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2">
          <UIcon name="i-lucide-calendar-sync" class="size-4 shrink-0 text-[var(--tk-primary)]" />
          <h2 class="font-heading text-sm font-bold text-[var(--tk-text)]">
            Sinkron Kalender (.ics)
          </h2>
        </div>
        <span
          class="shrink-0 rounded-full bg-[var(--tk-primary-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--tk-primary)]"
        >
          Aktif
        </span>
      </div>

      <p class="text-[11.5px] leading-relaxed text-[var(--tk-text-secondary)]">
        Langganan feed ini di Google Calendar atau Apple Calendar agar deadline otomatis tampil di
        widget kalender HP.
      </p>

      <div class="flex flex-col gap-2 rounded-xl bg-[var(--tk-subtle)] p-2.5 sm:flex-row sm:items-center sm:justify-between sm:py-2 sm:pr-2 sm:pl-3">
        <code class="min-w-0 flex-1 truncate text-[11px] font-medium text-[var(--tk-text)]">{{ icsUrl }}</code>
        <div class="flex shrink-0 items-center justify-end gap-1.5">
          <a
            href="/api/calendar.ics"
            download="tugasku-calendar.ics"
            class="inline-flex items-center gap-1 rounded-lg border border-[var(--tk-border)] bg-[var(--tk-card)] px-2.5 py-1.5 text-[10.5px] font-semibold text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]"
          >
            <UIcon name="i-lucide-download" class="size-3 shrink-0" />
            <span>.ics</span>
          </a>
          <button
            type="button"
            class="rounded-lg bg-[var(--tk-primary)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
            @click="copyIcs"
          >
            {{ copiedIcs ? 'Tersalin' : 'Salin' }}
          </button>
        </div>
      </div>
    </section>

    <!-- 7-Day Week Strip -->
    <div class="grid w-full grid-cols-7 gap-1 sm:gap-1.5">
      <button
        v-for="d in weekDays"
        :key="d.label + d.dateNum"
        type="button"
        class="flex min-w-0 flex-col items-center gap-0.5 rounded-xl border py-2 transition-colors sm:gap-1 sm:rounded-2xl sm:py-2.5"
        :class="
          d.isSelected
            ? 'border-[var(--tk-primary)] bg-[var(--tk-primary)] text-[var(--tk-on-primary)]'
            : 'border-[var(--tk-border)] bg-[var(--tk-card)] text-[var(--tk-text)] hover:border-[var(--tk-primary)]'
        "
        @click="selectedDate = d.date"
      >
        <span
          class="text-[9.5px] font-medium sm:text-[10px]"
          :class="d.isSelected ? 'opacity-85' : 'text-[var(--tk-text-muted)]'"
        >
          {{ d.label }}
        </span>
        <span class="text-xs font-bold sm:text-sm">{{ d.dateNum }}</span>
      </button>
    </div>

    <!-- Daily Timeline Groups -->
    <div class="w-full space-y-4">
      <section v-for="group in dayGroups" :key="group.key" class="space-y-2">
        <h3 class="px-1 text-[11px] font-semibold text-[var(--tk-text-secondary)]">
          {{ group.label }}
        </h3>

        <div
          v-if="group.events.length === 0"
          class="tk-card px-4 py-4 text-xs text-[var(--tk-text-muted)]"
        >
          Tidak ada jadwal kuliah atau deadline pada hari ini.
        </div>

        <div v-else class="space-y-2">
          <div
            v-for="ev in group.events"
            :key="ev.id"
            class="grid w-full grid-cols-[44px_minmax(0,1fr)] items-center gap-2 sm:gap-2.5"
          >
            <span class="whitespace-nowrap text-[11px] font-semibold text-[var(--tk-text-secondary)]">
              {{ ev.time }}
            </span>

            <div
              :role="ev.taskId ? 'button' : undefined"
              :tabindex="ev.taskId ? 0 : undefined"
              :class="ev.colorClass"
              class="flex min-w-0 items-stretch gap-2.5 rounded-2xl p-3 transition-opacity"
              :style="
                ev.isDeadline
                  ? 'background-color: var(--tk-urgent-soft)'
                  : 'background-color: var(--subj-bg)'
              "
              @click="handleEventClick(ev)"
            >
              <div
                class="w-1 shrink-0 rounded-full"
                :style="
                  ev.isDeadline
                    ? 'background-color: var(--tk-urgent)'
                    : 'background-color: var(--subj-bar)'
                "
              />
              <div class="min-w-0 space-y-0.5">
                <div class="truncate text-xs font-semibold text-[var(--tk-text)]">
                  {{ ev.title }}
                </div>
                <div class="truncate text-[10.5px] text-[var(--tk-text-secondary)]">
                  {{ ev.subtitle }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

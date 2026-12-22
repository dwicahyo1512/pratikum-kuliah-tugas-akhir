<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTugasKuStore } from '@/stores/tugasku'
import type { CourseItem } from '@/types/tugasku'
import {
  formatDayHeader,
  formatTimeWib,
  getCourseColorClass,
  getCourseShortName,
  getDayNameIndonesian,
} from '@/utils/formatters'

const store = useTugasKuStore()

const showNoteForm = ref(false)
const noteCourse = ref('')
const noteTitle = ref('')
const noteContent = ref('')
const copiedIcs = ref(false)

// Mini desktop calendar preview (matching Screen 05 / 3. Desktop Matkul & Kalender .ics)
const selectedDayOffset = ref(0)

const weekDays = computed(() => {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const mondayDiff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + mondayDiff)

  const shortNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
  return shortNames.map((label, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx)
    const isToday =
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    return {
      idx,
      label,
      dateNum: d.getDate(),
      date: d,
      isToday,
    }
  })
})

const activeWeekIndex = computed(() => {
  const todayIdx = weekDays.value.findIndex((d) => d.isToday)
  const base = todayIdx >= 0 ? todayIdx : 0
  return (base + selectedDayOffset.value + 7) % 7
})

const icsUrl = computed(() => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/api/calendar.ics`
  }
  return 'https://tugasku.app/api/calendar.ics'
})

/** Menghitung jumlah tugas total, selesai, aktif, dan persentase progres untuk satu mata kuliah. */
function getCourseStats(course: CourseItem) {
  const related = store.tasks.filter((t) => t.course === course.name)
  const done = related.filter((t) => t.status === 'done').length
  const active = related.length - done
  const pct = related.length > 0 ? Math.round((done / related.length) * 100) : 0
  return { total: related.length, done, active, pct }
}

/** Menyalin URL feed kalender (.ics) ke clipboard dan menampilkan toast konfirmasi. */
async function copyIcsUrl() {
  try {
    await navigator.clipboard.writeText(icsUrl.value)
    copiedIcs.value = true
    store.showToast('Tautan kalender .ics berhasil disalin')
    setTimeout(() => {
      copiedIcs.value = false
    }, 2000)
  } catch {
    store.showToast('Salin URL secara manual dari kotak tautan')
  }
}

/** Membuka atau menutup form tambah catatan baru dan mengisi mata kuliah default. */
function openNewNote() {
  noteCourse.value = store.courses[0]?.name || 'Pemrograman Web'
  noteTitle.value = ''
  noteContent.value = ''
  showNoteForm.value = !showNoteForm.value
}

/** Validasi dan simpan catatan kuliah baru ke store serta API, lalu tutup form catatan. */
async function submitNote() {
  if (noteTitle.value.trim().length < 2 || !noteContent.value.trim()) return
  await store.createNote({
    course: noteCourse.value || store.courses[0]?.name || 'Pemrograman Web',
    title: noteTitle.value.trim(),
    content: noteContent.value.trim(),
  })
  noteTitle.value = ''
  noteContent.value = ''
  showNoteForm.value = false
}

const upcomingCalendarCards = computed(() => {
  const selectedDay = weekDays.value[activeWeekIndex.value]?.date ?? new Date()
  const dayName = getDayNameIndonesian(selectedDay)

  const classSlots = store.courses
    .filter((c) => c.scheduleDay.toLowerCase() === dayName.toLowerCase())
    .map((c) => ({
      id: `class-${c.id}`,
      colorClass: `subj-${c.color}`,
      timeLabel: `${formatDayHeader(selectedDay)} • ${c.scheduleTime.split(' ')[0] ?? ''}`,
      title: `${c.shortName}: Kuliah Tatap Muka`,
      subtitle: `${c.scheduleTime} • ${c.room}`,
      isUrgent: false,
    }))

  const deadlineSlots = store.tasks
    .filter((t) => t.dueAt && t.status !== 'done')
    .slice(0, 4)
    .map((t) => ({
      id: `task-${t.id}`,
      colorClass: getCourseColorClass(t.course, store.courses),
      timeLabel: `${formatDayHeader(new Date(t.dueAt!))} • ${formatTimeWib(t.dueAt!)}`,
      title: `DEADLINE: ${t.title}`,
      subtitle: `${getCourseShortName(t.course, store.courses)} • Sinkron .ics`,
      isUrgent: true,
    }))

  return [...classSlots, ...deadlineSlots]
})
</script>

<template>
  <div class="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] md:items-start">
    <!-- LEFT COLUMN: Mata Kuliah + Catatan Kuliah Terbaru -->
    <div class="min-w-0 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 class="font-heading text-xl font-bold text-[var(--tk-text)]">
            Mata Kuliah ({{ store.courses.length }})
          </h1>
          <p class="text-[11px] font-medium text-[var(--tk-text-secondary)]">
            {{ store.courses.length }} Mata Kuliah Aktif, {{ store.profile.semester }}
          </p>
        </div>

        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-full bg-[var(--tk-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-on-primary-soft)] transition-opacity hover:opacity-85"
          @click="store.openCreateCourseSheet()"
        >
          <UIcon name="i-lucide-plus" class="size-3.5" />
          <span>Matkul</span>
        </button>
      </div>

      <!-- Courses Cards -->
      <div class="space-y-3">
        <RouterLink
          v-for="course in store.courses"
          :key="course.id"
          :to="`/courses/${course.id}`"
          :class="`subj-${course.color}`"
          class="tk-card block space-y-2.5 p-4 transition-colors duration-200 hover:border-[var(--tk-primary)]"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span
              class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style="background-color: var(--subj-bg); color: var(--subj-text)"
            >
              {{ course.name }}
            </span>
            <span class="text-[11px] font-medium text-[var(--tk-text-secondary)]">
              {{ getCourseStats(course).active }} aktif, {{ getCourseStats(course).done }} selesai
            </span>
          </div>

          <div class="flex items-center justify-between gap-2 text-xs font-medium text-[var(--tk-text)]">
            <span class="min-w-0">{{ course.scheduleDay }}, {{ course.scheduleTime }} • {{ course.room }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--tk-text-muted)]" />
          </div>

          <!-- Progress Track -->
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--tk-track)]">
            <div
              class="h-full rounded-full transition-all duration-300"
              :style="{
                width: `${getCourseStats(course).pct}%`,
                backgroundColor: 'var(--subj-bar)',
              }"
            />
          </div>
        </RouterLink>
      </div>

      <!-- Catatan Kuliah Terbaru -->
      <section class="space-y-3 pt-2">
        <div class="flex items-center justify-between">
          <h2 class="text-xs font-semibold text-[var(--tk-text-secondary)]">
            Catatan Kuliah Terbaru
          </h2>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--tk-on-primary-soft)] hover:underline"
            @click="openNewNote"
          >
            <UIcon :name="showNoteForm ? 'i-lucide-x' : 'i-lucide-plus'" class="size-3.5" />
            <span>{{ showNoteForm ? 'Tutup' : 'Tambah Catatan' }}</span>
          </button>
        </div>

        <form
          v-if="showNoteForm"
          class="tk-card space-y-3 p-4"
          @submit.prevent="submitNote"
        >
          <select
            v-model="noteCourse"
            aria-label="Pilih mata kuliah"
            class="tk-subtle-input w-full px-3 py-2 text-xs font-medium"
          >
            <option v-for="c in store.courses" :key="c.id" :value="c.name">{{ c.name }}</option>
          </select>
          <input
            v-model="noteTitle"
            type="text"
            placeholder="Judul catatan pertemuan..."
            class="tk-subtle-input w-full px-3 py-2 text-xs"
          />
          <textarea
            v-model="noteContent"
            rows="2"
            placeholder="Ringkasan materi atau rumus penting..."
            class="tk-subtle-input w-full resize-none px-3 py-2 text-xs"
          />
          <button
            type="submit"
            class="h-9 w-full rounded-xl bg-[var(--tk-primary)] text-xs font-semibold text-[var(--tk-on-primary)] hover:opacity-90"
          >
            Simpan Catatan
          </button>
        </form>

        <div class="space-y-2.5">
          <article
            v-for="note in store.notes"
            :key="note.id"
            :class="getCourseColorClass(note.course, store.courses)"
            class="tk-card space-y-1.5 p-4"
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style="background-color: var(--subj-bg); color: var(--subj-text)"
              >
                {{ getCourseShortName(note.course, store.courses) }}
              </span>
              <button
                type="button"
                aria-label="Hapus catatan"
                class="text-[var(--tk-text-muted)] transition-colors hover:text-[var(--tk-destructive)]"
                @click="store.deleteNote(note.id)"
              >
                <UIcon name="i-lucide-trash-2" class="size-3.5" />
              </button>
            </div>
            <h3 class="font-sans text-[13px] font-semibold text-[var(--tk-text)]">
              {{ note.title }}
            </h3>
            <p class="text-[11.5px] leading-relaxed text-[var(--tk-text-secondary)]">
              {{ note.content }}
            </p>
          </article>
        </div>
      </section>
    </div>

    <!-- RIGHT COLUMN (Desktop): Kalender & Feed .ics Split (Screen 05 / 3) -->
    <aside class="hidden min-w-0 space-y-4 md:block">
      <!-- ICS Feed Card -->
      <div class="tk-card space-y-3 p-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-heading text-sm font-bold text-[var(--tk-text)]">
            Sinkron Google / Apple Calendar (.ics)
          </h2>
          <span
            class="rounded-full bg-[var(--tk-primary-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--tk-primary)]"
          >
            Aktif
          </span>
        </div>

        <div class="flex items-center justify-between gap-2 rounded-xl bg-[var(--tk-subtle)] p-2 pl-3">
          <code class="min-w-0 flex-1 truncate text-[11px] font-medium text-[var(--tk-text)]">{{ icsUrl }}</code>
          <button
            type="button"
            class="shrink-0 rounded-lg bg-[var(--tk-primary)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
            @click="copyIcsUrl"
          >
            {{ copiedIcs ? 'Tersalin' : 'Salin Link' }}
          </button>
        </div>

        <div class="flex items-center justify-between text-[11px]">
          <RouterLink
            to="/calendar"
            class="font-semibold text-[var(--tk-on-primary-soft)] hover:underline"
          >
            Buka Tampilan Kalender Penuh
          </RouterLink>
          <a
            href="/api/calendar.ics"
            download="tugasku-calendar.ics"
            class="inline-flex items-center gap-1 font-semibold text-[var(--tk-text-secondary)] hover:text-[var(--tk-text)]"
          >
            <UIcon name="i-lucide-download" class="size-3.5" />
            <span>Unduh .ics</span>
          </a>
        </div>
      </div>

      <!-- Week Strip -->
      <div class="grid grid-cols-7 gap-1.5">
        <button
          v-for="(d, idx) in weekDays"
          :key="d.label"
          type="button"
          class="flex flex-col items-center gap-1 rounded-2xl border py-2.5 transition-colors"
          :class="
            activeWeekIndex === idx
              ? 'border-[var(--tk-primary)] bg-[var(--tk-primary)] text-[var(--tk-on-primary)]'
              : 'border-[var(--tk-border)] bg-[var(--tk-card)] text-[var(--tk-text)] hover:border-[var(--tk-primary)]'
          "
          @click="selectedDayOffset = idx - (weekDays.findIndex((x) => x.isToday) || 0)"
        >
          <span
            class="text-[10px] font-medium"
            :class="
              activeWeekIndex === idx ? 'opacity-85' : 'text-[var(--tk-text-muted)]'
            "
          >
            {{ d.label }}
          </span>
          <span class="text-xs font-bold">{{ d.dateNum }}</span>
        </button>
      </div>

      <!-- Calendar Events Preview -->
      <div class="space-y-2.5">
        <div
          v-for="ev in upcomingCalendarCards"
          :key="ev.id"
          :class="ev.colorClass"
          class="flex items-stretch gap-3 rounded-2xl p-3.5"
          :style="
            ev.isUrgent
              ? 'background-color: var(--tk-urgent-soft)'
              : 'background-color: var(--subj-bg)'
          "
        >
          <div
            class="w-1 rounded-full"
            :style="
              ev.isUrgent
                ? 'background-color: var(--tk-urgent)'
                : 'background-color: var(--subj-bar)'
            "
          />
          <div class="min-w-0 space-y-0.5">
            <div class="text-[10.5px] font-semibold text-[var(--tk-text-secondary)]">
              {{ ev.timeLabel }}
            </div>
            <div class="truncate text-[13px] font-semibold text-[var(--tk-text)]">
              {{ ev.title }}
            </div>
            <div class="text-[11px] text-[var(--tk-text-secondary)]">{{ ev.subtitle }}</div>
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>

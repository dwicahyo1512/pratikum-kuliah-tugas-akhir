import type { CourseColor, CourseItem, TaskStatus } from '@/types/tugasku'

export const COURSE_COLOR_SWATCHES: { key: CourseColor; label: string; hex: string }[] = [
  { key: 'green', label: 'Botanical', hex: '#15803D' },
  { key: 'sky', label: 'Sky Blue', hex: '#0284C7' },
  { key: 'orange', label: 'Burnt Orange', hex: '#EA580C' },
  { key: 'lime', label: 'Matcha', hex: '#65A30D' },
  { key: 'violet', label: 'Violet', hex: '#7C3AED' },
  { key: 'slate', label: 'Slate', hex: '#475569' },
]

/**
 * Mengembalikan kelas CSS warna badge mata kuliah (misalnya 'subj-green').
 * Jika tidak ditemukan di daftar courses, menebak warna berdasarkan kata kunci nama matkul.
 */
export function getCourseColorClass(courseName: string, courses: CourseItem[]): string {
  const found = courses.find(
    (c) =>
      c.name.toLowerCase() === courseName.toLowerCase() ||
      c.shortName.toLowerCase() === courseName.toLowerCase(),
  )
  if (found) return `subj-${found.color}`
  const lower = courseName.toLowerCase()
  if (lower.includes('web')) return 'subj-green'
  if (lower.includes('basis') || lower.includes('data')) return 'subj-sky'
  if (lower.includes('jar')) return 'subj-orange'
  if (lower.includes('operasi') || lower.includes('sisop')) return 'subj-lime'
  return 'subj-green'
}

/**
 * Mengambil nama pendek (shortName) dari sebuah mata kuliah.
 * Jika tidak ditemukan, mengembalikan nama lengkap aslinya.
 */
export function getCourseShortName(courseName: string, courses: CourseItem[]): string {
  const found = courses.find(
    (c) =>
      c.name.toLowerCase() === courseName.toLowerCase() ||
      c.shortName.toLowerCase() === courseName.toLowerCase(),
  )
  return found ? found.shortName : courseName
}

/** Mengubah kode status tugas ('todo' | 'in_progress' | 'done') menjadi label bahasa Indonesia. */
export function formatStatusLabel(status: TaskStatus): string {
  if (status === 'in_progress') return 'Progress'
  if (status === 'done') return 'Selesai'
  return 'Todo'
}

export interface DeadlineBadgeInfo {
  label: string
  tone: 'urgent' | 'warning' | 'neutral' | 'done'
}

/**
 * Menghitung label dan tingkat urgensi deadline (urgent, warning, neutral, atau done)
 * berdasarkan selisih hari antara waktu sekarang dan dueAt.
 */
export function getDeadlineBadge(dueAt: number | null, status: TaskStatus): DeadlineBadgeInfo {
  if (status === 'done') {
    return { label: 'Selesai', tone: 'done' }
  }
  if (!dueAt) {
    return { label: 'Tanpa deadline', tone: 'neutral' }
  }

  const now = new Date()
  const due = new Date(dueAt)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime()
  const dayDiff = Math.round((startOfDue - startOfToday) / (1000 * 60 * 60 * 24))
  const hh = String(due.getHours()).padStart(2, '0')
  const mm = String(due.getMinutes()).padStart(2, '0')

  if (dueAt < now.getTime()) {
    return { label: `Terlewat • ${hh}:${mm}`, tone: 'urgent' }
  }
  if (dayDiff === 0) {
    return { label: `Hari ini, ${hh}:${mm}`, tone: 'urgent' }
  }
  if (dayDiff === 1) {
    return { label: `Besok, ${hh}:${mm}`, tone: 'urgent' }
  }
  if (dayDiff <= 2) {
    return { label: `${dayDiff} hari lagi`, tone: 'warning' }
  }
  return { label: `${dayDiff} hari lagi`, tone: 'neutral' }
}

const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const ID_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]
const ID_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

/** Memformat timestamp ke tanggal lengkap bahasa Indonesia (contoh: "Selasa, 22 Desember 2026"). */
export function formatIndonesianDate(timestamp: number): string {
  const d = new Date(timestamp)
  const day = ID_DAYS[d.getDay()] ?? ''
  const month = ID_MONTHS[d.getMonth()] ?? ''
  return `${day}, ${d.getDate()} ${month} ${d.getFullYear()}`
}

/** Memformat timestamp ke tanggal ringkas (contoh: "22 Des 2026"). */
export function formatShortDate(timestamp: number): string {
  const d = new Date(timestamp)
  const month = ID_MONTHS_SHORT[d.getMonth()] ?? ''
  return `${d.getDate()} ${month} ${d.getFullYear()}`
}

/** Memformat objek Date menjadi header hari ringkas (contoh: "Sel, 22 Des"). */
export function formatDayHeader(date: Date): string {
  const dayShort = ID_DAYS_SHORT[date.getDay()] ?? ''
  const monthShort = ID_MONTHS_SHORT[date.getMonth()] ?? ''
  return `${dayShort}, ${date.getDate()} ${monthShort}`
}

/** Memformat objek Date menjadi bulan dan tahun (contoh: "Desember 2026"). */
export function formatMonthYear(date: Date): string {
  const month = ID_MONTHS[date.getMonth()] ?? ''
  return `${month} ${date.getFullYear()}`
}

/** Memformat timestamp menjadi jam dengan akhiran WIB (contoh: "23:59 WIB"). */
export function formatTimeWib(timestamp: number): string {
  const d = new Date(timestamp)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${hh}:${mm} WIB`
}

/** Mengubah timestamp menjadi format string YYYY-MM-DD untuk input type="date". */
export function toDateInputValue(timestamp: number): string {
  const d = new Date(timestamp)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Mengubah timestamp menjadi format string HH:mm untuk input type="time". */
export function toTimeInputValue(timestamp: number): string {
  const d = new Date(timestamp)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

/** Mengambil maksimal 2 huruf inisial dari nama pengguna (default: 'TK'). */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'TK'
  if (parts.length === 1) return (parts[0] ?? 'TK').slice(0, 2).toUpperCase()
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase()
}

/** Mengambil nama hari dalam bahasa Indonesia dari objek Date (contoh: "Senin"). */
export function getDayNameIndonesian(date: Date): string {
  return ID_DAYS[date.getDay()] ?? 'Senin'
}

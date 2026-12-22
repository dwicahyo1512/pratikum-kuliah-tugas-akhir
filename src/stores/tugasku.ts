import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  ChecklistItem,
  CourseColor,
  CourseItem,
  IntegrationSettings,
  NoteItem,
  TaskItem,
  TaskSortBy,
  TaskStatus,
  TaskTimeRange,
  UndoToastState,
  UserProfile,
} from '@/types/tugasku'

const CACHE_KEY = 'tugasku_cache_v1'
const PREFS_KEY = 'tugasku_prefs_v1'

interface CachedData {
  tasks: TaskItem[]
  courses: CourseItem[]
  notes: NoteItem[]
  updatedAt: number
}

interface StoredPrefs {
  profile: UserProfile
  integrations: IntegrationSettings
}

const DEFAULT_PROFILE: UserProfile = {
  name: 'Dwi Cahyo',
  email: 'dwicahyo@kampus.ac.id',
  semester: 'Semester 3',
  week: 12,
  isAuthenticated: true,
}

const DEFAULT_INTEGRATIONS: IntegrationSettings = {
  webPush: true,
  telegramBot: true,
  cron24h: true,
  cron3h: true,
  cronMorning: true,
  cronAtDeadline: false,
  pairingCode: '/link TK-8421-SEM3',
}

export const useTugasKuStore = defineStore('tugasku', () => {
  const tasks = ref<TaskItem[]>([])
  const courses = ref<CourseItem[]>([])
  const notes = ref<NoteItem[]>([])

  const isLoading = ref(false)
  const hasLoaded = ref(false)
  const isOnline = ref(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const errorMessage = ref<string | null>(null)

  const profile = ref<UserProfile>({ ...DEFAULT_PROFILE })
  const integrations = ref<IntegrationSettings>({ ...DEFAULT_INTEGRATIONS })

  // Filters & active selection
  const searchQuery = ref('')
  const statusFilter = ref<'all' | TaskStatus>('all')
  const selectedCourses = ref<string[]>([])
  const sortBy = ref<TaskSortBy>('deadline')
  const timeRange = ref<TaskTimeRange>('all')
  const selectedTaskId = ref<string | null>(null)

  // Global modals / sheets
  const taskModalOpen = ref(false)
  const editingTask = ref<TaskItem | null>(null)
  const courseSheetOpen = ref(false)
  const editingCourse = ref<CourseItem | null>(null)
  const filterSheetOpen = ref(false)
  const deleteTargetTask = ref<TaskItem | null>(null)

  // Undo Toast
  const toast = ref<UndoToastState | null>(null)
  let toastTimer: ReturnType<typeof setTimeout> | null = null
  let toastCounter = 0

  /** Menampilkan notifikasi toast sementara (4.8 detik) dengan opsi tombol "Urungkan". */
  function showToast(message: string, undo?: () => void) {
    if (toastTimer) clearTimeout(toastTimer)
    toastCounter += 1
    toast.value = {
      id: toastCounter,
      message,
      canUndo: Boolean(undo),
      undo,
    }
    toastTimer = setTimeout(() => {
      toast.value = null
    }, 4800)
  }

  /** Menutup toast yang sedang tampil dan membatalkan timer otomatisnya. */
  function dismissToast() {
    if (toastTimer) clearTimeout(toastTimer)
    toast.value = null
  }

  /** Menjalankan fungsi undo milik toast aktif lalu menutup toast tersebut. */
  function triggerUndo() {
    const fn = toast.value?.undo
    dismissToast()
    if (fn) fn()
  }

  /** Menyimpan salinan tasks, courses, dan notes ke localStorage untuk dukungan mode offline. */
  function saveCache() {
    try {
      const payload: CachedData = {
        tasks: tasks.value,
        courses: courses.value,
        notes: notes.value,
        updatedAt: Date.now(),
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota errors
    }
  }

  /** Memuat data cache offline dari localStorage. Mengembalikan true jika ada data yang dimuat. */
  function loadCache(): boolean {
    try {
      const raw = localStorage.getItem(CACHE_KEY)
      if (!raw) return false
      const parsed = JSON.parse(raw) as CachedData
      if (Array.isArray(parsed.tasks)) tasks.value = parsed.tasks
      if (Array.isArray(parsed.courses)) courses.value = parsed.courses
      if (Array.isArray(parsed.notes)) notes.value = parsed.notes
      return tasks.value.length > 0 || courses.value.length > 0
    } catch {
      return false
    }
  }

  /** Menyimpan preferensi profil pengguna dan pengaturan integrasi ke localStorage. */
  function savePrefs() {
    try {
      const payload: StoredPrefs = {
        profile: profile.value,
        integrations: integrations.value,
      }
      localStorage.setItem(PREFS_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota errors
    }
  }

  /** Memuat preferensi profil dan integrasi tersimpan dari localStorage. */
  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<StoredPrefs>
      if (parsed.profile) {
        profile.value = { ...DEFAULT_PROFILE, ...parsed.profile }
      }
      if (parsed.integrations) {
        integrations.value = { ...DEFAULT_INTEGRATIONS, ...parsed.integrations }
      }
    } catch {
      // Ignore malformed prefs
    }
  }

  /** Memasang listener online/offline browser agar status koneksi dan sinkronisasi D1 tetap terbaru. */
  function bindNetworkListeners() {
    if (typeof window === 'undefined') return
    const handleOnline = () => {
      isOnline.value = true
      showToast('Kembali online — data tersinkron dengan D1')
      void bootstrap(true)
    }
    const handleOffline = () => {
      isOnline.value = false
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
  }

  /**
   * Memuat data awal aplikasi: baca preferensi dan cache lokal terlebih dahulu agar cepat,
   * lalu ambil data terbaru dari endpoint /api/bootstrap.
   */
  async function bootstrap(silent = false) {
    loadPrefs()
    const hadCache = loadCache()
    const firstActiveId =
      tasks.value.find((t) => t.status !== 'done')?.id ?? tasks.value[0]?.id ?? null
    if (hadCache && !selectedTaskId.value && firstActiveId) {
      selectedTaskId.value = firstActiveId
    }

    if (!silent && !hadCache) {
      isLoading.value = true
    }
    errorMessage.value = null

    try {
      const res = await fetch('/api/bootstrap')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as {
        tasks: TaskItem[]
        courses: CourseItem[]
        notes: NoteItem[]
      }
      tasks.value = data.tasks
      courses.value = data.courses
      notes.value = data.notes
      hasLoaded.value = true
      if (!selectedTaskId.value || !tasks.value.some((t) => t.id === selectedTaskId.value)) {
        selectedTaskId.value =
          tasks.value.find((t) => t.status !== 'done')?.id ?? tasks.value[0]?.id ?? null
      }
      saveCache()
    } catch {
      errorMessage.value = hadCache
        ? null
        : 'Tidak dapat terhubung ke server. Menampilkan cache lokal.'
      hasLoaded.value = true
    } finally {
      isLoading.value = false
    }
  }

  // Computed stats matching FigCraft Bento Summary
  const activeTaskCount = computed(() => tasks.value.filter((t) => t.status !== 'done').length)
  const doneTaskCount = computed(() => tasks.value.filter((t) => t.status === 'done').length)
  const totalTaskCount = computed(() => tasks.value.length)
  const completionPercent = computed(() => {
    if (totalTaskCount.value === 0) return 0
    return Math.round((doneTaskCount.value / totalTaskCount.value) * 100)
  })

  const segmentStates = computed(() => {
    const segments = 5
    const filled = Math.round((completionPercent.value / 100) * segments)
    return Array.from({ length: segments }, (_, idx) => idx < filled)
  })

  const selectedTask = computed(() => {
    if (!selectedTaskId.value) return tasks.value[0] ?? null
    return tasks.value.find((t) => t.id === selectedTaskId.value) ?? tasks.value[0] ?? null
  })

  const filteredTasks = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    const now = Date.now()
    const twoDaysMs = 2 * 24 * 60 * 60 * 1000
    const weekMs = 7 * 24 * 60 * 60 * 1000

    let list = tasks.value.filter((t) => {
      if (statusFilter.value !== 'all' && t.status !== statusFilter.value) {
        return false
      }
      if (selectedCourses.value.length > 0 && !selectedCourses.value.includes(t.course)) {
        return false
      }
      if (timeRange.value === 'soon') {
        if (!t.dueAt || t.status === 'done') return false
        if (t.dueAt - now > twoDaysMs) return false
      } else if (timeRange.value === 'week') {
        if (!t.dueAt) return false
        if (t.dueAt - now > weekMs) return false
      }
      if (q) {
        const matchTitle = t.title.toLowerCase().includes(q)
        const matchCourse = t.course.toLowerCase().includes(q)
        const matchDesc = t.description.toLowerCase().includes(q)
        if (!matchTitle && !matchCourse && !matchDesc) return false
      }
      return true
    })

    const statusOrder: Record<TaskStatus, number> = {
      in_progress: 0,
      todo: 1,
      done: 2,
    }

    list = [...list].sort((a, b) => {
      if (sortBy.value === 'newest') {
        return b.createdAt - a.createdAt
      }
      if (sortBy.value === 'status') {
        const diff = statusOrder[a.status] - statusOrder[b.status]
        if (diff !== 0) return diff
      }
      // Default deadline sort: active tasks by dueAt ascending, done at bottom
      if (a.status === 'done' && b.status !== 'done') return 1
      if (a.status !== 'done' && b.status === 'done') return -1
      const aDue = a.dueAt ?? Number.MAX_SAFE_INTEGER
      const bDue = b.dueAt ?? Number.MAX_SAFE_INTEGER
      return aDue - bDue
    })

    return list
  })

  const activeFilterCount = computed(() => {
    let count = selectedCourses.value.length
    if (timeRange.value !== 'all') count += 1
    if (sortBy.value !== 'deadline') count += 1
    return count
  })

  /** Mengembalikan seluruh filter, pencarian, urutan, dan rentang waktu ke nilai default. */
  function resetFilters() {
    searchQuery.value = ''
    statusFilter.value = 'all'
    selectedCourses.value = []
    sortBy.value = 'deadline'
    timeRange.value = 'all'
  }

  /** Mengaktifkan atau menonaktifkan filter satu mata kuliah dari chip di halaman Beranda. */
  function toggleSingleCourseFilter(courseName: string | null) {
    if (!courseName) {
      selectedCourses.value = []
      return
    }
    if (selectedCourses.value.length === 1 && selectedCourses.value[0] === courseName) {
      selectedCourses.value = []
    } else {
      selectedCourses.value = [courseName]
    }
  }

  // Modal & sheet actions
  /** Membuka modal tambah tugas baru, opsional dengan mata kuliah default yang sudah dipilih. */
  function openCreateTaskModal(defaultCourse?: string) {
    editingTask.value = defaultCourse
      ? {
          id: '',
          title: '',
          course: defaultCourse,
          description: '',
          status: 'todo',
          dueAt: null,
          checklist: [],
          notifyPush: true,
          syncIcs: true,
          createdAt: Date.now(),
        }
      : null
    taskModalOpen.value = true
  }

  /** Membuka modal dalam mode edit dengan salinan data tugas (termasuk checklist) agar tidak mengubah state sebelum disimpan. */
  function openEditTaskModal(task: TaskItem) {
    editingTask.value = {
      ...task,
      checklist: task.checklist.map((item) => ({ ...item })),
    }
    taskModalOpen.value = true
  }

  /** Membuka bottom sheet form mata kuliah untuk menambah baru atau mengedit matkul tertentu. */
  function openCreateCourseSheet(course?: CourseItem) {
    editingCourse.value = course ? { ...course } : null
    courseSheetOpen.value = true
  }

  /** Menetapkan tugas yang akan dihapus sehingga dialog konfirmasi terbuka. */
  function requestDeleteTask(task: TaskItem) {
    deleteTargetTask.value = task
  }

  // Task CRUD
  /**
   * Membuat tugas baru dengan pendekatan optimistic update:
   * langsung tampil di UI dan cache lokal, lalu dikirim ke API /api/tasks saat online.
   */
  async function createTask(input: {
    title: string
    course: string
    description: string
    status: TaskStatus
    dueAt: number | null
    checklist: ChecklistItem[]
    notifyPush: boolean
    syncIcs: boolean
  }) {
    const tempId = `local-${crypto.randomUUID()}`
    const optimistic: TaskItem = {
      id: tempId,
      ...input,
      createdAt: Date.now(),
      pendingSync: !isOnline.value,
    }
    tasks.value = [optimistic, ...tasks.value]
    selectedTaskId.value = optimistic.id
    saveCache()

    if (!isOnline.value) {
      showToast('Tersimpan lokal (Mode Offline)')
      return optimistic
    }

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (!res.ok) throw new Error('Gagal menyimpan tugas')
      const data = (await res.json()) as { task: TaskItem }
      tasks.value = tasks.value.map((t) => (t.id === tempId ? data.task : t))
      selectedTaskId.value = data.task.id
      saveCache()
      showToast('Tugas baru berhasil disimpan')
      return data.task
    } catch {
      optimistic.pendingSync = true
      saveCache()
      showToast('Disimpan lokal — menunggu sinkronisasi')
      return optimistic
    }
  }

  /**
   * Memperbarui sebagian data tugas (optimistic update), menampilkan toast (opsional undo status),
   * lalu menyinkronkan perubahan ke endpoint PATCH /api/tasks/:id saat online.
   */
  async function updateTask(
    id: string,
    patch: Partial<{
      title: string
      course: string
      description: string
      status: TaskStatus
      dueAt: number | null
      checklist: ChecklistItem[]
      notifyPush: boolean
      syncIcs: boolean
    }>,
    options?: { silentToast?: boolean; toastLabel?: string; allowUndoStatus?: TaskStatus },
  ) {
    const current = tasks.value.find((t) => t.id === id)
    if (!current) return

    const previousSnapshot = { ...current }
    const updatedLocal: TaskItem = {
      ...current,
      ...patch,
      pendingSync: !isOnline.value,
    }
    tasks.value = tasks.value.map((t) => (t.id === id ? updatedLocal : t))
    saveCache()

    if (!options?.silentToast) {
      const msg = options?.toastLabel ?? 'Perubahan tugas disimpan'
      if (options?.allowUndoStatus !== undefined) {
        const prevStatus = options.allowUndoStatus
        showToast(msg, () => {
          void updateTask(id, { status: prevStatus }, { toastLabel: 'Status tugas dikembalikan' })
        })
      } else {
        showToast(msg)
      }
    }

    if (!isOnline.value || id.startsWith('local-')) return

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) throw new Error('Gagal update')
      const data = (await res.json()) as { task: TaskItem }
      tasks.value = tasks.value.map((t) => (t.id === id ? data.task : t))
      saveCache()
    } catch {
      tasks.value = tasks.value.map((t) =>
        t.id === id ? { ...updatedLocal, pendingSync: true } : t,
      )
      void previousSnapshot
      saveCache()
    }
  }

  /** Mengubah status tugas antara 'done' dan 'todo' sekaligus menyediakan opsi Urungkan di toast. */
  async function toggleTaskDone(task: TaskItem) {
    const prevStatus = task.status
    const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done'
    await updateTask(
      task.id,
      { status: nextStatus },
      {
        toastLabel: nextStatus === 'done' ? 'Tugas ditandai selesai' : 'Tugas dibuka kembali',
        allowUndoStatus: prevStatus,
      },
    )
  }

  /** Membalik status selesai/belum pada satu item checklist di dalam tugas. */
  async function toggleChecklistStep(task: TaskItem, stepId: string) {
    const nextChecklist = task.checklist.map((item) =>
      item.id === stepId ? { ...item, done: !item.done } : item,
    )
    await updateTask(task.id, { checklist: nextChecklist }, { silentToast: true })
  }

  /** Menambahkan langkah checklist baru ke dalam sebuah tugas. */
  async function addChecklistStep(task: TaskItem, text: string) {
    const trimmed = text.trim()
    if (!trimmed) return
    const nextChecklist: ChecklistItem[] = [
      ...task.checklist,
      { id: crypto.randomUUID(), text: trimmed, done: false },
    ]
    await updateTask(task.id, { checklist: nextChecklist }, { toastLabel: 'Langkah pengerjaan ditambahkan' })
  }

  /**
   * Menghapus tugas dari state lokal dan server (DELETE /api/tasks/:id),
   * dengan opsi Urungkan pada toast untuk membuat ulang tugas tersebut.
   */
  async function deleteTask(id: string) {
    const existing = tasks.value.find((t) => t.id === id)
    if (!existing) return

    tasks.value = tasks.value.filter((t) => t.id !== id)
    if (selectedTaskId.value === id) {
      selectedTaskId.value = tasks.value[0]?.id ?? null
    }
    saveCache()

    showToast(`"${existing.title}" dihapus`, () => {
      void createTask({
        title: existing.title,
        course: existing.course,
        description: existing.description,
        status: existing.status,
        dueAt: existing.dueAt,
        checklist: existing.checklist,
        notifyPush: existing.notifyPush,
        syncIcs: existing.syncIcs,
      })
    })

    if (!isOnline.value || id.startsWith('local-')) return

    try {
      await fetch(`/api/tasks/${id}`, { method: 'DELETE' })
    } catch {
      // Already removed locally
    }
  }

  // Course CRUD
  /** Menambah mata kuliah baru atau memperbarui mata kuliah yang sudah ada (lokal + API /api/courses). */
  async function saveCourse(input: {
    id?: string
    name: string
    shortName?: string
    color: CourseColor
    scheduleDay: string
    scheduleTime: string
    room: string
  }) {
    const isEdit = Boolean(input.id)
    if (isEdit && input.id) {
      courses.value = courses.value.map((c) =>
        c.id === input.id
          ? {
              ...c,
              name: input.name,
              shortName: input.shortName || c.shortName,
              color: input.color,
              scheduleDay: input.scheduleDay,
              scheduleTime: input.scheduleTime,
              room: input.room,
            }
          : c,
      )
      saveCache()
      showToast('Mata kuliah diperbarui')

      if (isOnline.value) {
        try {
          const res = await fetch(`/api/courses/${input.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
          })
          if (res.ok) {
            const data = (await res.json()) as { course: CourseItem }
            courses.value = courses.value.map((c) => (c.id === input.id ? data.course : c))
            saveCache()
          }
        } catch {
          // Keep local update
        }
      }
      return
    }

    const tempId = `local-course-${crypto.randomUUID()}`
    const optimistic: CourseItem = {
      id: tempId,
      name: input.name,
      shortName: input.shortName || input.name.split(' ').slice(0, 2).join(' '),
      color: input.color,
      scheduleDay: input.scheduleDay,
      scheduleTime: input.scheduleTime,
      room: input.room,
      createdAt: Date.now(),
    }
    courses.value = [...courses.value, optimistic]
    saveCache()
    showToast('Mata kuliah baru ditambahkan')

    if (!isOnline.value) return
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (res.ok) {
        const data = (await res.json()) as { course: CourseItem }
        courses.value = courses.value.map((c) => (c.id === tempId ? data.course : c))
        saveCache()
      }
    } catch {
      // Keep optimistic
    }
  }

  // Notes CRUD
  /** Menyimpan catatan kuliah baru secara optimistic lalu mengirimnya ke POST /api/notes. */
  async function createNote(input: { course: string; title: string; content: string }) {
    const tempId = `local-note-${crypto.randomUUID()}`
    const optimistic: NoteItem = {
      id: tempId,
      ...input,
      createdAt: Date.now(),
    }
    notes.value = [optimistic, ...notes.value]
    saveCache()
    showToast('Catatan kuliah disimpan')

    if (!isOnline.value) return
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (res.ok) {
        const data = (await res.json()) as { note: NoteItem }
        notes.value = notes.value.map((n) => (n.id === tempId ? data.note : n))
        saveCache()
      }
    } catch {
      // Keep optimistic
    }
  }

  /** Menghapus catatan kuliah dari state lokal dan server (DELETE /api/notes/:id). */
  async function deleteNote(id: string) {
    notes.value = notes.value.filter((n) => n.id !== id)
    saveCache()
    showToast('Catatan kuliah dihapus')
    if (!isOnline.value || id.startsWith('local-')) return
    try {
      await fetch(`/api/notes/${id}`, { method: 'DELETE' })
    } catch {
      // Ignore
    }
  }

  // Profile & preferences
  /** Memperbarui data profil pengguna dan menyimpannya ke localStorage. */
  function updateProfile(patch: Partial<UserProfile>) {
    profile.value = { ...profile.value, ...patch }
    savePrefs()
  }

  /** Memperbarui pengaturan notifikasi/integrasi dan menyimpannya ke localStorage. */
  function updateIntegrations(patch: Partial<IntegrationSettings>) {
    integrations.value = { ...integrations.value, ...patch }
    savePrefs()
  }

  /** Mengekspor seluruh data (profil, matkul, tugas, catatan, integrasi) menjadi file JSON untuk backup. */
  function exportBackupJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'TugasKu',
      profile: profile.value,
      courses: courses.value,
      tasks: tasks.value,
      notes: notes.value,
      integrations: integrations.value,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tugasku-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Backup JSON berhasil diunduh')
  }

  return {
    tasks,
    courses,
    notes,
    isLoading,
    hasLoaded,
    isOnline,
    errorMessage,
    profile,
    integrations,
    searchQuery,
    statusFilter,
    selectedCourses,
    sortBy,
    timeRange,
    selectedTaskId,
    selectedTask,
    taskModalOpen,
    editingTask,
    courseSheetOpen,
    editingCourse,
    filterSheetOpen,
    deleteTargetTask,
    toast,
    activeTaskCount,
    doneTaskCount,
    totalTaskCount,
    completionPercent,
    segmentStates,
    filteredTasks,
    activeFilterCount,
    bootstrap,
    bindNetworkListeners,
    showToast,
    dismissToast,
    triggerUndo,
    resetFilters,
    toggleSingleCourseFilter,
    openCreateTaskModal,
    openEditTaskModal,
    openCreateCourseSheet,
    requestDeleteTask,
    createTask,
    updateTask,
    toggleTaskDone,
    toggleChecklistStep,
    addChecklistStep,
    deleteTask,
    saveCourse,
    createNote,
    deleteNote,
    updateProfile,
    updateIntegrations,
    exportBackupJson,
  }
})

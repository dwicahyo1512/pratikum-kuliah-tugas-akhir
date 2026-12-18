export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type CourseColor = 'green' | 'sky' | 'orange' | 'lime' | 'violet' | 'slate'
export type TaskSortBy = 'deadline' | 'newest' | 'status'
export type TaskTimeRange = 'all' | 'week' | 'soon'

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

export interface TaskItem {
  id: string
  title: string
  course: string
  description: string
  status: TaskStatus
  dueAt: number | null
  checklist: ChecklistItem[]
  notifyPush: boolean
  syncIcs: boolean
  createdAt: number
  pendingSync?: boolean
}

export interface CourseItem {
  id: string
  name: string
  shortName: string
  color: CourseColor
  scheduleDay: string
  scheduleTime: string
  room: string
  createdAt: number
}

export interface NoteItem {
  id: string
  course: string
  title: string
  content: string
  createdAt: number
}

export interface UserProfile {
  name: string
  email: string
  semester: string
  week: number
  isAuthenticated: boolean
}

export interface IntegrationSettings {
  webPush: boolean
  telegramBot: boolean
  cron24h: boolean
  cron3h: boolean
  cronMorning: boolean
  cronAtDeadline: boolean
  pairingCode: string
}

export interface UndoToastState {
  id: number
  message: string
  canUndo: boolean
  undo?: () => void
}

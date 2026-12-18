import { sql } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const courses = sqliteTable('courses', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  color: text('color', {
    enum: ['green', 'sky', 'orange', 'lime', 'violet', 'slate'],
  })
    .notNull()
    .default('green'),
  scheduleDay: text('schedule_day').notNull().default('Senin'),
  scheduleTime: text('schedule_time').notNull().default('08:00 - 09:40'),
  room: text('room').notNull().default('Ruang Kuliah'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
})

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  course: text('course').notNull(),
  description: text('description'),
  status: text('status', { enum: ['todo', 'in_progress', 'done'] })
    .notNull()
    .default('todo'),
  dueAt: integer('due_at', { mode: 'timestamp_ms' }),
  checklist: text('checklist'),
  notifyPush: integer('notify_push', { mode: 'boolean' }).notNull().default(true),
  syncIcs: integer('sync_ics', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
})

export const notes = sqliteTable('notes', {
  id: text('id').primaryKey(),
  course: text('course').notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
})

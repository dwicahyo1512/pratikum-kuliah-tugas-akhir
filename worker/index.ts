import { zValidator } from '@hono/zod-validator'
import { asc, desc, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import { z } from 'zod'
import { courses, notes, tasks } from './schema'

type Env = { Bindings: Cloudflare.Env }

const app = new Hono<Env>().basePath('/api')

const checklistItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  done: z.boolean(),
})

const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Judul tugas wajib diisi (minimal 3 karakter).').max(200),
  course: z.string().trim().min(1, 'Mata kuliah wajib dipilih.').max(120),
  description: z.string().max(4000).nullable().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).default('todo'),
  dueAt: z.number().int().nullable().optional(),
  checklist: z.array(checklistItemSchema).optional(),
  notifyPush: z.boolean().optional(),
  syncIcs: z.boolean().optional(),
})

const updateTaskSchema = createTaskSchema.partial()

const createCourseSchema = z.object({
  name: z.string().trim().min(2, 'Nama mata kuliah minimal 2 karakter.').max(120),
  shortName: z.string().trim().min(1).max(32).optional(),
  color: z.enum(['green', 'sky', 'orange', 'lime', 'violet', 'slate']).default('green'),
  scheduleDay: z.string().trim().min(1).max(20).default('Senin'),
  scheduleTime: z.string().trim().min(1).max(40).default('08:00 - 09:40 WIB'),
  room: z.string().trim().min(1).max(60).default('Ruang Kuliah'),
})

const updateCourseSchema = createCourseSchema.partial()

const createNoteSchema = z.object({
  course: z.string().trim().min(1).max(120),
  title: z.string().trim().min(2).max(180),
  content: z.string().trim().min(1).max(4000),
})

/** Mengurai string JSON checklist dari database menjadi array tervalidasi (atau array kosong jika gagal). */
function parseChecklist(raw: string | null) {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    const validated = z.array(checklistItemSchema).safeParse(parsed)
    return validated.success ? validated.data : []
  } catch {
    return []
  }
}

/** Mengubah baris tabel tasks dari Drizzle menjadi objek JSON siap kirim ke frontend. */
function serializeTask(row: typeof tasks.$inferSelect) {
  return {
    id: row.id,
    title: row.title,
    course: row.course,
    description: row.description ?? '',
    status: row.status,
    dueAt: row.dueAt ? row.dueAt.getTime() : null,
    checklist: parseChecklist(row.checklist),
    notifyPush: Boolean(row.notifyPush),
    syncIcs: Boolean(row.syncIcs),
    createdAt: row.createdAt.getTime(),
  }
}

/** Mengubah baris tabel courses dari Drizzle menjadi objek JSON siap kirim ke frontend. */
function serializeCourse(row: typeof courses.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    shortName: row.shortName,
    color: row.color,
    scheduleDay: row.scheduleDay,
    scheduleTime: row.scheduleTime,
    room: row.room,
    createdAt: row.createdAt.getTime(),
  }
}

/** Mengubah baris tabel notes dari Drizzle menjadi objek JSON siap kirim ke frontend. */
function serializeNote(row: typeof notes.$inferSelect) {
  return {
    id: row.id,
    course: row.course,
    title: row.title,
    content: row.content,
    createdAt: row.createdAt.getTime(),
  }
}

/** Membuat objek Date dengan selisih hari tertentu dari hari ini pada jam dan menit yang ditentukan. */
function dayOffsetTimestamp(days: number, hours: number, minutes: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hours, minutes, 0, 0)
  return d
}

/** Mengisi data awal (seed) mata kuliah, tugas, dan catatan apabila database masih kosong. */
async function ensureSeedData(db: ReturnType<typeof drizzle>) {
  const existingCourses = await db.select().from(courses).limit(1)
  const existingTasks = await db.select().from(tasks).limit(1)
  if (existingCourses.length > 0 || existingTasks.length > 0) {
    return false
  }

  const now = new Date()
  await db.insert(courses).values([
    {
      id: 'course-pemweb',
      name: 'Pemrograman Web',
      shortName: 'Pemweb',
      color: 'green',
      scheduleDay: 'Selasa',
      scheduleTime: '08:00 - 09:40 WIB',
      room: 'Lab Web',
      createdAt: now,
    },
    {
      id: 'course-basdat',
      name: 'Basis Data',
      shortName: 'Basis Data',
      color: 'sky',
      scheduleDay: 'Rabu',
      scheduleTime: '10:00 - 11:40 WIB',
      room: 'R. B204',
      createdAt: now,
    },
    {
      id: 'course-jarkom',
      name: 'Jaringan Komputer',
      shortName: 'Jarkom',
      color: 'orange',
      scheduleDay: 'Kamis',
      scheduleTime: '13:00 - 14:40 WIB',
      room: 'Lab Jar',
      createdAt: now,
    },
    {
      id: 'course-sisop',
      name: 'Sistem Operasi',
      shortName: 'Sistem Operasi',
      color: 'lime',
      scheduleDay: 'Jumat',
      scheduleTime: '09:00 - 10:40 WIB',
      room: 'R. A102',
      createdAt: now,
    },
  ])

  await db.insert(tasks).values([
    {
      id: 'task-1',
      title: 'Final Project: UI dan API TugasKu',
      course: 'Pemrograman Web',
      description:
        'Ketentuan dosen:\n1. Gunakan Cloudflare D1 + Drizzle ORM untuk menyimpan tasks.\n2. Pastikan halaman mobile nyaman dibuka cepat dari Home Screen (PWA).\n3. Sediakan endpoint ringan /api/tasks/widget dan export .ics.',
      status: 'in_progress',
      dueAt: dayOffsetTimestamp(1, 23, 59),
      checklist: JSON.stringify([
        { id: 'c1', text: 'Setup skema Drizzle D1 (worker/schema.ts)', done: true },
        { id: 'c2', text: 'Buat endpoint Hono + Zod validator (/api/tasks)', done: true },
        { id: 'c3', text: 'Implementasi UI mobile-first & dark mode Vislume', done: false },
        { id: 'c4', text: 'Deploy & cek cron trigger notifikasi deadline', done: false },
      ]),
      notifyPush: true,
      syncIcs: true,
      createdAt: dayOffsetTimestamp(-3, 9, 0),
    },
    {
      id: 'task-2',
      title: 'Normalisasi Skema ERD dan Query SQL',
      course: 'Basis Data',
      description: 'Bawa diagram 3NF saat responsi dan lampirkan script DDL SQLite/PostgreSQL.',
      status: 'todo',
      dueAt: dayOffsetTimestamp(2, 16, 0),
      checklist: JSON.stringify([
        { id: 'c1', text: 'Identifikasi ketergantungan fungsional 1NF ke 3NF', done: true },
        { id: 'c2', text: 'Gambar ERD final dan ekspor PDF', done: false },
      ]),
      notifyPush: true,
      syncIcs: true,
      createdAt: dayOffsetTimestamp(-2, 10, 30),
    },
    {
      id: 'task-3',
      title: 'Laporan Praktikum Subnetting VLSM',
      course: 'Jaringan Komputer',
      description: 'Format PDF + screenshot topologi dan tabel routing dari Cisco Packet Tracer.',
      status: 'todo',
      dueAt: dayOffsetTimestamp(4, 21, 0),
      checklist: JSON.stringify([
        { id: 'c1', text: 'Hitung alokasi subnet VLSM untuk 4 divisi', done: true },
        { id: 'c2', text: 'Uji ping antar VLAN di Packet Tracer', done: false },
        { id: 'c3', text: 'Susun laporan praktikum PDF', done: false },
      ]),
      notifyPush: true,
      syncIcs: true,
      createdAt: dayOffsetTimestamp(-1, 14, 0),
    },
    {
      id: 'task-4',
      title: 'Ringkasan Jurnal CPU Scheduling',
      course: 'Sistem Operasi',
      description: 'Sudah dikumpulkan via e-Learning. Bandingkan FCFS, SJF, dan Round Robin.',
      status: 'done',
      dueAt: dayOffsetTimestamp(-1, 23, 59),
      checklist: JSON.stringify([
        { id: 'c1', text: 'Baca jurnal perbandingan algoritma scheduling', done: true },
        { id: 'c2', text: 'Upload ringkasan ke e-Learning', done: true },
      ]),
      notifyPush: false,
      syncIcs: true,
      createdAt: dayOffsetTimestamp(-5, 11, 0),
    },
    {
      id: 'task-5',
      title: 'Praktikum 4: Routing Vue + Pinia',
      course: 'Pemrograman Web',
      description: 'Setup Vue Router dan state management Pinia untuk daftar tugas.',
      status: 'done',
      dueAt: dayOffsetTimestamp(-2, 23, 59),
      checklist: JSON.stringify([
        { id: 'c1', text: 'Konfigurasi routes & navigation guard', done: true },
        { id: 'c2', text: 'Integrasi Pinia store', done: true },
      ]),
      notifyPush: false,
      syncIcs: false,
      createdAt: dayOffsetTimestamp(-6, 8, 15),
    },
  ])

  await db.insert(notes).values([
    {
      id: 'note-1',
      course: 'Pemrograman Web',
      title: 'Catatan Pertemuan 12: Hono + D1 Migrations',
      content:
        'Pastikan wrangler.jsonc punya binding DB sebelum deploy. Gunakan @hono/zod-validator untuk validasi payload POST/PATCH.',
      createdAt: dayOffsetTimestamp(-1, 9, 45),
    },
    {
      id: 'note-2',
      course: 'Pemrograman Web',
      title: 'Pertemuan 11: PWA & Service Worker',
      content: 'Simpan app shell + cache JSON tugas terakhir ke localStorage agar tetap cepat saat offline.',
      createdAt: dayOffsetTimestamp(-4, 10, 0),
    },
    {
      id: 'note-3',
      course: 'Basis Data',
      title: 'Rumus Normalisasi 1NF ke BCNF',
      content: 'Hilangkan ketergantungan parsial (2NF) dan ketergantungan transitif antar kolom non-key (3NF).',
      createdAt: dayOffsetTimestamp(-2, 11, 30),
    },
    {
      id: 'note-4',
      course: 'Jaringan Komputer',
      title: 'Tabel Subnetting CIDR /24 sampai /30',
      content: 'Gunakan formula 2^n - 2 untuk host yang tersedia. /24 = 254 host, /26 = 62 host, /30 = 2 host.',
      createdAt: dayOffsetTimestamp(-3, 14, 20),
    },
  ])

  return true
}

/** Memformat objek Date ke format timestamp UTC standar iCalendar (YYYYMMDDTHHMMSSZ). */
function formatIcsDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  )
}

/** Meng-escape karakter khusus (backslash, titik koma, koma, newline) agar valid dalam format file .ics. */
function escapeIcsText(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

/** Mengubah timestamp deadline menjadi teks relatif ringkas untuk respons endpoint widget. */
function formatRelativeDue(dueMs: number | null) {
  if (!dueMs) return 'Tanpa deadline'
  const now = new Date()
  const due = new Date(dueMs)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime()
  const diffDays = Math.round((startOfDue - startOfToday) / (1000 * 60 * 60 * 24))
  const hh = String(due.getHours()).padStart(2, '0')
  const mm = String(due.getMinutes()).padStart(2, '0')
  if (diffDays <= 0) return `Hari ini, ${hh}:${mm}`
  if (diffDays === 1) return `Besok, ${hh}:${mm}`
  return `${diffDays} hari lagi`
}

app.get('/health', (c) => {
  return c.json({ ok: true, timestamp: Date.now() })
})

app.get('/bootstrap', async (c) => {
  const db = drizzle(c.env.DB)
  const seeded = await ensureSeedData(db)
  const [taskRows, courseRows, noteRows] = await Promise.all([
    db.select().from(tasks).orderBy(asc(tasks.dueAt), desc(tasks.createdAt)),
    db.select().from(courses).orderBy(asc(courses.createdAt)),
    db.select().from(notes).orderBy(desc(notes.createdAt)),
  ])

  return c.json({
    seeded,
    tasks: taskRows.map(serializeTask),
    courses: courseRows.map(serializeCourse),
    notes: noteRows.map(serializeNote),
  })
})

app.get('/tasks', async (c) => {
  const db = drizzle(c.env.DB)
  await ensureSeedData(db)
  const rows = await db.select().from(tasks).orderBy(asc(tasks.dueAt), desc(tasks.createdAt))
  return c.json({ tasks: rows.map(serializeTask) })
})

app.post('/tasks', zValidator('json', createTaskSchema), async (c) => {
  const body = c.req.valid('json')
  const db = drizzle(c.env.DB)
  const id = crypto.randomUUID()
  const now = new Date()

  await db.insert(tasks).values({
    id,
    title: body.title,
    course: body.course,
    description: body.description ?? '',
    status: body.status,
    dueAt: body.dueAt ? new Date(body.dueAt) : null,
    checklist: JSON.stringify(body.checklist ?? []),
    notifyPush: body.notifyPush ?? true,
    syncIcs: body.syncIcs ?? true,
    createdAt: now,
  })

  const [created] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1)
  if (!created) return c.json({ error: 'Gagal menyimpan tugas' }, 500)
  return c.json({ task: serializeTask(created) }, 201)
})

app.patch('/tasks/:id', zValidator('json', updateTaskSchema), async (c) => {
  const id = c.req.param('id')
  const body = c.req.valid('json')
  const db = drizzle(c.env.DB)

  const [existing] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1)
  if (!existing) return c.json({ error: 'Tugas tidak ditemukan' }, 404)

  await db
    .update(tasks)
    .set({
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.course !== undefined ? { course: body.course } : {}),
      ...(body.description !== undefined ? { description: body.description ?? '' } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.dueAt !== undefined ? { dueAt: body.dueAt ? new Date(body.dueAt) : null } : {}),
      ...(body.checklist !== undefined ? { checklist: JSON.stringify(body.checklist) } : {}),
      ...(body.notifyPush !== undefined ? { notifyPush: body.notifyPush } : {}),
      ...(body.syncIcs !== undefined ? { syncIcs: body.syncIcs } : {}),
    })
    .where(eq(tasks.id, id))

  const [updated] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1)
  if (!updated) return c.json({ error: 'Tugas tidak ditemukan' }, 404)
  return c.json({ task: serializeTask(updated) })
})

app.delete('/tasks/:id', async (c) => {
  const id = c.req.param('id')
  const db = drizzle(c.env.DB)
  const [existing] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1)
  if (!existing) return c.json({ error: 'Tugas tidak ditemukan' }, 404)
  await db.delete(tasks).where(eq(tasks.id, id))
  return c.json({ deleted: true, id })
})

app.get('/tasks/widget', async (c) => {
  const db = drizzle(c.env.DB)
  await ensureSeedData(db)
  const rows = await db.select().from(tasks).orderBy(asc(tasks.dueAt))
  const all = rows.map(serializeTask)
  const active = all.filter((t) => t.status !== 'done')
  const doneCount = all.filter((t) => t.status === 'done').length
  const totalCount = all.length
  const doneRatio = totalCount > 0 ? Number((doneCount / totalCount).toFixed(2)) : 0
  const nextTask = active[0]

  return c.json({
    weekCount: active.length,
    doneCount,
    totalCount,
    doneRatio,
    nextDue: nextTask ? `${nextTask.course} (${formatRelativeDue(nextTask.dueAt)})` : 'Semua tugas selesai',
    items: active.slice(0, 3).map((t) => ({
      id: t.id,
      title: t.title,
      course: t.course,
      dueLabel: formatRelativeDue(t.dueAt),
    })),
  })
})

app.get('/calendar.ics', async (c) => {
  const db = drizzle(c.env.DB)
  await ensureSeedData(db)
  const rows = await db.select().from(tasks).orderBy(asc(tasks.dueAt))
  const nowStamp = formatIcsDate(new Date())

  const events = rows
    .filter((t) => t.dueAt && t.syncIcs)
    .map((t) => {
      const start = t.dueAt!
      const end = new Date(start.getTime() + 60 * 60 * 1000)
      return [
        'BEGIN:VEVENT',
        `UID:${t.id}@tugasku.app`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${formatIcsDate(start)}`,
        `DTEND:${formatIcsDate(end)}`,
        `SUMMARY:${escapeIcsText(`[${t.course}] ${t.title}`)}`,
        `DESCRIPTION:${escapeIcsText(t.description ?? 'Deadline tugas kuliah TugasKu')}`,
        `STATUS:${t.status === 'done' ? 'COMPLETED' : 'CONFIRMED'}`,
        'END:VEVENT',
      ].join('\r\n')
    })

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TugasKu//Manajemen Tugas Kuliah//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:TugasKu — Deadline Kuliah',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n')

  return c.text(ics, 200, {
    'Content-Type': 'text/calendar; charset=utf-8',
    'Content-Disposition': 'inline; filename="tugasku-calendar.ics"',
  })
})

app.get('/courses', async (c) => {
  const db = drizzle(c.env.DB)
  await ensureSeedData(db)
  const rows = await db.select().from(courses).orderBy(asc(courses.createdAt))
  return c.json({ courses: rows.map(serializeCourse) })
})

app.post('/courses', zValidator('json', createCourseSchema), async (c) => {
  const body = c.req.valid('json')
  const db = drizzle(c.env.DB)
  const id = crypto.randomUUID()
  const shortName = body.shortName && body.shortName.length > 0 ? body.shortName : body.name.split(' ').slice(0, 2).join(' ')

  await db.insert(courses).values({
    id,
    name: body.name,
    shortName,
    color: body.color,
    scheduleDay: body.scheduleDay,
    scheduleTime: body.scheduleTime,
    room: body.room,
    createdAt: new Date(),
  })

  const [created] = await db.select().from(courses).where(eq(courses.id, id)).limit(1)
  if (!created) return c.json({ error: 'Gagal menyimpan mata kuliah' }, 500)
  return c.json({ course: serializeCourse(created) }, 201)
})

app.patch('/courses/:id', zValidator('json', updateCourseSchema), async (c) => {
  const id = c.req.param('id')
  const body = c.req.valid('json')
  const db = drizzle(c.env.DB)
  const [existing] = await db.select().from(courses).where(eq(courses.id, id)).limit(1)
  if (!existing) return c.json({ error: 'Mata kuliah tidak ditemukan' }, 404)

  await db
    .update(courses)
    .set({
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.shortName !== undefined ? { shortName: body.shortName } : {}),
      ...(body.color !== undefined ? { color: body.color } : {}),
      ...(body.scheduleDay !== undefined ? { scheduleDay: body.scheduleDay } : {}),
      ...(body.scheduleTime !== undefined ? { scheduleTime: body.scheduleTime } : {}),
      ...(body.room !== undefined ? { room: body.room } : {}),
    })
    .where(eq(courses.id, id))

  const [updated] = await db.select().from(courses).where(eq(courses.id, id)).limit(1)
  if (!updated) return c.json({ error: 'Mata kuliah tidak ditemukan' }, 404)
  return c.json({ course: serializeCourse(updated) })
})

app.delete('/courses/:id', async (c) => {
  const id = c.req.param('id')
  const db = drizzle(c.env.DB)
  await db.delete(courses).where(eq(courses.id, id))
  return c.json({ deleted: true, id })
})

app.get('/notes', async (c) => {
  const db = drizzle(c.env.DB)
  await ensureSeedData(db)
  const rows = await db.select().from(notes).orderBy(desc(notes.createdAt))
  return c.json({ notes: rows.map(serializeNote) })
})

app.post('/notes', zValidator('json', createNoteSchema), async (c) => {
  const body = c.req.valid('json')
  const db = drizzle(c.env.DB)
  const id = crypto.randomUUID()

  await db.insert(notes).values({
    id,
    course: body.course,
    title: body.title,
    content: body.content,
    createdAt: new Date(),
  })

  const [created] = await db.select().from(notes).where(eq(notes.id, id)).limit(1)
  if (!created) return c.json({ error: 'Gagal menyimpan catatan' }, 500)
  return c.json({ note: serializeNote(created) }, 201)
})

app.delete('/notes/:id', async (c) => {
  const id = c.req.param('id')
  const db = drizzle(c.env.DB)
  await db.delete(notes).where(eq(notes.id, id))
  return c.json({ deleted: true, id })
})

export default app

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useTugasKuStore } from '@/stores/tugasku'
import { getCourseShortName, getDeadlineBadge } from '@/utils/formatters'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
}

const store = useTugasKuStore()

const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null)
const copiedCode = ref(false)
const copiedWidgetUrl = ref(false)

const activeTasks = computed(() => store.tasks.filter((t) => t.status !== 'done'))
const topTwoTasks = computed(() => activeTasks.value.slice(0, 2))
const topThreeTasks = computed(() => activeTasks.value.slice(0, 3))

const widgetApiUrl = computed(() => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/api/tasks/widget`
  }
  return 'https://tugasku.app/api/tasks/widget'
})

const liveWidgetJson = computed(() => {
  const first = activeTasks.value[0]
  const nextDue = first
    ? `${getCourseShortName(first.course, store.courses)} (${getDeadlineBadge(first.dueAt, first.status).label})`
    : 'Semua tugas selesai'
  return JSON.stringify(
    {
      weekCount: store.activeTaskCount,
      doneRatio: Number((store.completionPercent / 100).toFixed(2)),
      nextDue,
    },
    null,
    2,
  )
})

/** Menyimpan event beforeinstallprompt agar pengguna bisa memasang aplikasi sebagai PWA lewat tombol. */
function handleInstallPrompt(e: Event) {
  e.preventDefault()
  deferredPrompt.value = e as BeforeInstallPromptEvent
}

onMounted(() => {
  window.addEventListener('beforeinstallprompt', handleInstallPrompt)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
})

/** Membuka dialog pemasangan PWA native atau memberi petunjuk Add to Home Screen jika belum tersedia. */
async function triggerPwaInstall() {
  if (deferredPrompt.value) {
    await deferredPrompt.value.prompt()
    deferredPrompt.value = null
    store.showToast('Permintaan pemasangan PWA dibuka')
  } else {
    store.showToast('Gunakan menu browser "Add to Home Screen" untuk memasang PWA')
  }
}

/** Menyalin kode pairing bot Telegram (/link ...) ke clipboard. */
async function copyPairingCode() {
  try {
    await navigator.clipboard.writeText(store.integrations.pairingCode)
    copiedCode.value = true
    store.showToast('Perintah pairing bot berhasil disalin')
    setTimeout(() => {
      copiedCode.value = false
    }, 2000)
  } catch {
    store.showToast('Gagal menyalin otomatis')
  }
}

/** Menyalin URL endpoint JSON widget (/api/tasks/widget) ke clipboard. */
async function copyWidgetApi() {
  try {
    await navigator.clipboard.writeText(widgetApiUrl.value)
    copiedWidgetUrl.value = true
    store.showToast('Endpoint Widget API disalin ke clipboard')
    setTimeout(() => {
      copiedWidgetUrl.value = false
    }, 2000)
  } catch {
    store.showToast('Gagal menyalin otomatis')
  }
}

/** Menampilkan simulasi pengiriman pesan uji coba ke bot Telegram. */
function sendTestBotMessage() {
  store.showToast(`Tes pesan dikirim ke @TugasKuBot (${store.activeTaskCount} tugas aktif)`)
}

/** Membalik status aktif/nonaktif untuk salah satu pengaturan integrasi atau jadwal cron notifikasi. */
function toggleSetting(
  key: 'webPush' | 'telegramBot' | 'cron24h' | 'cron3h' | 'cronMorning' | 'cronAtDeadline',
) {
  store.updateIntegrations({ [key]: !store.integrations[key] })
}
</script>

<template>
  <div class="space-y-4">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 class="font-heading text-xl font-bold text-[var(--tk-text)]">
          Integrasi &amp; Widget
        </h1>
        <p class="text-[11px] font-medium text-[var(--tk-text-secondary)]">
          PWA, Notifikasi Otomatis (Cron) &amp; Native Home Screen Widget
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full bg-[var(--tk-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--tk-on-primary-soft)] transition-opacity hover:opacity-85"
        @click="sendTestBotMessage"
      >
        <UIcon name="i-lucide-send" class="size-3.5" />
        <span>Tes Kirim Bot</span>
      </button>
    </div>

    <!-- 2-Column Split on Desktop matching Screen 05 / 4. Desktop Integrasi & Widget -->
    <div class="grid grid-cols-1 gap-5 md:grid-cols-2 md:items-start">
      <!-- LEFT COLUMN: PWA & Bot Telegram + Cron Rules -->
      <div class="min-w-0 space-y-4">
        <!-- PWA Install & Shortcuts Card -->
        <section class="tk-card space-y-3 p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-smartphone" class="size-4 text-[var(--tk-primary)]" />
              <h2 class="font-heading text-sm font-bold text-[var(--tk-text)]">
                PWA &amp; Offline Cache
              </h2>
            </div>
            <button
              type="button"
              class="rounded-full bg-[var(--tk-primary)] px-3 py-1 text-[10.5px] font-semibold text-[var(--tk-on-primary)] transition-opacity hover:opacity-90"
              @click="triggerPwaInstall"
            >
              Pasang PWA
            </button>
          </div>

          <p class="text-[11.5px] leading-relaxed text-[var(--tk-text-secondary)]">
            App Shortcuts aktif saat ikon Home Screen ditekan lama &amp; cache JSON lokal tetap bisa
            dibuka saat offline:
          </p>

          <div class="space-y-1.5 rounded-2xl bg-[var(--tk-subtle)] p-3 text-[11px] font-medium text-[var(--tk-text)]">
            <RouterLink
              to="/tasks/new"
              class="flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-[var(--tk-card)]"
            >
              <span class="inline-flex items-center gap-2">
                <UIcon name="i-lucide-plus-circle" class="size-3.5 text-[var(--tk-primary)]" />
                <span>Tambah Tugas Cepat (/tasks/new)</span>
              </span>
              <UIcon name="i-lucide-arrow-up-right" class="size-3.5 text-[var(--tk-text-muted)]" />
            </RouterLink>
            <RouterLink
              to="/?due=soon"
              class="flex items-center justify-between rounded-lg px-2 py-1.5 transition-colors hover:bg-[var(--tk-card)]"
            >
              <span class="inline-flex items-center gap-2">
                <UIcon name="i-lucide-flame" class="size-3.5 text-[var(--tk-urgent)]" />
                <span>Tugas Hari Ini &amp; Besok (/?due=soon)</span>
              </span>
              <UIcon name="i-lucide-arrow-up-right" class="size-3.5 text-[var(--tk-text-muted)]" />
            </RouterLink>
          </div>
        </section>

        <!-- Bot Telegram & Cloudflare Cron Rules Card -->
        <section class="tk-card space-y-3.5 p-4">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-bot" class="size-4 text-[var(--tk-primary)]" />
              <h2 class="font-heading text-sm font-bold text-[var(--tk-text)]">
                Bot Telegram (@TugasKuBot)
              </h2>
            </div>
            <span
              class="rounded-full bg-[var(--tk-primary-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--tk-on-primary-soft)]"
            >
              Terhubung
            </span>
          </div>

          <p class="text-[11.5px] text-[var(--tk-text-secondary)]">
            Kirim perintah berikut ke bot Telegram atau WhatsApp untuk menautkan akun:
          </p>

          <div class="flex items-center justify-between gap-2 rounded-xl bg-[var(--tk-subtle)] p-2 pl-3">
            <code class="min-w-0 flex-1 truncate text-xs font-semibold text-[var(--tk-on-primary-soft)]">
              {{ store.integrations.pairingCode }}
            </code>
            <button
              type="button"
              class="shrink-0 rounded-lg bg-[var(--tk-primary)] px-3 py-1 text-[10.5px] font-semibold text-[var(--tk-on-primary)] hover:opacity-90"
              @click="copyPairingCode"
            >
              {{ copiedCode ? 'Tersalin' : 'Salin' }}
            </button>
          </div>

          <!-- Cron Switches -->
          <div class="space-y-2.5 border-t border-[var(--tk-divider)] pt-3">
            <div class="text-xs font-semibold text-[var(--tk-text)]">
              Jadwal Notifikasi (Cloudflare Cron)
            </div>

            <div
              v-for="rule in [
                { key: 'cron24h' as const, label: '24 jam sebelum deadline' },
                { key: 'cron3h' as const, label: '3 jam sebelum deadline' },
                { key: 'cronMorning' as const, label: 'Ringkasan pagi tiap pukul 07:00 WIB' },
                { key: 'cronAtDeadline' as const, label: 'Pengingat tepat saat deadline' },
              ]"
              :key="rule.key"
              class="flex items-center justify-between gap-3"
            >
              <span class="text-xs text-[var(--tk-text)]">{{ rule.label }}</span>
              <button
                type="button"
                role="switch"
                :aria-checked="store.integrations[rule.key]"
                class="relative inline-flex h-5 w-10 shrink-0 items-center rounded-full transition-colors duration-200"
                :class="
                  store.integrations[rule.key] ? 'bg-[var(--tk-primary)]' : 'bg-[var(--tk-track)]'
                "
                @click="toggleSetting(rule.key)"
              >
                <span
                  class="inline-block size-3.5 rounded-full bg-white transition-transform duration-200"
                  :class="store.integrations[rule.key] ? 'translate-x-5.5' : 'translate-x-1'"
                />
              </button>
            </div>
          </div>

          <!-- Bot Message Preview Bubble -->
          <div class="space-y-1.5 rounded-2xl bg-[var(--tk-bg)] p-3.5">
            <div class="text-[11px] font-semibold text-[var(--tk-on-primary-soft)]">
              Contoh Pesan Bot Pukul 07:00 WIB:
            </div>
            <p class="text-xs font-semibold text-[var(--tk-text)]">
              Selamat pagi! Ada {{ store.activeTaskCount }} Tugas Minggu Ini:
            </p>
            <ol class="space-y-1 text-[11px] leading-relaxed text-[var(--tk-text-secondary)]">
              <li v-for="(t, i) in topThreeTasks" :key="t.id">
                {{ i + 1 }}. {{ t.title }} ({{ getCourseShortName(t.course, store.courses) }}) —
                {{ getDeadlineBadge(t.dueAt, t.status).label }}
              </li>
              <li v-if="topThreeTasks.length === 0">Semua tugas minggu ini sudah selesai!</li>
            </ol>
          </div>
        </section>
      </div>

      <!-- RIGHT COLUMN: Widget API Endpoint + Live Home Screen Widget Gallery -->
      <div class="min-w-0 space-y-4">
        <!-- Widget API Card -->
        <section class="tk-card space-y-3 p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-heading text-sm font-bold text-[var(--tk-text)]">
              Endpoint Widget (KWGT / Scriptable)
            </h2>
            <button
              type="button"
              class="rounded-full bg-[var(--tk-primary-soft)] px-3 py-1 text-[10.5px] font-semibold text-[var(--tk-on-primary-soft)] hover:opacity-85"
              @click="copyWidgetApi"
            >
              {{ copiedWidgetUrl ? 'Tersalin' : 'Salin URL' }}
            </button>
          </div>

          <div class="space-y-1.5 rounded-2xl bg-[var(--tk-subtle)] p-3.5 font-mono text-[11px]">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold text-[var(--tk-on-primary-soft)]">
                GET /api/tasks/widget
              </span>
              <a
                href="/api/tasks/widget"
                target="_blank"
                rel="noopener noreferrer"
                class="text-[10px] font-sans font-semibold text-[var(--tk-text-secondary)] underline"
              >
                Buka JSON
              </a>
            </div>
            <pre class="overflow-x-auto text-[10.5px] leading-relaxed text-[var(--tk-text-secondary)]">{{
              liveWidgetJson
            }}</pre>
          </div>
        </section>

        <!-- Live Preview Home Screen Widget Gallery (Screen 03 / 5 & Screen 05 / 4) -->
        <section class="tk-card space-y-3.5 p-4">
          <div class="flex items-center justify-between">
            <h2 class="font-heading text-sm font-bold text-[var(--tk-text)]">
              Preview Home Screen Widget (Fase 3)
            </h2>
            <span class="text-[10.5px] font-medium text-[var(--tk-text-muted)]">
              Glance / WidgetKit
            </span>
          </div>

          <!-- Small Widgets Row: 2x2 + Lockscreen -->
          <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div class="space-y-1.5 rounded-2xl border border-[#21332A] bg-[#101A15] p-3.5 text-[#ECFDF5]">
              <div class="text-[10px] font-medium text-[#597A6A]">Widget 2x2</div>
              <div class="font-heading text-xl font-bold text-[#6EE7B7]">
                {{ store.activeTaskCount }} Tugas
              </div>
              <div class="truncate text-[11px] font-medium text-[#FDBA74]">
                {{
                  topTwoTasks[0]
                    ? `${getDeadlineBadge(topTwoTasks[0].dueAt, topTwoTasks[0].status).label.split(',')[0]}: ${getCourseShortName(topTwoTasks[0].course, store.courses)}`
                    : 'Semua selesai'
                }}
              </div>
              <div class="text-[10px] text-[#8FB3A1]">
                {{ store.completionPercent }}% minggu ini
              </div>
            </div>

            <div class="flex flex-col justify-between rounded-2xl border border-[#21332A] bg-[#131C18] p-3.5 text-[#ECFDF5]">
              <div class="text-[10px] font-medium text-[#597A6A]">Lockscreen</div>
              <div class="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#102E22] px-2.5 py-1 text-[10.5px] font-semibold text-[#6EE7B7]">
                <UIcon name="i-lucide-check-circle-2" class="size-3" />
                <span>{{ store.activeTaskCount }} Tugas Aktif</span>
              </div>
              <div class="text-[10px] text-[#8FB3A1]">TugasKu Sync</div>
            </div>
          </div>

          <!-- Widget 4x2 Preview -->
          <div class="space-y-2 rounded-2xl border border-[#21332A] bg-[#141824] p-3.5">
            <div class="text-[10px] font-medium text-[#8FB3A1]">
              Android Glance / iOS WidgetKit (4x2)
            </div>
            <div class="space-y-2 rounded-2xl border border-[#21332A] bg-[#101A15] p-3.5 text-[#ECFDF5]">
              <div class="flex items-center justify-between gap-2">
                <span class="font-heading text-xs font-bold">
                  {{ store.activeTaskCount }} Tugas Minggu Ini
                </span>
                <span class="rounded-full bg-[#102E22] px-2 py-0.5 text-[10px] font-semibold text-[#6EE7B7]">
                  {{ store.completionPercent }}%
                </span>
              </div>

              <div
                v-for="item in topTwoTasks"
                :key="item.id"
                class="flex items-center justify-between gap-2 rounded-xl bg-[#17251E] px-3 py-2 text-[11px]"
              >
                <span class="truncate font-medium text-[#ECFDF5]">{{ item.title }}</span>
                <span class="shrink-0 font-semibold text-[#FDBA74]">
                  {{ getDeadlineBadge(item.dueAt, item.status).label.split(',')[0] }}
                </span>
              </div>

              <div
                v-if="topTwoTasks.length === 0"
                class="rounded-xl bg-[#17251E] px-3 py-2 text-[11px] text-[#8FB3A1]"
              >
                Tidak ada deadline mendesak minggu ini.
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

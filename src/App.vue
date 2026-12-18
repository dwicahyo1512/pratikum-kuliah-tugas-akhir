<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppTopBar from '@/components/AppTopBar.vue'
import CourseFormSheet from '@/components/CourseFormSheet.vue'
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog.vue'
import FilterSortSheet from '@/components/FilterSortSheet.vue'
import MobileBottomNav from '@/components/MobileBottomNav.vue'
import TaskFormModal from '@/components/TaskFormModal.vue'
import UndoToast from '@/components/UndoToast.vue'
import { useTugasKuStore } from '@/stores/tugasku'

const route = useRoute()
const store = useTugasKuStore()

const hideShell = computed(() => Boolean(route.meta.hideShell))

onMounted(() => {
  store.bindNetworkListeners()
  void store.bootstrap()
})
</script>

<template>
  <UApp>
    <div v-if="hideShell" class="min-h-dvh bg-[var(--tk-bg)] text-[var(--tk-text)]">
      <RouterView />
    </div>

    <div v-else class="flex min-h-dvh flex-col bg-[var(--tk-bg)] text-[var(--tk-text)]">
      <AppTopBar />

      <main class="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pt-4 pb-24 md:px-6 md:pt-6 md:pb-10">
        <RouterView />
      </main>

      <MobileBottomNav />
    </div>

    <!-- Global Sheets, Modals & Undo Toast -->
    <TaskFormModal />
    <FilterSortSheet />
    <CourseFormSheet />
    <DeleteConfirmDialog />
    <UndoToast />
  </UApp>
</template>

<script setup lang="ts">
import { computed, ref, type Component } from 'vue'
import { Plus } from 'lucide-vue-next'
import WidgetWrapper from './WidgetWrapper.vue'
import ClockWidget from '@/components/widgets/ClockWidget.vue'
import SearchWidget from '@/components/widgets/SearchWidget.vue'
import BookmarksWidget from '@/components/widgets/BookmarksWidget.vue'
import TodoWidget from '@/components/widgets/TodoWidget.vue'
import NotesWidget from '@/components/widgets/NotesWidget.vue'
import WeatherWidget from '@/components/widgets/WeatherWidget.vue'
import { useSettingsStore } from '@/stores/useSettingsStore'
import { getCatalogEntry, useWidgetsStore } from '@/stores/useWidgetsStore'
import type { WidgetInstance, WidgetType } from '@/types/widgets'

defineProps<{
  editMode: boolean
}>()

const emit = defineEmits<{
  openSettings: []
}>()

const settingsStore = useSettingsStore()
const widgetsStore = useWidgetsStore()

const WIDGET_COMPONENTS: Record<WidgetType, Component> = {
  clock: ClockWidget,
  search: SearchWidget,
  bookmarks: BookmarksWidget,
  todo: TodoWidget,
  notes: NotesWidget,
  weather: WeatherWidget,
}

const openConfigIds = ref<Record<string, boolean>>({})
const draggingId = ref<string | null>(null)
const dragOverId = ref<string | null>(null)

const visibleWidgets = computed<WidgetInstance[]>(() => {
  const allowed = settingsStore.activeProfileDef.visibleTypes
  return widgetsStore.widgets.filter((w) => allowed.includes(w.type))
})

function toggleConfig(id: string) {
  openConfigIds.value[id] = !openConfigIds.value[id]
}

function cycleWidth(widget: WidgetInstance) {
  const entry = getCatalogEntry(widget.type)
  const nextCol =
    widget.position.colSpan >= entry.maxColSpan
      ? entry.minColSpan
      : widget.position.colSpan + 1
  widgetsStore.resizeWidget(widget.id, nextCol, widget.position.rowSpan)
}

function cycleHeight(widget: WidgetInstance) {
  const entry = getCatalogEntry(widget.type)
  const nextRow =
    widget.position.rowSpan >= entry.maxRowSpan
      ? entry.minRowSpan
      : widget.position.rowSpan + 1
  widgetsStore.resizeWidget(widget.id, widget.position.colSpan, nextRow)
}

function handleDragStart(id: string, event: DragEvent) {
  draggingId.value = id
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', id)
  }
}

function handleDragOver(id: string) {
  if (draggingId.value && draggingId.value !== id) {
    dragOverId.value = id
  }
}

function handleDragLeave(id: string) {
  if (dragOverId.value === id) {
    dragOverId.value = null
  }
}

function handleDrop(targetId: string) {
  if (draggingId.value && draggingId.value !== targetId) {
    widgetsStore.reorderWidgets(draggingId.value, targetId)
  }
  draggingId.value = null
  dragOverId.value = null
}

function handleDragEnd() {
  draggingId.value = null
  dragOverId.value = null
}
</script>

<template>
  <section
    v-if="visibleWidgets.length > 0"
    class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 auto-rows-[minmax(140px,auto)]"
    aria-label="Workspace widgets"
  >
    <WidgetWrapper
      v-for="widget in visibleWidgets"
      :key="widget.id"
      :widget="widget"
      :edit-mode="editMode"
      :config-open="Boolean(openConfigIds[widget.id])"
      :is-dragging="draggingId === widget.id"
      :is-drag-target="dragOverId === widget.id"
      @toggle-config="toggleConfig(widget.id)"
      @remove="widgetsStore.removeWidget(widget.id)"
      @cycle-width="cycleWidth(widget)"
      @cycle-height="cycleHeight(widget)"
      @drag-start="handleDragStart(widget.id, $event)"
      @drag-over="handleDragOver(widget.id)"
      @drag-leave="handleDragLeave(widget.id)"
      @drop="handleDrop(widget.id)"
      @drag-end="handleDragEnd"
    >
      <component
        :is="WIDGET_COMPONENTS[widget.type]"
        :widget="widget"
        :config-open="Boolean(openConfigIds[widget.id])"
        @close-config="openConfigIds[widget.id] = false"
      />
    </WidgetWrapper>
  </section>

  <div
    v-else
    class="aether-glass mx-auto max-w-md rounded-2xl p-8 text-center flex flex-col items-center gap-3"
  >
    <p class="text-base font-medium">No widgets active in this focus profile.</p>
    <p class="text-sm aether-text-muted">
      Switch focus profiles above or add widgets from Settings.
    </p>
    <button
      type="button"
      class="mt-2 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium text-slate-950 aether-accent-bg hover:opacity-90 transition-opacity cursor-pointer"
      @click="emit('openSettings')"
    >
      <Plus class="h-4 w-4" />
      Add Widgets
    </button>
  </div>
</template>

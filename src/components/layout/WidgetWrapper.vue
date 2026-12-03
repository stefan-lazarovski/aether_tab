<script setup lang="ts">
import { computed } from 'vue'
import {
  GripVertical,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Trash2,
} from 'lucide-vue-next'
import type { WidgetInstance } from '@/types/widgets'
import { getCatalogEntry } from '@/stores/useWidgetsStore'

const props = defineProps<{
  widget: WidgetInstance
  editMode: boolean
  configOpen: boolean
  isDragTarget: boolean
  isDragging: boolean
}>()

const emit = defineEmits<{
  toggleConfig: []
  remove: []
  cycleWidth: []
  cycleHeight: []
  dragStart: [event: DragEvent]
  dragOver: [event: DragEvent]
  dragLeave: []
  drop: [event: DragEvent]
  dragEnd: []
}>()

const catalogEntry = computed(() => getCatalogEntry(props.widget.type))

const canResizeWidth = computed(
  () => catalogEntry.value.maxColSpan > catalogEntry.value.minColSpan,
)
const canResizeHeight = computed(
  () => catalogEntry.value.maxRowSpan > catalogEntry.value.minRowSpan,
)

const spanClasses = computed(() => {
  const colMap: Record<number, string> = {
    1: 'md:col-span-1',
    2: 'md:col-span-2',
    3: 'md:col-span-3',
  }
  const rowMap: Record<number, string> = {
    1: 'md:row-span-1',
    2: 'md:row-span-2',
  }
  return [
    colMap[props.widget.position.colSpan] ?? 'md:col-span-1',
    rowMap[props.widget.position.rowSpan] ?? 'md:row-span-1',
  ]
})
</script>

<template>
  <article
    class="aether-glass group relative flex flex-col rounded-2xl p-4 sm:p-5 overflow-hidden"
    :class="[
      spanClasses,
      editMode ? 'ring-1 ring-white/25 cursor-grab active:cursor-grabbing' : '',
      isDragTarget ? 'ring-2 ring-[var(--aether-accent)] scale-[1.01]' : '',
      isDragging ? 'opacity-45 scale-[0.98]' : '',
    ]"
    :draggable="editMode"
    @dragstart="emit('dragStart', $event)"
    @dragover.prevent="emit('dragOver', $event)"
    @dragleave="emit('dragLeave')"
    @drop.prevent="emit('drop', $event)"
    @dragend="emit('dragEnd')"
  >
    <!-- Subtle Hover / Edit Toolbar -->
    <div
      class="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 rounded-full px-1.5 py-1 transition-all duration-200"
      :class="
        editMode || configOpen
          ? 'opacity-100 bg-black/35 backdrop-blur-md border border-white/15'
          : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100 bg-black/30 backdrop-blur-md border border-white/10'
      "
    >
      <span
        v-if="editMode"
        class="inline-flex items-center justify-center h-6 w-6 rounded-full text-white/75"
        title="Drag to reorder"
      >
        <GripVertical class="h-3.5 w-3.5" />
      </span>

      <button
        v-if="canResizeWidth"
        type="button"
        class="inline-flex items-center justify-center h-6 px-1.5 rounded-full text-[11px] font-medium text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
        :title="`Width: ${widget.position.colSpan} cols (click to cycle)`"
        @click.stop="emit('cycleWidth')"
      >
        <Maximize2 v-if="widget.position.colSpan < catalogEntry.maxColSpan" class="h-3 w-3 mr-0.5" />
        <Minimize2 v-else class="h-3 w-3 mr-0.5" />
        {{ widget.position.colSpan }}W
      </button>

      <button
        v-if="editMode && canResizeHeight"
        type="button"
        class="inline-flex items-center justify-center h-6 px-1.5 rounded-full text-[11px] font-medium text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
        :title="`Height: ${widget.position.rowSpan} rows (click to toggle)`"
        @click.stop="emit('cycleHeight')"
      >
        {{ widget.position.rowSpan }}H
      </button>

      <button
        type="button"
        class="inline-flex items-center justify-center h-6 w-6 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
        :class="configOpen ? 'bg-white/20 text-white' : ''"
        title="Widget settings"
        :aria-label="`Configure ${widget.title}`"
        @click.stop="emit('toggleConfig')"
      >
        <SlidersHorizontal class="h-3.5 w-3.5" />
      </button>

      <button
        v-if="editMode"
        type="button"
        class="inline-flex items-center justify-center h-6 w-6 rounded-full text-rose-300 hover:text-rose-100 hover:bg-rose-500/35 transition-colors cursor-pointer"
        title="Remove widget"
        :aria-label="`Remove ${widget.title}`"
        @click.stop="emit('remove')"
      >
        <Trash2 class="h-3.5 w-3.5" />
      </button>
    </div>

    <!-- Widget Body -->
    <div class="flex-1 flex flex-col min-h-0">
      <slot />
    </div>
  </article>
</template>

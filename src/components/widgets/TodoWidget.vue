<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Check, CheckSquare, Plus, Trash2, X } from 'lucide-vue-next'
import type { TodoItem, TodoSettings, WidgetInstance } from '@/types/widgets'
import { getTodayIso, useWidgetsStore } from '@/stores/useWidgetsStore'

const props = defineProps<{
  widget: WidgetInstance
  configOpen: boolean
}>()

const emit = defineEmits<{
  closeConfig: []
}>()

const widgetsStore = useWidgetsStore()
const newTaskText = ref('')

const settings = computed<TodoSettings>(
  () => props.widget.settings as unknown as TodoSettings,
)

const items = computed<TodoItem[]>(() => settings.value.items ?? [])
const doneCount = computed(() => items.value.filter((t) => t.done).length)
const progressPct = computed(() =>
  items.value.length > 0 ? Math.round((doneCount.value / items.value.length) * 100) : 0,
)

function saveItems(nextItems: TodoItem[]) {
  widgetsStore.updateWidgetSettings(props.widget.id, { items: nextItems })
}

function addTask() {
  const text = newTaskText.value.trim()
  if (!text) return
  const next: TodoItem[] = [
    ...items.value,
    {
      id: `todo-${Date.now().toString(36)}`,
      text,
      done: false,
      createdAt: getTodayIso(),
    },
  ]
  saveItems(next)
  newTaskText.value = ''
}

function toggleTask(id: string) {
  saveItems(items.value.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
}

function removeTask(id: string) {
  saveItems(items.value.filter((t) => t.id !== id))
}

function clearCompleted() {
  saveItems(items.value.filter((t) => !t.done))
}

function setRollover(rollover: boolean) {
  widgetsStore.updateWidgetSettings(props.widget.id, { rolloverUnfinished: rollover })
}

// Handle midnight daily rollover or reset on mount
onMounted(() => {
  const today = getTodayIso()
  if (settings.value.lastActiveDate && settings.value.lastActiveDate !== today) {
    const nextItems = settings.value.rolloverUnfinished
      ? items.value.filter((t) => !t.done)
      : []
    widgetsStore.updateWidgetSettings(props.widget.id, {
      lastActiveDate: today,
      items: nextItems,
    })
  } else if (!settings.value.lastActiveDate) {
    widgetsStore.updateWidgetSettings(props.widget.id, { lastActiveDate: today })
  }
})
</script>

<template>
  <div class="flex flex-col gap-3 h-full">
    <!-- Header -->
    <div class="flex items-center justify-between gap-2 pr-14">
      <div class="flex items-center gap-2 min-w-0">
        <CheckSquare class="h-4 w-4 shrink-0 aether-accent-text" />
        <h2 class="text-sm font-semibold truncate">{{ widget.title }}</h2>
      </div>
      <span class="text-[11px] font-medium tabular-nums aether-text-muted shrink-0">
        {{ doneCount }}/{{ items.length }}
      </span>
    </div>

    <!-- Subtle Progress Bar -->
    <div class="h-1 w-full rounded-full bg-white/10 overflow-hidden">
      <div
        class="h-full rounded-full aether-accent-bg transition-all duration-300"
        :style="{ width: `${progressPct}%` }"
      />
    </div>

    <!-- Add Input -->
    <form class="flex items-center gap-1.5" @submit.prevent="addTask">
      <input
        v-model="newTaskText"
        type="text"
        placeholder="Add a task for today..."
        class="aether-input flex-1 rounded-xl px-3 py-2 text-xs"
      />
      <button
        type="submit"
        class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl aether-accent-bg text-[#0D1311] hover:opacity-90 transition-opacity cursor-pointer"
        aria-label="Add task"
      >
        <Plus class="h-4 w-4" />
      </button>
    </form>

    <!-- Task List -->
    <ul class="flex-1 flex flex-col gap-1.5 overflow-y-auto aether-scroll max-h-64 pr-0.5">
      <li
        v-for="task in items"
        :key="task.id"
        class="group/todo flex items-start gap-2.5 rounded-xl px-2.5 py-2 bg-[#161F1C]/60 hover:bg-[#1B2622]/80 border border-[#24332D] transition-colors"
      >
        <button
          type="button"
          class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer"
          :class="
            task.done
              ? 'aether-accent-bg border-transparent text-slate-950'
              : 'border-white/30 hover:border-white/60'
          "
          :aria-label="task.done ? 'Mark incomplete' : 'Mark complete'"
          @click="toggleTask(task.id)"
        >
          <Check v-if="task.done" class="h-3 w-3 stroke-[3]" />
        </button>

        <span
          class="flex-1 text-xs leading-relaxed break-words cursor-pointer select-none"
          :class="task.done ? 'line-through aether-text-muted opacity-70' : ''"
          @click="toggleTask(task.id)"
        >
          {{ task.text }}
        </span>

        <button
          type="button"
          class="opacity-0 group-hover/todo:opacity-100 p-0.5 rounded text-rose-300 hover:bg-rose-500/30 transition-all cursor-pointer shrink-0"
          aria-label="Delete task"
          @click="removeTask(task.id)"
        >
          <Trash2 class="h-3.5 w-3.5" />
        </button>
      </li>
    </ul>

    <p v-if="items.length === 0" class="text-xs aether-text-muted text-center py-4">
      All clear for today. Add your top priority above.
    </p>

    <!-- Footer action -->
    <div v-if="doneCount > 0" class="flex justify-end">
      <button
        type="button"
        class="text-[11px] aether-text-muted hover:text-[var(--aether-text)] transition-colors cursor-pointer"
        @click="clearCompleted"
      >
        Clear completed ({{ doneCount }})
      </button>
    </div>

    <!-- Inline Config -->
    <div
      v-if="configOpen"
      class="mt-auto pt-2.5 border-t border-white/15 flex items-center justify-between gap-2 text-xs"
    >
      <label class="inline-flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          :checked="settings.rolloverUnfinished"
          class="accent-[var(--aether-accent)]"
          @change="setRollover(($event.target as HTMLInputElement).checked)"
        />
        <span>Roll over unfinished tasks at midnight</span>
      </label>
      <button
        type="button"
        class="p-1 rounded hover:bg-white/10 cursor-pointer"
        @click="emit('closeConfig')"
      >
        <X class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>

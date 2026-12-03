<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { ArrowUpRight, Bookmark, CornerDownLeft, Globe, Search, X } from 'lucide-vue-next'
import type { SearchSettings, WidgetInstance } from '@/types/widgets'
import { useWidgetsStore } from '@/stores/useWidgetsStore'
import { useSearchBangs, type SearchEngineKey } from '@/composables/useSearchBangs'

const props = defineProps<{
  widget: WidgetInstance
  configOpen: boolean
}>()

const emit = defineEmits<{
  closeConfig: []
}>()

const widgetsStore = useWidgetsStore()
const { engines, parseQuery } = useSearchBangs()

const inputRef = ref<HTMLInputElement | null>(null)
const query = ref('')
const isFocused = ref(false)

const settings = computed<SearchSettings>(
  () => props.widget.settings as unknown as SearchSettings,
)

function updateSetting<K extends keyof SearchSettings>(key: K, value: SearchSettings[K]) {
  widgetsStore.updateWidgetSettings(props.widget.id, { [key]: value })
}

const parsed = computed(() => parseQuery(query.value, settings.value.defaultEngine))

const matchingBookmarks = computed(() => {
  const q = parsed.value.cleanQuery.toLowerCase()
  if (!q || parsed.value.hasExplicitBang) return []
  return widgetsStore.allBookmarks
    .filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.url.toLowerCase().includes(q) ||
        (b.folder && b.folder.toLowerCase().includes(q)),
    )
    .slice(0, 4)
})

function openDestination(url: string) {
  if (settings.value.openInNewTab) {
    window.open(url, '_blank', 'noopener,noreferrer')
  } else {
    window.location.assign(url)
  }
}

function handleSubmit() {
  if (!parsed.value.targetUrl) return
  openDestination(parsed.value.targetUrl)
}

function applyBang(bang: string) {
  const stripped = query.value.replace(/^!(g|ddg|gh|yt|w)\s*/i, '')
  query.value = `${bang} ${stripped}`
  inputRef.value?.focus()
}

// Global keyboard shortcuts: `/` or `Cmd/Ctrl + K` to focus search
useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null
  const isTyping =
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target?.isContentEditable

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    inputRef.value?.focus()
    inputRef.value?.select()
    return
  }

  if (event.key === '/' && !isTyping && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault()
    inputRef.value?.focus()
  }
})

onMounted(() => {
  if (settings.value.autoFocus) {
    inputRef.value?.focus()
  }
})
</script>

<template>
  <div class="flex flex-col justify-center gap-3 h-full">
    <form class="relative" @submit.prevent="handleSubmit">
      <div
        class="flex items-center gap-2.5 rounded-2xl px-3.5 py-3 aether-input transition-all"
        :class="isFocused ? 'border-[var(--aether-accent)] ring-2 ring-[rgb(var(--aether-accent-rgb)/0.25)]' : ''"
      >
        <Search class="h-4 w-4 shrink-0 aether-text-muted" />

        <!-- Live Engine / Direct URL Badge -->
        <span
          v-if="parsed.isDirectUrl"
          class="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300 shrink-0"
        >
          <Globe class="h-3 w-3" />
          URL
        </span>
        <span
          v-else
          class="inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-medium shrink-0"
          :class="parsed.engine.colorClass"
        >
          {{ parsed.engine.shortName }}
        </span>

        <input
          ref="inputRef"
          v-model="query"
          type="text"
          autocomplete="off"
          spellcheck="false"
          placeholder="Search the web, type !gh !yt !w !ddg, or filter bookmarks..."
          class="w-full bg-transparent text-sm sm:text-base outline-none placeholder:text-[var(--aether-text-muted)]"
          @focus="isFocused = true"
          @blur="isFocused = false"
        />

        <button
          v-if="query"
          type="button"
          class="p-1 rounded-full hover:bg-white/10 aether-text-muted hover:text-[var(--aether-text)] cursor-pointer"
          aria-label="Clear search"
          @click="query = ''; inputRef?.focus()"
        >
          <X class="h-3.5 w-3.5" />
        </button>

        <kbd
          v-else
          class="hidden sm:inline-flex items-center gap-0.5 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[11px] font-mono aether-text-muted shrink-0"
        >
          /
        </kbd>

        <button
          type="submit"
          class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl aether-accent-bg text-slate-950 hover:opacity-90 transition-opacity cursor-pointer"
          aria-label="Run search"
        >
          <CornerDownLeft class="h-4 w-4" />
        </button>
      </div>
    </form>

    <!-- Quick Bang Chips -->
    <div class="flex flex-wrap items-center gap-1.5 text-xs">
      <span class="aether-text-muted mr-1">Bangs:</span>
      <button
        v-for="eng in engines"
        :key="eng.key"
        type="button"
        class="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] hover:bg-white/15 transition-colors cursor-pointer"
        :class="parsed.engine.key === eng.key && parsed.hasExplicitBang ? 'border-[var(--aether-accent)] text-[var(--aether-accent)]' : 'aether-text-muted'"
        @click="applyBang(eng.bang)"
      >
        <span class="font-mono font-semibold">{{ eng.bang }}</span>
        <span>{{ eng.shortName }}</span>
      </button>
    </div>

    <!-- Instant Matching Bookmarks -->
    <div
      v-if="matchingBookmarks.length > 0"
      class="flex flex-col gap-1 pt-2 border-t border-white/10"
    >
      <span class="text-[11px] font-medium uppercase tracking-wider aether-text-muted">
        Matching Bookmarks
      </span>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <button
          v-for="bm in matchingBookmarks"
          :key="bm.id"
          type="button"
          class="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 bg-white/5 hover:bg-white/12 border border-white/10 text-left text-xs transition-colors cursor-pointer"
          @click="openDestination(bm.url)"
        >
          <span class="flex items-center gap-2 min-w-0">
            <Bookmark class="h-3.5 w-3.5 shrink-0 aether-accent-text" />
            <span class="truncate font-medium">{{ bm.title }}</span>
          </span>
          <ArrowUpRight class="h-3.5 w-3.5 shrink-0 aether-text-muted" />
        </button>
      </div>
    </div>

    <!-- Inline Widget Settings -->
    <div
      v-if="configOpen"
      class="mt-1 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs"
    >
      <label class="flex items-center gap-2">
        <span class="aether-text-muted">Default Engine</span>
        <select
          :value="settings.defaultEngine"
          class="aether-input rounded-lg px-2 py-1 text-xs"
          @change="
            updateSetting(
              'defaultEngine',
              ($event.target as HTMLSelectElement).value as SearchEngineKey,
            )
          "
        >
          <option v-for="eng in engines" :key="eng.key" :value="eng.key" class="bg-slate-900 text-white">
            {{ eng.name }} ({{ eng.bang }})
          </option>
        </select>
      </label>

      <div class="flex items-center gap-4">
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            :checked="settings.autoFocus"
            class="accent-[var(--aether-accent)]"
            @change="updateSetting('autoFocus', ($event.target as HTMLInputElement).checked)"
          />
          <span>Auto-focus</span>
        </label>
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            :checked="settings.openInNewTab"
            class="accent-[var(--aether-accent)]"
            @change="updateSetting('openInNewTab', ($event.target as HTMLInputElement).checked)"
          />
          <span>New tab</span>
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
  </div>
</template>

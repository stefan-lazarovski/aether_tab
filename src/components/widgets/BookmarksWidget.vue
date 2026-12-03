<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Bookmark, Check, Pencil, Plus, Trash2, X } from 'lucide-vue-next'
import type { BookmarkItem, BookmarksSettings, WidgetInstance } from '@/types/widgets'
import { useWidgetsStore } from '@/stores/useWidgetsStore'

const props = defineProps<{
  widget: WidgetInstance
  configOpen: boolean
}>()

const emit = defineEmits<{
  closeConfig: []
}>()

const widgetsStore = useWidgetsStore()

const settings = computed<BookmarksSettings>(
  () => props.widget.settings as unknown as BookmarksSettings,
)

const items = computed<BookmarkItem[]>(() => settings.value.items ?? [])

const activeFolder = ref<string>('All')
const failedIcons = ref<Record<string, boolean>>({})
const showForm = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  title: '',
  url: '',
  folder: '',
})

const folders = computed<string[]>(() => {
  const set = new Set<string>()
  for (const item of items.value) {
    const folder = item.folder?.trim()
    if (folder) set.add(folder)
  }
  return Array.from(set)
})

const filteredItems = computed<BookmarkItem[]>(() => {
  if (activeFolder.value === 'All') return items.value
  return items.value.filter((i) => (i.folder?.trim() || '') === activeFolder.value)
})

function extractDomain(rawUrl: string): string | null {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
    return new URL(normalized).hostname
  } catch {
    return null
  }
}

function getFaviconUrl(rawUrl: string): string | null {
  const domain = extractDomain(rawUrl)
  if (!domain) return null
  return `https://icons.duckduckgo.com/ip3/${domain}.ico`
}

function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim()
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

function saveItems(nextItems: BookmarkItem[]) {
  widgetsStore.updateWidgetSettings(props.widget.id, { items: nextItems })
}

function openAddForm() {
  editingId.value = null
  form.title = ''
  form.url = ''
  form.folder = activeFolder.value === 'All' ? '' : activeFolder.value
  showForm.value = true
}

function openEditForm(item: BookmarkItem) {
  editingId.value = item.id
  form.title = item.title
  form.url = item.url
  form.folder = item.folder ?? ''
  showForm.value = true
}

function cancelForm() {
  showForm.value = false
  editingId.value = null
}

function submitForm() {
  const cleanUrl = normalizeUrl(form.url)
  if (!cleanUrl) return
  const cleanTitle = form.title.trim() || extractDomain(cleanUrl) || cleanUrl
  const cleanFolder = form.folder.trim() || undefined

  if (editingId.value) {
    const next = items.value.map((item) =>
      item.id === editingId.value
        ? { ...item, title: cleanTitle, url: cleanUrl, folder: cleanFolder }
        : item,
    )
    saveItems(next)
  } else {
    const next: BookmarkItem[] = [
      ...items.value,
      {
        id: `bm-${Date.now().toString(36)}`,
        title: cleanTitle,
        url: cleanUrl,
        folder: cleanFolder,
      },
    ]
    saveItems(next)
  }
  cancelForm()
}

function removeBookmark(id: string) {
  saveItems(items.value.filter((i) => i.id !== id))
}

function setLayout(layout: 'grid' | 'compact') {
  widgetsStore.updateWidgetSettings(props.widget.id, { layout })
}
</script>

<template>
  <div class="flex flex-col gap-3 h-full">
    <!-- Header -->
    <div class="flex items-center justify-between gap-2 pr-16">
      <div class="flex items-center gap-2 min-w-0">
        <Bookmark class="h-4 w-4 shrink-0 aether-accent-text" />
        <h2 class="text-sm font-semibold truncate">{{ widget.title }}</h2>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 text-xs font-medium transition-colors cursor-pointer shrink-0"
        @click="openAddForm"
      >
        <Plus class="h-3.5 w-3.5" />
        Add
      </button>
    </div>

    <!-- Folder Filter Pills -->
    <div v-if="folders.length > 0" class="flex items-center gap-1.5 overflow-x-auto aether-scroll pb-0.5">
      <button
        v-for="folder in ['All', ...folders]"
        :key="folder"
        type="button"
        class="rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer shrink-0"
        :class="
          activeFolder === folder
            ? 'aether-accent-bg text-[#0D1311] font-semibold'
            : 'bg-white/8 aether-text-muted hover:bg-white/15'
        "
        @click="activeFolder = folder"
      >
        {{ folder }}
      </button>
    </div>

    <!-- Add / Edit Bookmark Inline Form -->
    <form
      v-if="showForm"
      class="rounded-xl bg-black/25 border border-white/15 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs"
      @submit.prevent="submitForm"
    >
      <input
        v-model="form.title"
        type="text"
        placeholder="Title (e.g. GitHub)"
        class="aether-input rounded-lg px-2.5 py-1.5 text-xs"
      />
      <input
        v-model="form.url"
        type="text"
        required
        placeholder="https://example.com"
        class="aether-input rounded-lg px-2.5 py-1.5 text-xs"
      />
      <div class="flex items-center gap-1.5">
        <input
          v-model="form.folder"
          type="text"
          placeholder="Folder (optional)"
          class="aether-input rounded-lg px-2.5 py-1.5 text-xs w-full"
        />
        <button
          type="submit"
          class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg aether-accent-bg text-slate-950 cursor-pointer"
          title="Save bookmark"
        >
          <Check class="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          title="Cancel"
          @click="cancelForm"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>
    </form>

    <!-- Bookmarks Grid / Compact List -->
    <div
      class="grid gap-2 overflow-y-auto aether-scroll pr-0.5"
      :class="
        settings.layout === 'compact'
          ? 'grid-cols-2 sm:grid-cols-3'
          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-3'
      "
    >
      <div
        v-for="item in filteredItems"
        :key="item.id"
        class="group/bm relative flex items-center gap-2.5 rounded-xl border border-[#24332D] bg-[#161F1C]/58 hover:bg-[#1B2622]/85 hover:border-[#2B3C36] transition-all"
        :class="settings.layout === 'compact' ? 'px-2.5 py-2' : 'p-2.5'"
      >
        <a
          :href="item.url"
          class="flex items-center gap-2.5 min-w-0 flex-1"
          rel="noopener noreferrer"
        >
          <div
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D1311]/75 border border-[#24332D] overflow-hidden"
          >
            <img
              v-if="getFaviconUrl(item.url) && !failedIcons[item.id]"
              :src="getFaviconUrl(item.url)!"
              :alt="item.title"
              width="20"
              height="20"
              loading="lazy"
              class="h-5 w-5 object-contain"
              @error="failedIcons[item.id] = true"
            />
            <span v-else class="text-xs font-bold uppercase aether-accent-text">
              {{ item.title.slice(0, 1) }}
            </span>
          </div>

          <div class="min-w-0 flex-1">
            <p class="text-xs font-medium truncate">{{ item.title }}</p>
            <p v-if="settings.layout !== 'compact'" class="text-[11px] aether-text-muted truncate">
              {{ extractDomain(item.url) ?? item.url }}
            </p>
          </div>
        </a>

        <!-- Hover Edit / Delete Actions -->
        <div
          class="absolute right-1.5 top-1.5 flex items-center gap-0.5 opacity-0 group-hover/bm:opacity-100 transition-opacity bg-black/55 backdrop-blur-md rounded-lg p-0.5 border border-white/10"
        >
          <button
            type="button"
            class="p-1 rounded hover:bg-white/20 text-white/80 hover:text-white cursor-pointer"
            title="Edit link"
            @click.prevent.stop="openEditForm(item)"
          >
            <Pencil class="h-3 w-3" />
          </button>
          <button
            type="button"
            class="p-1 rounded hover:bg-rose-500/40 text-rose-300 cursor-pointer"
            title="Delete link"
            @click.prevent.stop="removeBookmark(item.id)"
          >
            <Trash2 class="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>

    <p v-if="filteredItems.length === 0" class="text-xs aether-text-muted text-center py-4">
      No bookmarks yet. Click Add to pin your favorite links.
    </p>

    <!-- Inline Config -->
    <div
      v-if="configOpen"
      class="mt-auto pt-2.5 border-t border-white/15 flex items-center justify-between text-xs"
    >
      <div class="flex items-center gap-2">
        <span class="aether-text-muted">Style:</span>
        <button
          type="button"
          class="px-2 py-0.5 rounded-md cursor-pointer"
          :class="settings.layout === 'grid' ? 'aether-accent-bg text-slate-950 font-medium' : 'bg-white/10'"
          @click="setLayout('grid')"
        >
          Detailed
        </button>
        <button
          type="button"
          class="px-2 py-0.5 rounded-md cursor-pointer"
          :class="settings.layout === 'compact' ? 'aether-accent-bg text-slate-950 font-medium' : 'bg-white/10'"
          @click="setLayout('compact')"
        >
          Compact
        </button>
      </div>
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

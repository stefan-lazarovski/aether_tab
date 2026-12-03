<script setup lang="ts">
import { computed } from 'vue'
import { Download, Eye, FileText, Pencil, X } from 'lucide-vue-next'
import type { NotesSettings, WidgetInstance } from '@/types/widgets'
import { useWidgetsStore } from '@/stores/useWidgetsStore'

const props = defineProps<{
  widget: WidgetInstance
  configOpen: boolean
}>()

const emit = defineEmits<{
  closeConfig: []
}>()

const widgetsStore = useWidgetsStore()

const settings = computed<NotesSettings>(
  () => props.widget.settings as unknown as NotesSettings,
)

const content = computed({
  get: () => settings.value.content ?? '',
  set: (val: string) => widgetsStore.updateWidgetSettings(props.widget.id, { content: val }),
})

const previewMode = computed({
  get: () => Boolean(settings.value.previewMode),
  set: (val: boolean) =>
    widgetsStore.updateWidgetSettings(props.widget.id, { previewMode: val }),
})

const wordCount = computed(() => {
  const trimmed = content.value.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
})

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderInline(line: string): string {
  return escapeHtml(line)
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-white/12 font-mono text-[11px]">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>')
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" class="underline aether-accent-text hover:opacity-80">$1</a>',
    )
}

/**
 * Lightweight, safe Markdown-to-HTML renderer (zero external deps for tiny bundle size).
 */
const renderedMarkdown = computed(() => {
  const lines = content.value.split('\n')
  const html: string[] = []
  let inList = false

  const closeList = () => {
    if (inList) {
      html.push('</ul>')
      inList = false
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    if (!line.trim()) {
      closeList()
      html.push('<div class="h-2"></div>')
      continue
    }

    if (line.startsWith('### ')) {
      closeList()
      html.push(`<h3 class="text-sm font-semibold mt-1">${renderInline(line.slice(4))}</h3>`)
    } else if (line.startsWith('## ')) {
      closeList()
      html.push(`<h2 class="text-base font-semibold mt-1">${renderInline(line.slice(3))}</h2>`)
    } else if (line.startsWith('# ')) {
      closeList()
      html.push(`<h1 class="text-lg font-bold mt-1">${renderInline(line.slice(2))}</h1>`)
    } else if (line.startsWith('> ')) {
      closeList()
      html.push(
        `<blockquote class="border-l-2 border-[var(--aether-accent)] pl-3 py-0.5 italic aether-text-muted">${renderInline(line.slice(2))}</blockquote>`,
      )
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        html.push('<ul class="list-disc pl-5 space-y-1">')
        inList = true
      }
      html.push(`<li>${renderInline(line.replace(/^[-*]\s+/, ''))}</li>`)
    } else {
      closeList()
      html.push(`<p class="leading-relaxed">${renderInline(line)}</p>`)
    }
  }

  closeList()
  return html.join('')
})

function exportMarkdown() {
  const blob = new Blob([content.value], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const dateTag = new Date().toISOString().slice(0, 10)
  link.href = url
  link.download = `utilidor-notes-${dateTag}.md`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="flex flex-col gap-2.5 h-full">
    <!-- Header -->
    <div class="flex items-center justify-between gap-2 pr-16">
      <div class="flex items-center gap-2 min-w-0">
        <FileText class="h-4 w-4 shrink-0 aether-accent-text" />
        <h2 class="text-sm font-semibold truncate">{{ widget.title }}</h2>
      </div>

      <div class="flex items-center gap-1">
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer"
          :class="
            previewMode
              ? 'aether-accent-bg text-[#0D1311] font-semibold'
              : 'bg-white/10 hover:bg-white/20'
          "
          @click="previewMode = !previewMode"
        >
          <Pencil v-if="previewMode" class="h-3 w-3" />
          <Eye v-else class="h-3 w-3" />
          {{ previewMode ? 'Edit' : 'Preview' }}
        </button>

        <button
          type="button"
          class="inline-flex items-center justify-center h-6 w-6 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
          title="Export as .md"
          aria-label="Export notes as Markdown"
          @click="exportMarkdown"
        >
          <Download class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <!-- Editor or Preview -->
    <textarea
      v-if="!previewMode"
      v-model="content"
      placeholder="Write quick notes in Markdown... Auto-saved locally."
      class="aether-input aether-scroll flex-1 min-h-[130px] w-full resize-none rounded-xl p-3 text-xs sm:text-sm leading-relaxed font-mono"
    />

    <div
      v-else
      class="aether-scroll flex-1 min-h-[130px] overflow-y-auto rounded-xl bg-[#0D1311]/55 border border-[#24332D] p-3 text-xs sm:text-sm space-y-1.5"
      v-html="renderedMarkdown"
    />

    <!-- Footer metadata -->
    <div class="flex items-center justify-between text-[11px] aether-text-muted">
      <span>Auto-saved locally</span>
      <span class="tabular-nums">{{ wordCount }} words</span>
    </div>

    <!-- Inline Config -->
    <div
      v-if="configOpen"
      class="pt-2 border-t border-white/15 flex items-center justify-between text-xs"
    >
      <button
        type="button"
        class="text-rose-300 hover:text-rose-200 cursor-pointer"
        @click="content = ''"
      >
        Clear scratchpad
      </button>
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

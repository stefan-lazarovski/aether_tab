import { defineStore } from 'pinia'
import type {
  BookmarksSettings,
  ClockSettings,
  NotesSettings,
  SearchSettings,
  TodoSettings,
  WeatherSettings,
  WidgetCatalogEntry,
  WidgetInstance,
  WidgetType,
} from '@/types/widgets'

export function getTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const WIDGET_CATALOG: WidgetCatalogEntry[] = [
  {
    type: 'clock',
    title: 'Clock & Pomodoro',
    description: 'Adaptive clock, personal greeting, and built-in Pomodoro focus timer.',
    defaultColSpan: 2,
    defaultRowSpan: 1,
    minColSpan: 1,
    maxColSpan: 3,
    minRowSpan: 1,
    maxRowSpan: 2,
  },
  {
    type: 'search',
    title: 'Omni-Search',
    description: 'Keyboard-first search bar with !g, !gh, !yt, !w, !ddg bangs & bookmark filter.',
    defaultColSpan: 2,
    defaultRowSpan: 1,
    minColSpan: 1,
    maxColSpan: 3,
    minRowSpan: 1,
    maxRowSpan: 1,
  },
  {
    type: 'bookmarks',
    title: 'Speed Dial',
    description: 'Quick-launch bookmarks with automatic favicon fetching and instant editing.',
    defaultColSpan: 2,
    defaultRowSpan: 1,
    minColSpan: 1,
    maxColSpan: 3,
    minRowSpan: 1,
    maxRowSpan: 2,
  },
  {
    type: 'weather',
    title: 'Weather Pulse',
    description: 'Current conditions and 3-day forecast powered by Open-Meteo (no API key).',
    defaultColSpan: 1,
    defaultRowSpan: 1,
    minColSpan: 1,
    maxColSpan: 2,
    minRowSpan: 1,
    maxRowSpan: 2,
  },
  {
    type: 'todo',
    title: 'Daily Tasks',
    description: 'Lightweight micro-tracker with optional midnight rollover for unfinished items.',
    defaultColSpan: 1,
    defaultRowSpan: 2,
    minColSpan: 1,
    maxColSpan: 2,
    minRowSpan: 1,
    maxRowSpan: 2,
  },
  {
    type: 'notes',
    title: 'Scratchpad',
    description: 'Auto-saving Markdown notes with live preview and one-click .md export.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    minColSpan: 1,
    maxColSpan: 3,
    minRowSpan: 1,
    maxRowSpan: 2,
  },
]

export function getCatalogEntry(type: WidgetType): WidgetCatalogEntry {
  return WIDGET_CATALOG.find((c) => c.type === type) ?? WIDGET_CATALOG[0]!
}

export function createDefaultWidgetSettings(type: WidgetType): Record<string, unknown> {
  const today = getTodayIso()
  switch (type) {
    case 'clock': {
      const s: ClockSettings = {
        use24Hour: true,
        showSeconds: false,
        showDate: true,
        greetingName: 'Explorer',
        pomodoroFocusMin: 25,
        pomodoroBreakMin: 5,
      }
      return s as unknown as Record<string, unknown>
    }
    case 'search': {
      const s: SearchSettings = {
        defaultEngine: 'g',
        autoFocus: true,
        openInNewTab: false,
      }
      return s as unknown as Record<string, unknown>
    }
    case 'bookmarks': {
      const s: BookmarksSettings = {
        layout: 'grid',
        items: [
          { id: 'bm-1', title: 'GitHub', url: 'https://github.com', folder: 'Dev' },
          { id: 'bm-2', title: 'Vue Docs', url: 'https://vuejs.org', folder: 'Dev' },
          { id: 'bm-3', title: 'MDN Web', url: 'https://developer.mozilla.org', folder: 'Dev' },
          { id: 'bm-4', title: 'YouTube', url: 'https://youtube.com', folder: 'Media' },
          { id: 'bm-5', title: 'Hacker News', url: 'https://news.ycombinator.com', folder: 'Read' },
          { id: 'bm-6', title: 'Wikipedia', url: 'https://wikipedia.org', folder: 'Read' },
        ],
      }
      return s as unknown as Record<string, unknown>
    }
    case 'todo': {
      const s: TodoSettings = {
        rolloverUnfinished: true,
        lastActiveDate: today,
        items: [
          { id: 'todo-1', text: 'Press / to jump straight into Omni-Search', done: false, createdAt: today },
          { id: 'todo-2', text: 'Try !gh vue or !yt lo-fi in the search bar', done: false, createdAt: today },
          { id: 'todo-3', text: 'Customize background & layout via Settings', done: false, createdAt: today },
        ],
      }
      return s as unknown as Record<string, unknown>
    }
    case 'notes': {
      const s: NotesSettings = {
        content:
          '# Quick Scratchpad\n\n- Capture **ideas**, snippets, or meeting notes instantly.\n- Toggle *Preview* to render Markdown.\n- Export anytime as `.md`.\n\n> Everything stays local in your browser.',
        previewMode: false,
      }
      return s as unknown as Record<string, unknown>
    }
    case 'weather': {
      const s: WeatherSettings = {
        unit: 'C',
        useGeolocation: false,
        cityName: 'Zurich',
        latitude: 47.3769,
        longitude: 8.5417,
      }
      return s as unknown as Record<string, unknown>
    }
  }
}

export function createDefaultWidgets(): WidgetInstance[] {
  return [
    {
      id: 'w-clock-1',
      type: 'clock',
      title: 'Clock & Focus',
      position: { col: 1, row: 1, colSpan: 2, rowSpan: 1 },
      settings: createDefaultWidgetSettings('clock'),
    },
    {
      id: 'w-weather-1',
      type: 'weather',
      title: 'Weather Pulse',
      position: { col: 3, row: 1, colSpan: 1, rowSpan: 1 },
      settings: createDefaultWidgetSettings('weather'),
    },
    {
      id: 'w-search-1',
      type: 'search',
      title: 'Omni-Search',
      position: { col: 1, row: 2, colSpan: 3, rowSpan: 1 },
      settings: createDefaultWidgetSettings('search'),
    },
    {
      id: 'w-bookmarks-1',
      type: 'bookmarks',
      title: 'Speed Dial',
      position: { col: 1, row: 3, colSpan: 2, rowSpan: 1 },
      settings: createDefaultWidgetSettings('bookmarks'),
    },
    {
      id: 'w-todo-1',
      type: 'todo',
      title: 'Daily Tasks',
      position: { col: 3, row: 3, colSpan: 1, rowSpan: 2 },
      settings: createDefaultWidgetSettings('todo'),
    },
    {
      id: 'w-notes-1',
      type: 'notes',
      title: 'Scratchpad',
      position: { col: 1, row: 4, colSpan: 2, rowSpan: 1 },
      settings: createDefaultWidgetSettings('notes'),
    },
  ]
}

interface WidgetsState {
  widgets: WidgetInstance[]
}

export const useWidgetsStore = defineStore('widgets', {
  state: (): WidgetsState => ({
    widgets: createDefaultWidgets(),
  }),

  getters: {
    allBookmarks(state): Array<{ id: string; title: string; url: string; folder?: string }> {
      const result: Array<{ id: string; title: string; url: string; folder?: string }> = []
      for (const w of state.widgets) {
        if (w.type === 'bookmarks') {
          const items = (w.settings as unknown as BookmarksSettings).items
          if (Array.isArray(items)) {
            result.push(...items)
          }
        }
      }
      return result
    },
  },

  actions: {
    addWidget(type: WidgetType): WidgetInstance {
      const entry = getCatalogEntry(type)
      const instance: WidgetInstance = {
        id: `w-${type}-${Date.now().toString(36)}`,
        type,
        title: entry.title,
        position: {
          col: 1,
          row: this.widgets.length + 1,
          colSpan: entry.defaultColSpan,
          rowSpan: entry.defaultRowSpan,
        },
        settings: createDefaultWidgetSettings(type),
      }
      this.widgets.push(instance)
      return instance
    },

    removeWidget(id: string) {
      const idx = this.widgets.findIndex((w) => w.id === id)
      if (idx !== -1) {
        this.widgets.splice(idx, 1)
      }
    },

    updateWidgetSettings(id: string, patch: Record<string, unknown>) {
      const widget = this.widgets.find((w) => w.id === id)
      if (widget) {
        widget.settings = { ...widget.settings, ...patch }
      }
    },

    updateWidgetTitle(id: string, title: string) {
      const widget = this.widgets.find((w) => w.id === id)
      if (widget) {
        widget.title = title
      }
    },

    resizeWidget(id: string, colSpan: number, rowSpan: number) {
      const widget = this.widgets.find((w) => w.id === id)
      if (!widget) return
      const entry = getCatalogEntry(widget.type)
      widget.position.colSpan = Math.min(entry.maxColSpan, Math.max(entry.minColSpan, colSpan))
      widget.position.rowSpan = Math.min(entry.maxRowSpan, Math.max(entry.minRowSpan, rowSpan))
    },

    reorderWidgets(fromId: string, toId: string) {
      if (fromId === toId) return
      const fromIdx = this.widgets.findIndex((w) => w.id === fromId)
      const toIdx = this.widgets.findIndex((w) => w.id === toId)
      if (fromIdx === -1 || toIdx === -1) return
      const [moved] = this.widgets.splice(fromIdx, 1)
      if (moved) {
        this.widgets.splice(toIdx, 0, moved)
      }
    },

    replaceAllWidgets(next: WidgetInstance[]) {
      this.widgets = next
    },

    resetWidgets() {
      this.widgets = createDefaultWidgets()
    },
  },
})

export type WidgetType = 'clock' | 'search' | 'bookmarks' | 'todo' | 'notes' | 'weather'

export type FocusProfileId = 'all' | 'deep-work' | 'morning' | 'chill'

export type AccentColorId = 'sky' | 'violet' | 'emerald' | 'amber' | 'rose' | 'cyan'

export type GradientThemeId = 'auto' | 'aurora' | 'sunset' | 'midnight' | 'forest' | 'ocean'

export type WeatherSceneId = 'rainy-forest' | 'storm' | 'clear-day' | 'clear-night' | 'snow'

export interface GridPosition {
  col: number
  row: number
  colSpan: number
  rowSpan: number
}

export interface BookmarkItem {
  id: string
  title: string
  url: string
  folder?: string
}

export interface TodoItem {
  id: string
  text: string
  done: boolean
  createdAt: string // YYYY-MM-DD
}

export interface ClockSettings {
  use24Hour: boolean
  showSeconds: boolean
  showDate: boolean
  greetingName: string
  pomodoroFocusMin: number
  pomodoroBreakMin: number
}

export interface SearchSettings {
  defaultEngine: 'g' | 'ddg' | 'gh' | 'yt' | 'w'
  autoFocus: boolean
  openInNewTab: boolean
}

export interface BookmarksSettings {
  layout: 'grid' | 'compact'
  items: BookmarkItem[]
}

export interface TodoSettings {
  rolloverUnfinished: boolean
  lastActiveDate: string // YYYY-MM-DD
  items: TodoItem[]
}

export interface NotesSettings {
  content: string
  previewMode: boolean
}

export interface WeatherSettings {
  unit: 'C' | 'F'
  useGeolocation: boolean
  cityName: string
  latitude: number
  longitude: number
}

export interface WidgetInstance {
  id: string
  type: WidgetType
  title: string
  position: GridPosition
  settings: Record<string, unknown>
}

export interface BackgroundConfig {
  mode: 'weather' | 'gradient' | 'image' | 'solid'
  weatherOverride: WeatherSceneId | 'auto'
  gradientTheme: GradientThemeId
  sourceUrl: string
  solidColor: string
  blurPx: number // 0 to 24
  dimOpacity: number // 0.0 to 0.75
  hasUploadedImage: boolean
}

export interface SettingsState {
  background: BackgroundConfig
  accentColor: AccentColorId
  glassBlurPx: number // 8 to 32 for frosted glass cards
  glassOpacity: number // 0.25 to 0.75
  activeProfile: FocusProfileId
  surfaceTone: 'dark' | 'light'
  autoContrast: boolean
}

export interface WidgetCatalogEntry {
  type: WidgetType
  title: string
  description: string
  defaultColSpan: number
  defaultRowSpan: number
  minColSpan: number
  maxColSpan: number
  minRowSpan: number
  maxRowSpan: number
}

export interface FocusProfileDefinition {
  id: FocusProfileId
  label: string
  description: string
  visibleTypes: WidgetType[]
  suggestedGradient?: GradientThemeId
}

export interface AetherTabBackup {
  version: 1
  exportedAt: string
  settings: SettingsState
  widgets: WidgetInstance[]
}

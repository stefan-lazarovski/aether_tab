import { defineStore } from 'pinia'
import type {
  AccentColorId,
  BackgroundConfig,
  FocusProfileDefinition,
  FocusProfileId,
  GradientThemeId,
  SettingsState,
  WeatherSceneId,
} from '@/types/widgets'

export interface AccentPalette {
  id: AccentColorId
  label: string
  hex: string
  rgb: string
  softHex: string
}

export const ACCENT_PALETTES: AccentPalette[] = [
  { id: 'emerald', label: 'Emerald', hex: '#34D399', rgb: '52 211 153', softHex: '#6ee7b7' },
  { id: 'sky', label: 'Sky', hex: '#38bdf8', rgb: '56 189 248', softHex: '#7dd3fc' },
  { id: 'cyan', label: 'Cyan', hex: '#22d3ee', rgb: '34 211 238', softHex: '#67e8f9' },
  { id: 'violet', label: 'Violet', hex: '#a78bfa', rgb: '167 139 250', softHex: '#c4b5fd' },
  { id: 'amber', label: 'Amber', hex: '#fbbf24', rgb: '251 191 36', softHex: '#fcd34d' },
  { id: 'rose', label: 'Rose', hex: '#fb7185', rgb: '251 113 133', softHex: '#fda4af' },
]

export const FOCUS_PROFILES: FocusProfileDefinition[] = [
  {
    id: 'all',
    label: 'Dashboard',
    description: 'All active widgets in your personalized workspace',
    visibleTypes: ['clock', 'search', 'bookmarks', 'todo', 'notes', 'weather'],
  },
  {
    id: 'deep-work',
    label: 'Deep Work',
    description: 'Minimalist focus with clock, tasks, and scratchpad',
    visibleTypes: ['clock', 'todo', 'notes'],
    suggestedGradient: 'midnight',
  },
  {
    id: 'morning',
    label: 'Morning Briefing',
    description: 'Start your day with clock, search, weather, and tasks',
    visibleTypes: ['clock', 'search', 'weather', 'todo'],
    suggestedGradient: 'auto',
  },
  {
    id: 'chill',
    label: 'Chill / Quick Nav',
    description: 'Clean ambient canvas with clock, search, and speed dial',
    visibleTypes: ['clock', 'search', 'bookmarks'],
    suggestedGradient: 'aurora',
  },
]

export const CURATED_WALLPAPERS = [
  { id: 'cover1', label: 'Alpine Mist', url: './images/cover1.webp' },
  { id: 'cover2', label: 'Dusk Horizon', url: './images/cover2.webp' },
  { id: 'cover3', label: 'Serene Canopy', url: './images/cover3.webp' },
  { id: 'cover4', label: 'Golden Peaks', url: './images/cover4.webp' },
  { id: 'cover5', label: 'Quiet Coast', url: './images/cover5.webp' },
  { id: 'cover6', label: 'Twilight Valley', url: './images/cover6.webp' },
]

export function createDefaultSettings(): SettingsState {
  return {
    background: {
      mode: 'weather',
      weatherOverride: 'auto',
      gradientTheme: 'midnight',
      sourceUrl: './images/weather/rainy-forest.jpg',
      solidColor: '#0D1311',
      blurPx: 2,
      dimOpacity: 0.42,
      hasUploadedImage: false,
    },
    accentColor: 'emerald',
    glassBlurPx: 22,
    glassOpacity: 0.56,
    activeProfile: 'all',
    surfaceTone: 'dark',
    autoContrast: false,
  }
}

export const useSettingsStore = defineStore('settings', {
  state: (): SettingsState => createDefaultSettings(),

  getters: {
    activeAccentPalette(state): AccentPalette {
      return ACCENT_PALETTES.find((p) => p.id === state.accentColor) ?? ACCENT_PALETTES[0]!
    },
    activeProfileDef(state): FocusProfileDefinition {
      return FOCUS_PROFILES.find((p) => p.id === state.activeProfile) ?? FOCUS_PROFILES[0]!
    },
  },

  actions: {
    updateBackground(patch: Partial<BackgroundConfig>) {
      this.background = { ...this.background, ...patch }
    },
    setWeatherOverride(override: WeatherSceneId | 'auto') {
      this.background.mode = 'weather'
      this.background.weatherOverride = override
    },
    setGradientTheme(theme: GradientThemeId) {
      this.background.mode = 'gradient'
      this.background.gradientTheme = theme
    },
    setAccentColor(accent: AccentColorId) {
      this.accentColor = accent
    },
    setActiveProfile(profile: FocusProfileId) {
      this.activeProfile = profile
    },
    setSurfaceTone(tone: 'dark' | 'light') {
      this.surfaceTone = tone
    },
    applySettings(next: Partial<SettingsState>) {
      const defaults = createDefaultSettings()
      this.$patch({
        ...defaults,
        ...next,
        background: {
          ...defaults.background,
          ...(next.background ?? {}),
        },
      })
    },
    resetSettings() {
      this.$patch(createDefaultSettings())
    },
  },
})

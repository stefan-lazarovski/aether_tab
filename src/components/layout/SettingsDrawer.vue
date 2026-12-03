<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import {
  Check,
  CloudRain,
  Download,
  Image as ImageIcon,
  Layers,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-vue-next'
import utilidorLogo from '@/assets/images/utilidor.png'
import {
  ACCENT_PALETTES,
  CURATED_WALLPAPERS,
  useSettingsStore,
} from '@/stores/useSettingsStore'
import { WIDGET_CATALOG, useWidgetsStore } from '@/stores/useWidgetsStore'
import { useWallpaper } from '@/composables/useWallpaper'
import { useWeatherAtmosphere } from '@/composables/useWeatherAtmosphere'
import type { UtilidorBackup, GradientThemeId, WidgetType } from '@/types/widgets'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const settingsStore = useSettingsStore()
const widgetsStore = useWidgetsStore()
const { uploadedImageUrl, saveUploadedFile, clearUploadedWallpaper } = useWallpaper()
const { scenes: weatherScenes, activeLiveScene, liveConditionLabel } = useWeatherAtmosphere()

type DrawerTab = 'widgets' | 'background' | 'theme' | 'backup'
const activeTab = ref<DrawerTab>('background')

const customImageUrl = ref(settingsStore.background.sourceUrl)
const statusMessage = ref<string | null>(null)
const confirmReset = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)
const importInputRef = ref<HTMLInputElement | null>(null)

const GRADIENT_THEMES: Array<{ id: GradientThemeId; label: string; preview: string }> = [
  { id: 'auto', label: 'Time of Day', preview: 'linear-gradient(135deg, #3a2449, #103259, #fb923c)' },
  { id: 'aurora', label: 'Aurora', preview: 'linear-gradient(135deg, #07131e, #0d9488, #6366f1)' },
  { id: 'sunset', label: 'Sunset', preview: 'linear-gradient(135deg, #1a102b, #be185d, #f59e0b)' },
  { id: 'midnight', label: 'Midnight', preview: 'linear-gradient(135deg, #05070e, #1e293b, #312e81)' },
  { id: 'forest', label: 'Forest', preview: 'linear-gradient(135deg, #071512, #065f46, #0d9488)' },
  { id: 'ocean', label: 'Ocean', preview: 'linear-gradient(135deg, #061326, #0369a1, #22d3ee)' },
]

const SOLID_PRESETS = ['#0D1311', '#161F1C', '#0b101b', '#14171f', '#111827', '#1e293b']

function flashStatus(msg: string) {
  statusMessage.value = msg
  setTimeout(() => {
    if (statusMessage.value === msg) statusMessage.value = null
  }, 3200)
}

function countWidgetsOfType(type: WidgetType): number {
  return widgetsStore.widgets.filter((w) => w.type === type).length
}

function addWidgetFromCatalog(type: WidgetType) {
  widgetsStore.addWidget(type)
  flashStatus(`Added ${type} widget to workspace`)
}

function applyImageUrl() {
  const url = customImageUrl.value.trim()
  if (!url) return
  settingsStore.updateBackground({
    mode: 'image',
    sourceUrl: url,
    hasUploadedImage: false,
  })
  flashStatus('Wallpaper URL applied')
}

function selectCuratedWallpaper(url: string) {
  customImageUrl.value = url
  settingsStore.updateBackground({
    mode: 'image',
    sourceUrl: url,
    hasUploadedImage: false,
  })
}

async function handleImageUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    flashStatus('Please select a valid image file')
    return
  }
  try {
    await saveUploadedFile(file)
    settingsStore.updateBackground({
      mode: 'image',
      hasUploadedImage: true,
    })
    flashStatus('Custom wallpaper saved offline in IndexedDB')
  } catch {
    flashStatus('Could not store image locally')
  } finally {
    input.value = ''
  }
}

async function removeUploadedImage() {
  await clearUploadedWallpaper()
  settingsStore.updateBackground({ hasUploadedImage: false })
  flashStatus('Uploaded wallpaper cleared')
}

function exportBackup() {
  const backup: UtilidorBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: JSON.parse(JSON.stringify(settingsStore.$state)),
    widgets: JSON.parse(JSON.stringify(widgetsStore.widgets)),
  }
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `utilidor-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
  flashStatus('Backup JSON downloaded')
}

async function handleImportBackup(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  try {
    const text = await file.text()
    const parsed = JSON.parse(text) as Partial<UtilidorBackup>
    if (!parsed || !Array.isArray(parsed.widgets) || !parsed.settings) {
      throw new Error('Invalid backup structure')
    }
    settingsStore.applySettings(parsed.settings)
    widgetsStore.replaceAllWidgets(parsed.widgets)
    customImageUrl.value = settingsStore.background.sourceUrl
    flashStatus('Configuration restored from backup')
  } catch {
    flashStatus('Invalid JSON backup file')
  } finally {
    input.value = ''
  }
}

async function handleResetAll() {
  if (!confirmReset.value) {
    confirmReset.value = true
    setTimeout(() => {
      confirmReset.value = false
    }, 4000)
    return
  }
  await clearUploadedWallpaper()
  settingsStore.resetSettings()
  widgetsStore.resetWidgets()
  customImageUrl.value = settingsStore.background.sourceUrl
  confirmReset.value = false
  flashStatus('Workspace reset to defaults')
}

const blurDisplay = computed(() => `${settingsStore.background.blurPx}px`)
const dimDisplay = computed(() => `${Math.round(settingsStore.background.dimOpacity * 100)}%`)
const cardBlurDisplay = computed(() => `${settingsStore.glassBlurPx}px`)
const glassOpacityDisplay = computed(() => `${Math.round(settingsStore.glassOpacity * 100)}%`)

useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.open) {
    emit('close')
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-200"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs"
        @click="emit('close')"
      />
    </Transition>

    <Transition
      enter-active-class="transition-transform duration-250 ease-out"
      enter-from-class="translate-x-full"
      leave-active-class="transition-transform duration-200 ease-in"
      leave-to-class="translate-x-full"
    >
      <aside
        v-if="open"
        role="dialog"
        aria-modal="true"
        aria-label="Utilidor Settings"
        class="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#0D1311]/95 text-[#eaf2ee] backdrop-blur-2xl border-l border-[#24332D] shadow-2xl flex flex-col"
      >
        <!-- Drawer Header -->
        <div class="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div class="flex items-center gap-2.5">
            <img :src="utilidorLogo" alt="Utilidor" class="h-5 w-5 rounded-[5px] shadow-xs" />
            <h2 class="text-base font-semibold tracking-tight">Utilidor Studio</h2>
          </div>
          <button
            type="button"
            class="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close settings"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <!-- Tabs -->
        <div class="grid grid-cols-4 gap-1 px-4 pt-3 pb-2 border-b border-white/10 text-xs">
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-lg py-2 font-medium transition-colors cursor-pointer"
            :class="activeTab === 'background' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'"
            @click="activeTab = 'background'"
          >
            <ImageIcon class="h-3.5 w-3.5" />
            Backdrop
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-lg py-2 font-medium transition-colors cursor-pointer"
            :class="activeTab === 'widgets' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'"
            @click="activeTab = 'widgets'"
          >
            <Layers class="h-3.5 w-3.5" />
            Widgets
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-lg py-2 font-medium transition-colors cursor-pointer"
            :class="activeTab === 'theme' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'"
            @click="activeTab = 'theme'"
          >
            <Palette class="h-3.5 w-3.5" />
            Theme
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-lg py-2 font-medium transition-colors cursor-pointer"
            :class="activeTab === 'backup' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'"
            @click="activeTab = 'backup'"
          >
            <Download class="h-3.5 w-3.5" />
            Backup
          </button>
        </div>

        <!-- Toast feedback -->
        <div
          v-if="statusMessage"
          class="mx-5 mt-3 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2"
        >
          <Check class="h-3.5 w-3.5 shrink-0" />
          <span>{{ statusMessage }}</span>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto aether-scroll px-5 py-4 space-y-5">
          <!-- TAB 1: WIDGET CATALOG -->
          <template v-if="activeTab === 'widgets'">
            <div class="space-y-2.5">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Widget Catalog
              </h3>
              <div
                v-for="entry in WIDGET_CATALOG"
                :key="entry.type"
                class="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-medium">{{ entry.title }}</span>
                    <span
                      v-if="countWidgetsOfType(entry.type) > 0"
                      class="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300"
                    >
                      {{ countWidgetsOfType(entry.type) }} active
                    </span>
                  </div>
                  <p class="mt-0.5 text-xs text-slate-400 leading-relaxed">
                    {{ entry.description }}
                  </p>
                </div>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-950 aether-accent-bg hover:opacity-90 shrink-0 cursor-pointer"
                  @click="addWidgetFromCatalog(entry.type)"
                >
                  <Plus class="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>

            <div v-if="widgetsStore.widgets.length > 0" class="space-y-2 pt-2 border-t border-white/10">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active Widgets ({{ widgetsStore.widgets.length }})
              </h3>
              <div
                v-for="w in widgetsStore.widgets"
                :key="w.id"
                class="flex items-center justify-between rounded-lg bg-white/5 border border-white/8 px-3 py-2 text-xs"
              >
                <span class="font-medium">{{ w.title }}</span>
                <button
                  type="button"
                  class="p-1 rounded text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                  title="Remove widget"
                  @click="widgetsStore.removeWidget(w.id)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </template>

          <!-- TAB 2: BACKGROUND ENGINE -->
          <template v-else-if="activeTab === 'background'">
            <div class="space-y-2">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Background Mode
              </h3>
              <div class="grid grid-cols-4 gap-1.5 text-xs">
                <button
                  v-for="m in (['weather', 'gradient', 'image', 'solid'] as const)"
                  :key="m"
                  type="button"
                  class="rounded-xl border py-2 font-medium capitalize transition-colors cursor-pointer"
                  :class="
                    settingsStore.background.mode === m
                      ? 'border-[var(--aether-accent)] bg-white/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                  "
                  @click="settingsStore.updateBackground({ mode: m })"
                >
                  {{ m }}
                </button>
              </div>
            </div>

            <!-- Live Weather-Synced Wallpaper Controls -->
            <div v-if="settingsStore.background.mode === 'weather'" class="space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Weather Atmosphere
                </h3>
                <span class="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <CloudRain class="h-3 w-3 aether-accent-text" />
                  Live: {{ liveConditionLabel }}
                </span>
              </div>

              <!-- Auto Live Sync Option -->
              <button
                type="button"
                class="w-full flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer"
                :class="
                  settingsStore.background.weatherOverride === 'auto'
                    ? 'border-[var(--aether-accent)] bg-white/12'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                "
                @click="settingsStore.setWeatherOverride('auto')"
              >
                <div>
                  <p class="text-xs font-semibold">Auto-Sync with Weather Widget</p>
                  <p class="text-[11px] text-slate-400 mt-0.5">
                    Shows Rainy Forest on rain/clouds — currently {{ activeLiveScene.label }}
                  </p>
                </div>
                <span
                  v-if="settingsStore.background.weatherOverride === 'auto'"
                  class="rounded-full aether-accent-bg px-2 py-0.5 text-[10px] font-semibold text-slate-950 shrink-0"
                >
                  Live
                </span>
              </button>

              <!-- Scene Thumbnails (Preview / Pin) -->
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="scene in weatherScenes"
                  :key="scene.id"
                  type="button"
                  class="group relative aspect-video overflow-hidden rounded-xl border text-left transition-all cursor-pointer"
                  :class="
                    settingsStore.background.weatherOverride === scene.id
                      ? 'border-[var(--aether-accent)] ring-2 ring-[rgb(var(--aether-accent-rgb)/0.35)]'
                      : 'border-white/15 hover:border-white/40'
                  "
                  @click="settingsStore.setWeatherOverride(scene.id)"
                >
                  <img
                    :src="scene.imageUrl"
                    :alt="scene.label"
                    loading="lazy"
                    class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div
                    class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2"
                  >
                    <p class="text-[11px] font-semibold text-white leading-tight">
                      {{ scene.label }}
                    </p>
                    <p class="text-[10px] text-slate-300 truncate">{{ scene.subtitle }}</p>
                  </div>
                </button>
              </div>
            </div>

            <!-- Gradient Theme Picker -->
            <div v-else-if="settingsStore.background.mode === 'gradient'" class="space-y-2.5">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Ambient Mesh Palette
              </h3>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="g in GRADIENT_THEMES"
                  :key="g.id"
                  type="button"
                  class="flex items-center gap-2.5 rounded-xl border p-2 text-left text-xs transition-all cursor-pointer"
                  :class="
                    settingsStore.background.gradientTheme === g.id
                      ? 'border-[var(--aether-accent)] bg-white/12'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  "
                  @click="settingsStore.setGradientTheme(g.id)"
                >
                  <span
                    class="h-7 w-7 rounded-lg shrink-0 border border-white/20"
                    :style="{ background: g.preview }"
                  />
                  <span class="font-medium">{{ g.label }}</span>
                </button>
              </div>
            </div>

            <!-- Image Wallpaper Controls -->
            <div v-else-if="settingsStore.background.mode === 'image'" class="space-y-4">
              <div class="space-y-2">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Instant Local Wallpapers
                </h3>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    v-for="wp in CURATED_WALLPAPERS"
                    :key="wp.id"
                    type="button"
                    class="group relative aspect-video overflow-hidden rounded-xl border transition-all cursor-pointer"
                    :class="
                      !settingsStore.background.hasUploadedImage &&
                      settingsStore.background.sourceUrl === wp.url
                        ? 'border-[var(--aether-accent)] ring-2 ring-[rgb(var(--aether-accent-rgb)/0.35)]'
                        : 'border-white/15 hover:border-white/40'
                    "
                    @click="selectCuratedWallpaper(wp.url)"
                  >
                    <img
                      :src="wp.url"
                      :alt="wp.label"
                      loading="lazy"
                      class="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span
                      class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 py-1 text-[10px] font-medium text-white truncate"
                    >
                      {{ wp.label }}
                    </span>
                  </button>
                </div>
              </div>

              <form class="space-y-1.5" @submit.prevent="applyImageUrl">
                <label class="text-xs font-medium text-slate-300">Custom Image URL</label>
                <div class="flex gap-2">
                  <input
                    v-model="customImageUrl"
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    class="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[var(--aether-accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    class="rounded-xl px-3 py-2 text-xs font-medium text-slate-950 aether-accent-bg hover:opacity-90 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </form>

              <div class="space-y-2">
                <label class="text-xs font-medium text-slate-300 block">
                  Upload Local Wallpaper (Saved Offline in IndexedDB)
                </label>
                <input
                  ref="fileInputRef"
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="handleImageUpload"
                />
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    class="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 bg-white/5 hover:bg-white/10 py-2.5 text-xs font-medium cursor-pointer"
                    @click="fileInputRef?.click()"
                  >
                    <Upload class="h-3.5 w-3.5" />
                    Choose Image File
                  </button>
                  <button
                    v-if="settingsStore.background.hasUploadedImage || uploadedImageUrl"
                    type="button"
                    class="rounded-xl bg-rose-500/20 hover:bg-rose-500/35 px-3 py-2.5 text-xs text-rose-200 cursor-pointer"
                    @click="removeUploadedImage"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>

            <!-- Solid Color Picker -->
            <div v-else class="space-y-3">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Solid Canvas Color
              </h3>
              <div class="flex items-center gap-3">
                <input
                  type="color"
                  :value="settingsStore.background.solidColor"
                  class="h-10 w-14 rounded-lg border border-white/20 bg-transparent cursor-pointer"
                  @input="
                    settingsStore.updateBackground({
                      solidColor: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="hex in SOLID_PRESETS"
                    :key="hex"
                    type="button"
                    class="h-7 w-7 rounded-full border border-white/25 cursor-pointer"
                    :style="{ backgroundColor: hex }"
                    :aria-label="`Set solid color ${hex}`"
                    @click="settingsStore.updateBackground({ solidColor: hex })"
                  />
                </div>
              </div>
            </div>

            <!-- Frosted Glass & Darkness Sliders -->
            <div class="space-y-4 pt-3 border-t border-white/10">
              <div class="space-y-1.5">
                <div class="flex justify-between text-xs">
                  <span class="text-slate-300">Background Blur</span>
                  <span class="tabular-nums text-slate-400">{{ blurDisplay }}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="24"
                  step="1"
                  :value="settingsStore.background.blurPx"
                  class="w-full accent-[var(--aether-accent)]"
                  @input="
                    settingsStore.updateBackground({
                      blurPx: Number(($event.target as HTMLInputElement).value),
                    })
                  "
                />
              </div>

              <div class="space-y-1.5">
                <div class="flex justify-between text-xs">
                  <span class="text-slate-300">Dimming Overlay</span>
                  <span class="tabular-nums text-slate-400">{{ dimDisplay }}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.75"
                  step="0.05"
                  :value="settingsStore.background.dimOpacity"
                  class="w-full accent-[var(--aether-accent)]"
                  @input="
                    settingsStore.updateBackground({
                      dimOpacity: Number(($event.target as HTMLInputElement).value),
                    })
                  "
                />
              </div>

              <div class="space-y-1.5">
                <div class="flex justify-between text-xs">
                  <span class="text-slate-300">Frosted Panel Blur</span>
                  <span class="tabular-nums text-slate-400">{{ cardBlurDisplay }}</span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="32"
                  step="2"
                  :value="settingsStore.glassBlurPx"
                  class="w-full accent-[var(--aether-accent)]"
                  @input="
                    settingsStore.glassBlurPx = Number(($event.target as HTMLInputElement).value)
                  "
                />
              </div>

              <div class="space-y-1.5">
                <div class="flex justify-between text-xs">
                  <span class="text-slate-300">Frosted Panel Darkness</span>
                  <span class="tabular-nums text-slate-400">{{ glassOpacityDisplay }}</span>
                </div>
                <input
                  type="range"
                  min="0.25"
                  max="0.78"
                  step="0.03"
                  :value="settingsStore.glassOpacity"
                  class="w-full accent-[var(--aether-accent)]"
                  @input="
                    settingsStore.glassOpacity = Number(($event.target as HTMLInputElement).value)
                  "
                />
              </div>
            </div>
          </template>

          <!-- TAB 3: THEME & CONTRAST -->
          <template v-else-if="activeTab === 'theme'">
            <div class="space-y-3">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Accent Color
              </h3>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="palette in ACCENT_PALETTES"
                  :key="palette.id"
                  type="button"
                  class="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer"
                  :class="
                    settingsStore.accentColor === palette.id
                      ? 'border-white bg-white/15'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  "
                  @click="settingsStore.setAccentColor(palette.id)"
                >
                  <span
                    class="h-4 w-4 rounded-full shrink-0"
                    :style="{ backgroundColor: palette.hex }"
                  />
                  <span>{{ palette.label }}</span>
                </button>
              </div>
            </div>

            <div class="space-y-3 pt-3 border-t border-white/10">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Glass Text Contrast
              </h3>

              <label class="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs cursor-pointer">
                <span>Adaptive contrast from wallpaper luminance</span>
                <input
                  v-model="settingsStore.autoContrast"
                  type="checkbox"
                  class="accent-[var(--aether-accent)]"
                />
              </label>

              <div class="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  class="rounded-xl border py-2 font-medium transition-colors cursor-pointer"
                  :class="
                    settingsStore.surfaceTone === 'dark'
                      ? 'border-[var(--aether-accent)] bg-white/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  "
                  @click="
                    settingsStore.autoContrast = false;
                    settingsStore.setSurfaceTone('dark')
                  "
                >
                  Dark Glass (Light Text)
                </button>
                <button
                  type="button"
                  class="rounded-xl border py-2 font-medium transition-colors cursor-pointer"
                  :class="
                    settingsStore.surfaceTone === 'light'
                      ? 'border-[var(--aether-accent)] bg-white/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  "
                  @click="
                    settingsStore.autoContrast = false;
                    settingsStore.setSurfaceTone('light')
                  "
                >
                  Light Glass (Dark Text)
                </button>
              </div>
            </div>
          </template>

          <!-- TAB 4: BACKUP & RESET -->
          <template v-else>
            <div class="space-y-3">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Export / Import Backup
              </h3>
              <p class="text-xs text-slate-400 leading-relaxed">
                All widgets, notes, bookmarks, and preferences live strictly on your device.
                Export a portable JSON snapshot anytime.
              </p>

              <div class="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  class="inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium text-slate-950 aether-accent-bg hover:opacity-90 cursor-pointer"
                  @click="exportBackup"
                >
                  <Download class="h-4 w-4" />
                  Export JSON
                </button>

                <input
                  ref="importInputRef"
                  type="file"
                  accept="application/json,.json"
                  class="hidden"
                  @change="handleImportBackup"
                />
                <button
                  type="button"
                  class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 hover:bg-white/15 py-2.5 text-xs font-medium cursor-pointer"
                  @click="importInputRef?.click()"
                >
                  <Upload class="h-4 w-4" />
                  Import JSON
                </button>
              </div>
            </div>

            <div class="space-y-2.5 pt-4 border-t border-white/10">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-rose-300">
                Reset Workspace
              </h3>
              <p class="text-xs text-slate-400">
                Restores default widgets, theme, and clears uploaded local wallpapers.
              </p>
              <button
                type="button"
                class="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer"
                :class="
                  confirmReset
                    ? 'border-rose-400 bg-rose-500 text-white'
                    : 'border-rose-400/30 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                "
                @click="handleResetAll"
              >
                <RotateCcw class="h-3.5 w-3.5" />
                {{ confirmReset ? 'Click again to confirm reset' : 'Reset to Factory Defaults' }}
              </button>
            </div>
          </template>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

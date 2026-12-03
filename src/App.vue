<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, LayoutGrid, Settings } from 'lucide-vue-next'
import utilidorLogo from '@/assets/images/utilidor.png'
import BackgroundManager from '@/components/background/BackgroundManager.vue'
import WidgetGrid from '@/components/layout/WidgetGrid.vue'
import SettingsDrawer from '@/components/layout/SettingsDrawer.vue'
import { FOCUS_PROFILES, useSettingsStore } from '@/stores/useSettingsStore'

const settingsStore = useSettingsStore()

const editMode = ref(false)
const settingsOpen = ref(false)

const rootStyle = computed(() => {
  const palette = settingsStore.activeAccentPalette
  return {
    '--aether-accent': palette.hex,
    '--aether-accent-rgb': palette.rgb,
    '--aether-accent-soft': palette.softHex,
    '--aether-glass-blur': `${settingsStore.glassBlurPx}px`,
    '--aether-glass-opacity': String(settingsStore.glassOpacity),
  }
})
</script>

<template>
  <div
    class="relative min-h-screen w-full flex flex-col"
    :data-surface-tone="settingsStore.surfaceTone"
    :style="rootStyle"
  >
    <!-- Ambient / Image / Solid Background Layer -->
    <BackgroundManager />

    <!-- Subtle Top Bar: Focus Mode Switcher -->
    <header class="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2 text-xs font-semibold tracking-wide opacity-90">
        <img :src="utilidorLogo" alt="Utilidor" class="h-5 w-5 rounded-[5px] shadow-xs" />
        <span>Utilidor</span>
      </div>

      <nav
        aria-label="Focus profiles"
        class="aether-glass inline-flex items-center gap-1 rounded-full p-1"
      >
        <button
          v-for="profile in FOCUS_PROFILES"
          :key="profile.id"
          type="button"
          class="rounded-full px-3 py-1 text-xs font-medium transition-all cursor-pointer"
          :class="
            settingsStore.activeProfile === profile.id
              ? 'aether-accent-bg text-[#0D1311] font-semibold shadow-xs'
              : 'aether-text-muted hover:text-[var(--aether-text)]'
          "
          :title="profile.description"
          @click="settingsStore.setActiveProfile(profile.id)"
        >
          {{ profile.label }}
        </button>
      </nav>
    </header>

    <!-- Edit Mode Banner -->
    <div
      v-if="editMode"
      class="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-2"
    >
      <div class="aether-glass rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
        <span>
          <strong>Layout Edit Mode:</strong> Drag cards to reorder, click width/height badges to resize, or remove widgets.
        </span>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium text-slate-950 aether-accent-bg cursor-pointer shrink-0"
          @click="editMode = false"
        >
          <Check class="h-3.5 w-3.5" />
          Done
        </button>
      </div>
    </div>

    <!-- Main Widget Workspace Grid -->
    <main class="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col justify-center">
      <WidgetGrid
        :edit-mode="editMode"
        @open-settings="settingsOpen = true"
      />
    </main>

    <!-- Subtle Bottom-Right Controls -->
    <div class="fixed bottom-4 right-4 z-30 flex items-center gap-2">
      <button
        type="button"
        class="aether-glass inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer"
        :class="editMode ? 'ring-2 ring-[var(--aether-accent)]' : ''"
        :title="editMode ? 'Finish editing layout' : 'Edit widget layout'"
        @click="editMode = !editMode"
      >
        <Check v-if="editMode" class="h-4 w-4 aether-accent-text" />
        <LayoutGrid v-else class="h-4 w-4" />
        <span class="hidden sm:inline">{{ editMode ? 'Done' : 'Edit' }}</span>
      </button>

      <button
        type="button"
        class="aether-glass inline-flex h-10 w-10 items-center justify-center rounded-full hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        title="Customize Utilidor"
        aria-label="Open Settings"
        @click="settingsOpen = true"
      >
        <Settings class="h-4.5 w-4.5" />
      </button>
    </div>

    <!-- Slide-over Settings Drawer -->
    <SettingsDrawer
      :open="settingsOpen"
      @close="settingsOpen = false"
    />
  </div>
</template>

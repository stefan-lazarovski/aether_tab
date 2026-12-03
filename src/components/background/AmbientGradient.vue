<script setup lang="ts">
import { computed, ref } from 'vue'
import { useIntervalFn } from '@vueuse/core'
import type { GradientThemeId } from '@/types/widgets'

const props = defineProps<{
  theme: GradientThemeId
}>()

interface MeshPalette {
  base: string
  orb1: string
  orb2: string
  orb3: string
  label: string
}

const now = ref(new Date())
useIntervalFn(() => {
  now.value = new Date()
}, 60_000)

const timeOfDayTheme = computed<'sunrise' | 'noon' | 'sunset' | 'night'>(() => {
  const hour = now.value.getHours()
  if (hour >= 5 && hour < 10) return 'sunrise'
  if (hour >= 10 && hour < 17) return 'noon'
  if (hour >= 17 && hour < 21) return 'sunset'
  return 'night'
})

const PALETTES: Record<string, MeshPalette> = {
  sunrise: {
    base: 'linear-gradient(135deg, #1b1530 0%, #3a2449 48%, #5e3148 100%)',
    orb1: 'radial-gradient(circle, rgba(251, 146, 60, 0.48) 0%, transparent 65%)',
    orb2: 'radial-gradient(circle, rgba(244, 114, 182, 0.4) 0%, transparent 65%)',
    orb3: 'radial-gradient(circle, rgba(129, 140, 248, 0.35) 0%, transparent 65%)',
    label: 'Sunrise',
  },
  noon: {
    base: 'linear-gradient(135deg, #0b1b34 0%, #103259 50%, #114c6b 100%)',
    orb1: 'radial-gradient(circle, rgba(56, 189, 248, 0.45) 0%, transparent 65%)',
    orb2: 'radial-gradient(circle, rgba(45, 212, 191, 0.36) 0%, transparent 65%)',
    orb3: 'radial-gradient(circle, rgba(99, 102, 241, 0.32) 0%, transparent 65%)',
    label: 'Daylight',
  },
  sunset: {
    base: 'linear-gradient(135deg, #1a102b 0%, #3d1d4a 52%, #5c273b 100%)',
    orb1: 'radial-gradient(circle, rgba(251, 113, 133, 0.46) 0%, transparent 65%)',
    orb2: 'radial-gradient(circle, rgba(245, 158, 11, 0.38) 0%, transparent 65%)',
    orb3: 'radial-gradient(circle, rgba(167, 139, 250, 0.38) 0%, transparent 65%)',
    label: 'Sunset',
  },
  night: {
    base: 'linear-gradient(135deg, #070b14 0%, #0f172a 52%, #17153b 100%)',
    orb1: 'radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, transparent 65%)',
    orb2: 'radial-gradient(circle, rgba(139, 92, 246, 0.3) 0%, transparent 65%)',
    orb3: 'radial-gradient(circle, rgba(16, 185, 129, 0.2) 0%, transparent 65%)',
    label: 'Night',
  },
  aurora: {
    base: 'linear-gradient(135deg, #07131e 0%, #0d2538 50%, #131c3c 100%)',
    orb1: 'radial-gradient(circle, rgba(52, 211, 153, 0.42) 0%, transparent 65%)',
    orb2: 'radial-gradient(circle, rgba(56, 189, 248, 0.4) 0%, transparent 65%)',
    orb3: 'radial-gradient(circle, rgba(167, 139, 250, 0.35) 0%, transparent 65%)',
    label: 'Aurora',
  },
  midnight: {
    base: 'linear-gradient(135deg, #05070e 0%, #0b1120 55%, #111827 100%)',
    orb1: 'radial-gradient(circle, rgba(99, 102, 241, 0.28) 0%, transparent 65%)',
    orb2: 'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 65%)',
    orb3: 'radial-gradient(circle, rgba(148, 163, 184, 0.16) 0%, transparent 65%)',
    label: 'Midnight',
  },
  forest: {
    base: 'linear-gradient(135deg, #071512 0%, #0f2922 52%, #16302b 100%)',
    orb1: 'radial-gradient(circle, rgba(16, 185, 129, 0.38) 0%, transparent 65%)',
    orb2: 'radial-gradient(circle, rgba(132, 204, 22, 0.24) 0%, transparent 65%)',
    orb3: 'radial-gradient(circle, rgba(20, 184, 166, 0.3) 0%, transparent 65%)',
    label: 'Forest',
  },
  ocean: {
    base: 'linear-gradient(135deg, #061326 0%, #0a2540 50%, #0d3b5c 100%)',
    orb1: 'radial-gradient(circle, rgba(14, 165, 233, 0.45) 0%, transparent 65%)',
    orb2: 'radial-gradient(circle, rgba(34, 211, 238, 0.34) 0%, transparent 65%)',
    orb3: 'radial-gradient(circle, rgba(59, 130, 246, 0.32) 0%, transparent 65%)',
    label: 'Ocean',
  },
}

const activePalette = computed<MeshPalette>(() => {
  const key = props.theme === 'auto' ? timeOfDayTheme.value : props.theme
  return PALETTES[key] ?? PALETTES.night!
})
</script>

<template>
  <div
    class="absolute inset-0 overflow-hidden transition-all duration-1000"
    :style="{ background: activePalette.base }"
  >
    <div
      class="animate-orb-a absolute -top-1/4 -left-1/5 h-[70vmax] w-[70vmax] rounded-full blur-3xl opacity-85"
      :style="{ background: activePalette.orb1 }"
    />
    <div
      class="animate-orb-b absolute -right-1/5 -bottom-1/4 h-[68vmax] w-[68vmax] rounded-full blur-3xl opacity-80"
      :style="{ background: activePalette.orb2 }"
    />
    <div
      class="animate-orb-a absolute top-1/3 left-1/3 h-[50vmax] w-[50vmax] rounded-full blur-3xl opacity-70"
      :style="{ background: activePalette.orb3 }"
    />
  </div>
</template>

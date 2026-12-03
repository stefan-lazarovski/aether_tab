<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AmbientGradient from './AmbientGradient.vue'
import { useSettingsStore } from '@/stores/useSettingsStore'
import { getHexLuminance, sampleImageLuminance, useWallpaper } from '@/composables/useWallpaper'
import { useWeatherAtmosphere } from '@/composables/useWeatherAtmosphere'

const settingsStore = useSettingsStore()
const { uploadedImageUrl, loadUploadedWallpaper } = useWallpaper()
const { liveSceneId, getSceneDefinition } = useWeatherAtmosphere()

const imageFailed = ref(false)

const activeWeatherScene = computed(() => {
  const override = settingsStore.background.weatherOverride
  const targetId = override && override !== 'auto' ? override : liveSceneId.value
  return getSceneDefinition(targetId)
})

const effectiveImageSrc = computed(() => {
  if (settingsStore.background.mode === 'weather') {
    return activeWeatherScene.value.imageUrl
  }
  if (settingsStore.background.hasUploadedImage && uploadedImageUrl.value) {
    return uploadedImageUrl.value
  }
  return settingsStore.background.sourceUrl
})

const isImageRendered = computed(
  () =>
    (settingsStore.background.mode === 'weather' || settingsStore.background.mode === 'image') &&
    !imageFailed.value &&
    Boolean(effectiveImageSrc.value),
)

const imageLayerStyle = computed(() => {
  const blur = settingsStore.background.blurPx
  const scale = blur > 0 ? 1 + blur * 0.005 : 1.01
  return {
    filter: blur > 0 ? `blur(${blur}px) brightness(0.92)` : 'brightness(0.92)',
    transform: `scale(${scale.toFixed(3)})`,
  }
})

async function updateAdaptiveContrast() {
  if (!settingsStore.autoContrast) return

  const bg = settingsStore.background
  if (bg.mode === 'gradient' || bg.mode === 'weather') {
    settingsStore.setSurfaceTone('dark')
    return
  }

  if (bg.mode === 'solid') {
    const lum = getHexLuminance(bg.solidColor)
    const effectiveLum = lum * (1 - bg.dimOpacity)
    settingsStore.setSurfaceTone(effectiveLum > 0.56 ? 'light' : 'dark')
    return
  }

  if (bg.mode === 'image' && effectiveImageSrc.value) {
    const lum = await sampleImageLuminance(effectiveImageSrc.value)
    if (lum !== null) {
      const effectiveLum = lum * (1 - bg.dimOpacity)
      settingsStore.setSurfaceTone(effectiveLum > 0.58 ? 'light' : 'dark')
    } else {
      settingsStore.setSurfaceTone('dark')
    }
  }
}

watch(
  () => [
    settingsStore.background.mode,
    settingsStore.background.weatherOverride,
    settingsStore.background.sourceUrl,
    settingsStore.background.solidColor,
    settingsStore.background.dimOpacity,
    settingsStore.background.hasUploadedImage,
    settingsStore.autoContrast,
    uploadedImageUrl.value,
    liveSceneId.value,
  ],
  () => {
    imageFailed.value = false
    void updateAdaptiveContrast()
  },
  { immediate: true },
)

onMounted(async () => {
  if (settingsStore.background.hasUploadedImage) {
    await loadUploadedWallpaper()
  }
})
</script>

<template>
  <div
    class="fixed inset-0 -z-10 overflow-hidden select-none pointer-events-none bg-[#0D1311]"
    aria-hidden="true"
  >
    <!-- Weather-Synced or Custom High-Res Wallpaper with Smooth Crossfade -->
    <Transition
      v-if="isImageRendered"
      enter-active-class="transition-opacity duration-700 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-700 ease-in"
      leave-to-class="opacity-0"
    >
      <img
        :key="effectiveImageSrc"
        :src="effectiveImageSrc"
        alt=""
        decoding="async"
        fetchpriority="high"
        class="absolute inset-0 h-full w-full object-cover"
        :style="imageLayerStyle"
        @error="imageFailed = true"
      />
    </Transition>

    <!-- Dynamic CSS Mesh Gradient Mode (also graceful fallback if image fails) -->
    <AmbientGradient
      v-else-if="settingsStore.background.mode === 'gradient' || imageFailed"
      :theme="settingsStore.background.gradientTheme"
      :style="imageLayerStyle"
    />

    <!-- Solid Mode -->
    <div
      v-else
      class="absolute inset-0 transition-colors duration-300"
      :style="{ backgroundColor: settingsStore.background.solidColor }"
    />

    <!-- Weather Scene Dark Atmospheric Grading -->
    <div
      v-if="settingsStore.background.mode === 'weather'"
      class="absolute inset-0 transition-opacity duration-700"
      :style="{ background: activeWeatherScene.tintOverlay }"
    />

    <!-- Subtle Rain Atmosphere Drift when Rainy Forest or Storm is Active -->
    <div
      v-if="settingsStore.background.mode === 'weather' && activeWeatherScene.hasRainEffect"
      class="aether-rain-veil absolute inset-0 opacity-25"
    />

    <!-- User-Controlled Dark Dimming Overlay -->
    <div
      class="absolute inset-0 bg-[#0D1311] transition-opacity duration-300"
      :style="{ opacity: settingsStore.background.dimOpacity }"
    />

    <!-- Deep Moody Edge Vignette -->
    <div
      class="absolute inset-0"
      style="background: radial-gradient(ellipse at center, transparent 32%, rgba(5, 9, 8, 0.66) 100%)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, type Component } from 'vue'
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Sun,
  Wind,
  X,
} from 'lucide-vue-next'
import type { WeatherSettings, WidgetInstance } from '@/types/widgets'
import { useWidgetsStore } from '@/stores/useWidgetsStore'
import { useSettingsStore } from '@/stores/useSettingsStore'
import { useWeatherAtmosphere } from '@/composables/useWeatherAtmosphere'

const props = defineProps<{
  widget: WidgetInstance
  configOpen: boolean
}>()

const emit = defineEmits<{
  closeConfig: []
}>()

const widgetsStore = useWidgetsStore()
const settingsStore = useSettingsStore()
const { publishWeatherCondition, activeLiveScene } = useWeatherAtmosphere()

const settings = computed<WeatherSettings>(
  () => props.widget.settings as unknown as WeatherSettings,
)

interface ForecastDay {
  date: string
  weatherCode: number
  tempMax: number
  tempMin: number
}

interface WeatherPayload {
  fetchedAt: number
  lat: number
  lon: number
  temperatureC: number
  windKmh: number
  humidity: number
  weatherCode: number
  isDay: boolean
  daily: ForecastDay[]
}

const CACHE_TTL_MS = 15 * 60 * 1000
const cacheKey = computed(() => `utilidor:weather:${props.widget.id}`)

const weather = ref<WeatherPayload | null>(null)
const loading = ref(false)
const errorMsg = ref<string | null>(null)
const citySearch = ref('')
const searchingCity = ref(false)

interface WmoInfo {
  label: string
  icon: Component
}

function getWmoInfo(code: number): WmoInfo {
  if (code === 0) return { label: 'Clear Sky', icon: Sun }
  if (code <= 2) return { label: 'Partly Cloudy', icon: CloudSun }
  if (code === 3) return { label: 'Overcast', icon: Cloud }
  if (code === 45 || code === 48) return { label: 'Foggy', icon: CloudFog }
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: CloudDrizzle }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: 'Rain', icon: CloudRain }
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: 'Snow', icon: CloudSnow }
  }
  if (code >= 95) return { label: 'Thunderstorm', icon: CloudLightning }
  return { label: 'Cloudy', icon: CloudSun }
}

function syncAtmosphere(payload: WeatherPayload) {
  const info = getWmoInfo(payload.weatherCode)
  publishWeatherCondition(payload.weatherCode, payload.isDay, info.label, settings.value.cityName)
}

function formatTemp(tempC: number): string {
  const val = settings.value.unit === 'F' ? (tempC * 9) / 5 + 32 : tempC
  return `${Math.round(val)}°`
}

function formatShortDay(isoDate: string, idx: number): string {
  if (idx === 0) return 'Today'
  const date = new Date(`${isoDate}T12:00:00`)
  return date.toLocaleDateString(undefined, { weekday: 'short' })
}

function readCachedWeather(): WeatherPayload | null {
  try {
    const raw = window.localStorage.getItem(cacheKey.value)
    if (!raw) return null
    const parsed = JSON.parse(raw) as WeatherPayload
    if (
      Math.abs(parsed.lat - settings.value.latitude) < 0.05 &&
      Math.abs(parsed.lon - settings.value.longitude) < 0.05
    ) {
      return {
        ...parsed,
        isDay: typeof parsed.isDay === 'boolean' ? parsed.isDay : true,
      }
    }
    return null
  } catch {
    return null
  }
}

function writeCachedWeather(payload: WeatherPayload) {
  try {
    window.localStorage.setItem(cacheKey.value, JSON.stringify(payload))
  } catch {
    // ignore
  }
}

async function fetchWeather(force = false) {
  const cached = readCachedWeather()
  if (cached) {
    weather.value = cached
    syncAtmosphere(cached)
    if (!force && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return
    }
  }

  loading.value = true
  errorMsg.value = null

  try {
    const lat = settings.value.latitude
    const lon = settings.value.longitude
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
      `&longitude=${encodeURIComponent(lon)}` +
      `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
      `&forecast_days=3&timezone=auto`

    const res = await fetch(url)
    if (!res.ok) throw new Error(`Weather API error (${res.status})`)
    const data = await res.json()

    const dailyTimes: string[] = data.daily?.time ?? []
    const dailyCodes: number[] = data.daily?.weather_code ?? []
    const dailyMax: number[] = data.daily?.temperature_2m_max ?? []
    const dailyMin: number[] = data.daily?.temperature_2m_min ?? []

    const daily: ForecastDay[] = dailyTimes.slice(0, 3).map((date, idx) => ({
      date,
      weatherCode: dailyCodes[idx] ?? 0,
      tempMax: dailyMax[idx] ?? 0,
      tempMin: dailyMin[idx] ?? 0,
    }))

    const payload: WeatherPayload = {
      fetchedAt: Date.now(),
      lat,
      lon,
      temperatureC: data.current?.temperature_2m ?? 0,
      windKmh: data.current?.wind_speed_10m ?? 0,
      humidity: data.current?.relative_humidity_2m ?? 0,
      weatherCode: data.current?.weather_code ?? 0,
      isDay: data.current?.is_day !== 0,
      daily,
    }

    weather.value = payload
    writeCachedWeather(payload)
    syncAtmosphere(payload)
  } catch {
    if (!weather.value) {
      errorMsg.value = 'Unable to reach Open-Meteo.'
    }
  } finally {
    loading.value = false
  }
}

function requestGeolocation() {
  if (!navigator.geolocation) {
    errorMsg.value = 'Geolocation not supported in this browser.'
    return
  }
  loading.value = true
  errorMsg.value = null
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      widgetsStore.updateWidgetSettings(props.widget.id, {
        useGeolocation: true,
        cityName: 'Current Location',
        latitude: Number(pos.coords.latitude.toFixed(4)),
        longitude: Number(pos.coords.longitude.toFixed(4)),
      })
      void fetchWeather(true)
    },
    () => {
      loading.value = false
      errorMsg.value = 'Location permission denied. Search a city below.'
    },
    { timeout: 8000 },
  )
}

async function searchCity() {
  const q = citySearch.value.trim()
  if (!q) return
  searchingCity.value = true
  errorMsg.value = null
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`,
    )
    const data = await res.json()
    const match = data.results?.[0]
    if (!match) {
      errorMsg.value = `City "${q}" not found.`
      return
    }
    const label = match.country_code ? `${match.name}, ${match.country_code}` : match.name
    widgetsStore.updateWidgetSettings(props.widget.id, {
      useGeolocation: false,
      cityName: label,
      latitude: Number(match.latitude.toFixed(4)),
      longitude: Number(match.longitude.toFixed(4)),
    })
    citySearch.value = ''
    void fetchWeather(true)
  } catch {
    errorMsg.value = 'City lookup failed.'
  } finally {
    searchingCity.value = false
  }
}

function toggleUnit() {
  widgetsStore.updateWidgetSettings(props.widget.id, {
    unit: settings.value.unit === 'C' ? 'F' : 'C',
  })
}

const currentWmo = computed(() =>
  getWmoInfo(weather.value ? weather.value.weatherCode : 3),
)

const isBackdropSynced = computed(
  () =>
    settingsStore.background.mode === 'weather' &&
    settingsStore.background.weatherOverride === 'auto',
)

watch(
  () => [settings.value.latitude, settings.value.longitude],
  () => {
    void fetchWeather()
  },
)

onMounted(() => {
  void fetchWeather()
})
</script>

<template>
  <div class="flex flex-col justify-between gap-3 h-full">
    <!-- Top Location Row -->
    <div class="flex items-center justify-between gap-2 pr-16">
      <div class="flex items-center gap-1.5 min-w-0">
        <MapPin class="h-3.5 w-3.5 shrink-0 aether-accent-text" />
        <span class="text-xs font-semibold truncate">{{ settings.cityName }}</span>
      </div>
      <div class="flex items-center gap-1">
        <button
          type="button"
          class="rounded-md bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[11px] font-medium cursor-pointer"
          title="Toggle °C / °F"
          @click="toggleUnit"
        >
          °{{ settings.unit }}
        </button>
        <button
          type="button"
          class="p-1 rounded-md hover:bg-white/15 aether-text-muted hover:text-[var(--aether-text)] cursor-pointer"
          title="Refresh weather"
          @click="fetchWeather(true)"
        >
          <RefreshCw class="h-3.5 w-3.5" :class="loading ? 'animate-spin' : ''" />
        </button>
      </div>
    </div>

    <!-- Main Weather Reading -->
    <div v-if="weather" class="flex items-center justify-between gap-3">
      <div>
        <div class="text-4xl font-semibold tracking-tight tabular-nums leading-none">
          {{ formatTemp(weather.temperatureC) }}
        </div>
        <p class="mt-1 text-xs font-medium">{{ currentWmo.label }}</p>
        <p class="mt-0.5 flex items-center gap-2 text-[11px] aether-text-muted">
          <span class="inline-flex items-center gap-1">
            <Wind class="h-3 w-3" />
            {{ Math.round(weather.windKmh) }} km/h
          </span>
          <span>{{ weather.humidity }}% RH</span>
        </p>
      </div>
      <component :is="currentWmo.icon" class="h-11 w-11 shrink-0 aether-accent-text opacity-90" />
    </div>

    <div v-else-if="loading" class="flex items-center gap-2 py-4 text-xs aether-text-muted">
      <Loader2 class="h-4 w-4 animate-spin" />
      Fetching forecast...
    </div>

    <p v-else-if="errorMsg" class="text-xs text-amber-300 py-2">
      {{ errorMsg }}
    </p>

    <!-- Live Backdrop Sync Indicator -->
    <div
      v-if="isBackdropSynced"
      class="flex items-center gap-1.5 text-[10px] aether-text-muted"
    >
      <span class="h-1.5 w-1.5 rounded-full aether-accent-bg" />
      <span>Backdrop synced: {{ activeLiveScene.label }}</span>
    </div>

    <!-- 3-Day Forecast Strip -->
    <div
      v-if="weather && weather.daily.length > 0"
      class="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/10"
    >
      <div
        v-for="(day, idx) in weather.daily"
        :key="day.date"
        class="flex flex-col items-center gap-1 rounded-xl bg-[#161F1C]/65 border border-[#24332D] px-1.5 py-1.5 text-center"
      >
        <span class="text-[10px] font-medium aether-text-muted">
          {{ formatShortDay(day.date, idx) }}
        </span>
        <component :is="getWmoInfo(day.weatherCode).icon" class="h-3.5 w-3.5 aether-accent-text" />
        <span class="text-[11px] font-medium tabular-nums">
          {{ formatTemp(day.tempMax) }}
          <span class="aether-text-muted text-[10px]">{{ formatTemp(day.tempMin) }}</span>
        </span>
      </div>
    </div>

    <!-- Inline Config: City Search / Geolocation -->
    <div
      v-if="configOpen"
      class="pt-2.5 border-t border-white/15 flex flex-col gap-2 text-xs"
    >
      <div class="flex items-center justify-between">
        <span class="text-[11px] font-semibold uppercase tracking-wider aether-text-muted">
          Location
        </span>
        <button
          type="button"
          class="p-1 rounded hover:bg-white/10 cursor-pointer"
          @click="emit('closeConfig')"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>

      <form class="flex items-center gap-1.5" @submit.prevent="searchCity">
        <input
          v-model="citySearch"
          type="text"
          placeholder="Search city (e.g. Seattle)"
          class="aether-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
        />
        <button
          type="submit"
          class="inline-flex h-7 w-7 items-center justify-center rounded-lg aether-accent-bg text-slate-950 cursor-pointer"
          :disabled="searchingCity"
        >
          <Loader2 v-if="searchingCity" class="h-3.5 w-3.5 animate-spin" />
          <Search v-else class="h-3.5 w-3.5" />
        </button>
      </form>

      <button
        type="button"
        class="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
        @click="requestGeolocation"
      >
        <MapPin class="h-3.5 w-3.5" />
        Use Browser Geolocation
      </button>

      <p v-if="errorMsg" class="text-[11px] text-amber-300">{{ errorMsg }}</p>
    </div>
  </div>
</template>

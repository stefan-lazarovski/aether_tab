import { computed, ref } from 'vue'
import type { WeatherSceneId } from '@/types/widgets'

export interface WeatherSceneDefinition {
  id: WeatherSceneId
  label: string
  subtitle: string
  imageUrl: string
  tintOverlay: string
  hasRainEffect?: boolean
}

export const WEATHER_SCENES: WeatherSceneDefinition[] = [
  {
    id: 'rainy-forest',
    label: 'Rainy Forest',
    subtitle: 'Rain, drizzle, fog & cloudy skies',
    imageUrl: './images/weather/rainy-forest.jpg',
    tintOverlay:
      'linear-gradient(180deg, rgba(13, 19, 17, 0.42) 0%, rgba(13, 19, 17, 0.24) 50%, rgba(8, 12, 11, 0.6) 100%)',
    hasRainEffect: true,
  },
  {
    id: 'storm',
    label: 'Storm Ridge',
    subtitle: 'Thunderstorms & heavy squalls',
    imageUrl: './images/weather/storm.jpg',
    tintOverlay:
      'linear-gradient(180deg, rgba(6, 9, 18, 0.42) 0%, rgba(8, 12, 22, 0.25) 50%, rgba(4, 7, 14, 0.6) 100%)',
    hasRainEffect: true,
  },
  {
    id: 'clear-day',
    label: 'Alpine Dusk',
    subtitle: 'Clear & crisp daytime skies',
    imageUrl: './images/weather/clear-day.jpg',
    tintOverlay:
      'linear-gradient(180deg, rgba(6, 11, 20, 0.32) 0%, rgba(7, 12, 22, 0.22) 50%, rgba(4, 8, 16, 0.52) 100%)',
  },
  {
    id: 'clear-night',
    label: 'Starry Forest',
    subtitle: 'Clear midnight & twilight skies',
    imageUrl: './images/weather/clear-night.jpg',
    tintOverlay:
      'linear-gradient(180deg, rgba(3, 6, 14, 0.3) 0%, rgba(4, 8, 18, 0.2) 50%, rgba(2, 5, 12, 0.52) 100%)',
  },
  {
    id: 'snow',
    label: 'Winter Pines',
    subtitle: 'Snowfall & frosty conditions',
    imageUrl: './images/weather/snow.jpg',
    tintOverlay:
      'linear-gradient(180deg, rgba(7, 12, 20, 0.38) 0%, rgba(8, 14, 24, 0.26) 50%, rgba(5, 9, 16, 0.55) 100%)',
  },
]

const SCENE_MAP: Record<WeatherSceneId, WeatherSceneDefinition> = Object.fromEntries(
  WEATHER_SCENES.map((s) => [s.id, s]),
) as Record<WeatherSceneId, WeatherSceneDefinition>

/**
 * Maps an Open-Meteo WMO weather code + daytime flag into an atmospheric dark wallpaper scene.
 * Rain, drizzle, fog, and cloudy conditions intentionally map to the moody Rainy Forest.
 */
export function mapWmoToScene(weatherCode: number, isDay: boolean): WeatherSceneId {
  if (weatherCode >= 95) return 'storm'
  if ((weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86) {
    return 'snow'
  }
  // Partly cloudy / Overcast (2-3), Fog (45-48), Drizzle (51-57), Rain & Showers (61-67, 80-82)
  if (
    weatherCode === 2 ||
    weatherCode === 3 ||
    weatherCode === 45 ||
    weatherCode === 48 ||
    (weatherCode >= 51 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82)
  ) {
    return 'rainy-forest'
  }
  // Clear / Mainly clear (0-1)
  return isDay ? 'clear-day' : 'clear-night'
}

const LIVE_STORAGE_KEY = 'utilidor:live-weather-scene'

function readInitialScene(): WeatherSceneId {
  try {
    const saved = window.localStorage.getItem(LIVE_STORAGE_KEY)
    if (saved && saved in SCENE_MAP) {
      return saved as WeatherSceneId
    }
  } catch {
    // ignore
  }
  return 'rainy-forest'
}

const liveSceneId = ref<WeatherSceneId>(readInitialScene())
const liveConditionLabel = ref<string>('Cloudy / Rainy')
const liveCity = ref<string>('')
const hasLiveWeather = ref<boolean>(false)

export function useWeatherAtmosphere() {
  function publishWeatherCondition(
    weatherCode: number,
    isDay: boolean,
    conditionLabel: string,
    cityName: string,
  ) {
    const scene = mapWmoToScene(weatherCode, isDay)
    liveSceneId.value = scene
    liveConditionLabel.value = conditionLabel
    liveCity.value = cityName
    hasLiveWeather.value = true
    try {
      window.localStorage.setItem(LIVE_STORAGE_KEY, scene)
    } catch {
      // ignore
    }
  }

  function getSceneDefinition(id: WeatherSceneId): WeatherSceneDefinition {
    return SCENE_MAP[id] ?? WEATHER_SCENES[0]!
  }

  const activeLiveScene = computed<WeatherSceneDefinition>(() =>
    getSceneDefinition(liveSceneId.value),
  )

  return {
    scenes: WEATHER_SCENES,
    liveSceneId,
    liveConditionLabel,
    liveCity,
    hasLiveWeather,
    activeLiveScene,
    publishWeatherCondition,
    getSceneDefinition,
  }
}

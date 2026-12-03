<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useIntervalFn } from '@vueuse/core'
import { Clock, Pause, Play, RotateCcw, Timer, X } from 'lucide-vue-next'
import type { ClockSettings, WidgetInstance } from '@/types/widgets'
import { useWidgetsStore } from '@/stores/useWidgetsStore'

const props = defineProps<{
  widget: WidgetInstance
  configOpen: boolean
}>()

const emit = defineEmits<{
  closeConfig: []
}>()

const widgetsStore = useWidgetsStore()
const now = ref(new Date())
useIntervalFn(() => {
  now.value = new Date()
}, 1000)

const settings = computed<ClockSettings>(
  () => props.widget.settings as unknown as ClockSettings,
)

function updateSetting<K extends keyof ClockSettings>(key: K, value: ClockSettings[K]) {
  widgetsStore.updateWidgetSettings(props.widget.id, { [key]: value })
}

// Clock formatting
const formattedTime = computed(() => {
  const date = now.value
  const hours24 = date.getHours()
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')

  if (settings.value.use24Hour) {
    const h = String(hours24).padStart(2, '0')
    return settings.value.showSeconds ? `${h}:${minutes}:${seconds}` : `${h}:${minutes}`
  }

  const h12 = hours24 % 12 || 12
  return settings.value.showSeconds
    ? `${h12}:${minutes}:${seconds}`
    : `${h12}:${minutes}`
})

const amPmSuffix = computed(() => {
  if (settings.value.use24Hour) return ''
  return now.value.getHours() >= 12 ? 'PM' : 'AM'
})

const formattedDate = computed(() => {
  return now.value.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
})

const greetingText = computed(() => {
  const hour = now.value.getHours()
  let salutation = 'Good evening'
  if (hour >= 5 && hour < 12) salutation = 'Good morning'
  else if (hour >= 12 && hour < 17) salutation = 'Good afternoon'
  else if (hour >= 22 || hour < 5) salutation = 'Good night'

  const name = settings.value.greetingName?.trim()
  return name ? `${salutation}, ${name}` : salutation
})

// Pomodoro timer state
const mode = ref<'clock' | 'pomodoro'>('clock')
const pomoPhase = ref<'focus' | 'break'>('focus')
const pomoRunning = ref(false)
const pomoRemainingSec = ref((settings.value.pomodoroFocusMin || 25) * 60)
let pomoInterval: ReturnType<typeof setInterval> | null = null

const pomoTotalSec = computed(() => {
  const mins =
    pomoPhase.value === 'focus'
      ? settings.value.pomodoroFocusMin || 25
      : settings.value.pomodoroBreakMin || 5
  return Math.max(1, mins) * 60
})

const pomoProgressPct = computed(() => {
  return Math.min(
    100,
    Math.max(0, ((pomoTotalSec.value - pomoRemainingSec.value) / pomoTotalSec.value) * 100),
  )
})

const pomoFormatted = computed(() => {
  const m = Math.floor(pomoRemainingSec.value / 60)
  const s = pomoRemainingSec.value % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
})

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(587.33, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.6)
  } catch {
    // Ignore audio context restrictions
  }
}

function stopTimer() {
  pomoRunning.value = false
  if (pomoInterval) {
    clearInterval(pomoInterval)
    pomoInterval = null
  }
}

function toggleTimer() {
  if (pomoRunning.value) {
    stopTimer()
    return
  }
  pomoRunning.value = true
  pomoInterval = setInterval(() => {
    if (pomoRemainingSec.value > 1) {
      pomoRemainingSec.value -= 1
    } else {
      playSoftChime()
      pomoPhase.value = pomoPhase.value === 'focus' ? 'break' : 'focus'
      pomoRemainingSec.value = pomoTotalSec.value
      stopTimer()
    }
  }, 1000)
}

function resetTimer() {
  stopTimer()
  pomoRemainingSec.value = pomoTotalSec.value
}

function switchPomoPhase(nextPhase: 'focus' | 'break') {
  stopTimer()
  pomoPhase.value = nextPhase
  pomoRemainingSec.value =
    (nextPhase === 'focus'
      ? settings.value.pomodoroFocusMin || 25
      : settings.value.pomodoroBreakMin || 5) * 60
}

watch(
  () => [settings.value.pomodoroFocusMin, settings.value.pomodoroBreakMin],
  () => {
    if (!pomoRunning.value) {
      pomoRemainingSec.value = pomoTotalSec.value
    }
  },
)

onUnmounted(() => {
  stopTimer()
})
</script>

<template>
  <div class="flex flex-col justify-between h-full gap-3">
    <!-- Mode Pill Switch -->
    <div class="flex items-center justify-between pr-20">
      <div class="inline-flex items-center rounded-full bg-black/20 p-0.5 border border-white/10">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
          :class="
            mode === 'clock'
              ? 'bg-white/15 text-[var(--aether-text)]'
              : 'aether-text-muted hover:text-[var(--aether-text)]'
          "
          @click="mode = 'clock'"
        >
          <Clock class="h-3.5 w-3.5" />
          Clock
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
          :class="
            mode === 'pomodoro'
              ? 'bg-white/15 text-[var(--aether-text)]'
              : 'aether-text-muted hover:text-[var(--aether-text)]'
          "
          @click="mode = 'pomodoro'"
        >
          <Timer class="h-3.5 w-3.5" />
          Pomodoro
          <span
            v-if="pomoRunning"
            class="h-1.5 w-1.5 rounded-full aether-accent-bg animate-pulse"
          />
        </button>
      </div>
    </div>

    <!-- Clock View -->
    <div v-if="mode === 'clock'" class="flex flex-col justify-center py-1">
      <div class="flex items-baseline gap-2">
        <time
          class="text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums leading-none"
        >
          {{ formattedTime }}
        </time>
        <span v-if="amPmSuffix" class="text-lg font-medium aether-text-muted">
          {{ amPmSuffix }}
        </span>
      </div>
      <p class="mt-2.5 text-base sm:text-lg font-medium tracking-tight">
        {{ greetingText }}
      </p>
      <p v-if="settings.showDate" class="mt-0.5 text-xs sm:text-sm aether-text-muted">
        {{ formattedDate }}
      </p>
    </div>

    <!-- Pomodoro Focus Timer View -->
    <div v-else class="flex flex-col justify-center gap-3 py-1">
      <div class="flex items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <button
              type="button"
              class="text-xs font-medium px-2 py-0.5 rounded-md transition-colors cursor-pointer"
              :class="
                pomoPhase === 'focus'
                  ? 'aether-accent-bg text-slate-950'
                  : 'bg-white/10 aether-text-muted hover:bg-white/15'
              "
              @click="switchPomoPhase('focus')"
            >
              Focus {{ settings.pomodoroFocusMin }}m
            </button>
            <button
              type="button"
              class="text-xs font-medium px-2 py-0.5 rounded-md transition-colors cursor-pointer"
              :class="
                pomoPhase === 'break'
                  ? 'aether-accent-bg text-slate-950'
                  : 'bg-white/10 aether-text-muted hover:bg-white/15'
              "
              @click="switchPomoPhase('break')"
            >
              Break {{ settings.pomodoroBreakMin }}m
            </button>
          </div>
          <div class="text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums leading-none">
            {{ pomoFormatted }}
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex h-11 w-11 items-center justify-center rounded-full aether-accent-bg text-slate-950 hover:opacity-90 transition-opacity cursor-pointer"
            :aria-label="pomoRunning ? 'Pause timer' : 'Start timer'"
            @click="toggleTimer"
          >
            <Pause v-if="pomoRunning" class="h-5 w-5" />
            <Play v-else class="h-5 w-5 translate-x-0.5" />
          </button>
          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Reset timer"
            @click="resetTimer"
          >
            <RotateCcw class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- Progress bar -->
      <div class="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
        <div
          class="h-full rounded-full aether-accent-bg transition-all duration-500"
          :style="{ width: `${pomoProgressPct}%` }"
        />
      </div>
    </div>

    <!-- Inline Widget Config Panel -->
    <div
      v-if="configOpen"
      class="mt-2 pt-3 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
    >
      <div class="sm:col-span-2 flex items-center justify-between">
        <span class="font-semibold uppercase tracking-wider aether-text-muted text-[11px]">
          Clock Settings
        </span>
        <button
          type="button"
          class="p-1 rounded hover:bg-white/10 cursor-pointer"
          @click="emit('closeConfig')"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>

      <label class="flex flex-col gap-1">
        <span class="aether-text-muted">Greeting Name</span>
        <input
          type="text"
          :value="settings.greetingName"
          placeholder="Your name"
          class="aether-input rounded-lg px-2.5 py-1.5 text-xs"
          @input="updateSetting('greetingName', ($event.target as HTMLInputElement).value)"
        />
      </label>

      <div class="flex flex-wrap items-center gap-3 self-end pb-1">
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            :checked="settings.use24Hour"
            class="accent-[var(--aether-accent)]"
            @change="updateSetting('use24Hour', ($event.target as HTMLInputElement).checked)"
          />
          <span>24h format</span>
        </label>
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            :checked="settings.showSeconds"
            class="accent-[var(--aether-accent)]"
            @change="updateSetting('showSeconds', ($event.target as HTMLInputElement).checked)"
          />
          <span>Seconds</span>
        </label>
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            :checked="settings.showDate"
            class="accent-[var(--aether-accent)]"
            @change="updateSetting('showDate', ($event.target as HTMLInputElement).checked)"
          />
          <span>Date</span>
        </label>
      </div>

      <label class="flex flex-col gap-1">
        <span class="aether-text-muted">Focus Minutes</span>
        <input
          type="number"
          min="5"
          max="90"
          :value="settings.pomodoroFocusMin"
          class="aether-input rounded-lg px-2.5 py-1.5 text-xs"
          @change="
            updateSetting(
              'pomodoroFocusMin',
              Math.min(90, Math.max(5, Number(($event.target as HTMLInputElement).value) || 25)),
            )
          "
        />
      </label>

      <label class="flex flex-col gap-1">
        <span class="aether-text-muted">Break Minutes</span>
        <input
          type="number"
          min="1"
          max="30"
          :value="settings.pomodoroBreakMin"
          class="aether-input rounded-lg px-2.5 py-1.5 text-xs"
          @change="
            updateSetting(
              'pomodoroBreakMin',
              Math.min(30, Math.max(1, Number(($event.target as HTMLInputElement).value) || 5)),
            )
          "
        />
      </label>
    </div>
  </div>
</template>

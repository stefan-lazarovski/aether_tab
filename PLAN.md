# Project Specification: Custom Vue 3 Browser Landing Page ("AetherTab")

## 1. Project Overview
Build a fast, customizable, privacy-first browser new-tab landing page using **Vue 3 (Composition API)**, **Vite**, **Tailwind CSS**, and **Pinia**. The application should feel snappy, support rich dynamic backgrounds, and feature a modular, drag-and-drop widget grid persisted via `localStorage` (or Chrome/Firefox Extension Storage APIs).

---

## 2. Creative Concepts & Widget Ideas

### Aesthetic & Background Concepts
1. **Dynamic Ambient Wallpapers:**
   - **Time-of-Day Shader/Gradient:** Smooth CSS mesh gradients or WebGL shaders that shift colors subtly based on local sunrise, noon, sunset, and night.
   - **Curated API + Local Fallback:** Integration with Unsplash/Pexels APIs with a local IndexedDB cache for instant offline loading, plus support for custom user-uploaded images or looping ambient videos.
   - **Glassmorphism UI:** Frosted glass (`backdrop-filter: blur()`) widget cards with adaptive light/dark text contrast calculated from the background's average luminance.
2. **Focus Modes (Profiles):**
   - Switchable workspace presets (e.g., *Deep Work*, *Morning Briefing*, *Chill/Media*) that dynamically hide/show specific widgets and change the background theme.

### Widget Ideas
- **Omni-Search Bar:** Keyboard-first (`/` or `Cmd+K` to focus) search bar supporting instant engine switching via bangs (e.g., `!g` Google, `!gh` GitHub, `!yt` YouTube, `!ddg` DuckDuckGo) and bookmark filtering.
- **Smart Clock & Greeting:** Minimalist digital/analog clock with dynamic greetings, timezone world-clocks, and a built-in **Pomodoro Focus Timer** toggle.
- **Quick Links / Speed Dial:** Favicon-fetching bookmark grid organized into collapsible folders or dock-style icons.
- **Scratchpad / Markdown Notes:** Instant auto-saving quick notes with basic Markdown preview and export-to-`.md` capability.
- **Task & Habit Micro-Tracker:** Lightweight daily to-do list that resets or rolls over unfinished tasks at midnight.
- **Weather & Air Quality:** Minimalist current conditions + 3-day forecast using Open-Meteo (no API key required).
- **Developer / System Pulse (Optional):** Quick GitHub PR/Issue counter, RSS/HackerNews top 5 feed, or a JSON formatter/UUID generator utility drawer.

---

## 3. Tech Stack & Architecture

- **Framework:** Vue 3 (`<script setup lang="ts">`)
- **Build Tool:** Vite (configured for both standard web hosting and Browser Extension `manifest.json` output)
- **Styling:** Tailwind CSS v4 + CSS Variables for dynamic theming
- **State Management:** Pinia with a custom `localStorage` / `chrome.storage.local` persistence plugin
- **Icons:** `lucide-vue-next`
- **Grid/Drag-and-Drop:** `@vueuse/core` (`useDraggable`, `useStorage`, `useNow`, `useDark`) or `gridstack` / custom CSS Grid layout engine.

---

## 4. Directory Structure

```text
src/
├── assets/
│   └── wallpapers/          # Fallback high-res compressed WebP wallpapers
├── components/
│   ├── background/
│   │   ├── BackgroundManager.vue
│   │   └── AmbientGradient.vue
│   ├── layout/
│   │   ├── WidgetGrid.vue
│   │   ├── WidgetWrapper.vue # Handles glass styling, drag handle, settings/remove actions
│   │   └── SettingsDrawer.vue
│   └── widgets/
│       ├── ClockWidget.vue
│       ├── SearchWidget.vue
│       ├── BookmarksWidget.vue
│       ├── TodoWidget.vue
│       ├── NotesWidget.vue
│       └── WeatherWidget.vue
├── composables/
│   ├── useWallpaper.ts
│   └── useSearchBangs.ts
├── stores/
│   ├── useSettingsStore.ts   # Theme, blur intensity, wallpaper config, active profile
│   └── useWidgetsStore.ts    # Active widgets, grid coordinates, widget-specific data
├── types/
│   └── widgets.ts            # TypeScript interfaces for WidgetConfig, GridPosition, etc.
├── App.vue
└── main.ts
public/
└── manifest.json             # Chrome/Firefox New Tab override manifest (Manifest V3)
```

---

## 5. Data Models (`src/types/widgets.ts`)

```typescript
export type WidgetType = 'clock' | 'search' | 'bookmarks' | 'todo' | 'notes' | 'weather';

export interface WidgetInstance {
  id: string;
  type: WidgetType;
  title: string;
  position: {
    col: number;
    row: number;
    colSpan: number;
    rowSpan: number;
  };
  settings: Record<string, any>;
}

export interface BackgroundConfig {
  mode: 'gradient' | 'image' | 'solid';
  sourceUrl: string;
  blurPx: number;
  dimOpacity: number; // 0.0 to 0.8 for text readability
}
```

---

## 6. Agent Implementation Roadmap

Please execute the build in the following sequential phases:

### Phase 1: Project Initialization & Core Layout
1. Initialize a Vite + Vue 3 + TypeScript + Tailwind CSS project and install `pinia`, `@vueuse/core`, and `lucide-vue-next`.
2. Create `public/manifest.json` configured with `"chrome_url_overrides": { "newtab": "index.html" }` so the build output works natively as a browser extension as well as a web app.
3. Implement `useSettingsStore` and `useWidgetsStore` with automatic persistence to `localStorage`.

### Phase 2: Background Engine & Glassmorphism UI
1. Build `BackgroundManager.vue` supporting:
   - Custom image URL input + local file upload (converted to Base64 or stored in IndexedDB).
   - Dynamic CSS mesh gradient mode.
   - Overlay controls for **Backdrop Blur (`0px–24px`)** and **Dimming Overlay (`0%–70%`)**.
2. Build `WidgetWrapper.vue` providing consistent frosted-glass cards, hover controls (configure, resize, delete), and edit-mode toggle.

### Phase 3: Core MVP Widgets
Implement the following widgets with clean, responsive layouts:
1. **`ClockWidget.vue`:** 12h/24h toggle, date display, customizable greeting name, and built-in Pomodoro timer mode.
2. **`SearchWidget.vue`:** Auto-focus on load, keyboard shortcut (`/`), and bang prefix parsing (`!g`, `!gh`, `!yt`, `!w`).
3. **`BookmarksWidget.vue`:** Add/edit/delete links with automatic Google/DuckDuckGo favicon fetching (`https://icons.duckduckgo.com/ip3/${domain}.ico`).
4. **`TodoWidget.vue` & `NotesWidget.vue`:** Reactive task checklist and auto-saving markdown scratchpad.
5. **`WeatherWidget.vue`:** Fetch current weather via Open-Meteo API using browser geolocation (or manual city coordinates fallback).

### Phase 4: Customization & Polish
1. Build `SettingsDrawer.vue` (accessible via a subtle bottom-right gear icon) allowing users to:
   - Add/remove widgets from a widget catalog.
   - Customize background settings and theme accents.
   - Export/Import their entire configuration as a `.json` backup file.
2. Ensure zero layout shift (CLS = 0) on load and bundle size under 150KB gzipped for instant new-tab rendering.
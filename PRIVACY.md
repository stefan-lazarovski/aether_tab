# Privacy Policy for AetherTab

**Effective Date:** December 3, 2026

AetherTab is a privacy-first browser new-tab extension designed to keep your workspace fast, customizable, and completely under your control.

## 1. Data Collection & Storage
**AetherTab does not collect, sell, rent, or transmit your personal data to any developer-controlled server.** There are no accounts, no analytics, no tracking scripts, and no advertisements.

All of your workspace data is stored **exclusively on your device** using standard browser storage APIs:
- **`localStorage` & `chrome.storage.local`:** Stores your widget layout, theme preferences, bookmarks, daily tasks, scratchpad notes, weather city/coordinates, and focus profile settings.
- **`IndexedDB`:** Stores custom wallpaper images that you choose to upload from your device so they load instantly offline.

## 2. Permissions Explained
AetherTab requests only the minimum browser permission required to function:
- **`storage`:** Used solely to persist your AetherTab layout, widgets, and appearance preferences locally in your browser.

## 3. Optional Third-Party Network Requests
To power optional live features, your browser makes direct requests to third-party services only when those features are active:
- **Weather Forecasts (Open-Meteo):** When the Weather widget is active, your configured city name or geographic coordinates (latitude/longitude) are sent directly from your browser to [Open-Meteo](https://open-meteo.com/) (`api.open-meteo.com` and `geocoding-api.open-meteo.com`) to retrieve current conditions and a 3-day forecast.
  - **Browser Geolocation:** Using your device's location is strictly opt-in and only triggered when you explicitly click *"Use Browser Geolocation"* inside the Weather widget settings and grant browser permission.
- **Bookmark Favicons (DuckDuckGo):** When the Speed Dial / Bookmarks widget renders your saved links, your browser requests site icons from `icons.duckduckgo.com` using the bookmark's domain name.
- **Web Search (Omni-Search):** Submitting a query in the Omni-Search widget navigates directly to the search engine you selected (e.g., Google, DuckDuckGo, GitHub, YouTube, or Wikipedia). No search queries are logged or intercepted by AetherTab.

## 4. Data Retention & User Control
Because all data resides locally on your device, you have complete control over it at any time:
- **Export / Import:** Download a portable `.json` backup of your configuration or restore one from the *Backup* tab in AetherTab Studio.
- **Delete / Reset:** Clear uploaded wallpapers, remove individual items, reset AetherTab to factory defaults in Settings, or uninstall the extension to remove all locally stored extension data.

## 5. Changes to This Policy
If AetherTab's data practices change in a future release, this Privacy Policy will be updated with a revised effective date.

## 6. Contact
For questions or feedback regarding privacy, please open an issue on the AetherTab project repository.

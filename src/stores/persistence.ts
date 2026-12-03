import type { PiniaPluginContext } from 'pinia'

interface ChromeStorageArea {
  get: (keys: string[], callback: (items: Record<string, unknown>) => void) => void
  set: (items: Record<string, unknown>) => void
}

function getChromeStorageLocal(): ChromeStorageArea | null {
  const g = globalThis as unknown as {
    chrome?: { storage?: { local?: ChromeStorageArea } }
  }
  return g.chrome?.storage?.local ?? null
}

const STORAGE_PREFIX = 'aethertab:v2:'

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function deepMerge<T extends Record<string, unknown>>(target: T, source: Record<string, unknown>): T {
  const result: Record<string, unknown> = { ...target }
  for (const key of Object.keys(source)) {
    const srcVal = source[key]
    const tgtVal = result[key]
    if (isPlainObject(srcVal) && isPlainObject(tgtVal)) {
      result[key] = deepMerge(tgtVal, srcVal)
    } else if (srcVal !== undefined) {
      result[key] = srcVal
    }
  }
  return result as T
}

export function createPersistencePlugin(persistedStoreIds: string[]) {
  return ({ store }: PiniaPluginContext) => {
    if (!persistedStoreIds.includes(store.$id)) return

    const storageKey = `${STORAGE_PREFIX}${store.$id}`

    // Synchronous hydration from localStorage for zero layout shift (CLS = 0)
    try {
      const raw = window.localStorage.getItem(storageKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (isPlainObject(parsed)) {
          const merged = deepMerge(
            JSON.parse(JSON.stringify(store.$state)) as Record<string, unknown>,
            parsed,
          )
          store.$patch((state) => {
            Object.assign(state, merged)
          })
        }
      } else {
        // Fallback: check chrome.storage.local when running as a browser extension
        const chromeStorage = getChromeStorageLocal()
        if (chromeStorage) {
          chromeStorage.get([storageKey], (items) => {
            const saved = items[storageKey]
            if (isPlainObject(saved)) {
              const merged = deepMerge(
                JSON.parse(JSON.stringify(store.$state)) as Record<string, unknown>,
                saved,
              )
              store.$patch((state) => {
            Object.assign(state, merged)
          })
            }
          })
        }
      }
    } catch {
      // Ignore malformed storage data and fall back to defaults
    }

    // Persist state mutations
    store.$subscribe(
      (_mutation, state) => {
        try {
          const serialized = JSON.stringify(state)
          window.localStorage.setItem(storageKey, serialized)
          const chromeStorage = getChromeStorageLocal()
          if (chromeStorage) {
            chromeStorage.set({ [storageKey]: JSON.parse(serialized) })
          }
        } catch {
          // Ignore quota errors gracefully
        }
      },
      { detached: true },
    )
  }
}

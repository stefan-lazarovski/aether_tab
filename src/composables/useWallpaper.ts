import { ref } from 'vue'

const DB_NAME = 'aethertab-media'
const STORE_NAME = 'wallpapers'
const UPLOADED_KEY = 'custom-wallpaper'

const uploadedImageUrl = ref<string | null>(null)
let loadedOnce = false

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'))
      return
    }
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'))
  })
}

async function readStoredWallpaper(): Promise<string | null> {
  try {
    const db = await openDb()
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(UPLOADED_KEY)
      req.onsuccess = () => {
        const value = req.result
        resolve(typeof value === 'string' ? value : null)
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

async function writeStoredWallpaper(dataUrl: string): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const req = tx.objectStore(STORE_NAME).put(dataUrl, UPLOADED_KEY)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

async function deleteStoredWallpaper(): Promise<void> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const req = tx.objectStore(STORE_NAME).delete(UPLOADED_KEY)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  } catch {
    // ignore
  }
}

/**
 * Estimates relative luminance (0..1) of a hex color string.
 */
export function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '').trim()
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  if (full.length !== 6) return 0.1
  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Samples an image on a tiny offscreen canvas to determine average brightness.
 * Returns null if CORS blocks canvas readback.
 */
export function sampleImageLuminance(src: string): Promise<number | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 24
        canvas.height = 24
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(null)
          return
        }
        ctx.drawImage(img, 0, 0, 24, 24)
        const data = ctx.getImageData(0, 0, 24, 24).data
        let total = 0
        const pixels = data.length / 4
        for (let i = 0; i < data.length; i += 4) {
          const r = (data[i] ?? 0) / 255
          const g = (data[i + 1] ?? 0) / 255
          const b = (data[i + 2] ?? 0) / 255
          total += 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        resolve(pixels > 0 ? total / pixels : null)
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export function useWallpaper() {
  async function loadUploadedWallpaper(): Promise<string | null> {
    if (loadedOnce) return uploadedImageUrl.value
    loadedOnce = true
    uploadedImageUrl.value = await readStoredWallpaper()
    return uploadedImageUrl.value
  }

  async function saveUploadedFile(file: File): Promise<string> {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result)
        } else {
          reject(new Error('Could not read file'))
        }
      }
      reader.onerror = () => reject(reader.error ?? new Error('File read error'))
      reader.readAsDataURL(file)
    })

    await writeStoredWallpaper(dataUrl)
    uploadedImageUrl.value = dataUrl
    loadedOnce = true
    return dataUrl
  }

  async function clearUploadedWallpaper(): Promise<void> {
    await deleteStoredWallpaper()
    uploadedImageUrl.value = null
  }

  return {
    uploadedImageUrl,
    loadUploadedWallpaper,
    saveUploadedFile,
    clearUploadedWallpaper,
  }
}

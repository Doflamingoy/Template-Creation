// Media library: photos uploaded once and used in any image field.
// Fields store a reference (`media:<id>`), so replacing a photo updates every page using it.
// Photos are kept with the site (Save sends them), so they're shrunk on upload.

export interface MediaFile {
  id: string
  name: string
  /** MIME type, e.g. image/jpeg. */
  type: string
  width: number
  height: number
  /** Bytes, as stored. */
  size: number
  dataUrl: string
  alt: string
  uploadedAt: string
}

export type MediaCategory = 'banners' | 'games' | 'logos'

export const MEDIA_PREFIX = 'media:'
/** Biggest file accepted from the computer. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
/** All stored photos together: they travel with every Save. */
export const LIBRARY_LIMIT_BYTES = 6 * 1024 * 1024
/** Wider photos are scaled down to this. */
const MAX_WIDTH = 2400

export function mediaRef(id: string) {
  return MEDIA_PREFIX + id
}

export function mediaIdOf(url: string) {
  return url.startsWith(MEDIA_PREFIX) ? url.slice(MEDIA_PREFIX.length) : null
}

/** Banners are wide, game art is tall, logos and icons are small or square. */
export function mediaCategory(f: MediaFile): MediaCategory {
  const ratio = f.width / Math.max(f.height, 1)
  if (f.type === 'image/svg+xml' || (f.width <= 512 && f.height <= 512)) return 'logos'
  if (ratio >= 1.5) return 'banners'
  if (ratio < 0.95) return 'games'
  return 'logos'
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function formatDims(f: Pick<MediaFile, 'width' | 'height'>) {
  return `${f.width} × ${f.height}`
}

export function formatType(type: string) {
  const name = { 'image/jpeg': 'JPG', 'image/svg+xml': 'SVG', 'image/webp': 'WebP' }[type]
  return `${name ?? type.replace('image/', '').toUpperCase()} image`
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** Bytes a data: URL takes up in the saved site. */
export function dataUrlBytes(dataUrl: string) {
  return dataUrl.length
}

function readAsDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('read'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('decode'))
    img.src = src
  })
}

/**
 * Reads a photo from the computer: checks it, scales big ones down and re-encodes
 * when that makes it smaller. SVG and GIF (animation) are kept as they are.
 */
export async function readPhoto(file: File): Promise<Omit<MediaFile, 'id' | 'alt' | 'uploadedAt'>> {
  if (!file.type.startsWith('image/')) throw new Error(`${file.name} isn’t an image.`)
  if (file.size > MAX_UPLOAD_BYTES) throw new Error(`${file.name} is bigger than 10 MB.`)

  const original = await readAsDataUrl(file)
  let img: HTMLImageElement
  try {
    img = await loadImage(original)
  } catch {
    throw new Error(`${file.name} couldn’t be opened as an image.`)
  }
  const width = img.naturalWidth || 300
  const height = img.naturalHeight || 150
  const base = { name: file.name, type: file.type, width, height }

  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return { ...base, dataUrl: original, size: dataUrlBytes(original) }
  }

  const scale = Math.min(1, MAX_WIDTH / width)
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
  // PNGs may be see-through (logos), so they stay PNG; photos become JPEG.
  const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const encoded = canvas.toDataURL(outType, 0.85)
  const best = scale < 1 || encoded.length < original.length ? encoded : original
  return {
    ...base,
    type: best === original ? file.type : outType,
    width: w,
    height: h,
    dataUrl: best,
    size: dataUrlBytes(best),
  }
}

/** Theme art (Import Preset from Figma) is scaled down to this width. */
const ART_WIDTH = 1600

/**
 * Reads a theme image downloaded for an imported preset: scaled down to ART_WIDTH and saved
 * as WebP, which keeps cut-outs see-through at a fraction of PNG's size.
 */
export async function readArt(
  blob: Blob,
  name: string,
  /** Drawn this see-through (0–1), for a faint pattern. */
  opacity?: number,
): Promise<Omit<MediaFile, 'id' | 'alt' | 'uploadedAt'>> {
  let img: HTMLImageElement
  try {
    img = await loadImage(await readAsDataUrl(blob))
  } catch {
    throw new Error(`${name} couldn’t be opened as an image.`)
  }
  const width = img.naturalWidth || 300
  const height = img.naturalHeight || 150
  const scale = Math.min(1, ART_WIDTH / width)
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  if (opacity !== undefined) ctx.globalAlpha = opacity
  ctx.drawImage(img, 0, 0, w, h)
  const dataUrl = canvas.toDataURL('image/webp', 0.82)
  // Browsers that can't write WebP hand back a PNG instead.
  const type = dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/png'
  return { name, type, width: w, height: h, dataUrl, size: dataUrlBytes(dataUrl) }
}

/**
 * A menu icon downloaded as SVG for an imported preset, painted in `color` (the preset's
 * Highlight color, as the built-in themes' icons are).
 */
export function readIcon(
  svg: string,
  name: string,
  color: string,
): Omit<MediaFile, 'id' | 'alt' | 'uploadedAt'> {
  if (!/<svg[\s>]/i.test(svg)) throw new Error(`${name} isn’t an SVG icon.`)
  const painted = svg.replace(/\b(fill|stroke)="(?!none")[^"]*"/gi, `$1="${color}"`)
  const size = (attr: string) =>
    Number(painted.match(new RegExp(`<svg[^>]*\\b${attr}="(\\d+)`))?.[1]) || 20
  let binary = ''
  for (const byte of new TextEncoder().encode(painted)) binary += String.fromCharCode(byte)
  const dataUrl = `data:image/svg+xml;base64,${btoa(binary)}`
  return {
    name,
    type: 'image/svg+xml',
    width: size('width'),
    height: size('height'),
    dataUrl,
    size: dataUrlBytes(dataUrl),
  }
}

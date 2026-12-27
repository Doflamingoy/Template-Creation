import { api, ApiError } from '@/lib/api'
import type { Appearance } from '@/lib/appearance'
import type { MediaFile } from '@/lib/media'
import type { SportsSettings } from '@/lib/sports'
import type { Page, SiteLayout } from '@/lib/pageDraft'

/**
 * Saved work, identified by a short code that goes in the editor URL (?ref=…).
 *
 * Normally stored by the API (POST/GET/PUT /auth/sites), so the link works for anyone.
 * The API hands the saver a private edit key, kept in this browser: anyone can open
 * the link, but only the saver can overwrite it — others who Save get their own copy.
 * If the API can't be reached, the site is kept in this browser's localStorage instead.
 */
export interface SavedSite {
  v: 1
  savedAt: string
  site: string
  siteLayout: SiteLayout
  /** Missing from saves made before Appearance existed. */
  appearance?: Appearance
  /** Media library photos (data: URLs). Missing from older saves. */
  media?: MediaFile[]
  /** Switched-on game provider ids, in display order. Missing from older saves. */
  providers?: string[]
  /** Sportsbook settings. Missing from older saves. */
  sports?: SportsSettings
  pages: Page[]
  /** Set from when the home page opens with a Hero Banner (older saves had a Banner Rotator). */
  homeHero?: true
  /** Saved after Casino got its Providers sub-item (older saves get it once). */
  providersItem?: true
  /** Slug of the page that was open when saved. */
  current: string
}

const LOCAL_PREFIX = 'template-creation:save:'
const KEY_PREFIX = 'template-creation:edit-key:'
// No 0/o, 1/l/i: codes are easy to read back and type. Matches the API.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

export function makeRef(length = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
}

export function isRef(value: unknown): value is string {
  return typeof value === 'string' && new RegExp(`^[${ALPHABET}]{8}$`).test(value)
}

function isSavedSite(value: unknown): value is SavedSite {
  const site = value as SavedSite | null
  return !!site && site.v === 1 && Array.isArray(site.pages) && site.pages.length > 0
}

// ---- localStorage helpers (every access guarded: storage may be blocked) ----
function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

/**
 * True if this browser saved `ref` (holds its edit key, or saved it locally): it opens
 * the full editor. Anyone else opening the link only views the site.
 */
export function ownsSite(ref: string): boolean {
  return !!readStorage(KEY_PREFIX + ref) || !!readStorage(LOCAL_PREFIX + ref)
}

export type SaveResult =
  { where: 'server'; ref: string; copied: boolean } | { where: 'browser'; ref: string }

/**
 * Saves to the server: overwrites `ref` if this browser saved it, otherwise creates a
 * new code (`copied` = it started from someone else's link). Falls back to this browser.
 * Throws only if neither works.
 */
export async function saveSite(ref: string | null, site: SavedSite): Promise<SaveResult> {
  try {
    const key = ref ? readStorage(KEY_PREFIX + ref) : null
    if (ref && key) {
      try {
        await api.put(`/auth/sites/${ref}`, { data: site }, { 'X-Edit-Key': key })
        return { where: 'server', ref, copied: false }
      } catch (error) {
        // Gone or no longer ours: save a fresh copy instead.
        if (!(error instanceof ApiError) || ![403, 404].includes(error.status)) throw error
      }
    }
    const created = await api.post<{ ref: string; editKey: string }>('/auth/sites', { data: site })
    writeStorage(KEY_PREFIX + created.ref, created.editKey)
    return { where: 'server', ref: created.ref, copied: !!ref && !key }
  } catch {
    const code = ref ?? makeRef()
    if (!writeStorage(LOCAL_PREFIX + code, JSON.stringify(site))) {
      throw new Error('Could not save')
    }
    return { where: 'browser', ref: code }
  }
}

/** The saved site for `ref` (server first, then this browser), or null if none. */
export async function loadSite(ref: string): Promise<SavedSite | null> {
  if (!isRef(ref)) return null
  try {
    const found = await api.get<{ data: unknown }>(`/auth/sites/${ref}`)
    if (isSavedSite(found.data)) return found.data
  } catch {
    // Not on the server (or unreachable): try this browser.
  }
  try {
    const local = JSON.parse(readStorage(LOCAL_PREFIX + ref) ?? 'null') as unknown
    return isSavedSite(local) ? local : null
  } catch {
    return null
  }
}

// Import Preset from a Figma link: the API reads the file's color tokens (its variables, or
// the style guide's named swatches), its asset library images and its Nav Icon set; this
// turns the tokens into preset code and the images and icons into the preset's art.
import { AFFILIATE_SLUG } from '@/lib/affiliate'
import { api } from '@/lib/api'
import type { ColorKey, SiteColors } from '@/lib/appearance'
import type { AuthLook, AuthText } from '@/lib/authModal'
import {
  cardTitleLook,
  ctaLookFrom,
  drawFrame,
  installLookFrom,
  type FigmaLooks,
  type FrameLook,
  type TextLook,
} from '@/lib/figmaLooks'
import { mediaRef, readArt, readIcon, type MediaFile } from '@/lib/media'
import { CASINO_LOBBY_SLUG, type CardLook } from '@/lib/pageDraft'
import { PROMOTIONS_SLUG } from '@/lib/promotions'
import { NAV_ICONS, type ThemeArt } from '@/lib/themes'

type ModeColors = Partial<Record<'dark' | 'light', Record<string, string>>>

/** An asset library image: its layer name ("hero-landing") and a download link. */
export interface FigmaImage {
  name: string
  url: string
}

/** What POST /auth/figma/colors answers: token name ("bg/page") to hex, by mode, and images. */
export interface FigmaColors {
  name: string
  modes: ModeColors
  /** None for a design-token file. */
  images?: FigmaImage[]
  /** The Nav Icon set's icons by name ("slots"), as SVG links. */
  icons?: FigmaImage[]
  /** The file's Sign Up pop-up (its art and pattern are the images "auth-art", "auth-pattern"). */
  popup?: FigmaPopup
  /** The file's Feature Cards (their scenes and pattern are the images "card-scene-casino",
   *  "card-scene-sports", "card-pattern"). */
  cards?: FigmaCards
  /** The file's CTA Strip and sidebar Install Banner. */
  looks?: FigmaLooks
}

/** One mode's Feature Card look: CSS values named as CardLook's, and its title. */
type CardStyle = Pick<CardLook, 'glow' | 'edge' | 'button' | 'buttonEdge' | 'buttonText'> & {
  patternOpacity?: number
  title?: TextLook
}

/** The file's Feature Cards: their look in each mode, which part of the scene shows, the
 *  pattern's tile size (a part of the picture's own width) and the illustration's place. */
export interface FigmaCards {
  dark?: CardStyle
  light?: CardStyle
  scenePosition?: string
  patternScale?: number
  artWidth?: number
  artHeight?: number
  artTop?: number
  artRight?: number
}

/** A Sign Up pop-up's look in one mode: CSS values named as AuthLook's. */
export type PopupStyle = Omit<AuthLook, 'art' | 'logo' | 'pattern' | 'copy'>

/** The file's Sign Up pop-up: its look in each mode it has, its wording, how see-through its
 *  form's pattern is. */
export interface FigmaPopup {
  dark?: PopupStyle
  light?: PopupStyle
  copy?: Partial<Record<AuthText, string>>
  patternOpacity?: number
  /** The phone version's picture strip: its height (px) and its shade. */
  mobileBanner?: number
  mobileShade?: string
  /** Which part of the picture the strip shows (a CSS background-position). */
  mobileArtPosition?: string
  /** The strip as layers (2x renders placed in it, px) to put into one picture, and its size. */
  mobileLayers?: { url: string; x: number; y: number; w: number; h: number }[]
  mobileSize?: { w: number; h: number }
}

/** figma.com/design/… or /file/… links; the API checks the rest. */
export function isFigmaLink(text: string) {
  return /^https:\/\/(www\.)?figma\.com\/(design|file)\/[0-9a-zA-Z]{10,}/.test(text.trim())
}

/**
 * Which semantic tokens fill each site color, first match wins. The names are the Vobet
 * Foundation's (Alice, Pirate…): only brand values change between theme files.
 */
const TOKENS: Record<ColorKey, string[]> = {
  btnBg: ['bg/brand', 'brand/500'],
  btnText: ['text/on-brand'],
  secBg: ['bg/surface-raised', 'bg/interactive'],
  secText: ['text/primary', 'text/on-interactive'],
  heading: ['text/primary'],
  body: ['text/primary'],
  muted: ['text/secondary', 'text/tertiary'],
  link: ['text/brand-soft', 'text/link'],
  accent: ['text/brand', 'bg/brand'],
  page: ['bg/canvas', 'bg/page'],
  header: ['bg/canvas', 'bg/page'],
  sidebar: ['bg/page', 'bg/surface'],
  card: ['bg/surface'],
  border: ['border/strong', 'border/default'],
}

/** "Background / Page" and "bg/page" alike. */
const tokenKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, '-')

function siteColors(tokens: Record<string, string> | undefined): Partial<SiteColors> {
  const byKey = new Map(Object.entries(tokens ?? {}).map(([k, v]) => [tokenKey(k), v]))
  const colors: Partial<SiteColors> = {}
  for (const [key, names] of Object.entries(TOKENS) as [ColorKey, string[]][]) {
    const hit = names.map((n) => byKey.get(n)).find(Boolean)
    if (hit) colors[key] = hit
  }
  return colors
}

/** A Figma file's colors as preset code; a file with only Light mode uses it for both. */
export function presetCodeFromFigma({ name, modes }: FigmaColors): string {
  const dark = siteColors(modes.dark)
  const light = siteColors(modes.light)
  const hasDark = Object.keys(dark).length > 0
  const hasLight = Object.keys(light).length > 0
  return JSON.stringify(
    {
      name: name.replace(/[_-]+/g, ' ').trim(),
      colors: hasDark ? dark : light,
      ...(hasDark && hasLight ? { light } : {}),
    },
    null,
    2,
  )
}

export function fetchFigmaColors(url: string) {
  return api.post<FigmaColors>('/auth/figma/colors', { url: url.trim() })
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)

/** One theme of a design-token file: "color": { "bg/page": { "Dark": { "value": "#…" } } }. */
function tokenTheme(key: string, theme: Record<string, unknown>): FigmaColors | null {
  if (!isObject(theme.color)) return null
  const modes: ModeColors = {}
  for (const [token, byMode] of Object.entries(theme.color)) {
    if (!isObject(byMode)) continue
    for (const [modeName, entry] of Object.entries(byMode)) {
      const value = isObject(entry) ? entry.value : entry
      const mode = /light/i.test(modeName) ? 'light' : /dark/i.test(modeName) ? 'dark' : null
      if (mode && typeof value === 'string') (modes[mode] ??= {})[token] = value.toLowerCase()
    }
  }
  if (!modes.dark && !modes.light) return null
  const meta = isObject(theme.$meta) ? theme.$meta : {}
  return { name: typeof meta.theme === 'string' ? meta.theme : key, modes }
}

/**
 * The themes in a design-token .json from the developer handover (figd_<template>.json, or
 * figd_7play-all-themes.json keyed by template). Null when the file isn't one.
 */
export function tokenFileThemes(data: unknown): FigmaColors[] | null {
  if (!isObject(data)) return null
  const single = tokenTheme('Imported theme', data)
  if (single) return [single]
  const themes = Object.entries(data)
    .map(([key, theme]) => (isObject(theme) ? tokenTheme(key, theme) : null))
    .filter((t): t is FigmaColors => !!t)
  return themes.length ? themes : null
}

/** Asset names for a page's hero: the upgraded hero2-* art (Alice) before hero-*. */
const hero = (page: string) => [`hero2-${page}`, `hero-${page}`]

/**
 * Which asset library images fill each art slot, by layer name, first match wins. The
 * names are the 7Play templates' (Alice, Halloween…).
 */
const ART_SLOTS: Record<string, (string | RegExp)[]> = {
  logo: ['logo-horizontal', 'logo', /^logo/],
  banner0: hero('landing'),
  banner1: ['promo-welcome'],
  banner2: ['promo-tournament'],
  [`page:${CASINO_LOBBY_SLUG}`]: hero('casino-lobby'),
  [`page:${PROMOTIONS_SLUG}`]: hero('promotion'),
  [`page:${AFFILIATE_SLUG}`]: hero('affiliate'),
  'card:Casino': [/^feature-casino/],
  'card:Sports': [/^feature-sports/],
  vipHero: hero('vip'),
  offer0: ['fc-referral'],
  offer1: ['fc-commission'],
  how: ['fc-club'],
  // The Sign Up pop-up's pictures, which the API names so.
  'auth:art': ['auth-art'],
  'auth:pattern': ['auth-pattern'],
  // The Feature Cards' scenes and pattern, which the API names so.
  'scene:Casino': ['card-scene-casino'],
  'scene:Sports': ['card-scene-sports'],
  'cards:pattern': ['card-pattern'],
}

/**
 * Left navigation icons by item label, from the Figma Nav Icon set: the built-in themes'
 * labels, plus the items Figma has icons for and the built-in sets don't.
 */
const FIGMA_NAV_ICONS: Record<string, string> = {
  ...NAV_ICONS,
  'Fast Games': 'fast-games',
  Poker: 'poker',
  Bingo: 'bingo',
  Lottery: 'lottery',
  'E-Sports': 'e-sports',
  'Virtual Sports': 'virtual-sports',
  Providers: 'providers',
}

/** The image picked for each art slot; menu icons are "icon:<name>". */
export type ArtPicks = Record<string, FigmaImage>

export function pickThemeArt(
  images: FigmaImage[] | undefined,
  icons: FigmaImage[] | undefined,
): ArtPicks {
  const picks: ArtPicks = {}
  for (const [slot, names] of Object.entries(ART_SLOTS)) {
    const hit = names
      .map((n) => images?.find((i) => (typeof n === 'string' ? i.name === n : n.test(i.name))))
      .find(Boolean)
    if (hit) picks[slot] = hit
  }
  for (const name of new Set(Object.values(FIGMA_NAV_ICONS))) {
    const icon = icons?.find((i) => i.name === name)
    if (icon) picks[`icon:${name}`] = icon
  }
  return picks
}

/** Distinct images in the picks (one image can fill two slots). */
export function pickedImages(picks: ArtPicks) {
  return [...new Map(Object.values(picks).map((i) => [i.url, i])).values()]
}

/**
 * Downloads the picked images and icons into the Media library and returns them as art;
 * icons are painted `iconColor` (the preset's Highlight). If one fails (or the library is
 * full), the ones added so far are taken out again.
 */
export async function importThemeArt(
  picks: ArtPicks,
  iconColor: string,
  media: {
    addMedia: (file: Omit<MediaFile, 'id' | 'alt' | 'uploadedAt'>) => MediaFile
    deleteMedia: (id: string) => void
  },
  onProgress: (done: number, total: number) => void,
  popup?: FigmaPopup,
  cards?: FigmaCards,
  looks?: FigmaLooks,
): Promise<Partial<ThemeArt>> {
  const images = pickedImages(picks)
  const iconUrls = new Set(
    Object.entries(picks)
      .filter(([slot]) => slot.startsWith('icon:'))
      .map(([, icon]) => icon.url),
  )
  const added: string[] = []
  const refs = new Map<string, string>()
  // The cards' pattern tile's width (px): Figma's part of the picture's own width.
  let patternWidth: number | undefined
  try {
    for (const [i, image] of images.entries()) {
      onProgress(i, images.length)
      const response = await fetch(image.url)
      if (!response.ok) throw new Error(`Couldn’t download ${image.name} from Figma.`)
      let file: MediaFile
      if (iconUrls.has(image.url)) {
        file = media.addMedia(readIcon(await response.text(), `${image.name}.svg`, iconColor))
      } else {
        const blob = await response.blob()
        if (image.url === picks['cards:pattern']?.url && cards?.patternScale)
          patternWidth = await createImageBitmap(blob)
            .then((b) => Math.round(b.width * cards.patternScale!))
            .catch(() => undefined)
        file = media.addMedia(
          await readArt(
            blob,
            `${image.name}.webp`,
            // The pop-up's pattern is faint in Figma: kept as faint, over the form's color.
            image.url === picks['auth:pattern']?.url ? popup?.patternOpacity : undefined,
          ),
        )
      }
      added.push(file.id)
      refs.set(image.url, mediaRef(file.id))
    }
  } catch (error) {
    added.forEach(media.deleteMedia)
    throw error
  }
  // The phone strip as one picture (art, shade, logo), as ufo.game's Auth_Graphics_Mobile.png.
  let mobileArt: string | undefined
  if (popup?.mobileLayers?.length && popup.mobileSize) {
    try {
      const strip = await stripPicture(popup.mobileLayers, popup.mobileSize)
      const file = media.addMedia(await readArt(strip, 'auth-mobile.webp'))
      added.push(file.id)
      mobileArt = mediaRef(file.id)
    } catch {
      // Without it, phones show the art as a strip under the CSS's shade.
    }
  }
  // The CTA Strip's and the Install Banner's backgrounds drawn into pictures, and the
  // pictures standing out of them. If one fails, everything added is taken out again.
  const drawn: {
    cta?: string
    ctaArt?: string
    install: Partial<Record<'dark' | 'light', string>>
    ground: Partial<Record<'dark' | 'light', string>>
    installArt?: string
  } = { install: {}, ground: {} }
  if (looks) {
    try {
      const bitmaps = new Map<string, Promise<ImageBitmap>>()
      const picture = (ref: string) => {
        if (!bitmaps.has(ref)) {
          const url = looks.images[ref]
          bitmaps.set(
            ref,
            (async () => {
              if (!url) throw new Error('A theme picture is missing from Figma.')
              const response = await fetch(url)
              if (!response.ok) throw new Error('Couldn’t download a theme picture from Figma.')
              return createImageBitmap(await response.blob())
            })(),
          )
        }
        return bitmaps.get(ref)!
      }
      const add = async (blob: Blob, name: string) => {
        const file = media.addMedia(await readArt(blob, name))
        added.push(file.id)
        return mediaRef(file.id)
      }
      const art = async (look: FrameLook | undefined, name: string) => {
        const url = look?.art && looks.images[look.art.ref]
        if (!url) return undefined
        const response = await fetch(url)
        if (!response.ok) throw new Error(`Couldn’t download ${name} from Figma.`)
        return add(await response.blob(), name)
      }
      const cta = looks.cta?.dark ?? looks.cta?.light
      if (cta?.paints.length)
        drawn.cta = await add(await drawFrame(cta, picture), 'cta-background.webp')
      drawn.ctaArt = await art(cta, 'cta-art.webp')
      for (const mode of ['dark', 'light'] as const) {
        const look = looks.install?.[mode]
        if (look?.paints.length)
          drawn.install[mode] = await add(await drawFrame(look, picture), `install-${mode}.webp`)
      }
      drawn.installArt = await art(looks.install?.dark ?? looks.install?.light, 'install-art.webp')
      for (const mode of ['dark', 'light'] as const) {
        const look = looks.ground?.[mode]
        if (look?.paints.length)
          drawn.ground[mode] = await add(await drawFrame(look, picture), `page-ground-${mode}.webp`)
      }
    } catch (error) {
      added.forEach(media.deleteMedia)
      throw error
    }
  }
  onProgress(images.length, images.length)
  const at = (slot: string) => (picks[slot] ? refs.get(picks[slot].url) : undefined)
  const only = (entries: [string, string | undefined][]) =>
    Object.fromEntries(entries.filter((e): e is [string, string] => !!e[1]))
  const logo = at('logo')
  const vipHero = at('vipHero')
  const auth = popupLook(popup, {
    art: at('auth:art'),
    logo,
    pattern: at('auth:pattern'),
    mobileArt,
  })
  const cta = ctaLookFrom(looks?.cta, { background: drawn.cta, art: drawn.ctaArt })
  const install = installLookFrom(looks?.install, {
    dark: drawn.install.dark,
    light: drawn.install.light,
    art: drawn.installArt,
  })
  const cardLook = featureCardLook(cards, {
    scenes: only([
      ['Casino', at('scene:Casino')],
      ['Sports', at('scene:Sports')],
    ]),
    pattern: at('cards:pattern'),
    patternWidth,
  })
  return {
    ...(logo ? { logo } : {}),
    ...(cardLook ? { cardLook } : {}),
    ...(cta ? { cta } : {}),
    ...(install ? { install } : {}),
    ...(drawn.ground.dark || drawn.ground.light
      ? {
          ground: {
            ...drawn.ground,
            height: (looks?.ground?.dark ?? looks?.ground?.light)?.height,
          },
        }
      : {}),
    banners: ['banner0', 'banner1', 'banner2'].map(at).filter((b): b is string => !!b),
    cards: only([
      ['Casino', at('card:Casino')],
      ['Sports', at('card:Sports')],
    ]),
    ...(vipHero ? { vipHero } : {}),
    pageBanners: only(
      [CASINO_LOBBY_SLUG, PROMOTIONS_SLUG, AFFILIATE_SLUG].map((slug) => [
        slug,
        at(`page:${slug}`),
      ]),
    ),
    affiliate: { offers: [at('offer0') ?? '', at('offer1') ?? ''], how: at('how') ?? '' },
    icons: only(
      Object.entries(FIGMA_NAV_ICONS).map(([label, name]) => [label, at(`icon:${name}`)]),
    ),
    ...(auth ? { auth } : {}),
  }
}

/** The Casino and Sports cards' look for imported Feature Cards: Dark mode's values, Light
 *  mode's …Light ones, the scenes and the tiled pattern (Media library references). None
 *  without Feature Cards. */
export function featureCardLook(
  cards: FigmaCards | undefined,
  pictures: { scenes: Record<string, string>; pattern?: string; patternWidth?: number },
): CardLook | undefined {
  const base = cards?.dark ?? cards?.light
  if (!cards || !base) return undefined
  const { patternOpacity, title, ...colors } = base
  const look: CardLook = { ...colors, ...cardTitleLook(title) }
  if (patternOpacity !== undefined) look.patternOpacity = patternOpacity
  const light = cards.dark && cards.light
  if (light?.glow && light.glow !== look.glow) look.glowLight = light.glow
  if (light?.edge && light.edge !== look.edge) look.edgeLight = light.edge
  if (light?.buttonEdge && light.buttonEdge !== look.buttonEdge)
    look.buttonEdgeLight = light.buttonEdge
  if (light?.patternOpacity !== undefined && light.patternOpacity !== patternOpacity)
    look.patternOpacityLight = light.patternOpacity
  if (Object.keys(pictures.scenes).length) look.scenes = pictures.scenes
  if (cards.scenePosition) look.scenePosition = cards.scenePosition
  if (pictures.pattern) {
    look.pattern = pictures.pattern
    if (pictures.patternWidth) {
      look.patternFit = 'tile'
      look.patternSize = pictures.patternWidth
    }
  }
  for (const key of ['artWidth', 'artHeight', 'artTop', 'artRight'] as const)
    if (cards[key] !== undefined) look[key] = cards[key]
  return look
}

/** Light mode's version of each look value that has one (AuthLook's …Light fields). */
const LIGHT_KEYS = [
  'background',
  'edge',
  'input',
  'inputEdge',
  'placeholder',
  'box',
  'controlEdge',
  'controlIcon',
] as const

/** The modal look for an imported pop-up: Dark mode's values, Light mode's …Light ones, and
 *  its pictures (Media library references). None without a pop-up. */
export function popupLook(
  popup: FigmaPopup | undefined,
  pictures: { art?: string; logo?: string; pattern?: string; mobileArt?: string },
): AuthLook | undefined {
  const base = popup?.dark ?? popup?.light
  if (!popup || !base) return undefined
  const look: AuthLook = { ...base }
  if (popup.dark && popup.light) {
    for (const key of LIGHT_KEYS) {
      const value = popup.light[key]
      if (value && value !== base[key]) look[`${key}Light`] = value
    }
  }
  for (const [key, value] of Object.entries(pictures)) {
    if (value) look[key as 'art' | 'logo' | 'pattern' | 'mobileArt'] = value
  }
  if (popup.copy && Object.keys(popup.copy).length) look.copy = popup.copy
  if (popup.mobileBanner) look.mobileBanner = popup.mobileBanner
  if (popup.mobileShade) look.mobileShade = popup.mobileShade
  if (popup.mobileArtPosition) look.mobileArtPosition = popup.mobileArtPosition
  return look
}

/** The phone strip's layers drawn into one picture, at 2x (as Figma rendered them). */
async function stripPicture(
  layers: NonNullable<FigmaPopup['mobileLayers']>,
  size: { w: number; h: number },
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(size.w * 2)
  canvas.height = Math.round(size.h * 2)
  const ctx = canvas.getContext('2d')!
  for (const l of layers) {
    const response = await fetch(l.url)
    if (!response.ok) throw new Error('Couldn’t download the sign-up picture from Figma.')
    const picture = await createImageBitmap(await response.blob())
    ctx.drawImage(picture, l.x * 2, l.y * 2, l.w * 2, l.h * 2)
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Couldn’t make the picture.'))),
      'image/png',
    ),
  )
}

// Appearance: the site's colors, font and button shape, shared by every page.
// SitePreview turns these into `--a-*` CSS variables on the site.
import type { ThemeArt } from '@/lib/themes'

export type ColorKey =
  | 'btnBg'
  | 'btnText'
  | 'secBg'
  | 'secText'
  | 'heading'
  | 'body'
  | 'muted'
  | 'link'
  | 'page'
  | 'header'
  | 'sidebar'
  | 'card'
  | 'accent'
  | 'border'

export type SiteColors = Record<ColorKey, string>
export type ButtonShape = 'square' | 'rounded' | 'pill'

export const FONTS = ['Inter', 'Poppins', 'Montserrat', 'DM Sans'] as const
export type SiteFont = (typeof FONTS)[number]

export interface Appearance {
  colors: SiteColors
  font: SiteFont
  shape: ButtonShape
  /**
   * The theme's own colors for the site's Light mode (the Dark/Light switch in its menu);
   * without them Light mode uses the template's plain light look.
   */
  light?: SiteColors
  /** Presets brought in with Import Preset, shown in the list under Imported. */
  imported?: ImportedPreset[]
}

/** A preset brought in with Import Preset: its name and colors (and Light mode's, if it had them). */
export interface ImportedPreset {
  id: string
  label: string
  colors: SiteColors
  light?: SiteColors
  /** Images it brought (from a Figma file), as media:<id>; they apply like a theme's art. */
  art?: Partial<ThemeArt>
}

/** The template's own look; "Reset to default" comes back here. */
const CLASSIC: SiteColors = {
  btnBg: '#7cf45a',
  btnText: '#0b2a07',
  secBg: '#202127',
  secText: '#f4f4f5',
  heading: '#f4f4f5',
  body: '#f4f4f5',
  muted: '#9d9ea8',
  link: '#9d9ea8',
  page: '#1b1c21',
  header: '#202127',
  sidebar: '#202127',
  card: '#26272d',
  accent: '#7cf45a',
  border: '#2f3037',
}

/** #rrggbb from hue (0–360), saturation and lightness (0–100). */
function hsl(h: number, sat: number, light: number) {
  const sv = sat / 100
  const l = light / 100
  const k = (n: number) => (n + h / 30) % 12
  const amp = sv * Math.min(l, 1 - l)
  const f = (n: number) =>
    Math.round(255 * (l - amp * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))))
      .toString(16)
      .padStart(2, '0')
  return `#${f(0)}${f(8)}${f(4)}`
}

/** A dark theme built around one hue: backgrounds and text tinted by it. */
function darkTheme(h: number, s: number, btn: string, btnText: string, link: string): SiteColors {
  return {
    btnBg: btn,
    btnText,
    secBg: hsl(h, s, 15),
    secText: hsl(h, 20, 96),
    heading: hsl(h, 20, 97),
    body: hsl(h, 15, 82),
    muted: hsl(h, 12, 64),
    link,
    accent: btn,
    page: hsl(h, s, 9),
    header: hsl(h, s, 7),
    sidebar: hsl(h, s, 11),
    card: hsl(h, s, 15),
    border: hsl(h, s, 24),
  }
}

/** A light theme: white surfaces, text and borders tinted by the hue. */
function lightTheme(h: number, s: number, btn: string, link: string): SiteColors {
  return {
    btnBg: btn,
    btnText: '#ffffff',
    secBg: '#ffffff',
    secText: hsl(h, 30, 12),
    heading: hsl(h, 30, 10),
    body: hsl(h, 15, 28),
    muted: hsl(h, 10, 40),
    link,
    accent: btn,
    page: hsl(h, s, 98),
    header: '#ffffff',
    sidebar: hsl(h, s, 95),
    card: '#ffffff',
    border: hsl(h, s, 88),
  }
}

/** Light mode colors an imported preset leaves out come from here. */
export const PLAIN_LIGHT = lightTheme(215, 30, '#15803d', '#1d4ed8')

export type PresetGroup = 'Imported' | 'Dark' | 'Light'

/** Alice Casinoland's Light mode, from the brand's rose paper: ink, crimson links and tabs. */
const ALICE_LIGHT: SiteColors = {
  btnBg: '#faad07',
  btnText: '#000000',
  secBg: '#ffffff',
  secText: '#0a0407',
  heading: '#0a0407',
  body: '#0a0407',
  muted: '#6e5557',
  link: '#8e2a32',
  accent: '#7a1f27',
  page: '#f7f0f1',
  header: '#fbf6f7',
  sidebar: '#fbf6f7',
  card: '#fffdfd',
  border: '#f0e6e8',
}

/**
 * Halloween (Hallow Gaming)'s Light mode, from the Figma file's tokens: midnight ink on lilac
 * paper, royal-blue buttons. Borders are the file's bg/surface-inset: its border tokens are
 * all strong lines.
 */
const HALLOWEEN_LIGHT: SiteColors = {
  btnBg: '#1741bf',
  btnText: '#ffffff',
  secBg: '#ffffff',
  secText: '#01000f',
  heading: '#01000f',
  body: '#01000f',
  muted: '#474b72',
  link: '#1236a3',
  accent: '#1741bf',
  page: '#f1f1f9',
  header: '#f1f1f9',
  sidebar: '#f7f7fc',
  card: '#fdfdff',
  border: '#e8e8f4',
}

/**
 * Treasure Island's Light mode, from the Figma file's tokens: jungle ink on parchment, green
 * buttons. Borders are the file's bg/surface-inset: its border tokens are strong lines.
 */
const TREASURE_LIGHT: SiteColors = {
  btnBg: '#16b170',
  btnText: '#000000',
  secBg: '#ffffff',
  secText: '#04140c',
  heading: '#04140c',
  body: '#04140c',
  muted: '#3b4a40',
  link: '#096342',
  accent: '#075036',
  page: '#f3ecda',
  header: '#f3ecda',
  sidebar: '#faf6ea',
  card: '#fffdf7',
  border: '#e7dcc2',
}

/**
 * Casino Castle's Light mode, from the Figma file's tokens: plum ink on ivory, gold buttons and
 * bronze links. Borders are the file's bg/surface-inset: its border tokens are all strong lines.
 */
const CASTLE_LIGHT: SiteColors = {
  btnBg: '#f6ae2b',
  btnText: '#000000',
  secBg: '#ffffff',
  secText: '#0e0516',
  heading: '#0e0516',
  body: '#0e0516',
  muted: '#4a3e5a',
  link: '#7b530a',
  accent: '#644308',
  page: '#f4eee3',
  header: '#f4eee3',
  sidebar: '#fbf7ef',
  card: '#fffdf9',
  border: '#e9e0d0',
}

/** Pirate Ship's Light mode, from the brand palette: ink on parchment, teal links. */
const PIRATE_LIGHT: SiteColors = {
  btnBg: '#ebaf25',
  btnText: '#000000',
  secBg: '#ffffff',
  secText: '#021111',
  heading: '#021111',
  body: '#021111',
  muted: '#3e4a55',
  link: '#7a540a',
  accent: '#644408',
  page: '#f5efe2',
  header: '#f5efe2',
  sidebar: '#fbf7ee',
  card: '#fffdf8',
  border: '#eae2cf',
}

export interface Preset {
  id: string
  label: string
  group: PresetGroup
  colors: SiteColors
  /** Colors for the site's Light mode, when the theme has its own. */
  light?: SiteColors
}

export const PRESETS: Preset[] = [
  { id: 'classic', label: 'Classic', group: 'Dark', colors: CLASSIC },
  {
    id: 'neon',
    label: 'Neon green',
    group: 'Dark',
    colors: {
      btnBg: '#4ade80',
      btnText: '#052e16',
      secBg: '#1e293b',
      secText: '#ffffff',
      heading: '#ffffff',
      body: '#cbd5e1',
      muted: '#94a3b8',
      link: '#60a5fa',
      accent: '#4ade80',
      page: '#0f172a',
      header: '#111827',
      sidebar: '#131c2e',
      card: '#1e293b',
      border: '#334155',
    },
  },
  // Alice Casinoland brand: lantern gold on a rose-and-plum Wonderland night (Dark), ink on
  // rose paper (Light).
  {
    id: 'alice',
    label: 'Alice Casinoland',
    group: 'Dark',
    light: ALICE_LIGHT,
    colors: {
      btnBg: '#faad07',
      btnText: '#000000',
      secBg: '#3c1a1e',
      secText: '#ffffff',
      heading: '#ffffff',
      body: '#ffffff',
      muted: '#bd9997',
      link: '#fcc94a',
      accent: '#faad07',
      page: '#0a0407',
      header: '#0a0407',
      sidebar: '#14070a',
      card: '#2b1014',
      border: '#511015',
    },
  },
  // Pirate Ship brand: doubloon gold on abyss teal (Dark), gold on parchment (Light).
  {
    id: 'pirate',
    label: 'Pirate Ship',
    group: 'Dark',
    light: PIRATE_LIGHT,
    colors: {
      btnBg: '#ebaf25',
      btnText: '#000000',
      secBg: '#103030',
      secText: '#eef3f2',
      heading: '#eef3f2',
      body: '#eef3f2',
      muted: '#a7aebe',
      link: '#fcebc0',
      accent: '#f6cd6e',
      page: '#021111',
      header: '#021111',
      sidebar: '#061a1a',
      card: '#0c2828',
      border: '#1e4848',
    },
  },
  // Casino Castle: royal gold on deep plum (Dark), plum ink on ivory (Light). From the Figma
  // file's tokens.
  {
    id: 'castle',
    label: 'Casino Castle',
    group: 'Dark',
    light: CASTLE_LIGHT,
    colors: {
      btnBg: '#f6ae2b',
      btnText: '#000000',
      secBg: '#2a1a3c',
      secText: '#f4eff8',
      heading: '#f4eff8',
      body: '#f4eff8',
      muted: '#b6abc6',
      link: '#fdebc4',
      accent: '#f9ce72',
      page: '#0e0516',
      header: '#0e0516',
      sidebar: '#140a1f',
      card: '#21142f',
      border: '#46305f',
    },
  },
  // Treasure Island: emerald buttons on deep jungle green (Dark), jungle ink on parchment
  // (Light). From the Figma file's tokens.
  {
    id: 'treasure',
    label: 'Treasure Island',
    group: 'Dark',
    light: TREASURE_LIGHT,
    colors: {
      btnBg: '#16b170',
      btnText: '#000000',
      secBg: '#12321f',
      secText: '#eef5ef',
      heading: '#eef5ef',
      body: '#eef5ef',
      muted: '#a9bcb0',
      link: '#c1f0db',
      accent: '#6adca9',
      page: '#04140c',
      header: '#04140c',
      sidebar: '#071a10',
      card: '#0e2a1c',
      border: '#24503a',
    },
  },
  // Halloween (Hallow Gaming): royal-blue buttons and moonlit lilac on a midnight sky (Dark),
  // midnight ink on lilac paper (Light). From the Figma file's tokens.
  {
    id: 'halloween',
    label: 'Halloween',
    group: 'Dark',
    light: HALLOWEEN_LIGHT,
    colors: {
      btnBg: '#1741bf',
      btnText: '#ffffff',
      secBg: '#141b5a',
      secText: '#f2f2f2',
      heading: '#f2f2f2',
      body: '#f2f2f2',
      muted: '#aeb2d6',
      link: '#dce4ff',
      accent: '#a9bcff',
      page: '#01000f',
      header: '#01000f',
      sidebar: '#04041f',
      card: '#080e41',
      border: '#232c78',
    },
  },
  ...(
    [
      ['gold', 'Royal gold', 275, 40, '#f5b301', '#1c1300', '#fcd34d'],
      ['ocean', 'Ocean blue', 205, 60, '#38bdf8', '#062033', '#7dd3fc'],
      ['ruby', 'Ruby red', 350, 35, '#f87171', '#2a0606', '#fca5a5'],
      ['emerald', 'Emerald night', 160, 40, '#10b981', '#022c22', '#6ee7b7'],
      ['purple', 'Purple haze', 265, 45, '#a78bfa', '#1e1036', '#c4b5fd'],
      ['sunset', 'Sunset orange', 20, 35, '#fb923c', '#2a1003', '#fdba74'],
      ['pink', 'Cyber pink', 300, 35, '#f472b6', '#2a0618', '#f9a8d4'],
      ['teal', 'Midnight teal', 190, 50, '#2dd4bf', '#032a26', '#5eead4'],
      ['lava', 'Lava', 10, 20, '#f97316', '#1f0a00', '#fdba74'],
      ['jungle', 'Jungle lime', 120, 30, '#a3e635', '#1a2e05', '#bef264'],
      ['arctic', 'Arctic frost', 215, 30, '#e0f2fe', '#0c1a2b', '#93c5fd'],
      ['carbon', 'Carbon & yellow', 220, 8, '#facc15', '#1c1500', '#fde68a'],
      ['vegas', 'Vegas gold', 40, 25, '#eab308', '#1c1300', '#fde047'],
      ['violet', 'Electric violet', 250, 50, '#818cf8', '#0f0f3a', '#a5b4fc'],
      ['crimson', 'Crimson & gold', 355, 45, '#fbbf24', '#1c1000', '#fcd34d'],
      ['aqua', 'Aqua mint', 175, 35, '#5eead4', '#042f2e', '#99f6e4'],
    ] as const
  ).map(([id, label, h, s, btn, btnText, link]) => ({
    id,
    label,
    group: 'Dark' as const,
    colors: darkTheme(h, s, btn, btnText, link),
  })),
  {
    id: 'pirate-light',
    label: 'Pirate Ship light',
    group: 'Light',
    colors: PIRATE_LIGHT,
    light: PIRATE_LIGHT,
  },
  {
    id: 'castle-light',
    label: 'Casino Castle light',
    group: 'Light',
    colors: CASTLE_LIGHT,
    light: CASTLE_LIGHT,
  },
  {
    id: 'treasure-light',
    label: 'Treasure Island light',
    group: 'Light',
    colors: TREASURE_LIGHT,
    light: TREASURE_LIGHT,
  },
  {
    id: 'halloween-light',
    label: 'Halloween light',
    group: 'Light',
    colors: HALLOWEEN_LIGHT,
    light: HALLOWEEN_LIGHT,
  },
  {
    id: 'alice-light',
    label: 'Alice Casinoland light',
    group: 'Light',
    colors: ALICE_LIGHT,
    light: ALICE_LIGHT,
  },
  ...(
    [
      ['clean', 'Clean light', 215, 30, '#15803d', '#1d4ed8'],
      ['sky', 'Sky light', 205, 50, '#0369a1', '#0369a1'],
      ['rose', 'Rose light', 345, 40, '#be123c', '#be123c'],
      ['sand', 'Desert sand', 35, 45, '#b45309', '#92400e'],
      ['lavender', 'Lavender light', 260, 40, '#6d28d9', '#6d28d9'],
      ['mint', 'Mint light', 160, 35, '#047857', '#047857'],
      ['mono', 'Monochrome', 0, 0, '#111827', '#1d4ed8'],
    ] as const
  ).map(([id, label, h, s, btn, link]) => ({
    id,
    label,
    group: 'Light' as const,
    colors: lightTheme(h, s, btn, link),
  })),
]

export function defaultAppearance(): Appearance {
  return { colors: { ...CLASSIC }, font: 'Inter', shape: 'rounded' }
}

export const BUTTON_RADIUS: Record<ButtonShape, string> = {
  square: '3px',
  rounded: '8px',
  pill: '999px',
}

/** Settings rows, grouped as on the Appearance page. `against` = the color it sits on. */
export const COLOR_GROUPS: {
  title: string
  rows: { key: ColorKey; label: string; hint?: string; against?: ColorKey; againstLabel?: string }[]
}[] = [
  {
    title: 'Buttons',
    rows: [
      { key: 'btnBg', label: 'Main button', hint: 'Sign Up, banner and card buttons' },
      {
        key: 'btnText',
        label: 'Main button text',
        against: 'btnBg',
        againstLabel: 'main button',
      },
      { key: 'secBg', label: 'Second button', hint: 'Sign In' },
      {
        key: 'secText',
        label: 'Second button text',
        against: 'secBg',
        againstLabel: 'second button',
      },
    ],
  },
  {
    title: 'Text',
    rows: [
      {
        key: 'heading',
        label: 'Headings',
        hint: 'Banner titles, section titles',
        against: 'page',
        againstLabel: 'page background',
      },
      {
        key: 'body',
        label: 'Body text',
        hint: 'Menu, paragraphs and descriptions',
        against: 'page',
        againstLabel: 'page background',
      },
      {
        key: 'muted',
        label: 'Small text',
        hint: 'Captions, ticker, copyright',
        against: 'page',
        againstLabel: 'page background',
      },
      {
        key: 'link',
        label: 'Links',
        hint: 'Footer links',
        against: 'header',
        againstLabel: 'footer background',
      },
    ],
  },
  {
    title: 'Backgrounds',
    rows: [
      { key: 'page', label: 'Page', hint: 'Behind all content' },
      { key: 'header', label: 'Top bar & footer', hint: 'Logo, sign-in area and footer' },
      { key: 'sidebar', label: 'Sidebar menu', hint: 'Left menu on every page' },
      { key: 'card', label: 'Cards & banners', hint: 'Banner rotator, cards, menu groups' },
    ],
  },
  {
    title: 'Accents',
    rows: [
      { key: 'accent', label: 'Highlight', hint: 'Menu icons, live dot, active slide' },
      { key: 'border', label: 'Borders', hint: 'Lines between areas and around cards' },
    ],
  },
]

export function isHex(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value)
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/** WCAG contrast ratio between two #rrggbb colors (1 to 21). */
export function contrastRatio(a: string, b: string) {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** The `--a-*` variables SitePreview puts on the site. */
export function appearanceVars(a: Appearance): Record<string, string> {
  const c = a.colors
  return {
    '--a-btn': c.btnBg,
    '--a-btn-text': c.btnText,
    '--a-sec': c.secBg,
    '--a-sec-text': c.secText,
    '--a-heading': c.heading,
    '--a-body': c.body,
    '--a-muted': c.muted,
    '--a-link': c.link,
    '--a-page': c.page,
    '--a-header': c.header,
    '--a-sidebar': c.sidebar,
    '--a-card': c.card,
    '--a-accent': c.accent,
    '--a-border': c.border,
    '--a-radius': BUTTON_RADIUS[a.shape],
    '--a-font': `'${a.font}', system-ui, -apple-system, 'Segoe UI', sans-serif`,
    // The theme's Light mode colors (used by .site.theme-light), when it has them.
    ...(a.light ? lightVars(a.light) : {}),
  }
}

function lightVars(c: SiteColors): Record<string, string> {
  return {
    '--l-btn': c.btnBg,
    '--l-btn-text': c.btnText,
    '--l-sec': c.secBg,
    '--l-sec-text': c.secText,
    '--l-heading': c.heading,
    '--l-body': c.body,
    '--l-muted': c.muted,
    '--l-link': c.link,
    '--l-page': c.page,
    '--l-header': c.header,
    '--l-sidebar': c.sidebar,
    '--l-card': c.card,
    '--l-accent': c.accent,
    '--l-border': c.border,
  }
}

/** Google Fonts stylesheet for a site font. */
export function fontStylesheet(font: SiteFont | string) {
  return `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}:wght@400;500;600;700;800;900&display=swap`
}

/** Older saves have no appearance; fill in anything missing from the defaults. */
export function normalizeAppearance(value: Partial<Appearance> | undefined): Appearance {
  const base = defaultAppearance()
  if (!value) return base
  const colorsFrom = (saved: Partial<SiteColors> | undefined) => {
    const colors = { ...base.colors }
    for (const key of Object.keys(colors) as ColorKey[]) {
      const v = saved?.[key]
      if (typeof v === 'string' && isHex(v)) colors[key] = v.toLowerCase()
    }
    return colors
  }
  return {
    colors: colorsFrom(value.colors),
    font: FONTS.includes(value.font as SiteFont) ? (value.font as SiteFont) : base.font,
    shape: value.shape && value.shape in BUTTON_RADIUS ? value.shape : base.shape,
    ...(value.light ? { light: colorsFrom(value.light) } : {}),
    ...(Array.isArray(value.imported)
      ? {
          imported: value.imported
            .filter((p) => p && typeof p.id === 'string' && typeof p.label === 'string')
            .map((p) => ({
              id: p.id,
              label: p.label,
              colors: colorsFrom(p.colors),
              ...(p.light ? { light: colorsFrom(p.light) } : {}),
              ...(p.art && typeof p.art === 'object' ? { art: p.art } : {}),
            })),
        }
      : {}),
  }
}

/** Short names for the colors, as Import Preset lists what it found. */
export const COLOR_SHORT_LABELS: Record<ColorKey, string> = {
  btnBg: 'Main button',
  btnText: 'Main button text',
  secBg: 'Second button',
  secText: 'Second button text',
  heading: 'Headings',
  body: 'Body text',
  muted: 'Small text',
  link: 'Links',
  accent: 'Highlight',
  page: 'Page',
  header: 'Top bar',
  sidebar: 'Sidebar menu',
  card: 'Cards',
  border: 'Borders',
}

/** What Import Preset made of some preset code. */
export interface PresetCodeResult {
  ok: boolean
  /** The colors it found (the rest keep the site's current ones). */
  found: Partial<SiteColors>
  /** Light mode colors, when the code has a "light" block. */
  light?: Partial<SiteColors>
  /** The preset's own name, when the code has one. */
  name: string
  message: string
  /** Colors skipped and names ignored, when there were any. */
  note: string
}

/** The hex colors in a block of preset code, by name, and what was skipped. */
function readColors(block: Record<string, unknown>) {
  const keys = Object.keys(COLOR_SHORT_LABELS) as ColorKey[]
  const found: Partial<SiteColors> = {}
  const bad: string[] = []
  const unknown: string[] = []
  for (const [k, v] of Object.entries(block)) {
    if (keys.includes(k as ColorKey)) {
      if (typeof v === 'string' && isHex(v.trim())) found[k as ColorKey] = v.trim().toLowerCase()
      else bad.push(COLOR_SHORT_LABELS[k as ColorKey])
    } else if (k !== 'name' && k !== 'light') unknown.push(k)
  }
  return { found, bad, unknown }
}

const asBlock = (v: unknown) =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null

/**
 * Reads preset code: JSON with the colors under "colors" (or at the top level) by their
 * names (btnBg, page…), as hex like #22c55e, plus an optional "name" and an optional
 * "light" block with the same names for the site's Light mode.
 */
export function parsePresetCode(text: string): PresetCodeResult {
  const none = { ok: false, found: {}, name: '', note: '' }
  let obj: unknown
  try {
    obj = JSON.parse(text)
  } catch {
    obj = null
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { ...none, message: 'This isn’t valid preset code. Check that you copied all of it.' }
  }
  const code = obj as Record<string, unknown>
  const name = typeof code.name === 'string' ? code.name.trim() : ''
  const { found, bad, unknown } = readColors(asBlock(code.colors) ?? code)
  const lightBlock = asBlock(code.light)
  const lightRead = lightBlock ? readColors(lightBlock) : null
  const nLight = lightRead ? Object.keys(lightRead.found).length : 0
  const keys = Object.keys(COLOR_SHORT_LABELS) as ColorKey[]
  const n = Object.keys(found).length
  if (!n) return { ...none, name, message: 'No colors found in this code.' }
  const parts: string[] = []
  if (bad.length) {
    parts.push(`Skipped because they aren’t hex colors like #22c55e: ${bad.join(', ')}.`)
  }
  if (lightRead?.bad.length) {
    parts.push(`Skipped in Light mode: ${lightRead.bad.join(', ')}.`)
  }
  if (unknown.length) {
    const more = unknown.length > 5 ? '…' : ''
    parts.push(`Ignored unknown names: ${unknown.slice(0, 5).join(', ')}${more}.`)
  }
  const lightMessage = nLight ? ` Light mode: ${nLight} of ${keys.length}.` : ''
  return {
    ok: true,
    found,
    ...(nLight ? { light: lightRead!.found } : {}),
    name,
    message:
      (n === keys.length
        ? `All ${n} colors found.`
        : `${n} of ${keys.length} colors found. The rest keep your current colors.`) + lightMessage,
    note: parts.join(' '),
  }
}

/** The preset code "Paste an example" fills in. */
export const PRESET_CODE_EXAMPLE = JSON.stringify(
  {
    name: 'Midnight Gold',
    colors: {
      btnBg: '#f5b82e',
      btnText: '#1a1200',
      secBg: '#1e293b',
      secText: '#ffffff',
      heading: '#ffffff',
      body: '#cbd5e1',
      muted: '#94a3b8',
      link: '#fcd34d',
      accent: '#f5b82e',
      page: '#0b1120',
      header: '#0f172a',
      sidebar: '#111827',
      card: '#1e293b',
      border: '#334155',
    },
  },
  null,
  2,
)

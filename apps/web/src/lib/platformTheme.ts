// The operator theme the export ships: the platform's every screen (login, wallet, settings, game
// page, promotions…), not only what the editor builds. The parts come from theme-manager's
// ufogame theme, made brand-neutral by scripts/build-platform-theme.mjs (src/platform-theme/);
// this file adds the design's colours, font and corners as the theme's root variables.

import { BUTTON_RADIUS, type Appearance, type SiteColors } from '@/lib/appearance'
import order from '@/platform-theme/theme/order.json'

/** A theme part: its path in the theme folders (components/shared/base-input.scss) and its CSS. */
export interface ThemePart {
  path: string
  css: string
}

const PART_TEXT = import.meta.glob<string>('../platform-theme/theme/**/*.scss', {
  query: '?raw',
  import: 'default',
})
const ICON_TEXT = import.meta.glob<string>('../platform-theme/icons/*.svg', {
  query: '?raw',
  import: 'default',
})

/** Every part of the theme, in the order the theme loads them. */
export async function themeParts(): Promise<ThemePart[]> {
  return Promise.all(
    (order as string[]).map(async (path) => {
      const load = PART_TEXT[`../platform-theme/theme/${path}`]
      return { path, css: load ? await load() : '' }
    }),
  )
}

/** The icons the theme's CSS points at (images/ui/<name>.svg), as files for the export. */
export async function themeIcons(): Promise<{ path: string; text: string }[]> {
  return Promise.all(
    Object.entries(ICON_TEXT).map(async ([file, load]) => ({
      path: `images/ui/${file.split('/').pop()}`,
      text: await load(),
    })),
  )
}

/** The neutral grey the icon files are drawn in (see scripts/build-platform-theme.mjs). */
const ICON_STROKE = '#9aa3ad'

/**
 * Every icon of the editor's set as SVG text, by name ("wallet", "spade"…), drawn in `color`
 * (the files' neutral grey by default).
 */
export async function iconSvgs(color = ICON_STROKE): Promise<Map<string, string>> {
  const entries = await Promise.all(
    Object.entries(ICON_TEXT).map(async ([file, load]) => {
      const name = file
        .split('/')
        .pop()!
        .replace(/\.svg$/, '')
      return [name, (await load()).replaceAll(ICON_STROKE, color)] as const
    }),
  )
  return new Map(entries.filter(([name]) => !name.startsWith('inline-')))
}

/** The editor's plain light look, for a design without Light colours of its own. */
const PLAIN_LIGHT: SiteColors = {
  btnBg: '',
  btnText: '',
  secBg: '#ffffff',
  secText: '#17181c',
  heading: '#17181c',
  body: '#17181c',
  muted: '#62646e',
  link: '#62646e',
  page: '#f2f3f5',
  header: '#ffffff',
  sidebar: '#ffffff',
  card: '#ffffff',
  accent: '',
  border: '#e2e3e8',
}

/** The theme's colour variables (--base-color-*) from a palette. */
function colourVars(c: SiteColors, fallback: SiteColors): Record<string, string> {
  const btn = c.btnBg || fallback.btnBg
  const accent = c.accent || fallback.accent
  const mix = (a: string, pct: number, b: string) => `color-mix(in srgb, ${a} ${pct}%, ${b})`
  return {
    '--base-color-primary': btn,
    '--base-color-primary-dark': mix(btn, 60, '#000'),
    '--base-color-primary-light': mix(btn, 60, '#fff'),
    '--base-color-text-brand': accent,
    '--base-color-secondary': c.muted,
    '--base-color-icon': c.muted,
    '--base-color-text-primary': c.heading,
    '--base-color-text-secondary': c.muted,
    '--base-color-text-primary-inverse': c.page,
    '--base-color-text-secondary-inverse': c.border,
    '--base-color-content-divider': c.border,
    '--base-color-border': c.border,
    '--base-color-background-page': c.page,
    '--base-color-background-page-content': c.page,
    '--base-color-background-layout': c.card,
    '--base-color-background-surface': mix(c.card, 90, c.body),
    '--base-color-background-panel': mix(c.card, 82, c.body),
    '--base-color-background-chip': mix(c.card, 76, c.body),
    '--base-color-background-header': c.header,
    '--base-color-background-banner': c.card,
    '--base-input-background-color': c.card,
    '--base-color-promotion-card': `linear-gradient(270deg, transparent 25%, ${mix(accent, 25, 'transparent')} 100%), ${c.card}`,
  }
}

/** Sizes, spacing, type and motion: the platform theme's defaults, with the design's font and corners. */
function baseVars(a: Appearance): Record<string, string> {
  const radius = BUTTON_RADIUS[a.shape]
  return {
    '--main-header-height': '60px',
    '--main-navigation-width': '240px',
    '--main-navigation-width-shrink': '72px',
    '--main-navigation-padding': '10px',
    '--main-navigation-padding-lg': '16px',
    '--main-content-width': '1180px',
    '--main-content-padding-xs': '2px',
    '--main-content-padding-sm': '4px',
    '--main-content-padding': '10px',
    '--main-content-padding-lg': '16px',
    '--main-content-padding-xl': '40px',
    '--base-gap': '8px',
    '--base-padding': '12px',
    '--base-border-radius': '8px',
    '--base-shadow': '0 1px 2px rgba(0, 0, 0, 0.05)',
    '--base-transition': 'all 0.3s ease-in-out',
    '--base-text-shadow': '2px 2px 5px rgb(0 0 0 / 50%)',
    '--base-color-dark': '#000',
    '--base-color-success': '#2cf293',
    '--base-color-success-alt': '#d0efd3',
    '--base-color-error': '#d32f2f',
    '--base-color-error-alt': '#f5c2c2',
    '--base-color-info': '#1976d2',
    '--base-color-info-alt': '#bbdefb',
    '--base-color-warning': '#ffa000',
    '--base-color-warning-alt': '#ffe0b2',
    '--base-color-overlay': 'rgba(0, 0, 0, 0.6)',
    '--base-color-modal-overlay': 'rgba(0, 0, 0, 0.667)',
    '--base-font-family': `'${a.font}', system-ui, -apple-system, 'Segoe UI', sans-serif`,
    '--base-font-size': '14px',
    '--base-font-size-xxs': '8px',
    '--base-font-size-xs': '10px',
    '--base-font-size-sm': '12px',
    '--base-font-size-md': '16px',
    '--base-font-size-lg': '18px',
    '--base-font-size-xl': '22px',
    '--base-font-size-xxl': '28px',
    '--base-font-weight': '400',
    '--base-font-weight-light': '300',
    '--base-font-weight-bold': '600',
    '--base-font-weight-bolder': '700',
    '--base-button-border-radius': radius,
    '--base-button-font-size': 'var(--base-font-size)',
    '--base-button-font-weight': 'var(--base-font-weight)',
    '--base-button-height': '40px',
    '--base-button-padding': '8px',
    '--base-button-shadow': 'var(--base-shadow)',
    '--base-button-transition': 'var(--base-transition)',
    '--base-input-border-radius': 'var(--base-border-radius)',
    '--base-input-font-size': 'var(--base-font-size)',
    '--base-input-height': '40px',
    '--base-input-padding': '8px',
    '--base-card-border': 'none',
    '--base-card-border-radius': '12px',
    '--base-card-padding': '24px',
    '--base-card-shadow': 'var(--base-shadow)',
    '--base-scrollbar-width': '6px',
    '--base-scrollbar-thumb-background': 'var(--base-color-background-chip)',
    '--base-scrollbar-thumb-border-radius': '12px',
    '--base-animation-duration': '0.4s',
    '--base-animation-duration-fast': '0.2s',
    '--base-animation-duration-slow': '0.8s',
    '--base-animation-ease-in': 'cubic-bezier(0.4, 0, 0.8, 0.4)',
    '--base-animation-ease-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
    '--base-animation-ease-in-out': 'cubic-bezier(0.45, 0, 0.55, 1)',
    '--base-animation': 'fadeIn',
    '--base-animation-slide-fade-up': 'slideFadeUp',
    '--base-animation-slide-fade-down': 'slideFadeDown',
    '--base-animation-scale-fade-in': 'scaleFadeIn',
    '--base-animation-scale-fade-out': 'scaleFadeOut',
    '--game-list-items-per-row': '3',
    '--filter-invert': 'invert(0)',
    // Names the platform theme uses without defining them (some misspelled in its source).
    '--base-input-font-color': 'var(--base-color-text-primary)',
    '--global-settings-text-color': 'var(--base-color-text-primary)',
    '--base-font-text-primary': 'var(--base-color-text-primary)',
    '--base-color-text-6primary': 'var(--base-color-text-primary)',
    '--white-color': '#ffffff',
    '--base-content-padding-lg': 'var(--main-content-padding-lg)',
    '----main-content-padding': 'var(--main-content-padding)',
    '--base-font-weight-regular': 'var(--base-font-weight)',
    '--base-font-size-regular': 'var(--base-font-size)',
    '--base-font-size-msm': '13px',
    '--base-font-size-bolder': 'var(--base-font-size-md)',
    '--default-border-top': '1px solid var(--base-color-border)',
    '--icon-position-x': '12px',
    '--game-card-width': 'minmax(140px, 1fr)',
  }
}

const block = (selector: string, vars: Record<string, string>) =>
  `${selector} {\n${Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')}\n}\n`

/**
 * variables/root.scss: the theme's variables from the design (dark on :root, light under
 * .light-theme, which the platform's theme switch puts on <body>), and the game grid's columns.
 */
export function themeVariables(a: Appearance): string {
  const dark = a.colors
  const light: SiteColors = { ...PLAIN_LIGHT, ...a.light }
  return (
    block(':root', { ...baseVars(a), ...colourVars(dark, dark) }) +
    '\n' +
    block('.light-theme', { ...colourVars(light, dark), '--filter-invert': 'invert(1)' }) +
    `
@media (min-width: 768px) {
  :root {
    --game-list-items-per-row: 5;
  }
}

@media (min-width: 1024px) {
  :root {
    --game-list-items-per-row: 6;
  }
}

@media (min-width: 1200px) {
  :root {
    --game-list-items-per-row: 8;
  }
}
`
  )
}

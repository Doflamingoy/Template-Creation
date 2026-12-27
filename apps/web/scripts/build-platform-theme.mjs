// Builds the platform theme the export ships (src/platform-theme/): every part of an operator
// theme (layout, widgets, components, pages, utilities), from theme-manager's ufogame source in
// gaming-platform-front-end, made brand-neutral so any design can wear it.
//
//   node scripts/build-platform-theme.mjs <path to theme-manager/src/ufogame>
//
// For each source file (index files and variables/root.scss aside) it writes the compiled CSS
// to src/platform-theme/theme/<same path>.scss, with:
// - ufogame's own variables left out: the export writes variables/root.scss from the design;
// - the brand's greens turned into the design's primary colour (variables);
// - images on other operators' storage replaced by our own icons (images/ui/<name>.svg, written
//   to src/platform-theme/icons/) or dropped (backgrounds, banners, mascots, loaders);
// and src/platform-theme/theme/order.json, the files in the order the theme loads them.

import * as sass from 'sass'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = path.resolve(process.argv[2] ?? '')
if (!fs.existsSync(path.join(SRC, 'index.scss'))) {
  console.error('Usage: node scripts/build-platform-theme.mjs <theme-manager/src/ufogame>')
  process.exit(1)
}
const HERE = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(HERE, '../src/platform-theme')
const THEME_OUT = path.join(OUT, 'theme')
const ICON_OUT = path.join(OUT, 'icons')

// ---- Icons: the editor's own set (AppIcon.vue), as SVG files ----
const appIcon = fs.readFileSync(path.resolve(HERE, '../src/components/AppIcon.vue'), 'utf8')
const PATHS = {}
for (const m of appIcon.matchAll(/^ {2}([a-zA-Z]+): \[([\s\S]*?)\],?$/gm)) {
  PATHS[m[1]] = [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1])
}
/** A neutral grey that reads on dark and light backgrounds (an image can't follow CSS colours). */
const ICON_STROKE = '#9aa3ad'
const svg = (name) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${ICON_STROKE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">` +
  PATHS[name].map((d) => `<path d="${d}"/>`).join('') +
  '</svg>\n'

/** ufogame's image file (name without extension, lower case) -> our icon. */
const ICON_FOR = {
  'chevron-down': 'chevronDown',
  'chevron-right': 'chevronRight',
  'search-icon': 'search',
  'world-icon': 'globe',
  'chat-icon': 'message',
  'open-link-icon': 'link',
  'moon-icon': 'moon',
  'sun-icon': 'sun',
  'left-toggle-icon': 'sidebarToggle',
  'inbox-notification-icon': 'bell',
  'install-icon': 'download',
  faq: 'book',
  'help-center': 'headset',
  'privacy-policy': 'shield',
  'terms-of-service': 'file',
  'terms-of-sport': 'file',
  'gamble-aware': 'shield',
  'safe-guard': 'shield',
  wallet: 'wallet',
  transactions: 'history',
  globalsettings: 'gear',
  logout: 'logout',
  bonuses: 'gift',
  bankacounts: 'bank',
  casinoacc_white: 'spade',
  sportsacc_white: 'trophy',
  'casino-icon': 'spade',
  'sports-icon': 'ball',
  'ufogame-sports-icon': 'ball',
  'promotions-icon': 'percent',
  'vip-club-icon': 'crown',
  'bonus-icon': 'gift',
  'affiliate-icon': 'users',
  'provably-fair-icon': 'scale',
  'responsible-gamling-icon': 'shield',
  'live-support-icon': 'headset',
  'blog-icon': 'book',
  'forum-icon': 'message',
  'all-casino': 'spade',
  'all-live-casino': 'tv',
  'live-casino': 'tv',
  slots: 'star',
  'table-games': 'dice',
  'top-games': 'flame',
  'new-releases': 'sparkles',
  'game-shows': 'tv',
  'fast-games': 'rocket',
  'feature-buy-in': 'ticket',
  'hot-games': 'flame',
  providers: 'providers',
  'card-games': 'spade',
  'virtual-sports': 'monitor',
  poker: 'spade',
  blackjack: 'spade',
  baccarat: 'spade',
  roulette: 'dice',
  football: 'ball',
  basketball: 'ball',
  tennis: 'ball',
  baseball: 'ball',
  'ice-hockey': 'ball',
  volleyball: 'ball',
  cricket: 'ball',
  rugby: 'ball',
  handball: 'ball',
  'american-football': 'ball',
  'table-tennis': 'ball',
  'casino-bonus-promotion': 'gift',
  'sports-bonus-promotion': 'gift',
  'recharge-promotion': 'gift',
  'sign-up-promotion': 'gift',
}

const usedIcons = new Set()
/** Inline SVGs in the source, written out as files. */
const inlineFiles = new Map()
const dropped = new Set()
/** An image reference: our icon file, or none (the brand's artwork, loaders, logos). */
function mapUrl(raw) {
  const url = raw.trim().replace(/^['"]|['"]$/g, '')
  // An inline image becomes a file too (the export carries no data: images).
  if (url.startsWith('data:')) {
    const m = /^data:image\/svg\+xml(;utf8|;charset=utf-8)?,(.*)$/s.exec(url)
    if (!m) return 'none'
    const name = `inline-${inlineFiles.size + 1}`
    inlineFiles.set(name, decodeURIComponent(m[2]).replace(/#12ff00/gi, ICON_STROKE))
    return `url("images/ui/${name}.svg")`
  }
  const stem = url.split(/[?#]/)[0].split('/').pop().replace(/\.[a-z0-9]+$/i, '').toLowerCase()
  const icon = ICON_FOR[stem]
  if (icon && PATHS[icon]) {
    usedIcons.add(icon)
    return `url("images/ui/${icon}.svg")`
  }
  dropped.add(url)
  return 'none'
}

/** The brand's greens, as the design's primary colour and its darker / lighter shades. */
const BRAND_COLORS = [
  [/#12ff00\b/gi, 'var(--base-color-primary)'],
  [/#(008816|13700c|226b21|0a8a16)\b/gi, 'var(--base-color-primary-dark)'],
  [/#(acd479|1dca6a)\b/gi, 'var(--base-color-primary-light)'],
  [/rgba\(\s*35,\s*238,\s*136,\s*([\d.]+)\s*\)/g, 'rgb(from var(--base-color-primary-light) r g b / $1)'],
  [/rgba\(\s*18,\s*255,\s*0,\s*([\d.]+)\s*\)/g, 'rgb(from var(--base-color-primary) r g b / $1)'],
]

/** Top-level blocks of CSS text: [prelude, body]. */
function blocks(css) {
  const out = []
  let i = 0
  while (i < css.length) {
    const open = css.indexOf('{', i)
    if (open < 0) break
    let depth = 1
    let j = open + 1
    while (depth && j < css.length) {
      if (css[j] === '{') depth++
      else if (css[j] === '}') depth--
      j++
    }
    out.push([css.slice(i, open).trim(), css.slice(open + 1, j - 1)])
    i = j
  }
  return out
}

/** ufogame's root variables and their keyframes come once, from the export's variables file. */
function withoutRoot(css) {
  return blocks(css)
    .filter(([prelude]) => !/^:root\b/.test(prelude) && !/^@keyframes (fadeIn|slideFadeUp|slideFadeDown|scaleFadeIn|scaleFadeOut)\b/.test(prelude) && !prelude.startsWith('@charset'))
    .map(([prelude, body]) => `${prelude} {${body}}`)
    .join('\n')
}

/**
 * Declarations of ufogame's left out, by the rule they are in (its selector's end):
 * the footer link columns' divider line and the space above it.
 */
const DROP = [
  ['.footer-container .footer-menu-wrapper', ['border-top: 1px solid var(--footer-divider);', 'margin: 25px 0px 0;']],
]

function withoutDropped(css) {
  return blocks(css)
    .map(([prelude, body]) => {
      for (const [selector, declarations] of DROP) {
        if (!prelude.endsWith(selector)) continue
        for (const d of declarations) body = body.replace(new RegExp(`\\n\\s*${d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`), '')
      }
      return `${prelude} {${body}}`
    })
    .join('\n')
}

function transform(css) {
  let out = withoutDropped(withoutRoot(css)).replace(/url\(([^)]*)\)/g, (_, u) => mapUrl(u))
  for (const [re, to] of BRAND_COLORS) out = out.replace(re, to)
  return out.trim() + '\n'
}

const compile = (file) =>
  sass.compile(file, {
    style: 'expanded',
    loadPaths: [SRC],
    silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'mixed-decls'],
    logger: sass.Logger.silent,
  }).css

// ---- The load order: index.scss and every folder's index, depth first ----
function order(file, seen = new Set()) {
  const text = fs.readFileSync(file, 'utf8')
  const dir = path.dirname(file)
  const list = []
  for (const m of text.matchAll(/@(?:use|forward|import)\s+['"]([^'"]+)['"]/g)) {
    const ref = m[1]
    const candidates = [
      path.join(dir, `${ref}.scss`),
      path.join(dir, ref.replace(/([^/]+)$/, '_$1.scss')),
      path.join(dir, ref, 'index.scss'),
    ]
    const hit = candidates.find((c) => fs.existsSync(c))
    if (!hit || seen.has(hit)) continue
    seen.add(hit)
    if (hit.endsWith('index.scss')) list.push(...order(hit, seen))
    else list.push(hit)
  }
  return list
}

fs.rmSync(THEME_OUT, { recursive: true, force: true })
fs.rmSync(ICON_OUT, { recursive: true, force: true })
fs.mkdirSync(THEME_OUT, { recursive: true })
fs.mkdirSync(ICON_OUT, { recursive: true })

const files = order(path.join(SRC, 'index.scss'))
// Utilities (breakpoints, placeholders…) are pulled in by the parts that use them; listed too,
// so the export has the folder.
for (const f of fs.readdirSync(path.join(SRC, 'utilities'), { recursive: true })) {
  const p = path.join(SRC, 'utilities', f)
  if (p.endsWith('.scss') && !p.endsWith('index.scss') && !files.includes(p)) files.unshift(p)
}

const written = []
let bytes = 0
for (const file of files) {
  const rel = path.relative(SRC, file).replace(/\\/g, '/')
  if (rel === 'variables/root.scss') continue
  const css = transform(compile(file))
  const out = path.join(THEME_OUT, rel)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, `/* From theme-manager ufogame ${rel}, brand-neutral. Generated: do not edit. */\n${css}`)
  written.push(rel)
  bytes += css.length
}
// The animations ufogame's root defines (fadeIn, slideFadeUp…), without its colours.
const rootCss = compile(path.join(SRC, 'variables/root.scss'))
const keyframes = blocks(rootCss)
  .filter(([p]) => p.startsWith('@keyframes'))
  .map(([p, b]) => `${p} {${b}}`)
  .join('\n')
fs.mkdirSync(path.join(THEME_OUT, 'variables'), { recursive: true })
fs.writeFileSync(path.join(THEME_OUT, 'variables/keyframes.scss'), `/* The theme's animations. Generated: do not edit. */\n${keyframes}\n`)
written.unshift('variables/keyframes.scss')

fs.writeFileSync(path.join(THEME_OUT, 'order.json'), JSON.stringify(written, null, 2) + '\n')
// Every icon of the editor's set: the export also uses them for menus, the user menu and the
// casino lobby's categories (images/icons/, images/categories/).
for (const name of Object.keys(PATHS)) fs.writeFileSync(path.join(ICON_OUT, `${name}.svg`), svg(name))
for (const [name, text] of inlineFiles) fs.writeFileSync(path.join(ICON_OUT, `${name}.svg`), text)

console.log(`${written.length} files, ${Math.round(bytes / 1024)} KB; ${usedIcons.size} icons; ${dropped.size} brand images dropped`)
for (const d of [...dropped].sort()) console.log('  dropped', d.replace(/^https?:\/\/[^/]+/, ''))

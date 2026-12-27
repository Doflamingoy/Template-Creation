// Publish: turns the site preview into a template file — HTML per slot, the CSS those
// slots use, a little script for the menu, and the menu labels as translations.
// It reads the live preview (SitePreview.vue) rather than re-rendering the site, so the
// export matches what the editor shows.
import { nextTick } from 'vue'
import { appearanceVars, fontStylesheet } from '@/lib/appearance'
import { makeZip } from '@/lib/zip'
import { SECTION_PREFIX, WIDGETS, isCasinoExtra, splitUrl } from '@/lib/pageDraft'
import { mediaIdOf } from '@/lib/media'
import { LANGUAGES } from '@/lib/languages'
import { localizeUserMenu } from '@/lib/userMenu'
import { translateHtml, translateText } from '@/lib/siteText'
import {
  AUTH_DESKTOP_PATH,
  AUTH_MOBILE_PATH,
  authModalCss,
  authModalSettings,
} from '@/lib/authModal'
import { PLAY_BUTTON_PATH, PRELOADER_PATH, preloaderCss } from '@/lib/preloader'
import { THEME_PREFIX, isThemeImage } from '@/lib/themes'
import { platformCss, type MenuIconRule } from '@/lib/platformCss'
import { iconSvgs, themeIcons, themeParts, themeVariables } from '@/lib/platformTheme'
import {
  PROVIDER_ID,
  SLIDER_SORT_BY,
  categoryByName,
  lobbyGameType,
  sliderGameType,
  sortOrder,
} from '@/lib/platformIds'
import { CATEGORY_LABEL, providerById, type Provider } from '@/lib/providers'
import { sportsbookById, sportsbookName } from '@/lib/sports'
import { PF_FOLDER, PF_GROUP_TITLE } from '@/lib/provablyFair'
import type { Block, FooterGroup, MenuGroup, Page } from '@/lib/pageDraft'
import type { usePageDraftStore } from '@/stores/pageDraft'

type Draft = ReturnType<typeof usePageDraftStore>

export interface TemplateExport {
  templateId: string
  version: string
  /**
   * How the slots fit together; the CSS relies on the `.site` wrapper. {{pageContent}} is
   * where a page's html (from `pages`) goes.
   */
  layout: string
  slots: {
    header: { html: string }
    footer: { html: string }
    /** The left panel (sidebar); named after its database table. */
    PageLeftPanels: {
      html: string
      /** Phone-only bottom bar (Menu, Search, first menu items). */
      mobileNav: { html: string }
    }
  }
  /** One row per page per language, as the CMS's page table has them. */
  pages: PageRow[]
  css: string
  js: string
  translations: Record<string, Record<string, string>>
  /** Every widget on every page, in page order then top to bottom. */
  /**
   * Every widget: one "Menu Widget" per Left Navigation group (site-wide, page "all"),
   * then each page's widgets in page order, top to bottom.
   */
  widgets: WidgetRow[]
  /**
   * Top-level pages are in the root category ("MyRoot", slug "root", default page "home");
   * Game Lobby pages are in "Casino Lobby" (slug "section"); other folders get their own.
   */
  pageCategories: { categoryName: string; slug: string; defaultPage: string | null }[]
  /** Game providers switched on in Game providers, in display order. */
  providers: { id: string; name: string; order: number; categories: string[] }[]
  /** Sportsbook settings; when `enabled` is false the site has no Sports section. */
  sports: {
    enabled: boolean
    /** Each is also a sub-item of Sports in the left navigation. */
    sportsbooks: { id: string; name: string }[]
  }
  /**
   * The Casino Lobby's category bar (back office: CMS → Product Categories): the categories
   * the design shows, in its order, with their images and a name in every language.
   */
  productCategories: ProductCategory[]
  /** The bar's Providers link. */
  providersLink: { enabled: boolean; image: string; names: Record<string, string> }
  /** Every language uses the default language's category images. */
  sharedImages: boolean
  /**
   * Register / Sign Up: the Sign Up and Sign In modals' settings for the back office (the
   * look is in the css): layout, side image, sign-up fields, sign-in method, social logins,
   * and the texts per language.
   */
  authentication: ReturnType<typeof authModalSettings>
  /**
   * The preloader's picture (the platform's loading screen can't be styled, only its GIF
   * changed): images/loaders/preloader.gif when the site has its own, empty to keep the
   * current one.
   */
  preloader: string
  /** The game cards' play button GIF (images/loaders/play-button.gif), or empty for none. */
  playButton: string
}

/** One category of the Casino Lobby's bar, as the platform stores it per language. */
export interface ProductCategory {
  /** The game catalog's category id (ALCAS, SLOTS…). */
  id: string
  /** Its product-category slug (all-casino, slots…): the lobby's ?tab= value. */
  slug: string
  order: number
  enabled: boolean
  /** Its image in the zip (images/categories/<slug>.svg). */
  image: string
  /** Its name per language: { EN: "Slots", KO: "슬롯" }. */
  names: Record<string, string>
}

/** One Banner Rotator banner, as the CMS's banner JSON (`items`) has it, in its key order. */
interface BannerItem {
  /** Image file names, and links to them: a pasted link as is, or an uploaded photo's path
   * in the zip ("images/x.png"). Mobile repeats desktop when no mobile image is set. */
  desktopFileName: string
  desktopAbsoluteUrl: string
  mobileFileName: string
  mobileAbsoluteUrl: string
  title: string
  order: number
  access: 'Public'
  linkType: 'internal' | 'external'
  /** Internal: the page's name; external: ''. */
  page: string
  /** The link with its Url Params, e.g. "/promotions?tab=daily". */
  url: string
  /** "_self" (Parent) or "_blank" (New Window). */
  targetWindow: '_self' | '_blank'
  /** ISO time in UTC, e.g. "2025-11-24T16:00:00.000Z"; null = no limit. */
  publishingStartDate: string | null
  publishingEndDate: string | null
  /** The page and link as entered, without params. */
  originalPage: string
  originalUrl: string
}

/** A file Publish adds to the zip next to the JSON, e.g. a banner image. */
export interface ExportFile {
  /** Relative to the site folder, e.g. "images/bonus.png". */
  path: string
  bytes: Uint8Array
}

interface PageWidget {
  widgettype: string
  widgettitle: string
  /** widgettitle without spaces, lowercase: "LeftNav - Feature" -> "leftnav-feature". */
  widgetalias: string
  /**
   * Content widgets ({{contw}}: Cards, Feature Showcase, Container, the VIP page), as the CMS
   * stores them: the widget's HTML (no editor wrapper or scope attributes) and its HTML id.
   */
  html_content?: string
  html_id?: string
  /** Game Slider / Casino Lobby: Display switches and sorting. */
  widgetsettings?: Record<string, boolean | string | number>
  /** Banner Rotator: its banners in order, then how it plays (indicator, transition). */
  items?: BannerItem[]
  preferences?: { indicator: string; transition: string }
  /** Game Slider: the page "See all" opens (a system page). */
  redirectto?: string
  /** Game Slider / Casino Lobby (as in the CMS's widget forms). */
  htmlid?: string
  cssclassname?: string
  /** Game Slider. */
  gamelobbytitle?: string
  gamecategories?: string[]
  operatorgamecategories?: string[]
  /** Casino Lobby. */
  lobbytype?: string
  lobbytitle?: string
  itemsperpage?: number
  gamecategory?: string
  /** Game Slider / Game Lobby. */
  gametype?: string
  gameproviders?: string[]
  /** Main Lobby: its Game Sliders' tags, one per line. */
  mainlobbycontent?: string
  page: string
}

/** A User Menu widget, as the platform stores it (USRPR). */
interface UserMenuWidget {
  widgettype: 'User Profile Menu'
  widgettitle: string
  widgetalias: string
  htmlId: string
  isWidgetVisible: boolean
  isUsernameVisible: boolean
  /** True when no avatar image is set: the platform's default avatar shows. */
  hasDefaultProfileAvatar: boolean
  avatarURL: string
  menus: UserMenuEntry[]
  page: string
}

/** One User Menu item, as the CMS stores it. */
interface UserMenuEntry {
  /** Position (1, 2, …); "logout" for Logout. */
  id: number | 'logout'
  name: string
  /** At most 20 characters (the back office's limit). */
  title: string
  /** systemPage: the platform's account pages; cmsPage: a page built here. */
  linkType: 'systemPage' | 'cmsPage'
  pageTarget: 'parent'
  path: string
  className: string
  /** The icon's file in the zip (images/icons/…). */
  icon: string
  /** Logout only: the platform's own item, always last. */
  isDefault?: true
}

/**
 * A menu item as the platform's Menu widget (MENUW) stores it: sub-items nested in their
 * parent's `items` (isChild), a link type and destination, a class (unique in the menu) that
 * the platform puts on the link, and the icon file the stylesheet draws on that class.
 */
interface PlatformMenuItem {
  menu_item_title: string
  link_title: string
  /** "None", or the parent's title. */
  parent_menu: string
  order: number
  access: 'Public' | 'Registered'
  link_type:
    | 'internal'
    | 'external'
    | 'system-page'
    | 'system-popup'
    | 'trigger-action'
    | 'javascript-function'
  /** internal: the page's name. */
  page: string
  /** internal: the page's slug ("casino-lobby", "promotions/weekly-cashback"); system pages:
   * their path; trigger-action: the function the player calls ("openComm100Chat"). */
  pageSlug: string
  /** "?tab=slots"; '' for none. */
  url_params: string
  /** external: the address; otherwise "#". */
  url: string
  class_name: string
  icon: string
  target_window: '_self' | '_blank'
  isChild?: true
  items?: PlatformMenuItem[]
}

/** A Menu widget: its rows' fields and its platform Parameters. */
interface MenuWidget {
  widgettype: 'Menu Widget'
  widgettitle: string
  widgetalias: string
  /** The class the platform puts on the widget ("provably-fair"); none for most menus. */
  cssclassname?: string
  page: string
  params: {
    items: PlatformMenuItem[]
    preferences: { menuType: 'dropdown' | 'accordion' | 'list' }
  }
}

/**
 * The export format's version: 2 is the platform's own format (Parameters as the back office
 * saves them, nested menus, product categories, the whole operator theme).
 */
export const EXPORT_VERSION = '2.0'

/**
 * The Casino Lobby's category bar: the Main Lobby's categories (its Game Sliders, in order)
 * or, without a Main Lobby, the Casino menu's sub-items. Each with its image (the matching
 * menu item's icon, in the design's accent colour) and its name in the default language;
 * withLanguageSuffix adds the others.
 */
function productCategories(draft: Draft, icons: IconFiles, problems: Problems) {
  const main = draft.pages
    .flatMap((p) => p.blocks)
    .find(
      (b): b is Extract<Block, { type: 'casinoLobby' }> =>
        b.type === 'casinoLobby' && b.lobby.lobbyType === 'main',
    )
  const sliders = new Map(
    draft.pages
      .flatMap((p) => p.blocks)
      .filter((b): b is Extract<Block, { type: 'gameGrid' }> => b.type === 'gameGrid')
      .map((b) => [b.id, b]),
  )
  const menuLinks = draft.siteMenu.flatMap((g) => g.items.flatMap((i) => [i, ...i.children]))
  const labels = main
    ? main.lobby.lobbies.flatMap((id) => {
        const s = sliders.get(id)
        return s ? [s.slider.gameLobbyTitle || s.title] : []
      })
    : (
        draft.siteMenu.flatMap((g) => g.items).find((i) => /casino/i.test(i.label))?.children ?? []
      )
        .filter((c) => !isCasinoExtra(c))
        .map((c) => c.label)
  const accent = draft.appearance.colors.accent
  const seen = new Set<string>()
  const categories: ProductCategory[] = []
  for (const label of labels) {
    const c = categoryByName(label)
    if (!c) {
      problems.push(`Casino Lobby category "${label}" has no platform category`)
      continue
    }
    if (seen.has(c.slug)) continue
    seen.add(c.slug)
    const link = menuLinks.find((m) => m.label.toLowerCase() === label.toLowerCase())
    const image = link?.iconUrl
      ? icons.menu(c.slug, '', link.iconUrl).path
      : icons.svg(`images/categories/${c.slug}.svg`, link?.icon || 'spade', accent)
    categories.push({
      id: c.id,
      slug: c.slug,
      order: categories.length + 1,
      enabled: true,
      image,
      names: { [draft.siteLayout.languages.default.toUpperCase()]: label },
    })
  }
  return {
    productCategories: categories,
    providersLink: {
      enabled: true,
      image: icons.svg('images/categories/providers.svg', 'providers', accent),
      names: { [draft.siteLayout.languages.default.toUpperCase()]: 'Providers' },
    },
    sharedImages: true,
  }
}

/**
 * Selectors for the editor's own frame (.syt-root, .site, .site-row…, its states and blocks)
 * leave the export's stylesheet, and Vue's scope attributes leave the rest: the platform's
 * page has neither. A rule left with no selector goes.
 */
const EDITOR_FRAME =
  /\.(syt-root|site|site-row|site-main|with-sidebar|collapsed|drawer-open|pv-block|widget-off|stage|theme-dark)(?![\w-])/

function platformSelectorsOnly(css: string): string {
  return splitRules(css)
    .map(({ prelude, body }) => {
      if (/^@(media|container|supports|layer)\b/.test(prelude)) {
        const inner = platformSelectorsOnly(body)
        return inner.trim() ? `${prelude} {\n${inner}}\n` : ''
      }
      if (prelude.startsWith('@')) return `${prelude} {${body}}\n`
      const sels = [
        ...new Set(
          splitSelectors(prelude)
            .filter((sel) => !EDITOR_FRAME.test(sel))
            .map((sel) => sel.replace(/\[data-v-[a-z0-9]+\]/g, '').trim())
            .filter(Boolean),
        ),
      ]
      return sels.length ? `${sels.join(',\n')} {${body}}\n` : ''
    })
    .join('')
}

/** Editor-only rules in the preview's styles: the stage around the site, selection, hints. */
const EDITOR_ONLY =
  /\.(stage|stage-bar|frame|selected-chip|standalone|view-only|editable|selected|notice|link-note|drawer-scrim)\b/

/** Plain "nav.casino"-style key part: lowercase words joined by underscores. */
function keyPart(label: string) {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'item'
  )
}

/** A copy of the preview with editor markup removed. */
function cleanClone(site: HTMLElement, { keepBlockIds = false } = {}) {
  const clone = site.cloneNode(true) as HTMLElement
  // Editor-only notes, including an empty container area's "add widgets" hint.
  clone
    .querySelectorAll('.link-note, .notice, .drawer-scrim, .sports-sample, .ct-empty')
    .forEach((el) => el.remove())
  clone.querySelectorAll('.selected, .editable').forEach((el) => {
    el.classList.remove('selected', 'editable')
  })
  clone.querySelectorAll('[title^="Click to edit"]').forEach((el) => el.removeAttribute('title'))
  if (!keepBlockIds) {
    clone.querySelectorAll('[data-block-id]').forEach((el) => el.removeAttribute('data-block-id'))
  }
  // Vue leaves <!--v-if--> placeholders behind.
  const walker = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT)
  const comments: Node[] = []
  while (walker.nextNode()) comments.push(walker.currentNode)
  comments.forEach((c) => c.parentNode?.removeChild(c))
  return clone
}

/** The `data-v-…` scope attributes used inside an element. */
function scopeAttrs(root: HTMLElement) {
  const attrs = new Set<string>()
  for (const el of [root, ...root.querySelectorAll('*')]) {
    for (const a of el.getAttributeNames()) if (a.startsWith('data-v-')) attrs.add(a)
  }
  return attrs
}

/**
 * Splits CSS text into its top-level rules: `prelude { body }`. Skips comments and
 * keeps braces inside strings. Read from the source because the CSSOM (`cssText`) drops
 * shorthands written with var(), like the hero's `background: linear-gradient(var(…))`.
 */
function splitRules(css: string) {
  const rules: { prelude: string; body: string }[] = []
  let i = 0
  while (i < css.length) {
    const open = nextBrace(css, i)
    if (open < 0) break
    // Drop comments, and statements like `@charset …;` that run into the next rule.
    const raw = css.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '')
    const prelude = raw.slice(raw.lastIndexOf(';') + 1).trim()
    let depth = 1
    let j = open + 1
    let quote = ''
    for (; j < css.length && depth; j++) {
      const c = css[j]
      if (quote) {
        if (c === '\\') j++
        else if (c === quote) quote = ''
      } else if (c === '"' || c === "'") quote = c
      else if (c === '/' && css[j + 1] === '*') j = css.indexOf('*/', j + 2) + 1 || css.length
      else if (c === '{') depth++
      else if (c === '}') depth--
    }
    rules.push({ prelude, body: css.slice(open + 1, j - 1) })
    i = j
  }
  return rules
}

/** Index of the next `{` outside comments and strings, or -1. */
function nextBrace(css: string, from: number) {
  let quote = ''
  for (let j = from; j < css.length; j++) {
    const c = css[j]
    if (quote) {
      if (c === '\\') j++
      else if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '/' && css[j + 1] === '*') {
      j = css.indexOf('*/', j + 2)
      if (j < 0) return -1
      j++
    } else if (c === '{') return j
  }
  return -1
}

/** A selector list split on its top-level commas (not the ones inside :is(…) etc.). */
function splitSelectors(list: string) {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let j = 0; j < list.length; j++) {
    const c = list[j]
    if (c === '(' || c === '[') depth++
    else if (c === ')' || c === ']') depth--
    else if (c === ',' && !depth) {
      parts.push(list.slice(start, j).trim())
      start = j + 1
    }
  }
  parts.push(list.slice(start).trim())
  return parts.filter(Boolean)
}

/** The CSS text behind each stylesheet: inline <style> tags, or same-origin CSS files. */
async function stylesheetTexts() {
  const texts: string[] = []
  for (const sheet of document.styleSheets) {
    const node = sheet.ownerNode
    if (node instanceof HTMLStyleElement) texts.push(node.textContent ?? '')
    else if (sheet.href && new URL(sheet.href).origin === location.origin) {
      try {
        texts.push(await (await fetch(sheet.href)).text())
      } catch {
        // Couldn't load it; leave it out.
      }
    }
    // Other origins (web fonts) aren't ours.
  }
  return texts
}

/** A selector without Vue's `[data-v-…]` scope attributes. */
function unscoped(selector: string) {
  return selector.replace(/\[data-v-[a-z0-9]+\]/g, '')
}

/**
 * Makes the stylesheet work on the CMS as well as in our own layout:
 * - rules on our wrappers also apply to the CMS's: the root (.syt-root / .site) to #app, the
 *   top bar's wrapper (.header-wrapper) to #app_header, the footer's (.footer-wrapper) to
 *   #app_footer;
 * - a scoped selector (`.card-art[data-v-…]`) whose markup went out without the attribute
 *   (header, footer, widget HTML) loses it, so it still matches.
 * `html` is all the exported markup: layout, slots, pages and widgets' HTML.
 */
function forPlatform(css: string, html: string[]): string {
  const doc = new DOMParser().parseFromString(`<body>${html.join('')}</body>`, 'text/html')
  const hits = new Map<string, boolean>()
  const matches = (sel: string) => {
    const test = testable(sel)
    if (!hits.has(test)) {
      let found = false
      try {
        found = !!test && !!doc.querySelector(test)
      } catch {
        found = false
      }
      hits.set(test, found)
    }
    return hits.get(test)!
  }
  const used = new Set(html.join('').match(/data-v-[a-z0-9]+/g) ?? [])
  const fix = (raw: string) => {
    // Scope attributes on none of the exported markup go.
    const sel = raw.replace(/\[(data-v-[a-z0-9]+)\]/g, (attr, name: string) =>
      used.has(name) ? attr : '',
    )
    if (!/\[data-v-/.test(sel) || matches(sel)) return sel
    const plain = unscoped(sel)
    return matches(plain) ? plain : sel
  }
  const WRAPPERS = /\.(syt-root|site|header-wrapper|footer-wrapper)(?![\w-])/
  const onPlatform = (sel: string) =>
    sel
      .replace(/\.syt-root\s+\.site(\[data-v-[a-z0-9]+\])?(?![\w-])/g, '#app')
      .replace(/\.site(\[data-v-[a-z0-9]+\])?(?![\w-])/g, '#app')
      .replace(/\.syt-root(?![\w-])/g, '#app')
      .replace(/\.header-wrapper(\[data-v-[a-z0-9]+\])?(?![\w-])/g, '#app_header')
      .replace(/\.footer-wrapper(\[data-v-[a-z0-9]+\])?(?![\w-])/g, '#app_footer')
  const walk = (text: string): string =>
    splitRules(text)
      .map(({ prelude, body }) => {
        if (/^@(media|container|supports|layer)\b/.test(prelude)) {
          return `${prelude} {\n${walk(body)}}\n`
        }
        if (prelude.startsWith('@')) return `${prelude} {${body}}\n`
        const sels = splitSelectors(prelude).map(fix)
        const platform = sels.filter((x) => WRAPPERS.test(x)).map(onPlatform)
        return `${[...new Set([...sels, ...platform])].join(',\n')} {${body}}\n`
      })
      .join('')
  return walk(css)
}

/**
 * The stylesheet without comments: the CMS's import splits selector lists on every comma,
 * those in a comment before a rule too, which breaks the rule.
 */
function withoutComments(css: string) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n{3,}/g, '\n\n')
}

/** Copy of an element's markup without Vue's `data-v-…` attributes, e.g. `<div class="header-wrapper">`. */
function plainHtml(el: Element | null) {
  if (!el) return ''
  const copy = el.cloneNode(true) as Element
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of node.getAttributeNames())
      if (name.startsWith('data-v-')) node.removeAttribute(name)
  }
  return copy.outerHTML
}

/**
 * Where a rule goes in the SCSS files: a layout part (layout/<part>.scss) or a widget
 * (widgets/w-<widget>.scss, e.g. "widget:container").
 */
type Region = 'base' | 'header' | 'mobileMenu' | 'leftNav' | 'footer' | `widget:${string}`
/** Each region's CSS, in the order its rules came. */
export type RegionCss = Partial<Record<Region, string>> & {
  /** The platform layer (layout/platform.scss): the CMS's own markup, with the menu icons. */
  platform?: string
  /** The operator theme's parts (components/, pages/, utilities/…; platformTheme.ts). */
  theme?: { path: string; css: string }[]
  /** variables/root.scss: the theme's variables from the design. */
  variables?: string
}

/** "Recent Big Wins" -> "recent-big-wins": a widget's file and region name. */
export function widgetSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Selector text that querySelector can test: state pseudo-classes and elements removed. */
function testable(selector: string) {
  return selector
    .replace(
      /::?(hover|focus-visible|focus-within|focus|active|visited|before|after|placeholder|disabled|checked|-webkit-[a-z-]+)\b/g,
      '',
    )
    .trim()
}

/**
 * Which part of the site a selector styles: found by matching it against the exported pages
 * (each widget marked with data-widget, so a rule inside one goes with that widget), else by
 * class names for rules that only apply in another state (collapsed, phone drawer…).
 */
function regionOf(selector: string, pages: HTMLElement[]): Region {
  const test = testable(selector)
  for (const page of pages) {
    let el: Element | null = null
    try {
      el = page.matches(test) ? page : page.querySelector(test)
    } catch {
      break // Not a selector querySelector understands; fall back to the class names.
    }
    if (!el) continue
    if (el.closest('.tabbar')) return 'mobileMenu'
    if (el.closest('.header-wrapper')) return 'header'
    if (el.closest('.sidebar')) return 'leftNav'
    if (el.closest('.footer-wrapper')) return 'footer'
    const widget = el.closest<HTMLElement>('[data-widget]')
    // A widget's own wrapper (.pv-block) is shared by every widget: base.
    if (widget && widget !== el) return `widget:${widget.dataset.widget}`
    return 'base'
  }
  if (/tabbar|tab-item/.test(selector)) return 'mobileMenu'
  // Rules for content widgets' parts that this export doesn't show (a card with no art yet,
  // a section switched off) still go with their widget, so they lose their scope attribute.
  if (/\.(cards|card-list|card|card-art|card-cta)(?![\w-])/.test(selector)) return 'widget:cards'
  if (/\.promo(-art|-text)?(?![\w-])/.test(selector)) return 'widget:feature-showcase'
  if (/\.(ct-|pr-|af-|pd-|vip|tier|faq-item|hero-art|level-badge)/.test(selector)) {
    return 'widget:container'
  }
  if (
    /header-|logo|hamburger|toggle-sidenav|player-info|search-icon|auth-wrapper|login-btn|register-btn|world-icon|language|dropdown/.test(
      selector,
    )
  )
    return 'header'
  if (/sidebar|menu-|install|theme-switch|child-icon|drawer/.test(selector)) return 'leftNav'
  if (/footer|game-provider|game_provider|about-us|socials|community|nav-item/.test(selector))
    return 'footer'
  return 'base'
}

/** Widgets exported as {{contw}} (their HTML in html_content), by their region names. */
const CONTW_REGIONS = new Set<Region>(
  ['Cards', 'Feature Showcase', 'Container'].map((n) => `widget:${widgetSlug(n)}` as Region),
)

/**
 * Widgets the CMS draws itself from their settings (banners, game sliders, lobbies, Recent Big
 * Wins): the editor's look-alikes' rules stay out of the JSON's css, where they would only hit
 * other markup with the same class names (.hero, .nav, .grid…). The platform layer styles the
 * CMS's versions.
 */
const CMS_DRAWN = new Set<Region>(
  WIDGETS.filter((w) => ['carousel', 'gameGrid', 'casinoLobby', 'bigWins'].includes(w.type)).map(
    (w) => `widget:${widgetSlug(w.name)}` as Region,
  ),
)

/**
 * Header, footer, tab bar and content widgets go out without Vue's scope attributes (see
 * plainHtml), so their rules drop them too.
 */
const unscopedRegion = (r: Region) =>
  r === 'header' || r === 'footer' || r === 'mobileMenu' || CONTW_REGIONS.has(r)

/** One selector of a style rule, with where it sits (inside @media/@container blocks). */
interface CssRecord {
  /** Index of the source rule: selectors of one rule go back into one list when written. */
  rule: number
  /** Wrapping at-rules, outermost first, e.g. ["@media (max-width: 600px)"]. */
  media: string[]
  /** The selector as written to the files (scope attributes removed for header/footer). */
  out: string
  /** The selector to test against the pages (scoped, state pseudo-classes removed). */
  test: string
  region: Region
  body: string
}

/** CSS property names a rule body sets. */
function propertiesOf(body: string) {
  return new Set(
    body
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split(';')
      .map((d) => d.split(':')[0]!.trim().toLowerCase())
      .filter(Boolean),
  )
}

/** Has no descendant/child/sibling combinator: one compound selector like `.logo:hover`. */
const isCompound = (selector: string) => !/[\s>+~]/.test(selector.trim())

/**
 * Nests rules by page structure, like a hand-written stylesheet: `.logo` becomes
 * `.header-wrapper .header-container .logo-wrapper .logo` (then nested by nestScss).
 * Only where that can't change the result: a plain rule outside @media, whose elements all
 * sit under the same styled ancestors, and that no other rule on those elements competes
 * with for a property (a more specific selector would otherwise win where it used to lose).
 */
function nestByStructure(records: CssRecord[], pages: HTMLElement[]) {
  const matchesOf = new Map<string, Element[]>()
  const elementsFor = (test: string) => {
    let found = matchesOf.get(test)
    if (!found) {
      found = []
      for (const page of pages) {
        try {
          if (page.matches(test)) found.push(page)
          found.push(...page.querySelectorAll(test))
        } catch {
          // A selector the browser can't test: leave it as written.
        }
      }
      matchesOf.set(test, found)
    }
    return found
  }
  // Plain one-compound rules, by the class names in them: candidates for an ancestor's key.
  // Selectors as written before any nesting: ancestors are named by these.
  const original = new Map(records.map((r) => [r, r.out]))
  const keyed = records.filter((r) => !r.media.length && isCompound(r.out) && !/:/.test(r.out))
  const byClass = new Map<string, CssRecord[]>()
  for (const r of keyed) {
    for (const cls of r.test.match(/\.[\w-]+/g) ?? []) {
      byClass.set(cls, [...(byClass.get(cls) ?? []), r])
    }
  }
  /** The selector naming an element in the files: its first plain rule, if it has one. */
  const keyOf = (el: Element) => {
    for (const cls of el.classList) {
      const rule = (byClass.get(`.${cls}`) ?? []).find((r) => el.matches(r.test))
      if (rule) return rule
    }
    return undefined
  }
  /** Styled ancestors of an element (within its widget, if in one), outermost first, as their selectors in the files. */
  const pathOf = (el: Element) => {
    const path: string[] = []
    // A widget's rules start at the widget: its file works wherever the widget is placed.
    for (let a = el.parentElement; a && !a.hasAttribute('data-widget'); a = a.parentElement) {
      const key = keyOf(a)
      if (key) path.unshift(original.get(key)!)
    }
    return path
  }

  // A rule and its states (`.logo`, `.logo:hover`, outside @media) nest together or not at all.
  const stateless = (sel: string) => sel.replace(/::?[\w-]+(\([^)]*\))?/g, '')
  const groups = new Map<string, CssRecord[]>()
  for (const r of records) {
    if (r.media.length || !isCompound(r.out)) continue
    const key = `${r.region}|${stateless(r.out)}`
    groups.set(key, [...(groups.get(key) ?? []), r])
  }

  for (const group of groups.values()) {
    const els = elementsFor(stateless(group[0]!.test) || group[0]!.test)
    if (!els.length) continue
    const path = pathOf(els[0]!)
    if (!path.length || els.some((el) => pathOf(el).join(' ') !== path.join(' '))) continue
    // Competing rules: any other rule styling these elements (including this selector inside
    // @media / @container) that sets a property the group sets.
    const props = new Set(group.flatMap((r) => [...propertiesOf(r.body)]))
    const classes = stateless(group[0]!.test).match(/\.[\w-]+/g) ?? []
    const competes = records.some((o) => {
      if (group.includes(o)) return false
      if (![...propertiesOf(o.body)].some((p) => props.has(p))) return false
      const theirs = elementsFor(o.test)
      // A rule that matches nothing now (a collapsed or open state) competes if it names this element's class.
      if (!theirs.length) return classes.some((c) => o.test.includes(c))
      return theirs.some((el) => els.includes(el))
    })
    if (competes) continue
    // Header and footer files drop scope attributes from their ancestors too.
    const prefix = path.join(' ')
    for (const r of group)
      r.out = `${unscopedRegion(r.region) ? unscoped(prefix) : prefix} ${r.out}`
  }
}

/**
 * The style rules that target these scoped components, minus editor-only ones: all together
 * (`css`, for the JSON) and sorted by part of the site (for the SCSS files). `pages` are the
 * exported pages with their widgets still in place, so every page's widgets count.
 */
async function collectCss(attrs: Set<string>, pages: HTMLElement[]) {
  const matches = (selector: string) =>
    [...attrs].some((a) => selector.includes(`[${a}]`)) && !EDITOR_ONLY.test(selector)
  const keyframes: { name: string; text: string }[] = []
  const records: CssRecord[] = []
  let all = ''
  let ruleCount = 0

  function walk(css: string, media: string[]): string {
    let out = ''
    for (const { prelude, body } of splitRules(css)) {
      if (/^@(-webkit-)?keyframes\s/.test(prelude)) {
        keyframes.push({ name: prelude.split(/\s+/)[1] ?? '', text: `${prelude} {${body}}\n` })
      } else if (/^@(media|container|supports|layer)\b/.test(prelude)) {
        const inner = walk(body, [...media, prelude])
        if (inner) out += `${prelude} {\n${inner}}\n`
      } else if (!prelude.startsWith('@')) {
        // Keep only the selectors in a list that belong to the site.
        const selectors = splitSelectors(prelude).filter(matches)
        if (!selectors.length) continue
        const rule = ruleCount++
        const written: string[] = []
        for (const sel of selectors) {
          const region = regionOf(sel, pages)
          const outSel = unscopedRegion(region) ? unscoped(sel) : sel
          records.push({ rule, media, out: outSel, test: testable(sel), region, body })
          if (!CMS_DRAWN.has(region)) written.push(outSel)
        }
        if (written.length) out += `${written.join(',\n')} {${body}}\n`
      }
    }
    return out
  }

  for (const text of await stylesheetTexts()) all += walk(text, [])
  nestByStructure(records, pages)

  // Back to CSS text per region: a rule's selectors rejoin as one list; rules in the same
  // @media/@container blocks share one block.
  const parts: RegionCss = {}
  const chunks = new Map<Region, { media: string; text: string }[]>()
  for (let i = 0; i < records.length;) {
    const first = records[i]!
    let j = i
    const sameRule: CssRecord[] = []
    while (j < records.length && records[j]!.rule === first.rule) sameRule.push(records[j++]!)
    i = j
    for (const region of new Set(sameRule.map((r) => r.region))) {
      const mine = sameRule.filter((r) => r.region === region)
      const text = `${mine.map((r) => r.out).join(',\n')} {${first.body}}\n`
      const list = chunks.get(region) ?? []
      const media = first.media.join('\n')
      const last = list[list.length - 1]
      if (last && last.media === media) last.text += text
      else list.push({ media, text })
      chunks.set(region, list)
    }
  }
  for (const [region, list] of chunks) {
    parts[region] = list
      .map(({ media, text }) =>
        media ? media.split('\n').reduceRight((inner, at) => `${at} {\n${inner}}\n`, text) : text,
      )
      .join('')
  }

  const used = keyframes.filter((k) => k.name && all.includes(k.name))
  // Each animation goes with the part of the site that runs it.
  for (const k of used) {
    const r = (Object.keys(parts) as Region[]).find((x) => parts[x]!.includes(k.name)) ?? 'base'
    parts[r] = (parts[r] ?? '') + k.text
  }
  // In the editor the frame is the container the phone layout queries, and the stage
  // offsets the sticky bars; in the export the root wrapper does both jobs.
  // The editor's global reset (base.css) at zero specificity, so it never beats the site's rules.
  // ::before / ::after keep the weight they inherit: icon fonts (the platform's Font Awesome
  // .fas, weight 900) draw in ::before, and a normal weight there shows no icon.
  const base = `:where(.syt-root, .syt-root *), :where(.syt-root *)::before, :where(.syt-root *)::after { box-sizing: border-box; margin: 0; }
:where(.syt-root, .syt-root *) { font-weight: normal; }
:where(.syt-root) { line-height: 1.6; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
.syt-root { container-type: inline-size; }
.syt-root .site { --stage-pad: 0px; --stage-pad-bottom: 0px; min-height: 100vh; font-family: Inter, system-ui, -apple-system, 'Segoe UI', sans-serif; }
.syt-root .pv-block, .syt-root .pv-block:hover { outline: none; cursor: auto; }
`
  parts.base = base + (parts.base ?? '')
  return { css: base + all + used.map((k) => k.text).join(''), parts }
}

// ---- Nested SCSS ----------------------------------------------------------------------
// Flat rules become nested ones, like a hand-written stylesheet:
//   .a .b {…}  .a .b:hover {…}  ->  .a { .b { …  &:hover { … } } }

/** Splits text where `isSep` says, outside brackets, parentheses and quotes. */
function splitTop(text: string, isSep: (c: string) => boolean) {
  const out: string[] = []
  let depth = 0
  let quote = ''
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '(' || c === '[') depth++
    else if (c === ')' || c === ']') depth--
    else if (!depth && isSep(c)) {
      out.push(text.slice(start, i))
      start = i + 1
    }
  }
  out.push(text.slice(start))
  return out
}

/** ".a > .b .c" -> [".a", "> .b", ".c"]: compound selectors, each with its combinator. */
function selectorSteps(selector: string) {
  const steps: string[] = []
  let combinator = ''
  const spaced = selector.replace(/\s*([>+~])\s*(?![^(]*\))/g, ' $1 ')
  for (const raw of splitTop(spaced, (c) => /\s/.test(c))) {
    const part = raw.trim()
    if (!part) continue
    if (part === '>' || part === '+' || part === '~') combinator = part
    else {
      steps.push(combinator ? `${combinator} ${part}` : part)
      combinator = ''
    }
  }
  return steps
}

/**
 * ".tab[aria-selected='true']" -> [".tab", "&[aria-selected='true']"], ".a:hover" -> [".a", "&:hover"].
 * Vue's [data-v-…] stays with its element; a step that starts with its state, or with a
 * combinator, stays whole.
 */
function splitState(step: string): string[] {
  if (/^[>+~]/.test(step)) return [step]
  let depth = 0
  for (let i = 1; i < step.length; i++) {
    const c = step[i]!
    if (c === '(') depth++
    else if (c === ')') depth--
    else if (depth) continue
    else if (c === '[' && step.startsWith('[data-v-', i)) {
      const end = step.indexOf(']', i)
      if (end < 0) break
      i = end
    } else if (c === ':' || c === '[') {
      // A scope attribute after the state still names the element: it stays with it.
      const scope = step.slice(i).match(/\[data-v-[a-z0-9]+\]/g) ?? []
      const state = step.slice(i).replace(/\[data-v-[a-z0-9]+\]/g, '')
      return [step.slice(0, i) + scope.join(''), `&${state}`]
    }
  }
  return [step]
}

interface ScssNode {
  decls: string[]
  children: Map<string, ScssNode>
}

const newNode = (): ScssNode => ({ decls: [], children: new Map() })

function nodeAt(root: ScssNode, path: string[]) {
  let node = root
  for (const key of path) {
    let child = node.children.get(key)
    if (!child) node.children.set(key, (child = newNode()))
    node = child
  }
  return node
}

/** A rule body as one declaration per line. */
function declarations(body: string) {
  return splitTop(body.replace(/\/\*[\s\S]*?\*\//g, ''), (c) => c === ';')
    .map((d) => d.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((d) => `${d};`)
}

/** Flat CSS (with @media, @container and @keyframes blocks) as nested SCSS. */
export function nestScss(css: string, indent = ''): string {
  const root = newNode()
  const blocks: string[] = []
  for (const { prelude, body } of splitRules(css)) {
    if (/^@(-webkit-)?keyframes\s/.test(prelude)) {
      const frames = splitRules(body).map(
        (f) =>
          `${indent}  ${f.prelude} {\n` +
          declarations(f.body)
            .map((d) => `${indent}    ${d}`)
            .join('\n') +
          `\n${indent}  }`,
      )
      blocks.push(`${indent}${prelude} {\n${frames.join('\n')}\n${indent}}`)
    } else if (prelude.startsWith('@')) {
      blocks.push(`${indent}${prelude} {\n${nestScss(body, `${indent}  `)}\n${indent}}`)
    } else {
      const paths = splitSelectors(prelude).map((sel) => selectorSteps(sel).flatMap(splitState))
      if (!paths.length) continue
      // A selector list nests under the steps all its selectors share; the rest stay a list.
      let shared = 0
      while (paths.every((p) => p.length > shared + 1 && p[shared] === paths[0]![shared])) shared++
      const path =
        paths.length === 1
          ? paths[0]!
          : [
              ...paths[0]!.slice(0, shared),
              paths.map((p) => p.slice(shared).join(' ').replace(/ &/g, '')).join('\n'),
            ]
      nodeAt(root, path).decls.push(...declarations(body))
    }
  }
  const print = (node: ScssNode, pad: string): string[] =>
    [...node.children].flatMap(([key, child]) => [
      `${pad}${key.split('\n').join(`,\n${pad}`)} {`,
      ...child.decls.map((d) => `${pad}  ${d}`),
      ...(child.decls.length && child.children.size ? [''] : []),
      ...print(child, `${pad}  `),
      `${pad}}`,
    ])
  return [...print(root, indent), ...blocks].join('\n').trimEnd()
}

const MENU_JS = `(function () {
  // Everything here works inside the platform's page (#app).
  function root() {
    return document.getElementById('app') || document.body;
  }

  document.addEventListener('click', function (event) {
    var target = event.target instanceof Element ? event.target : null;
    if (!target || !root().contains(target)) return;

    // Containers: tabs, carousel dots and arrows, and accordion headers switch areas.
    var ct = target.closest('.ct');
    if (ct) {
      var panels = ct.querySelectorAll(':scope > [data-ct-panel], :scope > * > [data-ct-panel], :scope > .ct-fold > [data-ct-panel]');
      var show = function (i) {
        panels.forEach(function (p) { p.hidden = Number(p.getAttribute('data-ct-panel')) !== i; });
        ct.querySelectorAll('[data-ct-tab]').forEach(function (b) {
          var on = Number(b.getAttribute('data-ct-tab')) === i;
          b.setAttribute(b.getAttribute('role') === 'tab' ? 'aria-selected' : 'aria-current', String(on));
        });
        ct.querySelectorAll('[data-ct-toggle]').forEach(function (b) {
          b.setAttribute('aria-expanded', String(Number(b.getAttribute('data-ct-toggle')) === i));
        });
      };
      var current = function () {
        for (var k = 0; k < panels.length; k++) if (!panels[k].hidden) return k;
        return -1;
      };
      var tab = target.closest('[data-ct-tab]');
      if (tab) { show(Number(tab.getAttribute('data-ct-tab'))); return; }
      var fold = target.closest('[data-ct-toggle]');
      if (fold) {
        var f = Number(fold.getAttribute('data-ct-toggle'));
        show(current() === f ? -1 : f);
        return;
      }
      var step = target.closest('[data-ct-prev]') ? -1 : target.closest('[data-ct-next]') ? 1 : 0;
      if (step) { show((current() + step + panels.length) % panels.length); return; }
    }

    // Promotions: Latest / Archived tabs and type filters show the matching cards.
    var listTab = target.closest('[data-promo-list]');
    var catTab = target.closest('[data-promo-cat]');
    var promo = (listTab || catTab) && (listTab || catTab).closest('.promo-cards[data-list]');
    if (promo) {
      var list = listTab ? listTab.getAttribute('data-promo-list') : promo.getAttribute('data-list');
      var cat = listTab ? 'All' : catTab.getAttribute('data-promo-cat');
      promo.setAttribute('data-list', list);
      promo.setAttribute('data-cat', cat);
      var any = false;
      var used = {};
      promo.querySelectorAll('article[data-list]').forEach(function (card) {
        var inList = card.getAttribute('data-list') === list;
        if (inList) used[card.getAttribute('data-cat')] = true;
        var on = inList && (cat === 'All' || card.getAttribute('data-cat') === cat);
        card.style.display = on ? '' : 'none';
        if (on) any = true;
      });
      promo.querySelectorAll('[data-promo-list]').forEach(function (b) {
        b.setAttribute('aria-selected', String(b.getAttribute('data-promo-list') === list));
      });
      promo.querySelectorAll('[data-promo-cat]').forEach(function (b) {
        var k = b.getAttribute('data-promo-cat');
        b.style.display = k === 'All' || used[k] ? '' : 'none';
        b.setAttribute('aria-pressed', String(k === cat));
      });
      var empty = promo.querySelector('.pr-empty');
      if (empty) empty.style.display = any ? 'none' : '';
      return;
    }

    // Provably Fair pages, as on ufo.game: a question opens its answer, and on phones the
    // category's menu is a dropdown (a click anywhere else closes it).
    var question = target.closest('.article-page .faq-accordion .accordion');
    if (question) {
      var answer = question.nextElementSibling;
      var opened = !question.classList.contains('active');
      question.classList.toggle('active', opened);
      if (answer) answer.style.display = opened ? 'block' : 'none';
      return;
    }
    var pfToggle = target.closest('.article-page .policies-menu-dropdown .dropdown-toggle');
    document.querySelectorAll('.article-page .policies-menu-dropdown').forEach(function (d) {
      var on = !!pfToggle && d.contains(pfToggle) && !d.classList.contains('show');
      d.classList.toggle('show', on);
      var list = d.querySelector('.dropdown-menu');
      if (list) list.classList.toggle('show', on);
      if (pfToggle) pfToggle.setAttribute('aria-expanded', String(on));
    });
    if (pfToggle) return;

    // Dark / Light switch: the platform's own theme switch (light-theme on <body>).
    var themeBtn = target.closest('.theme-switch [data-theme]');
    if (themeBtn && !themeBtn.hasAttribute('onclick') && window.utilities && window.utilities.setTheme) {
      window.utilities.setTheme(themeBtn.getAttribute('data-theme') === 'light');
    }
  });
})();
`

export async function buildTemplateExport(
  draft: Draft,
  templateId: string,
): Promise<{
  template: TemplateExport
  styles: RegionCss
  files: ExportFile[]
  /** What the export couldn't put in the platform's terms (exportCheck adds its findings). */
  problems: string[]
}> {
  const live = () => document.querySelector<HTMLElement>('.stage .site')
  if (!live()) throw new Error('The site preview is not on screen.')
  // A theme's images (logo, banners, card art, icons) are files of the app: read them now,
  // so they can go into the zip like uploaded ones.
  const themeImages = await readThemeImages(draft)

  // Render every page once to capture its blocks, then put the editor back as it was.
  const before = {
    page: draft.activePageId,
    block: draft.selectedBlockId,
    widgets: draft.showWidgets,
  }
  // Page widgets get aliases unique across every widget, so each tag points at one widget.
  const aliases = new UniqueAliases([
    ...menuWidgets(draft).map((w) => w.widgetalias),
    ...sportsbookWidgets(draft).map((w) => w.widgetalias),
    LANGUAGE_WIDGET.widgetalias,
    ...footerMenuWidgets(draft).map((w) => w.widgetalias),
    ...(provablyFairPagesOf(draft).length ? [provablyFairMenu(draft).widgetalias] : []),
    userMenuWidget(draft).widgetalias,
  ])
  const images = new ImageFiles(draft, themeImages)
  const exportedAt = new Date()
  /** What the export couldn't put in the platform's terms; the check reports it. */
  const problems: Problems = []
  const icons = new IconFiles(await iconSvgs(), images)
  const menuCtx: MenuContext = { destinations: new Destinations(draft), icons, iconRules: [] }
  // A Provably Fair page's content is the page's own HTML, as on ufo.game: no widget of its own.
  const pageWidgets = draft.pages.map((p) =>
    p.blocks.filter(isWidgetBlock).map((block) => {
      // A Hero Banner is named for what it is (its title is its headline).
      const title = block.type !== 'hero' && 'title' in block ? block.title : block.label
      // The Hero Banner and the VIP Club and Promotions pages go to the CMS as one Container
      // widget each, holding all their content.
      const CONTAINER_WIDGET_TYPE = 'Container'
      const type =
        block.type === 'hero' ||
        block.type === 'vip' ||
        block.type === 'promotions' ||
        block.type === 'affiliate' ||
        block.type === 'promoDetail'
          ? CONTAINER_WIDGET_TYPE
          : (WIDGETS.find((w) => w.type === block.type)?.name ?? block.type)
      return {
        id: block.id,
        widgettype: type,
        widgettitle: title,
        // A widget with no heading (e.g. Cards) is aliased by its type instead.
        widgetalias: aliases.take(widgetAlias(title.trim() || type)),
        // Filled in below from the rendered page (key kept here so it sits before `page`).
        html_content: undefined as string | undefined,
        html_id: undefined as string | undefined,
        ...(block.type === 'gameGrid' ? sliderFields(block, problems) : {}),
        ...(block.type === 'casinoLobby' ? lobbyFields(block, problems) : {}),
        ...(block.type === 'carousel' ? bannerFields(draft, block, images, exportedAt) : {}),
        ...(block.type === 'bigWins' ? { params: { ...RECENT_WINS_PARAMS } } : {}),
        page: p.slug,
        tag: WIDGET_TAG[block.type],
      }
    }),
  )
  const widgetById = new Map(pageWidgets.flat().map((w) => [w.id, w]))
  const tagOf = (w: { tag: string; widgetalias: string }) => `{{${w.tag} alias="${w.widgetalias}"}}`

  // Main Lobby content: its Game Lobbies' tags, by their (unique) aliases.
  for (const p of draft.pages) {
    for (const b of p.blocks) {
      if (b.type !== 'casinoLobby' || b.lobby.lobbyType !== 'main') continue
      const lobby = widgetById.get(b.id) as { params?: Record<string, unknown> }
      if (lobby.params)
        lobby.params.mainLobbyContent = b.lobby.lobbies
          .flatMap((id) => {
            const w = widgetById.get(id)
            return w ? [`{{csnlb alias="${w.widgetalias}"}}`] : []
          })
          .join('\n')
    }
  }

  const pageHtml = new Map<string, string>()
  let clone: HTMLElement | null = null
  /** Each page as exported, before its widgets became tags: sorts the CSS by widget. */
  const pagesForCss: HTMLElement[] = []
  try {
    for (const page of draft.pages) {
      draft.openPage(page.id)
      await nextTick()
      const copy = cleanClone(live()!, { keepBlockIds: true })
      const marked = copy.cloneNode(true) as HTMLElement
      marked.querySelectorAll<HTMLElement>('.pv-block[data-block-id]').forEach((el) => {
        const w = widgetById.get(el.dataset.blockId ?? '')
        if (w) el.dataset.widget = widgetSlug(w.widgettype)
      })
      pagesForCss[page.isHome ? 'unshift' : 'push'](marked)
      // A Provably Fair page's content stays in the page, as on ufo.game, with the category's
      // Menu widget's tag where its menu is.
      for (const el of copy.querySelectorAll<HTMLElement>('.pv-block[data-block-id]')) {
        if (!page.blocks.some((b) => b.id === el.dataset.blockId && b.type === 'provablyFair'))
          continue
        el.querySelector('.article-page-content-menu-container')?.replaceChildren(
          document.createTextNode(`{{menuw alias="${provablyFairMenu(draft).widgetalias}"}}`),
        )
        el.replaceWith(...el.childNodes)
      }
      // Each widget on the page becomes its tag, e.g. {{csnlb alias="slots"}}; the widget's
      // details are in `widgets`.
      for (const el of copy.querySelectorAll<HTMLElement>('.pv-block[data-block-id]')) {
        const w = widgetById.get(el.dataset.blockId ?? '')
        el.removeAttribute('data-block-id')
        if (!w) continue
        // A container's images point at their files in the zip (images/…), not inline data.
        el.querySelectorAll<HTMLImageElement>('img[data-media]').forEach((img) => {
          img.setAttribute('src', images.path(img.dataset.media ?? ''))
          img.removeAttribute('data-media')
        })
        // A background image (the Hero Banner's) points at its file in the zip too.
        el.querySelectorAll<HTMLElement>('[data-media-bg]').forEach((x) => {
          const path = images.path(x.dataset.mediaBg ?? '')
          x.style.backgroundImage = path ? `url("${path}")` : ''
          if (!x.getAttribute('style')) x.removeAttribute('style')
          x.removeAttribute('data-media-bg')
        })
        // Content widgets carry their own HTML in `widgets`; the page keeps only the tag.
        if (w.tag === 'contw') {
          // The widget's own markup, without the editor's wrapper or Vue's scope attributes.
          w.html_content = [...el.children].map(plainHtml).join('')
          w.html_id = w.widgetalias
        }
        el.replaceWith(document.createTextNode(tagOf(w)))
      }
      copy.querySelectorAll('[data-block-id]').forEach((el) => el.removeAttribute('data-block-id'))
      // A sportsbook's own page: its html is just the widget code, e.g.
      // {{dgtsw alias="digitainsports"}}, then any widgets added to the page, as tags.
      const book =
        page.sportsbook && draft.sports.on && draft.sports.books.includes(page.sportsbook)
          ? sportsbookById(page.sportsbook)
          : undefined
      pageHtml.set(
        page.id,
        book
          ? `{{${book.widget.tag} alias="${widgetAlias(book.widget.title)}"}}` +
              page.blocks.map((b) => tagOf(widgetById.get(b.id)!)).join('')
          : plainHtml(copy.querySelector('.site-main > .syt-page')),
      )
      if (page.isHome) clone = copy
    }
  } finally {
    draft.openPage(before.page)
    draft.select(before.block)
    draft.showWidgets = before.widgets
  }
  clone ??= cleanClone(live()!)

  // Translations: one key per menu label, tagged on the labels in the HTML.
  const en: Record<string, string> = {}
  const taken = new Set<string>()
  const keyFor = (base: string) => {
    let key = base
    for (let n = 2; taken.has(key); n++) key = `${base}_${n}`
    taken.add(key)
    return key
  }

  // Menu labels as translation keys (tagged with data-i18n). The menu as players get it:
  // Sports' sub-items are the chosen sportsbooks.
  const items = draft.siteMenu.flatMap((g) => g.items)
  items.forEach((item) => {
    const key = keyFor(`nav.${keyPart(item.label)}`)
    en[key] = item.label
    const button = clone!.querySelector<HTMLElement>(`.menu-item[data-menu-id="${item.id}"]`)
    button?.querySelector('.menu-label')?.setAttribute('data-i18n', key)
    const children = clone!.querySelector<HTMLElement>(`.menu-children[data-menu-id="${item.id}"]`)
    // Only visible sub-links are on the page, in order.
    const shownChildren = item.children.filter((c) => !c.hidden)
    children?.querySelectorAll(':scope > a').forEach((link, i) => {
      const child = shownChildren[i]
      if (!child) return
      const childKey = keyFor(`${key}.${keyPart(child.label)}`)
      en[childKey] = child.label
      link.querySelector('span')?.setAttribute('data-i18n', childKey)
    })
  })

  // Theme buttons get a plain hook for the script, in place of Vue's click handlers.
  clone.querySelectorAll('.theme-switch button').forEach((b, i) => {
    b.setAttribute('data-theme', i === 0 ? 'dark' : 'light')
    // On the CMS: its own light/dark switch (light-theme on <body>, remembered for the player).
    b.setAttribute('onclick', `window.utilities && window.utilities.setTheme(${i !== 0})`)
  })

  // The burger and the tab bar's Menu button open the CMS's left navigation, as its own
  // header's burger does.
  const toggleNav = 'event.stopPropagation(); window.utilities.toggleLefNav()'
  clone.querySelector('.header-wrapper #toggle-sidenav')?.setAttribute('onclick', toggleNav)
  clone.querySelector('.tabbar [aria-label="Toggle menu"]')?.setAttribute('onclick', toggleNav)

  // Links to the site's own pages open through the CMS's router (no page reload), marked
  // where ufo.game marks them: the header's logo and the phone tab bar's page links (content
  // widgets' links get it per language, in localizeLinks).
  clone
    .querySelectorAll('.header-wrapper .logo-wrapper a.logo[href^="/"], .tabbar a[href^="/"]')
    .forEach((a) => a.setAttribute('data-link-router-push', ''))

  // Header: the currency switcher and language picker are the platform's own widgets.
  const currency = clone.querySelector('.header-wrapper .currency-switcher')
  if (currency) currency.textContent = '{{ currency_switcher }}'
  const language = clone.querySelector('.header-wrapper .world-icon-wrapper')
  if (language) language.replaceChildren(`{{langw alias="${LANGUAGE_WIDGET.widgetalias}"}}`)
  // Images in the header and footer (the logo…) are files of the zip, not inline data.
  clone.querySelectorAll<HTMLImageElement>('img[src^="data:"]').forEach((img) => {
    img.setAttribute('src', images.path(img.getAttribute('src') ?? ''))
  })
  // The left panel's language card is the same widget (the editor only draws a look-alike).
  const sideLanguage = clone.querySelector('.sidebar .language-card')
  if (sideLanguage) {
    sideLanguage.className = 'sidebar-language menu-label-only'
    sideLanguage.replaceChildren(`{{langw alias="${LANGUAGE_WIDGET.widgetalias}"}}`)
  }
  // The signed-in player's profile menu (User Menu).
  const profile = clone.querySelector('.header-wrapper .user-profile-menu-wrapper')
  if (profile)
    profile.replaceChildren(`{{${USER_MENU_TAG} alias="${userMenuWidget(draft).widgetalias}"}}`)

  // Footer: the provider strip is the platform's own widget, drawn from the operator's
  // providers (the editor only shows what it looks like).
  clone
    .querySelector('.footer-wrapper .footer-container > .game_provider_horizontal_list')
    ?.replaceWith(document.createTextNode('{{game_provider_horizontal_list}}'))

  // Left panel: each menu group card becomes its menu widget's tag, {{menuw alias="…"}};
  // the widget itself (items, sub-items) is in `widgets`.
  // Footer: each link column becomes its menu widget's tag too.
  draft.siteLayout.footerGroups.forEach((group, i) => {
    const column = clone!.querySelector(
      `.footer-wrapper .footer-column[data-group-id="${group.id}"]`,
    )
    column?.replaceWith(
      document.createTextNode(`{{menuw alias="${widgetAlias(footerWidgetTitle(group, i))}"}}`),
    )
  })

  draft.siteMenu.forEach((group, i) => {
    const card = clone!.querySelector(`.sidebar .menu-card[data-group-id="${group.id}"]`)
    card?.replaceWith(document.createTextNode(`{{menuw alias="${menuWidgetAlias(group, i)}"}}`))
  })

  const siteAttrs = [...clone.attributes]
    .filter((a) => a.name.startsWith('data-v-'))
    .map((a) => ` ${a.name}=""`)
    .join('')
  // The theme's page background (the site's ::before) points at its files in the zip.
  const ground = draft.siteLayout.pageGround ?? {}
  for (const [name, ref] of [
    ['--ground', ground.dark ?? ground.light],
    ['--ground-light', ground.light],
  ] as const) {
    const path = ref ? images.path(ref) : ''
    if (path) clone.style.setProperty(name, `url("${path}")`)
    else clone.style.removeProperty(name)
  }
  // Appearance colors, font and button corners travel as --a-* variables on the site.
  const siteStyle = clone.getAttribute('style')?.replace(/"/g, '&quot;') ?? ''
  const rowAttrs = [...(clone.querySelector('.site-row')?.attributes ?? [])]
    .filter((a) => a.name.startsWith('data-v-'))
    .map((a) => ` ${a.name}=""`)
    .join('')
  const siteClass = [
    'site',
    'theme-dark',
    clone.classList.contains('with-sidebar') ? 'with-sidebar' : '',
    // The theme's page background (the site's ::before).
    clone.classList.contains('has-ground') ? 'has-ground' : '',
  ]
    .filter(Boolean)
    .join(' ')

  // Every page's components count, not just the home page's.
  const attrs = new Set(pagesForCss.flatMap((pg) => [...scopeAttrs(pg)]))
  scopeAttrs(clone).forEach((a) => attrs.add(a))
  const { css, parts } = await collectCss(attrs, [clone, ...pagesForCss])
  // Menus first: they make pages for links the design has nowhere for (FAQ, Terms…).
  const menuRows = [
    ...menuWidgets(draft, menuCtx).map((w) => widgetRow(w, 'menuw')),
    ...footerMenuWidgets(draft, menuCtx).map((w) => widgetRow(w, 'menuw')),
    ...(provablyFairPagesOf(draft).length
      ? [widgetRow(provablyFairMenu(draft, menuCtx), 'menuw')]
      : []),
  ]
  // The sign-up modals' pictures under the theme's names: the side panel's (the user's own, or
  // the look's art) as Auth_Graphics_Desktop.webp, the phone strip's as Auth_Graphics_Mobile.webp.
  const auth = draft.siteLayout.auth
  const authLook = draft.siteLayout.authLook ?? {}
  const authFiles = new Map<string, string>()
  for (const [url, path] of [
    [auth.sideImage || authLook.art || '', AUTH_DESKTOP_PATH],
    [auth.sideImage ? '' : authLook.mobileArt || '', AUTH_MOBILE_PATH],
  ] as const) {
    const placed = url ? await images.placeWebp(url, path) : ''
    if (placed) authFiles.set(url, placed)
  }
  const authPath = (url: string) => authFiles.get(url) ?? images.path(url)
  // The loaders' GIFs go where the platform's theme reads them (images/loaders/…).
  const loaders = draft.siteLayout.preloader
  const preloaderFile = images.place(loaders.image, PRELOADER_PATH, 'image/gif')
    ? PRELOADER_PATH
    : ''
  const playButtonFile = images.place(loaders.playButton, PLAY_BUTTON_PATH, 'image/gif')
    ? PLAY_BUTTON_PATH
    : ''
  const result: BuiltTemplate = {
    templateId,
    version: EXPORT_VERSION,
    layout:
      `<div class="syt-root"><div class="${siteClass}"${siteAttrs} style="${siteStyle}">` +
      // The header slot is the inside of <header>; like the footer's, its wrapper stays here.
      '<div class="header-wrapper"><header id="app_header" class="main-header-container">{{header}}</header></div>' +
      `<div class="site-row"${rowAttrs}>{{PageLeftPanels}}` +
      `<div class="site-main"${rowAttrs}>{{pageContent}}` +
      // The footer slot is the inside of <footer>; its wrapper stays here (it carries the background).
      (draft.siteLayout.showFooter
        ? '<div class="footer-wrapper"><footer id="app_footer">{{footer}}</footer></div>'
        : '{{footer}}') +
      `{{PageLeftPanels.mobileNav}}</div></div></div></div>`,
    slots: {
      // The inside of the CMS's own <header id="app_header">: ufo.game's header structure,
      // starting with <div class="header-container"> (the CMS draws the <header> around it).
      header: {
        html: plainHtml(clone.querySelector('.header-wrapper #app_header > .header-container')),
      },
      // Starts and ends with <section class="footer-container">, ufo.game's footer structure.
      footer: { html: plainHtml(clone.querySelector('.footer-wrapper .footer-container')) },
      PageLeftPanels: {
        html: plainHtml(clone.querySelector('.sidebar')),
        mobileNav: { html: plainHtml(clone.querySelector('.tabbar')) },
      },
    },
    pages: [
      ...draft.pages.map((p) => ({
        name: p.name,
        slug: p.slug,
        isHome: !!p.isHome,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        pagecategories: pageCategory(p).slug,
        html: pageHtml.get(p.id) ?? '',
      })),
      ...menuCtx.destinations.infoPages,
    ],
    css: fontImports(draft) + css,
    js: MENU_JS,
    translations: { EN: en },
    pageCategories: pageCategories(draft),
    providers: draft.providers
      .map(providerById)
      .filter((p): p is Provider => !!p)
      .map((p, i) => ({
        id: p.id,
        name: p.name,
        order: i + 1,
        categories: p.categories.map((c) => CATEGORY_LABEL[c]),
      })),
    sports: {
      enabled: draft.sports.on,
      sportsbooks: draft.sports.books.map((id) => ({ id, name: sportsbookName(id) })),
    },
    ...productCategories(draft, icons, problems),
    authentication: authModalSettings(
      auth,
      auth.sideImage ? authPath(auth.sideImage) : '',
      draft.siteLayout.languages.enabled,
    ),
    preloader: preloaderFile,
    playButton: playButtonFile,
    // One row per widget, as the CMS's widget table has them.
    widgets: [
      ...menuRows,
      widgetRow(userMenuWidget(draft, images, icons), USER_MENU_TAG),
      ...sportsbookWidgets(draft).map(({ tag, ...w }) => widgetRow(w, String(tag))),
      widgetRow(languageWidget(), 'langw'),
      ...pageWidgets.flat().map(({ tag, id: _id, ...w }) => widgetRow(w, tag)),
    ],
  }
  // Theme images in the HTML (the logo, menu icons…) point at their files in the zip too.
  linkThemeImages(result, images)
  // The stylesheet works on the CMS too: rules on our root also apply to its #app, scope
  // attributes the exported HTML doesn't carry are dropped, and the platform layer styles
  // the CMS's own widgets.
  const exported = [
    result.layout,
    result.slots.header.html,
    result.slots.footer.html,
    result.slots.PageLeftPanels.html,
    result.slots.PageLeftPanels.mobileNav.html,
    ...result.pages.map((p) => p.html),
    ...result.widgets.flatMap((w) =>
      typeof w.Parameters.html_content === 'string' ? [w.Parameters.html_content] : [],
    ),
  ]
  const platform =
    platformCss(draft.appearance, menuCtx.iconRules, {
      dark: ground.dark ? images.path(ground.dark) : undefined,
      light: ground.light ? images.path(ground.light) : undefined,
      height: ground.height,
    }) +
    '\n' +
    authModalCss(auth, authLook, authPath) +
    preloaderCss(loaders, preloaderFile, preloaderSize(draft), playButtonFile)
  const theme = await themeParts()
  const variables = themeVariables(draft.appearance)
  // The operator's whole theme: the platform's every screen in the design's colours, then the
  // design's own rules, then the platform layer (the CMS's markup styled like the editor's).
  result.css = withoutComments(
    fontImports(draft) +
      variables +
      theme.map((t) => t.css).join('\n') +
      platformSelectorsOnly(forPlatform(css, exported)) +
      platform,
  )
  for (const region of Object.keys(parts) as Region[]) {
    parts[region] = platformSelectorsOnly(forPlatform(parts[region]!, exported))
  }
  parts.platform = platform
  parts.theme = theme
  parts.variables = variables
  // The theme's icons (images/ui/…) the stylesheet points at.
  const used = new Set(result.css.match(/images\/ui\/[\w.-]+\.svg/g) ?? [])
  const uiFiles: ExportFile[] = (await themeIcons())
    .filter((f) => used.has(f.path))
    .map((f) => ({ path: f.path, bytes: new TextEncoder().encode(f.text) }))
  return {
    template: withLanguageSuffix(result, draft.siteLayout.languages),
    styles: parts,
    files: [...images.files, ...icons.files, ...uiFiles],
    problems,
  }
}

/**
 * Widgets are kept per language in the CMS: "All Casino (EN)", alias "allcasino-en", and
 * "All Casino (KO)", alias "allcasino-ko". Every widget gets one row per language players can
 * use (the default first), each with its language in its Title and Alias; tags inside a row
 * (a Main Lobby's sliders, a container's HTML…) point at the same language's widgets. Pages
 * get a row per language the same way; layout slots use the default language's widgets.
 * Sportsbook widgets are universal: one row for every language, with no suffix.
 */
function withLanguageSuffix(
  template: BuiltTemplate,
  languages: { default: string; enabled: string[] },
): TemplateExport {
  const codes = [languages.default, ...languages.enabled.filter((c) => c !== languages.default)]
  // Every widget is per language, sportsbooks and the language switcher too.
  const aliases = new Set(template.widgets.map((w) => w.Alias))
  /** Points every {{… alias="…"}} tag in a value at one language's widgets. */
  const retag = (value: unknown, code: string): unknown => {
    if (typeof value === 'string') {
      return value.replace(/alias="([^"]+)"/g, (tag, alias: string) =>
        aliases.has(alias) ? `alias="${alias}-${code}"` : tag,
      )
    }
    if (Array.isArray(value)) return value.map((v) => retag(v, code))
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, retag(v, code)]))
    }
    return value
  }
  const main = codes[0]!.toLowerCase()
  const out = retag({ ...template, widgets: [], pages: [] }, main) as TemplateExport
  // Pages: one row per language, each pointing at that language's widgets.
  out.pages = template.pages.flatMap(({ name, html, ...page }) =>
    codes.map((language): PageRow => ({
      Title: fit(translateText(name, language), PAGE_TITLE_MAX),
      LanguageCode: language.toUpperCase(),
      Content: localizeLinks(
        translateHtml(retag(html, language.toLowerCase()) as string, language),
        language.toLowerCase(),
      ),
      ...page,
      seoTitle: fit(translateText(page.seoTitle, language), SEO_TITLE_MAX),
      seoDescription: fit(translateText(page.seoDescription, language), SEO_DESCRIPTION_MAX),
    })),
  )
  // Titles are unique per operator and at most 25 characters: "Hero Banner (EN)".
  const titles = new Set<string>()
  const titleFor = (base: string, type: string, page: string, code: string) => {
    const suffix = ` (${code.toUpperCase()})`
    const room = WIDGET_TITLE_MAX - suffix.length
    const stem = (base.trim() || TYPE_NAMES[type] || type).replace(/\s+-\s+/g, ' ')
    // A repeated name says what or where it is: "All Casino Lobby", "Promotions Banner".
    const where = page
      .split('/')
      .filter(Boolean)
      .pop()
      ?.replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
    const candidates = [
      stem,
      ...(TYPE_WORD[type] ? [`${stem} ${TYPE_WORD[type]}`] : []),
      ...(where && !stem.includes(where) ? [`${where} ${stem}`] : []),
    ].map((t) => fit(t, room))
    for (let n = 1; ; n++) {
      for (const c of n === 1 ? candidates : [`${fit(stem, room - String(n).length - 1)} ${n}`]) {
        const title = `${c}${suffix}`
        if (!titles.has(title)) {
          titles.add(title)
          return title
        }
      }
    }
  }
  out.widgets = template.widgets.flatMap((w) =>
    codes.map((language): WidgetRow => {
      const code = language.toLowerCase()
      const Parameters = translateParameters(retag(w.Parameters, code), code) as Record<
        string,
        unknown
      >
      // The User Menu's items in this language: titles and /en/-style paths.
      if (w.WidgetTypeId === USER_MENU_TAG.toUpperCase()) {
        Parameters.menus = localizeUserMenu(
          Parameters.menus as UserMenuEntry[],
          code,
          LANGUAGES.map((l) => l.code),
        )
        for (const m of Parameters.menus as UserMenuEntry[]) m.title = m.title.slice(0, 20)
      }
      const { Title, WidgetTypeId, Alias, ...rest } = w
      return {
        Title: titleFor(Title, WidgetTypeId, w.page, code),
        WidgetTypeId,
        Alias: `${Alias}-${code}`,
        LanguageCode: language.toUpperCase(),
        ...rest,
        Parameters,
      }
    }),
  )
  // The lobby's categories and Providers link, named in every language.
  const nameIn = (names: Record<string, string>) => {
    const base = Object.values(names)[0] ?? ''
    return Object.fromEntries(codes.map((c) => [c.toUpperCase(), translateText(base, c)]))
  }
  out.productCategories = template.productCategories.map((c) => ({ ...c, names: nameIn(c.names) }))
  out.providersLink = { ...template.providersLink, names: nameIn(template.providersLink.names) }
  // The menu labels in every language players can use.
  const labels = template.translations.EN ?? {}
  out.translations = Object.fromEntries(
    codes.map((language) => [
      language.toUpperCase(),
      Object.fromEntries(
        Object.entries(labels).map(([key, text]) => [key, translateText(text, language)]),
      ),
    ]),
  )
  return out
}

/** The platform's length limits (back office validators). */
export const WIDGET_TITLE_MAX = 25
export const PAGE_TITLE_MAX = 25
export const SEO_TITLE_MAX = 70
export const SEO_DESCRIPTION_MAX = 160

/** Text cut to `max` characters, ending on a whole word where it can. */
function fit(text: string, max: number) {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return (space > max * 0.6 ? cut.slice(0, space) : cut).trim()
}

/** A word for a widget's type, to tell apart two widgets of one name ("All Casino Lobby"). */
const TYPE_WORD: Record<string, string> = { CASLB: 'Lobby', CSNLB: 'Slider', BNNRW: 'Banner' }

/** A widget's name by type, for one with no heading (Cards…). */
const TYPE_NAMES: Record<string, string> = {
  CONTW: 'Content',
  BNNRW: 'Banner',
  CSNLB: 'Game Slider',
  CASLB: 'Casino Lobby',
  WRCNT: 'Recent Big Wins',
  MENUW: 'Menu',
  LANGW: 'Language',
  USRPR: 'User Menu',
}

/** Parameter fields players read: titles are translated, HTML has its text translated. */
const TEXT_FIELDS = new Set([
  'title',
  'menu_item_title',
  'parent_menu',
  'gameLobbyTitle',
  'lobbyTitle',
])
const HTML_FIELDS = new Set(['html_content'])

/**
 * Links inside a widget's HTML as the CMS's own pages write them: the site's pages under the
 * language's folder (/promotions -> /ko/promotions), opened by the site's router
 * (data-link-router-push) instead of reloading the page. Anchors (#…), other sites and links
 * already in a language folder stay as they are.
 */
function localizeLinks(html: string, code: string) {
  const codes = LANGUAGES.map((l) => l.code.toLowerCase())
  return html.replace(
    /<a\b([^>]*?)\bhref="(\/[^"]*)"([^>]*)>/g,
    (tag, before: string, href: string, after: string) => {
      if (href.startsWith('//')) return tag
      const first = href.split(/[/?#]/)[1] ?? ''
      if (codes.includes(first.toLowerCase())) return tag
      const path = href === '/' ? '' : href
      const push = /data-link-router-push/.test(tag) ? '' : ' data-link-router-push=""'
      return `<a${before}href="/${code}${path}"${after}${push}>`
    },
  )
}

/**
 * A widget's Parameters in a language. Only the text players read changes; page names,
 * paths, types and categories stay, since the CMS matches them as they are.
 */
function translateParameters(value: unknown, code: string, key = ''): unknown {
  if (typeof value === 'string') {
    if (HTML_FIELDS.has(key)) return localizeLinks(translateHtml(value, code), code)
    return TEXT_FIELDS.has(key) ? translateText(value, code) : value
  }
  if (Array.isArray(value)) return value.map((v) => translateParameters(v, code, key))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, translateParameters(v, code, k)]),
    )
  }
  return value
}

const IMAGE_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
}

/**
 * Banner images as files in the zip's images/ folder: each Media library photo once, under
 * its own name (repeats get -2, -3…). Links stay links.
 */
/** The Google Fonts the design uses: the site's font, and the install card's title font. */
/** The preloader GIF's size on the site: the set width (its height in proportion), or its own. */
function preloaderSize(draft: Draft) {
  const p = draft.siteLayout.preloader
  const file = draft.mediaById(mediaIdOf(p.image))
  const own = { w: file?.width || 300, h: file?.height || 300 }
  return p.size ? { w: p.size, h: Math.round((p.size * own.h) / own.w) } : own
}

function fontImports(draft: Draft) {
  const fonts = new Set([
    draft.appearance.font,
    draft.siteLayout.installLook?.font,
    draft.siteLayout.ctaLook?.font,
    draft.siteLayout.authLook?.font,
    draft.siteLayout.cardLook?.titleFont,
  ])
  return [...fonts]
    .filter((f): f is string => !!f)
    .map((f) => `@import url('${fontStylesheet(f)}');\n`)
    .join('')
}

/** A theme image read from the app, by its address (/themes/pirate/logo.webp). */
type ThemeImages = Map<string, { type: string; bytes: Uint8Array }>

/** Every theme image the site uses, read from the app's files. */
async function readThemeImages(draft: Draft): Promise<ThemeImages> {
  const used = JSON.stringify({
    pages: draft.pages,
    siteLayout: draft.siteLayout,
    siteMenu: draft.siteMenu,
  })
  const urls = new Set(used.match(THEME_IMAGE) ?? [])
  // A theme's icons have a light-mode version the site shows in light mode.
  for (const url of urls)
    if (url.includes('/icons/')) urls.add(url.replace('/icons/', '/icons-light/'))
  const found: ThemeImages = new Map()
  await Promise.all(
    [...urls].map(async (url) => {
      const res = await fetch(url)
      if (!res.ok) return
      const type = (res.headers.get('content-type') ?? '').split(';')[0]!.trim()
      found.set(url, { type, bytes: new Uint8Array(await res.arrayBuffer()) })
    }),
  )
  return found
}

/** A theme image's address inside any text: /themes/<theme>/<file>. */
const THEME_IMAGE = new RegExp(`${THEME_PREFIX}[A-Za-z0-9._/-]+`, 'g')

/** Points every theme image address in the export's text at its file in the zip. */
function linkThemeImages(value: Record<string, unknown>, images: ImageFiles) {
  const link = (v: unknown): unknown => {
    if (typeof v === 'string') return v.replace(THEME_IMAGE, (url) => images.path(url) || url)
    if (Array.isArray(v)) return v.map(link)
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, link(x)]))
    }
    return v
  }
  for (const [k, v] of Object.entries(value)) value[k] = link(v)
}

class ImageFiles {
  readonly files: ExportFile[] = []
  private byKey = new Map<string, string>()
  private names = new Set<string>()

  constructor(
    private draft: Draft,
    private theme: ThemeImages = new Map(),
  ) {}

  /** The value to put in the JSON for an image field. */
  path(url: string): string {
    if (!url || /^https?:\/\//i.test(url)) return url
    const known = this.byKey.get(url)
    if (known) return known
    const read = isThemeImage(url) ? this.theme.get(url) : this.decode(url)
    if (!read) return ''
    const { type, bytes } = read
    const ext = IMAGE_EXT[type] ?? 'bin'
    const file = this.draft.mediaById(mediaIdOf(url))
    const stem =
      (file?.name ?? (isThemeImage(url) ? url.split('/').pop()! : 'image'))
        .replace(/\.[a-z0-9]+$/i, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'image'
    let name = `${stem}.${ext}`
    for (let n = 2; this.names.has(name); n++) name = `${stem}-${n}.${ext}`
    this.names.add(name)
    const path = `images/${name}`
    this.files.push({ path, bytes })
    this.byKey.set(url, path)
    return path
  }

  /**
   * Puts an uploaded image in the zip at a fixed path, when it is of the given type (the
   * preloader's GIF goes where the platform reads it). Whether it did.
   */
  /**
   * Puts an image in the zip at a fixed path as WebP (another type is converted), and has
   * path() give that path for it from then on. The path, or empty when it can't be read.
   */
  async placeWebp(url: string, path: string): Promise<string> {
    if (this.byKey.get(url) === path) return path
    const read = isThemeImage(url) ? this.theme.get(url) : this.decode(url)
    if (!read) return ''
    const bytes = read.type === 'image/webp' ? read.bytes : await asWebp(read)
    if (!bytes) return ''
    this.files.push({ path, bytes })
    this.byKey.set(url, path)
    return path
  }

  place(url: string, path: string, type: string): boolean {
    const read = url ? this.decode(url) : null
    if (!read || read.type !== type) return false
    this.files.push({ path, bytes: read.bytes })
    return true
  }

  /** An uploaded image's type and bytes (a media:<id> reference or a data: URL). */
  private decode(url: string) {
    const file = this.draft.mediaById(mediaIdOf(url))
    const dataUrl = file ? file.dataUrl : url.startsWith('data:') ? url : ''
    const match = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(dataUrl)
    if (!match) return null
    const [, type, base64, body] = match as unknown as [string, string, string | undefined, string]
    const bytes = base64
      ? Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
      : new TextEncoder().encode(decodeURIComponent(body))
    return { type, bytes }
  }
}

/** An image's bytes as WebP, drawn anew (null if the browser can't read it). */
async function asWebp({ type, bytes }: { type: string; bytes: Uint8Array }) {
  try {
    const picture = await createImageBitmap(new Blob([bytes as BlobPart], { type }))
    const canvas = document.createElement('canvas')
    canvas.width = picture.width
    canvas.height = picture.height
    canvas.getContext('2d')!.drawImage(picture, 0, 0)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.9),
    )
    return blob?.type === 'image/webp' ? new Uint8Array(await blob.arrayBuffer()) : null
  } catch {
    return null
  }
}

/** "/promotions" + "tab=daily" -> "/promotions?tab=daily". */
function withParams(url: string, params: string) {
  const p = params.trim().replace(/^[?&]+/, '')
  return p ? `${url}${url.includes('?') ? '&' : '?'}${p}` : url
}

/** "images/bonus.png" or "https://cdn…/bonus.png?v=2" -> "bonus.png"; '' -> ''. */
function fileNameOf(path: string) {
  return path.split(/[?#]/)[0]!.split('/').pop() ?? ''
}

/** Ten years from now (ISO): a banner's end date when the designer sets none. */
function tenYearsFrom(date: Date) {
  const end = new Date(date)
  end.setUTCFullYear(end.getUTCFullYear() + 10)
  return end.toISOString()
}

/**
 * A Banner Rotator (BNNRW), as the platform's form saves it. The player shows a banner only
 * between its two publishing dates (a missing date hides it), and builds an internal link
 * from pageSlug + url_params.
 */
function bannerFields(
  draft: Draft,
  block: Extract<Block, { type: 'carousel' }>,
  images: ImageFiles,
  exportedAt: Date,
) {
  return {
    params: {
      items: block.slides.map((s, i) => {
        const desktop = images.path(s.backgroundImage)
        const mobile = s.mobileImage ? images.path(s.mobileImage) : desktop
        const internal = s.linkType === 'internal'
        const { path } = splitUrl(s.ctaUrl)
        const page = internal ? draft.pages.find((p) => p.slug === path) : undefined
        const params = s.urlParams.trim().replace(/^[?&]+/, '')
        return {
          desktopFileName: fileNameOf(desktop),
          desktopAbsoluteUrl: desktop,
          mobileFileName: fileNameOf(mobile),
          mobileAbsoluteUrl: mobile,
          title: s.title,
          itemLinkTitle: '',
          order: i + 1,
          access: 'Public',
          linkType: internal ? 'internal' : 'external',
          page: page?.name ?? '',
          pageSlug: internal ? pageSlugOf(path) : '',
          url_params: params ? `?${params}` : '',
          url: internal ? withParams(path, params) : s.ctaUrl,
          targetWindow: s.targetWindow === 'new' ? '_blank' : '_self',
          publishingStartDate: isoDate(s.publishStart) ?? exportedAt.toISOString(),
          publishingEndDate: isoDate(s.publishEnd) ?? tenYearsFrom(exportedAt),
          originalPage: page?.name ?? '',
          originalUrl: s.ctaUrl,
        }
      }),
      preferences: { indicator: 'dots', transition: 'sliding' },
    } as Record<string, unknown>,
  }
}

/** A datetime-local value (the editor's local time) as ISO UTC; '' -> null. */
function isoDate(value: string) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/**
 * A page's slug as the platform links to it (after /<language>/): "/casino-lobby" ->
 * "casino-lobby", "/promotions/welcome-package" -> "promotions/welcome-package" (category,
 * then page), "/" -> "".
 */
function pageSlugOf(path: string) {
  return path.replace(/^\/+|\/+$/g, '')
}

/** A page as the export builds it, before it's split into one row per language. */
interface BuiltPage {
  name: string
  slug: string
  isHome: boolean
  seoTitle: string
  seoDescription: string
  /** Slug of the page's category in `pageCategories` ("root", "section", ...). */
  pagecategories: string
  html: string
}

/** The export before languages: pages not yet split per language. */
type BuiltTemplate = Omit<TemplateExport, 'pages'> & { pages: BuiltPage[] }

/**
 * A page as a row of the CMS's page table: Title, LanguageCode (EN, KO…) and Content (its
 * HTML, with tags pointing at that language's widgets). The page's address, home flag, SEO
 * fields and category follow, for reference.
 */
export interface PageRow {
  Title: string
  LanguageCode: string
  Content: string
  slug: string
  isHome: boolean
  seoTitle: string
  seoDescription: string
  pagecategories: string
}

/**
 * A widget as a row of the CMS's widget table: Title, WidgetTypeId (its code, upper case:
 * MENUW, CONTW…), Alias, CssClassName, and Parameters, whose fields depend on the type.
 * `page` (where the widget is used; "all" for site-wide ones) follows, for reference.
 */
export interface WidgetRow {
  Title: string
  WidgetTypeId: string
  Alias: string
  /**
   * The language this row is for (EN, KO…), set once rows are made per language; null for
   * a widget every language shares (a sportsbook).
   */
  LanguageCode?: string | null
  CssClassName: string | null
  Parameters: Record<string, unknown>
  page: string
}

/** A tag's widget type: its name in upper case, except {{rcntw}} (Recent Big Wins, WRCNT). */
function typeForTag(tag: string) {
  return tag === 'rcntw' ? 'WRCNT' : tag.toUpperCase()
}

/** Builds a widget's row from its fields, per its type (`tag`). */
function widgetRow(widget: object, tag: string): WidgetRow {
  const {
    widgettype: _type,
    widgettitle,
    widgetalias,
    page,
    cssclassname,
    ...rest
  } = widget as Record<string, unknown> & { widgettitle: string; widgetalias: string; page: string }
  return {
    Title: widgettitle,
    WidgetTypeId: typeForTag(tag),
    Alias: widgetalias,
    CssClassName: typeof cssclassname === 'string' && cssclassname ? cssclassname : null,
    // A builder that made the platform's own Parameters (params) hands them over as they are.
    Parameters:
      rest.params && typeof rest.params === 'object'
        ? (rest.params as Record<string, unknown>)
        : parametersFor(tag, rest),
    page,
  }
}

/**
 * A widget's Parameters. Menus: their items, each with its parent and order among its
 * siblings. Content widgets: html_content and html_id. Banner Rotator: items and
 * preferences. User Menu: as the CMS stores it. Others keep their fields as they are.
 */
function parametersFor(tag: string, fields: Record<string, unknown>): Record<string, unknown> {
  const strip = (o: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))
  if (tag === 'contw')
    return { html_content: fields.html_content ?? '', html_id: fields.html_id ?? '' }
  return strip(fields)
}

/** The header's language picker, exported as {{langw alias="language-switcher"}}. */
const LANGUAGE_WIDGET: PageWidget = {
  widgettype: 'Language Switcher',
  widgettitle: 'Language Switcher',
  widgetalias: 'language-switcher',
  page: 'all',
}

/**
 * The language switcher, as the platform stores it: the languages themselves are the
 * operator's (its Languages settings); the widget only shows the button.
 */
function languageWidget() {
  return {
    widgettype: LANGUAGE_WIDGET.widgettype,
    widgettitle: LANGUAGE_WIDGET.widgettitle,
    widgetalias: LANGUAGE_WIDGET.widgetalias,
    params: { html_id: '', showLanguageButton: true },
    page: LANGUAGE_WIDGET.page,
  }
}

/** Problems the export can't solve by itself (a provider the platform has no id for…). */
type Problems = string[]

/** Providers as the platform's ids; a provider it has no id for is reported. */
function providerIds(ids: string[], where: string, problems: Problems) {
  return ids.flatMap((id) => {
    const platformId = PROVIDER_ID[id]
    if (!platformId) {
      problems.push(`${where}: provider "${providerById(id)?.name ?? id}" has no platform id`)
      return []
    }
    return [platformId]
  })
}

/** Category names as the platform's category ids; a name it has no category for is reported. */
function categoryIds(names: string[], where: string, problems: Problems) {
  return names.flatMap((name) => {
    const c = categoryByName(name)
    if (!c) problems.push(`${where}: game category "${name}" has no platform id`)
    return c ? [c.id] : []
  })
}

/** A Game Slider (CSNLB), as the platform's Game Slider form saves it. */
function sliderFields(block: Extract<Block, { type: 'gameGrid' }>, problems: Problems) {
  const s = block.slider
  const where = `Game Slider "${block.title}"`
  return {
    cssclassname: s.cssClass,
    params: {
      htmlId: s.htmlId,
      isWidgetVisible: s.showWidget,
      isRestrictionToggleVisible: s.showRestriction,
      isActivePlayerCountVisible: s.showActivePlayer,
      isSeeAllVisible: s.showSeeAll,
      sortBy: SLIDER_SORT_BY[s.sortOption] ?? 'popular',
      sortType: sortOrder(s.sortType),
      gameLobbyTitle: s.gameLobbyTitle || block.title,
      gameType: sliderGameType(s.gameType),
      gameCategories: categoryIds(s.gameCategories, where, problems),
      gameProviders: providerIds(s.gameProviders, where, problems).map((providerId) => ({
        providerId,
        subProviderId: null,
      })),
      operatorGameCategories: categoryIds(s.operatorGameCategories, where, problems),
      // "See all": a page of the site (the player adds the language).
      redirectTo: { id: '', pageName: s.redirectTo, path: s.redirectTo },
    } as Record<string, unknown>,
  }
}

/** A Casino Lobby (CASLB), as the platform's Casino Lobby form saves it. */
function lobbyFields(block: Extract<Block, { type: 'casinoLobby' }>, problems: Problems) {
  const l = block.lobby
  const main = l.lobbyType === 'main'
  const where = `Casino Lobby "${block.title}"`
  const categoryName = l.gameCategory || block.title
  const category = main ? undefined : categoryByName(categoryName)
  if (!main && !category) problems.push(`${where}: category "${categoryName}" has no platform slug`)
  return {
    cssclassname: l.cssClass,
    params: {
      htmlId: l.htmlId,
      isWidgetVisible: l.showWidget,
      isRestrictionToggleVisible: l.showRestriction,
      isActivePlayerCountVisible: l.showActivePlayer,
      isSearchFieldVisible: l.showSearch,
      isCategoryFilterVisible: l.showCategoryFilter,
      isProviderFilterVisible: l.showProviderFilter,
      isHistoryEnabled: l.showHistory,
      isSuggestionsEnabled: l.showSuggestion,
      isSortingEnabled: l.showSorting,
      lobbyType: main ? 'MAIN' : 'GAME',
      lobbyTitle: main ? '' : l.lobbyTitle || block.title,
      gameType: main ? 'CAS' : lobbyGameType(l.gameType),
      category: category?.slug ?? '',
      providers: main ? [] : providerIds(l.gameProviders, where, problems),
      // Main Lobby: its Game Sliders' tags, filled in once every widget has its alias.
      mainLobbyContent: '',
      defaultSortOption: l.sortOption,
      defaultSortOrder: sortOrder(l.sortType),
      isPaginationEnabled: l.showPagination,
      defaultItemsPerPage: l.itemsPerPage,
    } as Record<string, unknown>,
  }
}

/** Recent Big Wins (WRCNT, placed as {{rcntw}}), as the platform's form saves it. */
const RECENT_WINS_PARAMS = {
  htmlId: 'recent-big-wins',
  speed: 1,
  tabs: ['all', 'originals', 'liveCasino', 'slots'],
  isShowWidget: true,
}

/** Template tag each page widget type becomes in the page HTML ({{tag alias="…"}}). */
type WidgetBlock = Exclude<Block, { type: 'provablyFair' }>
const isWidgetBlock = (b: Block): b is WidgetBlock => b.type !== 'provablyFair'

const WIDGET_TAG: Record<WidgetBlock['type'], string> = {
  // The scrolling news line is a content widget: its HTML.
  marquee: 'contw',
  carousel: 'bnnrw',
  // The Hero Banner is a content widget: its headline, button and background, in HTML.
  hero: 'contw',
  gameGrid: 'csnlb',
  casinoLobby: 'caslb',
  feature: 'contw',
  cards: 'contw',
  bigWins: 'rcntw',
  // A container is a content widget too: its HTML holds its areas' text and images.
  container: 'contw',
  // The VIP Club page's sections, as a content widget with their HTML.
  vip: 'contw',
  // The Promotions page's sections and cards, the same way.
  promotions: 'contw',
  // The Affiliate page's sections, the same way.
  affiliate: 'contw',
  // A promotion's detail page, the same way.
  promoDetail: 'contw',
}

/** Hands out aliases, adding -2, -3… to repeats so every widget's alias is unique. */
class UniqueAliases {
  private used: Set<string>
  constructor(taken: string[]) {
    this.used = new Set(taken)
  }
  take(alias: string) {
    let out = alias
    for (let n = 2; this.used.has(out); n++) out = `${alias}-${n}`
    this.used.add(out)
    return out
  }
}

type PageCategory = TemplateExport['pageCategories'][number]

const ROOT_CATEGORY: PageCategory = { categoryName: 'MyRoot', slug: 'root', defaultPage: 'home' }

/**
 * A page's category, from its slug's first folder. Top-level pages ("/", "/casino",
 * "/promotions") are in the root category ("MyRoot", slug "root", default page "home").
 * Game Lobby pages (/section/slots, ...) are in the CMS's "Casino Lobby" category, slug
 * "section". Any other folder is a category of its own: /vip/gold -> "Vip", slug "vip".
 */
function pageCategory(p: Page): PageCategory {
  const parts = p.slug.split('/').filter(Boolean)
  if (p.isHome || parts.length < 2) return ROOT_CATEGORY
  if (p.slug.startsWith(SECTION_PREFIX))
    return { categoryName: 'Casino Lobby', slug: 'section', defaultPage: null }
  const folder = parts[0]!
  // The Provably Fair category opens on its FAQ, as on ufo.game.
  if (`/${folder}` === PF_FOLDER)
    return { categoryName: PF_GROUP_TITLE, slug: folder, defaultPage: 'faq' }
  const name = folder.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  return { categoryName: name, slug: folder, defaultPage: null }
}

/** Every page's category, once each. */
function pageCategories(draft: Draft): PageCategory[] {
  const out: PageCategory[] = []
  for (const p of draft.pages) {
    const cat = pageCategory(p)
    if (!out.some((c) => c.slug === cat.slug)) out.push(cat)
  }
  return out
}

/**
 * "LeftNav - Feature" -> "leftnav-feature": spaces removed, all lowercase. Anything else
 * that isn't a letter, digit or hyphen becomes one ("Support/Legal" -> "support-legal").
 */
export function widgetAlias(title: string) {
  return title
    .replace(/\s+/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Each sportsbook widget's Parameters, as its back-office form saves them. */
const SPORTSBOOK_PARAMS: Record<string, Record<string, unknown>> = {
  dgtsw: {
    oddsFormat: '0',
    viewType: 'euro',
    desktopFileName: '',
    desktopAbsoluteUrl: '',
    mobileFileName: '',
    mobileAbsoluteUrl: '',
    html_id: '',
  },
  svpsb: {
    htmlId: '',
    isShowWidget: true,
    oddType: 'decimal',
    isHideFooterBetSlip: false,
    cssPath: '',
  },
  bcons: { isShowWidget: true, defaultPage: 'live' },
}

/** One widget per chosen sportsbook, when Sports is on. */
function sportsbookWidgets(draft: Draft) {
  if (!draft.sports.on) return []
  return draft.sports.books.flatMap((id) => {
    const book = sportsbookById(id)
    if (!book) return []
    return [
      {
        widgettype: book.widget.type,
        widgettitle: book.widget.title,
        widgetalias: widgetAlias(book.widget.title),
        tag: book.widget.tag,
        // The sportsbook's own page, made when it was chosen.
        page: draft.sportsbookPage(book.id)?.slug ?? 'all',
        params: { ...SPORTSBOOK_PARAMS[book.widget.tag] },
      },
    ]
  })
}

/** "Live Support" -> "live-support": a class name, an icon's file name. */
function classNameOf(label: string) {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  )
}

/** Where a menu item goes, as the platform's link fields. */
type LinkFields = Pick<PlatformMenuItem, 'link_type' | 'page' | 'pageSlug' | 'url_params' | 'url'>

/**
 * Where the design's links go on the platform. A page of the export is an internal link; a
 * platform path (/wallet/…, /sports…) a system page; an address an external link; Live
 * Support the platform's chat. A link with nowhere to go (FAQ, Terms…) gets a page of its
 * own in the export (`infoPages`), so every link leads somewhere.
 */
class Destinations {
  readonly infoPages: BuiltPage[] = []

  constructor(private draft: Draft) {}

  of(label: string, url: string): LinkFields {
    if (!url) {
      if (/live (support|chat)|chat with us/i.test(label))
        return {
          link_type: 'trigger-action',
          page: '',
          pageSlug: 'openComm100Chat',
          url_params: '',
          url: '#',
        }
      if (/^(sports?( home)?|live( betting| sports)?)$/i.test(label.trim()))
        return { link_type: 'system-page', page: '', pageSlug: 'sports', url_params: '', url: '#' }
      return this.internal(this.infoPage(label))
    }
    if (/^https?:\/\//i.test(url))
      return { link_type: 'external', page: '', pageSlug: '', url_params: '', url }
    const { path, params } = splitUrl(url)
    // A Casino Lobby tab is a product category: its slug is the platform's (all-live-casino).
    if (params.tab) {
      const category = categoryByName(label) ?? categoryByName(params.tab.replace(/-/g, ' '))
      if (category) params.tab = category.slug
    }
    const query = new URLSearchParams(params).toString()
    const page = this.draft.pages.find((p) => p.slug === path)
    if (page) return { ...this.internal(page), url_params: query ? `?${query}` : '' }
    // Not a page of the site: one of the platform's own (wallet, account…).
    return {
      link_type: 'system-page',
      page: '',
      pageSlug: pageSlugOf(path),
      url_params: query ? `?${query}` : '',
      url: '#',
    }
  }

  private internal(page: { name: string; slug: string }): LinkFields {
    return {
      link_type: 'internal',
      page: page.name,
      pageSlug: pageSlugOf(page.slug),
      url_params: '',
      url: '#',
    }
  }

  /** A page for a link the design has nowhere for: its title, and placeholder text to edit. */
  private infoPage(label: string): BuiltPage {
    const slug = `/${classNameOf(label)}`
    const known =
      this.draft.pages.find((p) => p.slug === slug) ?? this.infoPages.find((p) => p.slug === slug)
    if (known && 'html' in known) return known
    if (known) return { ...this.pageRow(label, slug), name: known.name }
    const page = this.pageRow(label, slug)
    this.infoPages.push(page)
    return page
  }

  private pageRow(label: string, slug: string): BuiltPage {
    return {
      name: label,
      slug,
      isHome: false,
      seoTitle: label,
      seoDescription: `${label} · ${this.draft.siteLabel}`,
      pagecategories: ROOT_CATEGORY.slug,
      html:
        `<div class="syt-page"><div class="site-body"><article class="info-page">` +
        `<h1>${escapeHtml(label)}</h1><p>Placeholder Text</p></article></div></div>`,
    }
  }
}

/** Text as HTML. */
function escapeHtml(text: string) {
  return text.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!,
  )
}

/**
 * The export's icon files: a menu item's uploaded (or theme) icon is its image file; a
 * built-in icon is drawn as an SVG file (images/icons/<name>.svg). Every file once.
 */
class IconFiles {
  readonly files: ExportFile[] = []
  private paths = new Set<string>()

  constructor(
    private svgs: Map<string, string>,
    private images: ImageFiles,
  ) {}

  /** A menu item's icon: its file (and a theme icon's light-mode file) and how it's drawn. */
  menu(
    className: string,
    icon: string,
    iconUrl: string,
  ): { path: string; kind: 'image' | 'mask'; lightPath?: string } {
    const uploaded = iconUrl ? this.images.path(iconUrl) : ''
    if (uploaded) {
      const light = iconUrl.includes('/icons/')
        ? this.images.path(iconUrl.replace('/icons/', '/icons-light/'))
        : ''
      return { path: uploaded, kind: 'image', ...(light ? { lightPath: light } : {}) }
    }
    return { path: this.svg(`images/icons/${className}.svg`, icon), kind: 'mask' }
  }

  /** A built-in icon as a file, drawn in `color` (the files' neutral grey by default). */
  svg(path: string, icon: string, color?: string) {
    if (!this.paths.has(path)) {
      const grey = this.svgs.get(icon) ?? this.svgs.get('link') ?? ''
      const text = color ? grey.replaceAll('#9aa3ad', color) : grey
      this.add(path, text)
    }
    return path
  }

  add(path: string, text: string) {
    if (this.paths.has(path)) return
    this.paths.add(path)
    this.files.push({ path, bytes: new TextEncoder().encode(text) })
  }
}

/** What the menu builders share: link destinations, icon files, the stylesheet's icon rules. */
interface MenuContext {
  destinations: Destinations
  icons: IconFiles
  /** Left navigation icons for the platform layer (by class name). */
  iconRules: MenuIconRule[]
}

/** A menu entry before it's in the platform's shape. */
interface MenuEntry {
  label: string
  url: string
  icon: string
  iconUrl: string
  children: { label: string; url: string; icon: string; iconUrl: string }[]
}

/**
 * A menu's items in the platform's shape. Their icons become stylesheet rules when `drawIcons`:
 * in the left navigation (true), or in the menu under the selector given. `classPrefix` keeps
 * a menu's classes (and icon files) apart from another menu's items of the same name.
 */
function menuItems(
  entries: MenuEntry[],
  ctx: MenuContext,
  drawIcons: boolean | string,
  classPrefix = '',
): PlatformMenuItem[] {
  const scope = typeof drawIcons === 'string' ? drawIcons : undefined
  const classes = new Set<string>()
  const classFor = (label: string) => {
    const base = classPrefix + classNameOf(label)
    let name = base
    for (let n = 2; classes.has(name); n++) name = `${base}-${n}`
    classes.add(name)
    return name
  }
  const item = (
    e: { label: string; url: string; icon: string; iconUrl: string },
    parent: string,
    order: number,
    hasChildren: boolean,
  ): PlatformMenuItem => {
    const className = classFor(e.label)
    const icon = ctx.icons.menu(className, e.icon, e.iconUrl)
    if (drawIcons)
      ctx.iconRules.push({
        className,
        kind: icon.kind,
        url: icon.path,
        lightUrl: icon.lightPath,
        ...(scope ? { scope } : {}),
      })
    // A parent with no page of its own only opens its sub-items.
    const link: LinkFields =
      hasChildren && !e.url
        ? { link_type: 'internal', page: '', pageSlug: '', url_params: '', url: '#' }
        : ctx.destinations.of(e.label, e.url)
    return {
      menu_item_title: e.label,
      link_title: '',
      parent_menu: parent,
      order,
      access: 'Public',
      ...link,
      class_name: className,
      icon: icon.path,
      target_window: link.link_type === 'external' ? '_blank' : '_self',
    }
  }
  return entries.map((e, i) => {
    const parent = item(e, 'None', i + 1, e.children.length > 0)
    if (!e.children.length) return parent
    const items = e.children.map((c, k) => ({
      ...item(c, e.label, k + 1, false),
      isChild: true as const,
    }))
    // The parent's first sub-item: its icon's hook in list and dropdown menus.
    const rule = drawIcons
      ? ctx.iconRules.find((r) => r.className === parent.class_name)
      : undefined
    if (rule) rule.firstChild = items[0]!.class_name
    return { ...parent, items }
  })
}

/** A Left Navigation group's widget title, named for what it holds: "LeftNav - Feature". */
function menuWidgetTitle(group: MenuGroup, index: number) {
  return `LeftNav - ${group.name?.trim() || `Group ${index + 1}`}`
}

function menuWidgetAlias(group: MenuGroup, index: number) {
  return widgetAlias(menuWidgetTitle(group, index))
}

/**
 * One Menu widget per Left Navigation group (hidden items left out), as accordions: an item
 * with sub-items opens them under it, as in the editor's sidebar.
 */
function menuWidgets(draft: Draft, ctx?: MenuContext): MenuWidget[] {
  return draft.siteMenu.map((group, i) => {
    const title = menuWidgetTitle(group, i)
    const entries: MenuEntry[] = group.items
      .filter((item) => !item.hidden)
      .map((item) => ({
        label: item.label,
        url: item.url,
        icon: item.icon,
        iconUrl: item.iconUrl,
        children: item.children
          .filter((c) => !c.hidden)
          .map((c) => ({
            label: c.label,
            url: c.url,
            icon: c.icon ?? '',
            iconUrl: c.iconUrl ?? '',
          })),
      }))
    return {
      widgettype: 'Menu Widget',
      widgettitle: title,
      widgetalias: widgetAlias(title),
      page: 'all',
      params: {
        items: ctx ? menuItems(entries, ctx, true) : [],
        preferences: { menuType: 'accordion' },
      },
    }
  })
}

/** A footer link column's widget title: "Footer - Casino". */
function footerWidgetTitle(group: FooterGroup, index: number) {
  return `Footer - ${group.title.trim() || `Group ${index + 1}`}`
}

/** One Menu widget per footer link column (Casino, Sports, Promo…), as a plain list. */
function footerMenuWidgets(draft: Draft, ctx?: MenuContext): MenuWidget[] {
  return draft.siteLayout.footerGroups.map((group, i) => {
    const title = footerWidgetTitle(group, i)
    const entries: MenuEntry[] = group.links.map((link) => ({
      label: link.label,
      url: link.url,
      icon: 'link',
      iconUrl: '',
      children: [],
    }))
    return {
      widgettype: 'Menu Widget',
      widgettitle: title,
      widgetalias: widgetAlias(title),
      page: 'all',
      params: {
        items: ctx ? menuItems(entries, ctx, false) : [],
        preferences: { menuType: 'list' },
      },
    }
  })
}

/** The Provably Fair category's pages, in the Pages list's order, with their settings. */
function provablyFairPagesOf(draft: Draft) {
  return draft.pages.flatMap((p) => {
    const b = p.blocks.find((x) => x.type === 'provablyFair')
    return b?.type === 'provablyFair' && p.slug.startsWith(`${PF_FOLDER}/`)
      ? [{ page: p, pf: b.pf }]
      : []
  })
}

/** The Provably Fair menu's alias and class, as on ufo.game (w-provably-fair-en). */
const PF_MENU_ALIAS = 'provably-fair'

/** Where the Provably Fair menu's icons are drawn: beside its links on every page of it. */
const PF_MENU_SCOPE = '#app .article-page .article-page-content-menu-container'

/**
 * The Provably Fair category's menu, as on ufo.game: one Menu widget (a plain list, class
 * provably-fair) linking every page of the category, shown beside each page's content.
 */
function provablyFairMenu(draft: Draft, ctx?: MenuContext): MenuWidget {
  const entries: MenuEntry[] = provablyFairPagesOf(draft).map(({ page, pf }) => ({
    label: page.name,
    url: page.slug,
    icon: pf.menuIcon,
    iconUrl: '',
    children: [],
  }))
  return {
    widgettype: 'Menu Widget',
    widgettitle: PF_GROUP_TITLE,
    widgetalias: PF_MENU_ALIAS,
    cssclassname: PF_MENU_ALIAS,
    page: 'all',
    params: {
      items: ctx ? menuItems(entries, ctx, PF_MENU_SCOPE, 'pf-') : [],
      preferences: { menuType: 'list' },
    },
  }
}

/** The User Menu's widget code: {{usrpr alias="userprofilemenu"}} in the header. */
const USER_MENU_TAG = 'usrpr'

/**
 * The User Menu ({{usrpr}}) as the CMS stores it: its settings, then its visible items in
 * order and Logout last. Icons are files in the zip: an uploaded one as it is, a built-in one
 * drawn (images/icons/user-<icon>.svg). Without `icons` (just the alias is wanted) they're ''.
 */
function userMenuWidget(draft: Draft, images?: ImageFiles, icons?: IconFiles): UserMenuWidget {
  const m = draft.siteLayout.userMenu
  const image = (url: string) => (url && images ? images.path(url) : '')
  const iconFile = (icon: string, iconUrl: string) =>
    image(iconUrl) ||
    (icons && icon ? icons.svg(`images/icons/user-${classNameOf(icon)}.svg`, icon) : '')
  const title = 'User Profile Menu'
  return {
    widgettype: 'User Profile Menu',
    widgettitle: title,
    widgetalias: widgetAlias(title),
    htmlId: '',
    // The menu and the player's name always show.
    isWidgetVisible: true,
    isUsernameVisible: true,
    hasDefaultProfileAvatar: !m.avatarUrl,
    avatarURL: image(m.avatarUrl),
    menus: [
      ...m.items
        .filter((x) => !x.hidden)
        .map((x, i): UserMenuEntry => {
          const page = draft.pages.find((p) => p.slug === x.url)
          return {
            id: i + 1,
            name: '',
            title: x.label.slice(0, 20),
            // A page built here is a CMS page; any other path is the platform's (a system page).
            linkType: page ? 'cmsPage' : 'systemPage',
            pageTarget: 'parent',
            path: x.url,
            className: '',
            icon: iconFile(x.icon, x.iconUrl),
          }
        }),
      {
        id: 'logout',
        name: 'logout',
        title: m.logout.label.slice(0, 20),
        linkType: 'systemPage',
        pageTarget: 'parent',
        path: '/logout',
        className: '',
        icon: iconFile(m.logout.icon, m.logout.iconUrl),
        isDefault: true,
      },
    ],
    page: 'all',
  }
}

/** "Casino's Name" -> a folder name any system accepts. */
export function folderName(siteLabel: string) {
  return siteLabel.replace(/[\\/:*?"<>|]+/g, '').trim() || 'Site'
}

/** The layout files, in the order layout/index.scss loads them. */
const LAYOUT_FILES: { region: Region; file: string; what: string; plain?: boolean }[] = [
  { region: 'base', file: 'base', what: 'the site frame, page content and shared pieces' },
  { region: 'header', file: 'header', what: 'top bar (.header-wrapper)', plain: true },
  { region: 'leftNav', file: 'left-navigation', what: 'left navigation (sidebar menu)' },
  { region: 'mobileMenu', file: 'mobile-menu', what: 'phone tab bar (.tabbar)', plain: true },
  { region: 'footer', file: 'footer', what: 'footer (.footer-wrapper)', plain: true },
]

/**
 * The SCSS files Publish hands over, nested like a hand-written stylesheet, in folders:
 *   <Site>/variables/root.scss   colors, font and button corners (Appearance)
 *   <Site>/layout/base, header, left-navigation, mobile-menu, footer + index.scss
 *   <Site>/widgets/w-<widget>.scss, one per widget used (w-container, w-game-slider…) + index.scss
 */
export function scssFiles(draft: Draft, styles: RegionCss, folder: string) {
  const vars = appearanceVars(draft.appearance)
  const scssName = (cssVar: string) => '$' + cssVar.slice('--a-'.length)
  const head = (what: string) =>
    `// ${draft.siteLabel} · ${what}\n// Exported by Template Creation, for the platform's markup.\n\n`

  // variables/root.scss: the theme's variables from the design, and the design's own.
  const root =
    `// ${draft.siteLabel} · colors, font and button corners from the Appearance page\n\n` +
    fontImports(draft) +
    '\n' +
    Object.entries(vars)
      .map(([name, value]) => `${scssName(name)}: ${value};`)
      .join('\n') +
    '\n\n' +
    (styles.variables ?? themeVariables(draft.appearance))

  /** Files by path, in load order; a theme part and the design's file of the same name merge. */
  const files = new Map<string, string>()
  const add = (path: string, text: string) =>
    files.set(path, files.has(path) ? `${files.get(path)}\n${text}` : text)
  add('variables/root.scss', root)
  // The operator theme: every part of theme-manager's structure, in its order.
  for (const part of styles.theme ?? []) add(part.path, part.css)
  // The design's own rules, by part of the site and by widget.
  for (const f of LAYOUT_FILES) {
    const css = styles[f.region]
    if (css) add(`layout/${f.file}.scss`, head(f.what) + nestScss(css) + '\n')
  }
  for (const region of Object.keys(styles) as Region[]) {
    if (!region.startsWith('widget:')) continue
    const name = region.slice('widget:'.length)
    add(
      `widgets/w-${name}.scss`,
      head(`${name.replace(/-/g, ' ')} widget`) + nestScss(styles[region]!) + '\n',
    )
  }
  // The CMS's own markup (#app, its menus, Recent Big Wins, sliders, language switcher), last.
  add(
    'layout/platform.scss',
    head("the CMS's own markup") + (styles.platform ?? platformCss(draft.appearance)),
  )

  // An index per folder, and index.scss loading them in theme-manager's order.
  const FOLDERS = ['variables', 'utilities', 'layout', 'components', 'widgets', 'pages']
  const out = [...files].map(([path, content]) => ({ path: `${folder}/${path}`, content }))
  const used: string[] = []
  for (const top of FOLDERS) {
    const inFolder = [...files.keys()].filter((p) => p.startsWith(`${top}/`))
    if (!inFolder.length) continue
    used.push(top)
    out.push({
      path: `${folder}/${top}/index.scss`,
      content:
        `// ${draft.siteLabel} · ${top}\n\n` +
        inFolder
          .map((p) => `@use '${p.slice(top.length + 1).replace(/\.scss$/, '')}';`)
          .join('\n') +
        '\n',
    })
  }
  out.push({
    path: `${folder}/index.scss`,
    content:
      `// ${draft.siteLabel} · the whole theme, compiled into the template JSON's css\n\n` +
      used.map((f) => `@use './${f}';`).join('\n') +
      '\n',
  })
  return out
}

/** Downloads Publish's result: the SCSS folders and the template JSON, in one zip. */
export function downloadPublish(
  draft: Draft,
  template: TemplateExport,
  styles: RegionCss,
  files: ExportFile[] = [],
) {
  const folder = folderName(draft.siteLabel)
  const zip = makeZip([
    ...scssFiles(draft, styles, folder),
    ...files.map((f) => ({ path: `${folder}/${f.path}`, content: f.bytes })),
    {
      path: `${folder}/${exportFileName(template.templateId, draft.siteLabel)}`,
      content: JSON.stringify(template, null, 2),
    },
  ])
  const file = `${folder}.zip`
  downloadBlob(zip, file)
  return file
}

/** Saves a file in the browser's downloads. */
function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportFileName(templateId: string, siteLabel: string) {
  return `${templateId}-${keyPart(siteLabel).replace(/_/g, '-')}.json`
}

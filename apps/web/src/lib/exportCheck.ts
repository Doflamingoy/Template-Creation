// The export's check: run on every Publish, it lists every way the export breaks the platform's
// rules (docs: "Template Creation Export Requirements"). An export with findings isn't handed
// over as is: DBcloner publishes it unchanged, so each finding would show on the live site.

import type { ExportFile, TemplateExport, WidgetRow } from '@/lib/templateExport'
import {
  PAGE_TITLE_MAX,
  SEO_DESCRIPTION_MAX,
  SEO_TITLE_MAX,
  WIDGET_TITLE_MAX,
} from '@/lib/templateExport'
import { PLATFORM_WIDGET_TYPES, tagForType } from '@/lib/platformIds'

/** A file of the zip, as the check sees it: its path in the site folder and its size. */
export interface CheckedFile {
  path: string
  size: number
}

/** Platform paths a link may go to besides the export's pages (with or without a language). */
const PLATFORM_PATHS = [
  '/wallet',
  '/settings',
  '/bonuses',
  '/logout',
  '/providers',
  '/sports',
  '/casino-lobby',
  '/vip',
  '/affiliates',
  '/promotions',
  '/game',
  '/section',
]

const LINK_TYPES = new Set([
  'internal',
  'external',
  'system-page',
  'system-popup',
  'trigger-action',
  'javascript-function',
])
const MENU_TYPES = new Set(['dropdown', 'accordion', 'list'])
const IMAGE_EXT = /\.(webp|png|jpe?g|gif|svg|avif|ico)$/i
const MB = 1024 * 1024

/** Each type's Parameters: the keys the back office saves (all of them, nothing else). */
const PARAM_KEYS: Record<string, string[]> = {
  CSNLB: [
    'htmlId',
    'isWidgetVisible',
    'isRestrictionToggleVisible',
    'isActivePlayerCountVisible',
    'isSeeAllVisible',
    'sortBy',
    'sortType',
    'gameLobbyTitle',
    'gameType',
    'gameCategories',
    'gameProviders',
    'operatorGameCategories',
    'redirectTo',
  ],
  CASLB: [
    'htmlId',
    'isWidgetVisible',
    'isRestrictionToggleVisible',
    'isActivePlayerCountVisible',
    'isSearchFieldVisible',
    'isCategoryFilterVisible',
    'isProviderFilterVisible',
    'isHistoryEnabled',
    'isSuggestionsEnabled',
    'isSortingEnabled',
    'lobbyType',
    'lobbyTitle',
    'gameType',
    'category',
    'providers',
    'mainLobbyContent',
    'defaultSortOption',
    'defaultSortOrder',
    'isPaginationEnabled',
    'defaultItemsPerPage',
  ],
  WRCNT: ['htmlId', 'speed', 'tabs', 'isShowWidget'],
  LANGW: ['html_id', 'showLanguageButton'],
  USRPR: [
    'htmlId',
    'isWidgetVisible',
    'isUsernameVisible',
    'hasDefaultProfileAvatar',
    'avatarURL',
    'menus',
  ],
  DGTSW: [
    'oddsFormat',
    'viewType',
    'desktopFileName',
    'desktopAbsoluteUrl',
    'mobileFileName',
    'mobileAbsoluteUrl',
    'html_id',
  ],
  SVPSB: ['htmlId', 'isShowWidget', 'oddType', 'isHideFooterBetSlip', 'cssPath'],
  BCONS: ['isShowWidget', 'defaultPage'],
  CONTW: ['html_content', 'html_id'],
  BNNRW: ['items', 'preferences'],
  MENUW: ['items', 'preferences'],
}

/** Value lists for Parameters fields: "TYPE.key" -> allowed values. */
const PARAM_VALUES: Record<string, unknown[]> = {
  'CSNLB.sortBy': ['popular', 'activePlayerCount', 'releaseDate'],
  'CSNLB.sortType': ['asc', 'desc'],
  'CSNLB.gameType': ['casino', 'liveCasino', 'virtualSports', 'lottery', 'skillGames'],
  'CASLB.lobbyType': ['MAIN', 'GAME'],
  'CASLB.gameType': ['CAS', 'LVC'],
  'CASLB.defaultSortOption': ['popular', 'recommended', 'newest'],
  'CASLB.defaultSortOrder': ['asc', 'desc'],
  'DGTSW.viewType': [
    'asian',
    'euro',
    'esport',
    'african',
    'latino',
    'simpleeast',
    'modern',
    'mobile',
  ],
  'DGTSW.oddsFormat': ['', '0', '1', '2', '3', '4', '5'],
  'BCONS.defaultPage': ['pre-match', 'live'],
}

/** Category ids (ALCAS, SLOTS…) and provider ids (EVLN, PPTC…): capitals and digits. */
const ID = /^[A-Z0-9]{2,8}$/

/** Every part of an operator theme (theme-manager's structure), as paths in the zip. */
const THEME_PARTS = [
  'variables/root.scss',
  'utilities/',
  'layout/base.scss',
  'layout/header.scss',
  'layout/footer.scss',
  'layout/left-navigation.scss',
  'layout/mobile-menu.scss',
  'widgets/w-casino-lobby.scss',
  'widgets/w-game-slider.scss',
  'widgets/w-game-provider.scss',
  'widgets/w-providers-list.scss',
  'widgets/w-recent-big-wins.scss',
  'widgets/w-sign-in-register.scss',
  'widgets/w-currency-switcher.scss',
  'widgets/w-player-wallet.scss',
  'widgets/w-user-profile-menu.scss',
  'widgets/w-notification-toggler.scss',
  'widgets/w-continue-playing-and-favorites.scss',
  'widgets/w-vip-benefits.scss',
  'widgets/w-vip-progress-bar.scss',
  'widgets/w-bonus-perks.scss',
  'widgets/w-leaderboards-stat.scss',
  'widgets/w-bet-slip-modal.scss',
  'widgets/w-digitain-top-matches.scss',
  'widgets/w-gambling-support.scss',
  'widgets/w-solitics-custom-popup.scss',
  'components/authentication/',
  'components/two-factor-authentication/',
  'components/player/wallet/',
  'components/player/transactions/',
  'components/global-settings/',
  'components/bonus/',
  'components/casino-lobby/',
  'components/game-lobby/',
  'components/game-search-window.scss',
  'components/provider/',
  'components/notifications/',
  'components/live-chat/',
  'components/theme-switcher.scss',
  'components/install-card.scss',
  'components/telegram-mini-app-auth.scss',
  'components/shared/',
  'pages/home/',
  'pages/casino/',
  'pages/game-stage/',
  'pages/promotions/',
  'pages/bonus/',
  'pages/vip/',
  'pages/bank/',
  'pages/others/affiliate.scss',
  'pages/provably-fair/',
  'pages/responsible-gambling/',
  'pages/sports/',
]

/** Top-level rules' selectors of a stylesheet (inside @media too). */
function selectorsOf(css: string): string[] {
  const out: string[] = []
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
    const prelude = css.slice(i, open).trim()
    if (/^@(media|container|supports|layer)\b/.test(prelude))
      out.push(...selectorsOf(css.slice(open + 1, j - 1)))
    else if (!prelude.startsWith('@')) out.push(prelude)
    i = j
  }
  return out
}

/**
 * Every finding in an export: the JSON (`template`), the files in its folder (`files`, paths
 * relative to it) and the SCSS files' paths. Empty when it follows every rule.
 */
export function checkExport(
  template: TemplateExport,
  files: CheckedFile[],
  scssPaths: string[],
): string[] {
  const found: string[] = []
  const fail = (text: string) => found.push(text)
  const json = JSON.stringify(template)

  // ---- Languages ----
  const languages = [...new Set(template.pages.map((p) => p.LanguageCode))]
  if (!languages.length) fail('No pages')
  for (const code of languages) {
    if (code !== code.toUpperCase()) fail(`Language code "${code}" is not upper case`)
    if (!template.translations[code]) fail(`translations has no ${code}`)
  }

  // ---- Widgets ----
  const titles = new Map<string, number>()
  const aliases = new Map<string, WidgetRow>()
  for (const w of template.widgets) {
    const where = `Widget "${w.Title}" (${w.WidgetTypeId}, ${w.Alias})`
    if (!PLATFORM_WIDGET_TYPES.has(w.WidgetTypeId)) fail(`${where}: not a platform widget type`)
    if (w.Title.length > WIDGET_TITLE_MAX)
      fail(`${where}: title longer than ${WIDGET_TITLE_MAX} characters`)
    titles.set(w.Title, (titles.get(w.Title) ?? 0) + 1)
    if (aliases.has(w.Alias)) fail(`${where}: alias used twice`)
    aliases.set(w.Alias, w)
    if (!w.LanguageCode) fail(`${where}: no LanguageCode`)
    else if (!w.Alias.endsWith(`-${w.LanguageCode.toLowerCase()}`))
      fail(`${where}: alias doesn't end with -${w.LanguageCode.toLowerCase()}`)
    checkParameters(w, fail)
  }
  for (const [title, n] of titles) if (n > 1) fail(`Widget title "${title}" is used ${n} times`)
  // Every widget in every language.
  const bases = new Map<string, Set<string>>()
  for (const w of template.widgets) {
    const base = w.Alias.replace(/-[a-z]{2}$/, '')
    if (!bases.has(base)) bases.set(base, new Set())
    bases.get(base)!.add(w.LanguageCode ?? '')
  }
  for (const [base, codes] of bases)
    for (const code of languages) if (!codes.has(code)) fail(`Widget "${base}" has no ${code} row`)

  // ---- Tags: every {{tag alias="…"}} has its widget, of that type ----
  const tagged = [
    template.slots.header.html,
    template.slots.footer.html,
    template.slots.PageLeftPanels.html,
    template.slots.PageLeftPanels.mobileNav.html,
    ...template.pages.map((p) => p.Content),
    ...template.widgets.map((w) => JSON.stringify(w.Parameters)),
  ].join('\n')
  for (const m of tagged.matchAll(/\{\{\s*([a-z0-9_]+)\s+alias=\\?"([^"\\]+)\\?"\s*\}\}/g)) {
    const [, tag, alias] = m
    const w = aliases.get(alias!)
    if (!w) fail(`{{${tag} alias="${alias}"}} has no widget`)
    else if (tagForType(w.WidgetTypeId) !== tag)
      fail(`{{${tag} alias="${alias}"}} points at a ${w.WidgetTypeId} widget`)
  }

  // ---- Pages ----
  const categories = new Set(template.pageCategories.map((c) => c.slug))
  const slugs = new Set(template.pages.map((p) => p.slug))
  const perPage = new Map<string, Set<string>>()
  for (const p of template.pages) {
    const where = `Page "${p.Title}" (${p.LanguageCode}, ${p.slug})`
    if (!p.Title) fail(`${where}: no title`)
    if (p.Title.length > PAGE_TITLE_MAX)
      fail(`${where}: title longer than ${PAGE_TITLE_MAX} characters`)
    if (p.seoTitle.length > SEO_TITLE_MAX) fail(`${where}: SEO title longer than ${SEO_TITLE_MAX}`)
    if (p.seoDescription.length > SEO_DESCRIPTION_MAX)
      fail(`${where}: SEO description longer than ${SEO_DESCRIPTION_MAX}`)
    if (!p.Content) fail(`${where}: no content`)
    if (!categories.has(p.pagecategories))
      fail(`${where}: category "${p.pagecategories}" isn't in pageCategories`)
    if (!perPage.has(p.slug)) perPage.set(p.slug, new Set())
    perPage.get(p.slug)!.add(p.LanguageCode)
  }
  for (const [slug, codes] of perPage)
    for (const code of languages) if (!codes.has(code)) fail(`Page ${slug} has no ${code} row`)

  // ---- Links: to a page of the export or a platform path ----
  const goesSomewhere = (href: string) => {
    const path = href.split(/[?#]/)[0]!.replace(/^\/[a-z]{2}(?=\/|$)/, '') || '/'
    return slugs.has(path) || PLATFORM_PATHS.some((p) => path === p || path.startsWith(`${p}/`))
  }
  for (const m of tagged.matchAll(/href=\\?"(\/[^"\\]*)\\?"/g)) {
    if (!goesSomewhere(m[1]!)) fail(`Link to ${m[1]} goes to no page`)
  }

  // ---- Product categories ----
  if (!Array.isArray(template.productCategories) || !template.productCategories.length)
    fail('No productCategories')
  for (const c of template.productCategories ?? []) {
    if (!ID.test(c.id)) fail(`Product category ${c.slug}: "${c.id}" isn't a category id`)
    for (const code of languages)
      if (!c.names[code]) fail(`Product category ${c.slug}: no ${code} name`)
  }
  for (const code of languages)
    if (!template.providersLink?.names?.[code]) fail(`providersLink: no ${code} name`)

  // ---- Images ----
  const have = new Map(files.map((f) => [f.path, f.size]))
  for (const m of new Set(json.match(/images\/[A-Za-z0-9._/-]+/g) ?? [])) {
    if (!have.has(m)) fail(`${m} is referenced but not in the folder`)
  }
  let total = 0
  for (const f of files) {
    if (!f.path.startsWith('images/')) continue
    total += f.size
    if (!IMAGE_EXT.test(f.path)) fail(`${f.path}: not an allowed image type`)
    if (f.size > 10 * MB) fail(`${f.path}: larger than 10 MB`)
  }
  if (total > 60 * MB) fail('Images add up to more than 60 MB')
  if (/data:image/.test(json)) fail('An inline data:image (export it as a file)')
  if (/\/DOS[A-Z]{3}\//.test(json)) fail("A link to another operator's storage (/DOS…/)")
  if (/nmbio\./.test(json)) fail('A link to nmbio (a dead host)')

  // ---- CSS and JS: the platform's markup, not the preview's ----
  for (const sel of selectorsOf(template.css)) {
    if (/\[data-v-/.test(sel)) fail(`CSS selector with a scope attribute: ${sel.slice(0, 80)}`)
    if (/\.(syt-root|site|site-row)(?![\w-])/.test(sel))
      fail(`CSS selector for the preview: ${sel.slice(0, 80)}`)
  }
  if (!/text-transform:\s*none/.test(template.css) || !/\.login-btn/.test(template.css))
    fail('Header Sign In / Sign Up: no text-transform (the platform capitalises them)')
  // Defined in the stylesheet, or set on elements by the HTML (style="--cols: 2").
  const defined = new Set([
    ...(template.css.match(/--[\w-]+(?=\s*:)/g) ?? []),
    ...(json.match(/--[\w-]+(?=\s*:)/g) ?? []),
  ])
  const undefinedVars = new Set<string>()
  for (const m of template.css.matchAll(/var\((--[\w-]+)\s*\)/g))
    if (!defined.has(m[1]!)) undefinedVars.add(m[1]!)
  for (const v of undefinedVars) fail(`CSS variable ${v} is used but never defined`)
  if (/\.site\b|closest\(['"]\.site/.test(template.js)) fail('js looks for the preview (.site)')

  // ---- The theme: every part of an operator theme ----
  for (const part of THEME_PARTS) {
    if (!scssPaths.some((p) => (part.endsWith('/') ? p.startsWith(part) : p === part)))
      fail(`Theme part missing: ${part}`)
  }
  return found
}

/** One widget's Parameters against the platform's shape for its type. */
function checkParameters(w: WidgetRow, fail: (text: string) => void) {
  const where = `Widget "${w.Title}" (${w.WidgetTypeId})`
  const p = w.Parameters
  const keys = PARAM_KEYS[w.WidgetTypeId]
  if (keys) {
    for (const k of keys) if (!(k in p)) fail(`${where}: Parameters has no ${k}`)
    for (const k of Object.keys(p))
      if (!keys.includes(k)) fail(`${where}: Parameters has ${k}, which the platform doesn't read`)
  }
  for (const [field, allowed] of Object.entries(PARAM_VALUES)) {
    const [type, key] = field.split('.') as [string, string]
    if (type === w.WidgetTypeId && key in p && !allowed.includes(p[key]))
      fail(`${where}: ${key} "${String(p[key])}" isn't one of ${allowed.join(', ')}`)
  }
  if (w.WidgetTypeId === 'CSNLB') {
    for (const k of ['gameCategories', 'operatorGameCategories'])
      for (const id of (p[k] as unknown[]) ?? [])
        if (typeof id !== 'string' || !ID.test(id))
          fail(`${where}: ${k} "${String(id)}" isn't an id`)
    for (const g of (p.gameProviders as { providerId?: unknown }[]) ?? [])
      if (typeof g?.providerId !== 'string' || !ID.test(g.providerId))
        fail(`${where}: gameProviders entry isn't {providerId, subProviderId}`)
  }
  if (w.WidgetTypeId === 'CASLB') {
    for (const id of (p.providers as unknown[]) ?? [])
      if (typeof id !== 'string' || !ID.test(id))
        fail(`${where}: provider "${String(id)}" isn't an id`)
    if (p.lobbyType === 'MAIN' && !String(p.mainLobbyContent ?? '').trim())
      fail(`${where}: a Main Lobby with no content`)
  }
  if (w.WidgetTypeId === 'BNNRW') {
    const items = (p.items as Record<string, unknown>[]) ?? []
    items.forEach((item, i) => {
      if (!item.publishingStartDate || !item.publishingEndDate)
        fail(`${where}: banner ${i + 1} without both publishing dates`)
      if (item.linkType === 'internal' && typeof item.pageSlug !== 'string')
        fail(`${where}: banner ${i + 1} has no pageSlug`)
    })
  }
  if (w.WidgetTypeId === 'MENUW') {
    const menuType = (p.preferences as { menuType?: string } | undefined)?.menuType
    if (!menuType || !MENU_TYPES.has(menuType)) fail(`${where}: no preferences.menuType`)
    const classes = new Set<string>()
    const checkItem = (item: Record<string, unknown>, child: boolean) => {
      const name = `${where} item "${String(item.menu_item_title)}"`
      if (!LINK_TYPES.has(String(item.link_type)))
        fail(`${name}: link_type "${String(item.link_type)}"`)
      if (!child && item.parent_menu !== 'None')
        fail(`${name}: a sub-item at the top level (menus are nested)`)
      if (child && item.isChild !== true) fail(`${name}: a sub-item without isChild`)
      const hasItems = Array.isArray(item.items) && item.items.length > 0
      const destination =
        item.link_type === 'external'
          ? !!item.url && item.url !== '#'
          : typeof item.pageSlug === 'string' &&
            (item.pageSlug !== '' || hasItems || item.link_type === 'internal')
      if (!destination) fail(`${name}: no destination`)
      const cls = String(item.class_name ?? '')
      if (!cls) fail(`${name}: no class_name`)
      else if (classes.has(cls)) fail(`${name}: class_name "${cls}" used twice in the menu`)
      classes.add(cls)
      if (typeof item.icon !== 'string' || !item.icon.startsWith('images/'))
        fail(`${name}: no icon file`)
      for (const c of (item.items as Record<string, unknown>[]) ?? []) checkItem(c, true)
    }
    for (const item of (p.items as Record<string, unknown>[]) ?? []) checkItem(item, false)
  }
  if (w.WidgetTypeId === 'USRPR') {
    for (const m of (p.menus as { title: string; icon: string }[]) ?? []) {
      if (m.title.length > 20) fail(`${where}: item "${m.title}" longer than 20 characters`)
      if (!m.icon?.startsWith('images/')) fail(`${where}: item "${m.title}" has no icon file`)
    }
  }
  // Form-label keys of the editor's old format.
  for (const k of [
    'widgetsettings',
    'gametype',
    'lobbytype',
    'oddsformat',
    'viewtype',
    'redirectto',
    'htmlid',
    'gamelobbytitle',
  ])
    if (k in p) fail(`${where}: "${k}" is a form label, not a platform field`)
}

/** The files of an export as the check sees them. */
export function checkedFiles(files: ExportFile[]): CheckedFile[] {
  return files.map((f) => ({ path: f.path, size: f.bytes.length }))
}

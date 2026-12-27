<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import CasinoLobby from './CasinoLobby.vue'
import GameRow from './GameRow.vue'
import HeroCarousel from './HeroCarousel.vue'
import BigWins from './BigWins.vue'
import ContainerLayout from './ContainerLayout.vue'
import VipPage from './VipPage.vue'
import PromotionsPage from './PromotionsPage.vue'
import ProvablyFairPage from './ProvablyFairPage.vue'
import HeroBanner from './HeroBanner.vue'
import AffiliatePage from './AffiliatePage.vue'
import PromoDetailPage from './PromoDetailPage.vue'
import SportsSample from './SportsSample.vue'
import SiteLogo from './SiteLogo.vue'
import { BLOCK_ICON } from '@/lib/blockIcons'
import { blockLabel, footnoteParagraphs } from '@/lib/pageDraft'
import { appearanceVars, fontStylesheet } from '@/lib/appearance'
import { SOCIAL_MARKS } from '@/lib/socials'
import { titleFilter } from '@/lib/authModal'
import { providerById, providerLogo, providerShort, type Provider } from '@/lib/providers'
import { sportsbookById } from '@/lib/sports'
import { LANGUAGES, languageByCode } from '@/lib/languages'
import { isThemeImage } from '@/lib/themes'
import { usePageDraftStore } from '@/stores/pageDraft'

/** Standalone: a shared link opened by someone else — the site fills the window. */
const props = defineProps<{ standalone?: boolean }>()

const draft = usePageDraftStore()
const frame = ref<HTMLElement | null>(null)

/** The site's default language, and the ones players can switch to (Language page). */
const siteLanguage = computed(
  () => languageByCode(draft.siteLayout.languages.default) ?? LANGUAGES[0]!,
)
const siteLanguages = computed(() =>
  LANGUAGES.filter((l) => draft.siteLayout.languages.enabled.includes(l.code)),
)
const sidebar = computed(() => draft.siteLayout.showSidebar)

// Preview-only UI state: these behave like the real site but aren't saved.
const collapsed = ref(false) // desktop: icons-only sidebar
const drawerOpen = ref(false) // phone: sidebar slides over the page
/** Expanded menu items, by id. Starts with the first item that has sub-links. */
const openItems = reactive(new Set<string>())
const firstParent = draft.siteMenu.flatMap((g) => g.items).find((i) => i.children.length)
if (firstParent) openItems.add(firstParent.id)

/** Phone tab bar (like ufo.game's): Menu, Search, then the menu's first three items. */
const tabItems = computed(() =>
  draft.siteMenu
    .flatMap((g) => g.items)
    .filter((item) => !item.hidden)
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      label: item.label,
      icon: item.icon,
      iconUrl: iconSrc(item.iconUrl),
      url: item.url || item.children.find((c) => c.url)?.url || '#',
    })),
)

/** Groups emptied in the editor stay there to refill, but don't draw an empty card. */
// Hidden items and sub-items (Left Navigation's eye button) are left out of the site.
const menuGroups = computed(() =>
  draft.siteMenu
    .map((g) => ({
      id: g.id,
      items: g.items
        .filter((item) => !item.hidden)
        .map((item) => ({ ...item, children: item.children.filter((c) => !c.hidden) })),
    }))
    .filter((g) => g.items.length),
)

const siteTheme = ref<'dark' | 'light'>('dark')

/** A menu icon's image; a theme's icons come in a set for each mode (icons/, icons-light/). */
function iconSrc(url: string) {
  if (!isThemeImage(url)) return draft.resolveImage(url)
  return url.replace(
    /\/icons(-light)?\//,
    siteTheme.value === 'light' ? '/icons-light/' : '/icons/',
  )
}

/** On a sportsbook's own page: that sportsbook, shown with sample matches (editor only). */
const pageSportsbook = computed(() => {
  const id = draft.page.sportsbook
  const book = id && draft.sports.on && draft.sports.books.includes(id) ? sportsbookById(id) : null
  return book ? [{ id: book.id, label: book.menuLabel, mark: book.mark, tile: book.tile }] : null
})

/** Footer provider strip: the providers switched on in Game providers, in their order. */
const stripProviders = computed(() =>
  draft.providers.map(providerById).filter((p): p is Provider => !!p),
)

/** The provider strip's row, scrolled by its arrows as on ufo.game. */
const providerList = ref<HTMLElement | null>(null)
function slideProviders(dir: -1 | 1) {
  const list = providerList.value
  if (list) list.scrollBy({ left: dir * list.clientWidth * 0.8, behavior: 'smooth' })
}

// Appearance page settings, as CSS variables the site's styles read (see .site below).
/** The theme's page background ("First Fold Ground"): its pictures and height, as variables
 *  the site's ::before reads. */
const ground = computed(() => draft.siteLayout.pageGround ?? {})
const hasGround = computed(() => !!(ground.value.dark || ground.value.light))
const appearanceStyle = computed(() => {
  const g = ground.value
  const url = (ref: string | undefined) => (ref ? `url("${draft.resolveImage(ref)}")` : undefined)
  const vars: Record<string, string | undefined> = {
    ...appearanceVars(draft.appearance),
    '--ground': url(g.dark ?? g.light),
    '--ground-light': url(g.light),
    '--ground-h': g.height ? `${g.height}px` : undefined,
  }
  return Object.fromEntries(Object.entries(vars).filter(([, v]) => v !== undefined))
})
const logoSrc = computed(() => draft.resolveImage(draft.siteLayout.logoUrl))

// The footer's community buttons that are switched on.
const shownSocials = computed(() => (draft.siteLayout.socials ?? []).filter((s) => s.show))

// The install card's theme look (Halloween's phone, tile and Sancreek title).
const installLook = computed(() => draft.siteLayout.installLook ?? {})
const installArt = computed(() => installLook.value.art?.trim() ?? '')
const installPatternLight = computed(() => installLook.value.patternLight?.trim() ?? '')
const installPattern = computed(() => installLook.value.pattern?.trim() ?? '')
/**
 * The install title's outline ("2px #0e6e78") and shadow ("0 3px 0 #021111") as text shadows:
 * the outline all around the letters (outside them, as Figma's outside stroke) and the
 * shadow under letters and outline alike. The letters' fill is a copy on top (.install-fill).
 */
function titleShadows(stroke: string | undefined, shadow: string | undefined) {
  const ring: [number, number][] = [[0, 0]]
  const m = stroke && stroke !== 'none' ? stroke.match(/^([\d.]+)px\s+(.+)$/) : null
  const parts: string[] = []
  if (m) {
    const [w, c] = [Number(m[1]), m[2]!]
    const d = Math.round(w * 0.7 * 10) / 10
    ring.push([w, 0], [-w, 0], [0, w], [0, -w], [d, d], [-d, d], [d, -d], [-d, -d])
    for (const [x, y] of ring.slice(1)) parts.push(`${x}px ${y}px 0 ${c}`)
  }
  const sh =
    shadow && shadow !== 'none'
      ? shadow.match(/^(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(.+)$/)
      : null
  if (sh) {
    const [x, y, blur, c] = [Number(sh[1]), Number(sh[2]), sh[3], sh[4]]
    for (const [dx, dy] of ring) parts.push(`${x + dx}px ${y + dy}px ${blur}px ${c}`)
  }
  return parts.join(', ') || 'none'
}

const installStyle = computed(() => {
  const l = installLook.value
  const stroke = l.titleStroke ?? '1px #000006'
  const vars: Record<string, string | number | undefined> = {
    '--install-pattern-size':
      l.patternFit === 'stretch' ? '100% 100%' : l.patternSize ? `${l.patternSize}px` : undefined,
    '--install-pattern-opacity': l.patternOpacity,
    '--install-pattern-opacity-light': l.patternOpacityLight,
    '--install-bg': l.background,
    '--install-bg-light': l.backgroundLight,
    '--install-edge': l.edge,
    '--install-edge-light': l.edgeLight,
    '--install-glow': l.glow,
    '--install-glow-shape': l.glowShape,
    '--install-glow-strength': l.glowStrength,
    '--install-shade': l.noShade ? 'none' : undefined,
    '--install-title': l.title,
    '--install-title-light': l.titleLight,
    '--install-title-shadows': l.title
      ? titleShadows(stroke, l.titleShadow ?? '0 1px 1px rgb(0 0 0 / 50%)')
      : undefined,
    '--install-title-shadows-light': l.title
      ? titleShadows(l.titleStrokeLight ?? stroke, l.titleShadowLight)
      : undefined,
    '--install-title-size': l.titleSize ? `${l.titleSize}px` : undefined,
    '--install-title-weight': l.titleWeight,
    '--install-title-line': l.titleLine ? `${l.titleLine}px` : undefined,
    '--install-title-case': l.titleUpper ? 'uppercase' : undefined,
    '--install-font': l.font ? `'${l.font}', var(--a-font, inherit)` : undefined,
    '--install-pad': l.padding,
    '--install-art-w': l.artWidth === undefined ? undefined : `${l.artWidth}px`,
    '--install-art-h': l.artHeight === undefined ? undefined : `${l.artHeight}px`,
    '--install-art-top': l.artTop === undefined ? undefined : `${l.artTop}px`,
    '--install-art-right': l.artRight === undefined ? undefined : `${l.artRight}px`,
  }
  return Object.fromEntries(Object.entries(vars).filter(([, v]) => v !== undefined && v !== ''))
})

// The Feature Showcase strips' theme look (Figma's CTA Strip).
// The big category cards' theme look (its scenes, pattern, glow, edge and button).
const cardLook = computed(() => draft.siteLayout.cardLook ?? {})
const hasCardLook = computed(() => Object.keys(cardLook.value).length > 0)
const cardStyle = computed(() => {
  const l = cardLook.value
  const vars: Record<string, string | number | undefined> = {
    '--card-scene-pos': l.scenePosition,
    '--card-pattern-opacity': l.patternOpacity,
    '--card-pattern-opacity-light': l.patternOpacityLight,
    '--card-pattern-size':
      l.patternFit === 'tile' && l.patternSize ? `${l.patternSize}px` : undefined,
    '--card-pattern-repeat': l.patternFit === 'tile' ? 'repeat' : undefined,
    '--card-art-width': l.artWidth === undefined ? undefined : `${l.artWidth}px`,
    '--card-art-right': l.artRight === undefined ? undefined : `${l.artRight}px`,
    '--card-glow': l.glow,
    '--card-glow-light': l.glowLight,
    '--card-edge': l.edge,
    '--card-edge-light': l.edgeLight,
    '--card-btn': l.button,
    '--card-btn-edge': l.buttonEdge,
    '--card-btn-edge-light': l.buttonEdgeLight,
    '--card-btn-text': l.buttonText,
    '--card-btn-shadow': l.buttonShadow,
    '--card-base': l.base,
    '--card-shade': l.shade,
    '--card-top': l.topShade === false ? 'transparent' : undefined,
    '--card-shadow': l.shadow,
    '--card-text': l.text,
    '--card-title': l.title,
    '--card-title-font': l.titleFont ? `'${l.titleFont}'` : undefined,
    '--card-title-size': l.titleSize === undefined ? undefined : `${l.titleSize}px`,
    '--card-title-line': l.titleLine === undefined ? undefined : `${l.titleLine}px`,
    '--card-title-spacing': l.titleSpacing,
    '--card-title-case': l.titleUpper ? 'uppercase' : undefined,
    '--card-title-filter': titleFilter(l.titleStroke, l.titleShadow) || undefined,
    '--card-art-height': l.artHeight === undefined ? undefined : `${l.artHeight}px`,
    '--card-art-top': l.artTop === undefined ? undefined : `${l.artTop}px`,
  }
  return Object.fromEntries(Object.entries(vars).filter(([, v]) => v !== undefined && v !== ''))
})
/** A card's scene from the theme, by its title. */
const cardScene = (title: string) => (cardLook.value.scenes ?? {})[title.trim()] ?? ''

const ctaLook = computed(() => draft.siteLayout.ctaLook ?? {})
const ctaArt = computed(() => ctaLook.value.art?.trim() ?? '')
const ctaBackground = computed(() => ctaLook.value.background?.trim() ?? '')
const ctaStyle = computed(() => {
  const l = ctaLook.value
  const px = (n: number | undefined) => (n === undefined ? undefined : `${n}px`)
  const vars: Record<string, string | number | undefined> = {
    '--cta-bg-size':
      l.backgroundFit === 'tile' ? px(l.backgroundSize ?? 512) : l.background ? 'cover' : undefined,
    '--cta-bg-repeat': l.backgroundFit === 'tile' ? 'repeat' : undefined,
    '--cta-bg-opacity': l.backgroundOpacity,
    '--cta-base': l.base,
    '--cta-shade': l.shade,
    '--cta-edge': l.edge,
    '--cta-edge-light': l.edgeLight,
    '--cta-shadow': l.shadow,
    '--cta-title': l.title,
    '--cta-title-shadows': l.title ? titleShadows(l.titleStroke, l.titleShadow) : undefined,
    '--cta-title-size': px(l.titleSize),
    '--cta-title-weight': l.titleWeight,
    '--cta-title-line': px(l.titleLine),
    '--cta-title-spacing': l.titleSpacing,
    '--cta-title-case': l.titleUpper ? 'uppercase' : undefined,
    '--cta-font': l.font ? `'${l.font}', var(--a-font, inherit)` : undefined,
    '--cta-text': l.text,
    '--cta-btn': l.button,
    '--cta-btn-text': l.buttonText,
    '--cta-btn-weight': l.buttonWeight,
    '--cta-btn-edge': l.buttonEdge,
    '--cta-btn-edge-light': l.buttonEdgeLight,
    '--cta-btn-shadow': l.buttonShadow,
    '--cta-art-w': px(l.artWidth),
    '--cta-art-h': px(l.artHeight),
    '--cta-art-top': px(l.artTop),
    '--cta-art-right': px(l.artRight),
    '--cta-art-shadow': l.artShadow,
  }
  return Object.fromEntries(Object.entries(vars).filter(([, v]) => v !== undefined && v !== ''))
})

// Load the chosen font (and the install card's and strips' title fonts) from Google Fonts,
// once each.
watch(
  () =>
    [
      draft.appearance.font,
      installLook.value.font,
      ctaLook.value.font,
      cardLook.value.titleFont,
    ] as const,
  (fonts) => {
    for (const font of fonts) {
      if (!font) continue
      const href = fontStylesheet(font)
      if (document.querySelector(`link[href="${href}"]`)) continue
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      document.head.append(link)
    }
  },
  { immediate: true },
)

function toggleMenu() {
  if ((frame.value?.clientWidth ?? 1000) <= 600) drawerOpen.value = !drawerOpen.value
  else collapsed.value = !collapsed.value
}

function toggleItem(id: string) {
  if (collapsed.value) {
    collapsed.value = false
    openItems.add(id)
  } else if (openItems.has(id)) openItems.delete(id)
  else openItems.add(id)
}

/**
 * A menu item with sub-links. With a page of its own (Casino -> /casino) it opens that page
 * with its dropdown open; on that page already, or without a page, it toggles the dropdown.
 */
function onParentItem(id: string, url: string) {
  const target = url && !draft.editing ? draft.pages.find((p) => p.slug === url) : undefined
  if (!target || target.id === draft.activePageId) {
    toggleItem(id)
    return
  }
  collapsed.value = false
  openItems.add(id)
  drawerOpen.value = false
  draft.openPage(target.id)
  stage.value?.scrollTo({ top: 0 })
}

// In edit mode, clicking the sidebar opens Left Navigation.
function editMenu() {
  if (!draft.editing) return
  draft.view = 'leftnav'
}

watch(
  () => draft.device,
  () => (drawerOpen.value = false),
)

// ---- Links: followed only when edit mode is off (in edit mode clicks select blocks) ----
const stage = ref<HTMLElement | null>(null)
const linkNote = ref('')
let noteTimer: ReturnType<typeof setTimeout> | undefined

function showNote(text: string) {
  linkNote.value = text
  clearTimeout(noteTimer)
  noteTimer = setTimeout(() => (linkNote.value = ''), 2500)
}

/** One handler for every link on the site, so each anchor only needs a real href. */
function onSiteClick(event: MouseEvent) {
  if (draft.editing) return
  const link = (event.target as HTMLElement).closest('a')
  const href = link?.getAttribute('href')?.trim()
  if (!link || !href || href.startsWith('#')) return
  event.preventDefault()

  if (/^https?:\/\//i.test(href)) {
    window.open(href, '_blank', 'noopener')
    return
  }
  // A page, maybe with ?params: /casino-lobby?tab=slots opens the lobby on its Slots tab.
  if (!draft.openUrl(href)) {
    showNote(`No page at ${href}`)
    return
  }
  drawerOpen.value = false
  stage.value?.scrollTo({ top: 0 })
}

// In edit mode, clicking the footer opens its settings.
function editFooter() {
  if (!draft.editing) return
  draft.layoutSection = 'footer'
  draft.showLayout = true
}

// Keep the selected block in view, e.g. after picking one far down the outline.
watch(
  () => draft.selectedBlockId,
  async (id) => {
    await nextTick()
    document
      .querySelector(`.pv-block[data-block-id="${id}"]`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  },
)
</script>

<template>
  <div
    ref="stage"
    class="stage"
    :class="{ 'view-only': !draft.editing, standalone: props.standalone }"
  >
    <div v-if="!props.standalone" class="stage-bar">
      <span v-if="draft.editing && draft.selectedBlock" class="selected-chip">
        <AppIcon :name="BLOCK_ICON[draft.selectedBlock.type]" :size="14" />
        Selected: <strong>{{ blockLabel(draft.selectedBlock) }}</strong>
      </span>
      <span v-else class="selected-chip muted">{{
        draft.editing ? 'Click a block to edit it' : 'Edit mode is off'
      }}</span>
      <span>
        Draft preview · what players will see after you save ·
        {{ draft.device === 'desktop' ? 'Desktop' : 'Mobile 390px' }}
      </span>
    </div>

    <div ref="frame" class="frame" :class="props.standalone ? 'desktop' : draft.device">
      <div
        class="site"
        :class="[
          `theme-${siteTheme}`,
          {
            'with-sidebar': sidebar,
            collapsed: sidebar && collapsed,
            'drawer-open': drawerOpen,
            'has-ground': hasGround,
          },
        ]"
        :style="appearanceStyle"
        @click="onSiteClick"
      >
        <p v-if="linkNote" class="link-note" role="status">{{ linkNote }}</p>
        <!-- ======== Top bar ========
             Same structure as ufo.game's header. Publish sends .header-wrapper as the header. -->
        <div class="header-wrapper">
          <header id="app_header" class="main-header-container">
            <div class="header-container">
              <div class="logo-wrapper">
                <div class="hamburger-menu-button-container">
                  <button
                    id="toggle-sidenav"
                    type="button"
                    aria-label="Toggle menu"
                    @click="toggleMenu"
                  >
                    <AppIcon name="sidebarToggle" :size="20" :stroke-width="2" />
                  </button>
                </div>
                <SiteLogo :src="logoSrc" :alt="draft.siteLabel" />
              </div>
              <div class="header-content-wrapper">
                <div class="header-content">
                  <div class="player-info">
                    <div class="search-icon-wrapper">
                      <a href="#/search" aria-label="Search games" @click.prevent>
                        <AppIcon name="search" :size="18" :stroke-width="2" />
                      </a>
                    </div>
                    <div class="solitics-mission-board" />
                    <div class="currency-switcher" />
                    <div class="auth-wrapper">
                      <a class="login-btn" href="#/login" @click.prevent>Sign In</a>
                      <a class="register-btn" href="#/register" @click.prevent>Sign Up</a>
                    </div>
                    <div class="social-btn-wrapper" />
                    <div
                      v-if="draft.siteLayout.languages.showSwitcher"
                      class="world-icon-wrapper non-logged-in"
                    >
                      <div id="language-w" class="nm-widget language-w">
                        <div class="dropdown div-inline-block language-public d-md-inline-block">
                          <a
                            href="#"
                            role="button"
                            aria-haspopup="true"
                            aria-expanded="false"
                            :aria-label="`Language: ${siteLanguage.name}`"
                            class="btn btn-secondary dropdown-toggle language"
                            @click.prevent
                          >
                            <AppIcon name="globe" :size="18" class="flag" />
                            <span class="language-name">{{ siteLanguage.native }}</span>
                          </a>
                          <div
                            aria-labelledby="dropdownMenuLink"
                            class="language-dropdown-menu dropdown-menu dropdown-menu-right language-option"
                          >
                            <a
                              v-for="l in siteLanguages"
                              :id="l.code.toUpperCase()"
                              :key="l.code"
                              :lang="l.code"
                              class="dropdown-item"
                              >{{ l.native }}</a
                            >
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="user-profile-menu-wrapper" />
                  </div>
                </div>
              </div>
            </div>
          </header>
        </div>

        <div class="site-row">
          <!-- ======== Sidebar ======== -->
          <aside
            v-if="sidebar"
            class="sidebar"
            :class="{ editable: draft.editing }"
            aria-label="Site menu"
            :title="draft.editing ? 'Click to edit the menu' : undefined"
            @click="editMenu"
          >
            <!-- data-group-id: Publish swaps each card for its menu widget tag. -->
            <div
              v-for="group in menuGroups"
              :key="group.id"
              class="menu-card"
              :data-group-id="group.id"
            >
              <template v-for="item in group.items" :key="item.id">
                <button
                  v-if="item.children.length"
                  type="button"
                  class="menu-item"
                  :data-menu-id="item.id"
                  :aria-expanded="openItems.has(item.id)"
                  :data-href="item.url || undefined"
                  :title="item.label"
                  @click="onParentItem(item.id, item.url)"
                >
                  <img
                    v-if="item.iconUrl"
                    :src="iconSrc(item.iconUrl)"
                    alt=""
                    class="menu-icon menu-icon-img"
                  />
                  <AppIcon v-else-if="item.icon" :name="item.icon" :size="18" class="menu-icon" />
                  <span v-else class="menu-icon menu-initial" aria-hidden="true">{{
                    item.label.charAt(0)
                  }}</span>
                  <span class="menu-label">{{ item.label }}</span>
                  <AppIcon name="chevronDown" :size="14" class="menu-chevron" />
                </button>
                <a
                  v-else
                  :href="item.url || '#'"
                  class="menu-item"
                  :data-menu-id="item.id"
                  :title="item.label"
                  @click.prevent
                >
                  <img
                    v-if="item.iconUrl"
                    :src="iconSrc(item.iconUrl)"
                    alt=""
                    class="menu-icon menu-icon-img"
                  />
                  <AppIcon v-else-if="item.icon" :name="item.icon" :size="18" class="menu-icon" />
                  <span v-else class="menu-icon menu-initial" aria-hidden="true">{{
                    item.label.charAt(0)
                  }}</span>
                  <span class="menu-label">{{ item.label }}</span>
                </a>
                <!-- v-show keeps closed sub-links in the page, so Publish can export them. -->
                <div
                  v-if="item.children.length"
                  v-show="openItems.has(item.id)"
                  class="menu-children"
                  :data-menu-id="item.id"
                >
                  <a
                    v-for="child in item.children"
                    :key="child.id"
                    :href="child.url || '#'"
                    @click.prevent
                  >
                    <img
                      v-if="child.iconUrl"
                      :src="iconSrc(child.iconUrl)"
                      alt=""
                      class="child-icon child-icon-img"
                    />
                    <AppIcon
                      v-else-if="child.icon"
                      :name="child.icon"
                      :size="18"
                      class="child-icon"
                    />
                    <!-- Sportsbook sub-items (Providers & Sports) show the book's logo tile. -->
                    <i
                      v-else-if="child.mark"
                      class="child-mark"
                      :style="{ background: child.tile }"
                      aria-hidden="true"
                      >{{ child.mark }}</i
                    >
                    <span>{{ child.label }}</span>
                  </a>
                </div>
              </template>
            </div>

            <div
              v-if="draft.siteLayout.showInstall"
              class="install menu-label-only"
              :class="{
                'has-art': installArt,
                'has-title': installLook.title,
                'has-pattern-light': installPatternLight,
              }"
              :style="installStyle"
            >
              <i
                v-if="installPattern"
                class="install-pattern"
                :style="{
                  backgroundImage: `url(&quot;${draft.resolveImage(installPattern)}&quot;)`,
                }"
                :data-media-bg="installPattern"
                aria-hidden="true"
              />
              <i
                v-if="installPatternLight"
                class="install-pattern install-pattern-light"
                :style="{
                  backgroundImage: `url(&quot;${draft.resolveImage(installPatternLight)}&quot;)`,
                }"
                :data-media-bg="installPatternLight"
                aria-hidden="true"
              />
              <img
                v-if="installArt"
                class="install-art"
                :src="draft.resolveImage(installArt)"
                :data-media="installArt"
                alt=""
              />
              <strong
                ><span v-if="installLook.title" class="install-fill" aria-hidden="true"
                  >Get the app</span
                >Get the app</strong
              >
              <span>Add it to your phone for quick access.</span>
            </div>

            <div
              v-if="draft.siteLayout.languages.showSwitcher"
              class="menu-card menu-label-only language-card"
            >
              <div class="menu-item">
                <AppIcon name="globe" :size="18" class="menu-icon" />
                <span class="menu-label">{{ siteLanguage.native }}</span>
                <AppIcon name="chevronDown" :size="14" class="menu-chevron" />
              </div>
            </div>

            <div class="theme-switch menu-label-only" role="group" aria-label="Site theme">
              <button
                type="button"
                :aria-pressed="siteTheme === 'dark'"
                @click.stop="siteTheme = 'dark'"
              >
                <AppIcon name="moon" :size="14" /> Dark
              </button>
              <button
                type="button"
                :aria-pressed="siteTheme === 'light'"
                @click.stop="siteTheme = 'light'"
              >
                <AppIcon name="sun" :size="14" /> Light
              </button>
            </div>
          </aside>
          <button
            v-if="sidebar && drawerOpen"
            type="button"
            class="drawer-scrim"
            aria-label="Close menu"
            @click="drawerOpen = false"
          />

          <!-- ======== Main column ======== -->
          <div class="site-main">
            <div class="syt-page">
              <p v-if="draft.hasUnpublishedChanges && !props.standalone" class="notice">
                Previewing unsaved changes. Click Save to keep them.
              </p>

              <!-- Not exported: the real sportsbook fills this page on the live site. -->
              <SportsSample
                v-if="pageSportsbook"
                class="page-sportsbook"
                :books="pageSportsbook"
                hide-tabs
              />

              <div class="site-body">
                <div
                  v-for="block in draft.blocks"
                  :key="block.id"
                  class="pv-block"
                  :data-block-id="block.id"
                  :class="{ selected: block.id === draft.selectedBlockId }"
                  @click="draft.editing && draft.select(block.id)"
                >
                  <div v-if="block.type === 'marquee'" class="marquee">
                    <span class="live-dot" aria-hidden="true" />
                    <div class="marquee-window">
                      <div class="marquee-track">
                        <span v-for="n in 2" :key="n" class="marquee-run" :aria-hidden="n === 2">
                          <span v-for="(item, i) in block.items" :key="i">{{ item }}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <HeroCarousel
                    v-else-if="block.type === 'carousel'"
                    :slides="block.slides"
                    :focus-index="block.id === draft.selectedBlockId ? draft.focusedSlide : null"
                  />

                  <GameRow
                    v-else-if="block.type === 'gameGrid'"
                    :class="{ 'widget-off': !block.slider.showWidget }"
                    :title="block.slider.gameLobbyTitle || block.title"
                    :games="block.games"
                    :show-players="block.slider.showActivePlayer"
                    :show-see-all="block.slider.showSeeAll"
                    :see-all-href="block.slider.redirectTo"
                  />

                  <CasinoLobby
                    v-else-if="block.type === 'casinoLobby'"
                    :class="{ 'widget-off': !block.lobby.showWidget }"
                    :block="block"
                  />

                  <BigWins v-else-if="block.type === 'bigWins'" :title="block.title" />

                  <section
                    v-else-if="block.type === 'cards'"
                    class="cards"
                    :class="{
                      'has-look': hasCardLook,
                      'has-card-title': hasCardLook && !!cardLook.title,
                      'has-pop': hasCardLook && !!cardLook.popOut,
                    }"
                    :style="cardStyle"
                  >
                    <h3 v-if="block.title">{{ block.title }}</h3>
                    <ul class="card-list" :style="{ '--cols': block.columns }">
                      <li
                        v-for="card in block.cards"
                        :key="card.id"
                        class="card"
                        :class="{ 'has-art': card.image }"
                        :style="{ '--art-from': card.from, '--art-to': card.to }"
                      >
                        <!-- The theme's scene and pattern behind the card (its Feature Card). -->
                        <template v-if="hasCardLook && card.image">
                          <i
                            v-if="cardScene(card.title)"
                            class="card-scene"
                            :style="{
                              backgroundImage: `url(&quot;${draft.resolveImage(cardScene(card.title))}&quot;)`,
                            }"
                            :data-media-bg="cardScene(card.title)"
                            aria-hidden="true"
                          />
                          <i
                            v-if="cardLook.pattern"
                            class="card-pattern"
                            :style="{
                              backgroundImage: `url(&quot;${draft.resolveImage(cardLook.pattern)}&quot;)`,
                            }"
                            :data-media-bg="cardLook.pattern"
                            aria-hidden="true"
                          />
                        </template>
                        <img
                          v-if="card.image"
                          class="card-art"
                          :src="draft.resolveImage(card.image)"
                          :data-media="card.image"
                          alt=""
                        />
                        <h4>{{ card.title }}</h4>
                        <p v-if="card.body">{{ card.body }}</p>
                        <a
                          v-if="card.ctaText"
                          :href="card.ctaUrl"
                          class="btn-green card-cta"
                          @click.prevent
                          >{{ card.ctaText }}</a
                        >
                      </li>
                    </ul>
                  </section>

                  <ContainerLayout
                    v-else-if="block.type === 'container'"
                    :block="block"
                    :editing="draft.editing"
                  />

                  <VipPage v-else-if="block.type === 'vip'" :block="block" />
                  <PromotionsPage v-else-if="block.type === 'promotions'" :block="block" />
                  <AffiliatePage v-else-if="block.type === 'affiliate'" :block="block" />
                  <PromoDetailPage v-else-if="block.type === 'promoDetail'" :block="block" />
                  <ProvablyFairPage v-else-if="block.type === 'provablyFair'" :block="block" />
                  <HeroBanner v-else-if="block.type === 'hero'" :block="block" />

                  <!-- Feature Showcase, as the Figma templates' CTA Strip. -->
                  <section
                    v-else-if="block.type === 'feature'"
                    class="promo"
                    :class="{
                      'has-look': ctaLook.base,
                      'has-title': ctaLook.title,
                      'has-art': ctaArt,
                      'has-button': ctaLook.button,
                    }"
                    :style="ctaStyle"
                  >
                    <i
                      v-if="ctaBackground"
                      class="promo-bg"
                      :style="{
                        backgroundImage: `url(&quot;${draft.resolveImage(ctaBackground)}&quot;)`,
                      }"
                      :data-media-bg="ctaBackground"
                      aria-hidden="true"
                    />
                    <div class="promo-text">
                      <h3>
                        <span v-if="ctaLook.title" class="promo-fill" aria-hidden="true">{{
                          block.title
                        }}</span
                        >{{ block.title }}
                      </h3>
                      <p v-if="block.body">{{ block.body }}</p>
                    </div>
                    <img
                      v-if="ctaArt"
                      class="promo-art"
                      :src="draft.resolveImage(ctaArt)"
                      :data-media="ctaArt"
                      alt=""
                    />
                    <a
                      v-if="block.ctaText"
                      :href="block.ctaUrl || '#'"
                      class="btn-green promo-btn"
                      @click.prevent
                      >{{ block.ctaText }}</a
                    >
                  </section>
                </div>
              </div>
            </div>

            <!-- ======== Footer ========
                 Same structure as ufo.game's footer. Publish sends .footer-wrapper as the footer. -->
            <div v-if="draft.siteLayout.showFooter" class="footer-wrapper">
              <footer
                id="app_footer"
                :class="{ editable: draft.editing }"
                :title="draft.editing ? 'Click to edit the footer' : undefined"
                @click="editFooter"
              >
                <section class="footer-container">
                  <section
                    class="col-12 nm-widget game_provider_horizontal_list game_provider_horizontal_list-widget"
                  >
                    <div class="game_provider_horizontal_list-widget game-provider-wrapper">
                      <div class="game_provider_horizontal_list-widget game-provider-header">
                        <div class="game_provider_horizontal_list-widget header-container">
                          <i class="Providers" aria-hidden="true" />
                          <h5>Providers</h5>
                        </div>
                      </div>
                      <!-- As ufo.game draws it: the arrows, then a row of greyed logos.
                           Publish puts {{game_provider_horizontal_list}} here instead. -->
                      <div class="game-provider-slider-container">
                        <button
                          id="slideLeft"
                          type="button"
                          aria-label="Previous providers"
                          @click.stop="slideProviders(-1)"
                        >
                          <i class="fas fa-caret-left" />
                        </button>
                        <button
                          id="slideRight"
                          type="button"
                          aria-label="Next providers"
                          @click.stop="slideProviders(1)"
                        >
                          <i class="fas fa-caret-right" />
                        </button>
                      </div>
                      <span>
                        <div ref="providerList" class="game-provider-list">
                          <button
                            v-for="p in stripProviders"
                            :key="p.id"
                            type="button"
                            class="game-provider-list-item"
                            :title="p.name"
                          >
                            <img
                              v-if="providerLogo(p, siteTheme)"
                              :src="providerLogo(p, siteTheme)"
                              :alt="p.name"
                            />
                            <span v-else class="game-provider-name">{{ providerShort(p) }}</span>
                          </button>
                        </div>
                      </span>
                    </div>
                  </section>

                  <!-- Edited in Footer settings; links follow like the menu's in view mode. -->
                  <div class="footer-menu-wrapper">
                    <div
                      v-for="group in draft.siteLayout.footerGroups"
                      :key="group.id"
                      class="footer-column"
                      :data-group-id="group.id"
                    >
                      <h6 class="footer-header">{{ group.title }}</h6>
                      <div class="nm-widget w-menu-container menuw">
                        <ul>
                          <li v-for="link in group.links" :key="link.id" class="nav-item">
                            <a :href="link.url || '#'" @click.prevent>
                              <i class="footer-text" />
                              <span>{{ link.label }}</span>
                            </a>
                          </li>
                        </ul>
                      </div>
                    </div>
                    <div class="footer-column community">
                      <h6 class="footer-header">Join Our Community</h6>
                      <!-- The Figma templates' Social Mark buttons. -->
                      <div class="socials">
                        <a
                          v-for="s in shownSocials"
                          :key="s.name"
                          class="social-btn"
                          :href="s.url || '#'"
                          :aria-label="SOCIAL_MARKS[s.name].label"
                          :title="SOCIAL_MARKS[s.name].label"
                          :target="s.url ? '_blank' : undefined"
                          :rel="s.url ? 'noopener' : undefined"
                          @click.prevent
                        >
                          <svg
                            :viewBox="SOCIAL_MARKS[s.name].viewBox ?? '0 0 13 13'"
                            width="13"
                            height="13"
                            aria-hidden="true"
                          >
                            <path
                              v-for="(path, i) in SOCIAL_MARKS[s.name].paths"
                              :key="i"
                              :d="path.d"
                              :fill-rule="path.evenOdd ? 'evenodd' : undefined"
                              fill="currentColor"
                            />
                          </svg>
                        </a>
                      </div>
                    </div>
                  </div>

                  <!-- The footnotes, as ufo.game's: the site and its notices (left), the
                       operator and its licence (right). -->
                  <div class="footer-about-us-wrapper">
                    <div class="about-us-main-container">
                      <div class="about-us-sub-container">
                        <div class="height-35">
                          <SiteLogo :src="logoSrc" :alt="draft.siteLabel" />
                        </div>
                        <p
                          v-for="(text, i) in footnoteParagraphs(
                            draft.siteLayout.footerText,
                            draft.siteLabel,
                          )"
                          :key="i"
                          class="footer-text"
                        >
                          {{ text }}
                        </p>
                      </div>
                      <div
                        v-if="draft.siteLayout.footerLegal.trim() || draft.siteLayout.licenseLogo"
                        class="about-us-sub-container"
                      >
                        <div v-if="draft.siteLayout.licenseLogo" class="height-35">
                          <img
                            class="license-logo"
                            :src="draft.resolveImage(draft.siteLayout.licenseLogo)"
                            alt="License"
                            width="48"
                            height="48"
                          />
                        </div>
                        <p
                          v-for="(text, i) in footnoteParagraphs(
                            draft.siteLayout.footerLegal,
                            draft.siteLabel,
                          )"
                          :key="i"
                          class="footer-text"
                        >
                          {{ text }}
                        </p>
                      </div>
                    </div>
                    <div class="about-us-bottom-container">
                      <p class="footer-text">
                        Copyright © 2026 {{ draft.siteLabel }}. All rights reserved.
                      </p>
                    </div>
                  </div>
                </section>
              </footer>
            </div>

            <!-- ======== Phone tab bar (the header's menu button moves here) ======== -->
            <nav class="tabbar" aria-label="Quick links">
              <button type="button" aria-label="Toggle menu" @click="toggleMenu">
                <AppIcon name="sidebarToggle" :size="22" :stroke-width="2" />
                <span>Menu</span>
              </button>
              <button type="button">
                <AppIcon name="search" :size="22" :stroke-width="2" />
                <span>Search</span>
              </button>
              <a v-for="tab in tabItems" :key="tab.id" :href="tab.url" @click.prevent>
                <img v-if="tab.iconUrl" :src="tab.iconUrl" alt="" class="tab-icon-img" />
                <AppIcon v-else-if="tab.icon" :name="tab.icon" :size="22" />
                <span v-else class="tab-initial" aria-hidden="true">{{ tab.label.charAt(0) }}</span>
                <span>{{ tab.label }}</span>
              </a>
            </nav>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ================= Editor stage (around the site) ================= */
.stage {
  /* Top padding; the sticky top bar and sidebar offset by it to sit flush. */
  --stage-pad: 16px;
  --stage-pad-bottom: 24px;
  overflow-y: auto;
  padding: var(--stage-pad) 24px var(--stage-pad-bottom);
  background: var(--ed-canvas);
}

/* Shared link for viewers: the site fills the window like the real thing. */
.stage.standalone {
  --stage-pad: 0px;
  --stage-pad-bottom: 0px;
  height: 100vh;
  padding: 0;
  background: #1b1c21;
}

.standalone .frame {
  border-radius: 0;
  box-shadow: none;
}

.stage-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 auto 10px;
  color: var(--ed-text-soft);
  font-size: 12px;
}

.selected-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 4px 10px;
  border: 1px solid var(--ed-primary-border);
  border-radius: 999px;
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
  font-size: 12px;
}

.selected-chip strong {
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.selected-chip.muted {
  border-color: var(--ed-border);
  background: none;
  color: var(--ed-muted);
}

.frame {
  margin: 0 auto;
  /* clip, not hidden: hidden would make the frame the sticky bars' scroll container. */
  overflow: clip;
  border-radius: 10px;
  box-shadow: 0 6px 24px rgb(15 23 42 / 18%);
  container-type: inline-size;
  transition: max-width 0.3s ease;
}

.frame.desktop {
  max-width: 100%;
}

.frame.mobile {
  max-width: 390px;
}

/* ================= Site palette ================= */
/* Colors come from the Appearance page as --a-* variables (inline on .site); the
   fallbacks are the template's own look. */
.site {
  --s-bg: var(--a-page, #1b1c21);
  --s-bar: var(--a-header, #202127);
  --s-sidebar: var(--a-sidebar, #202127);
  --s-surface: var(--a-card, #26272d);
  --s-surface-2: color-mix(in srgb, var(--s-surface) 93%, var(--s-text));
  --s-border: var(--a-border, #2f3037);
  --s-text: var(--a-body, #f4f4f5);
  --s-heading: var(--a-heading, #f4f4f5);
  --s-muted: var(--a-muted, #9d9ea8);
  --s-link: var(--a-link, #9d9ea8);
  --s-accent: var(--a-accent, #7cf45a);
  --s-green-1: var(--a-btn, #7cf45a);
  /* The lower end of the button gradient: a darker shade of the button color. */
  --s-green-2: color-mix(in srgb, var(--s-green-1) 72%, #000);
  --s-green-text: var(--a-btn-text, #0b2a07);
  --s-sec: var(--a-sec, #202127);
  --s-sec-text: var(--a-sec-text, #f4f4f5);
  --s-radius: var(--a-radius, 8px);

  position: relative;
  background: var(--s-bg);
  color: var(--s-text);
  font-family: var(--a-font, inherit);
  font-size: 13px;
}

/* The theme's page background (its Figma "First Fold Ground"): a picture behind the top of the
   page that fades into the page color, drawn as the site's ::before (as ufo.game's
   .home-page-content::before), above the site's color and under everything else. */
.site.has-ground {
  isolation: isolate;
}

.site.has-ground::before {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: -1;
  height: var(--ground-h, 1086px);
  background: var(--ground, none) center top / cover no-repeat;
  content: '';
  pointer-events: none;
}

.site.theme-light.has-ground::before {
  background-image: var(--ground-light, var(--ground, none));
}

/* Light mode: the theme's own light colors (--l-*, from presets like Pirate Ship), or the
   template's plain light look. */
.site.theme-light {
  --s-bg: var(--l-page, #f2f3f5);
  --s-bar: var(--l-header, #ffffff);
  --s-surface: var(--l-card, #ffffff);
  --s-surface-2: color-mix(in srgb, var(--s-surface) 90%, var(--s-text));
  --s-border: var(--l-border, #e2e3e8);
  --s-text: var(--l-body, #17181c);
  --s-muted: var(--l-muted, #62646e);
  --s-sidebar: var(--l-sidebar, #ffffff);
  --s-heading: var(--l-heading, #17181c);
  --s-link: var(--l-link, #62646e);
  --s-sec: var(--l-sec, #ffffff);
  --s-sec-text: var(--l-sec-text, #17181c);
  --s-accent: var(--l-accent, var(--a-accent, #7cf45a));
  --s-green-1: var(--l-btn, var(--a-btn, #7cf45a));
  --s-green-text: var(--l-btn-text, var(--a-btn-text, #0b2a07));
}

/* Toast shown when a link points at an address no page uses. */
.link-note {
  position: fixed;
  bottom: 72px;
  left: 50%;
  z-index: 50;
  max-width: calc(100vw - 32px);
  padding: 9px 16px;
  border-radius: 8px;
  background: #111216;
  box-shadow: 0 8px 24px rgb(0 0 0 / 35%);
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  transform: translateX(-50%);
}

/* ================= Top bar =================
   ufo.game's class names; measurements match theirs (60px bar, 40px controls). */
.header-wrapper {
  position: sticky;
  /* Stick flush to the stage's edge, past its top padding, so nothing shows above. */
  top: calc(0px - var(--stage-pad));
  z-index: 5;
}

.main-header-container {
  height: 60px;
  border-bottom: 1px solid var(--s-border);
  background: var(--s-bar);
}

.header-wrapper .header-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 100%;
  padding: 0 16px;
}

.logo-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.header-content-wrapper,
.header-content {
  display: flex;
  align-items: center;
  min-width: 0;
}

.player-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* Slots ufo.game fills when signed in (missions, currency, social, profile). */
.player-info > :empty {
  display: none;
}

.search-icon-wrapper {
  margin-right: 12px;
}

.auth-wrapper {
  display: flex;
  gap: 12px;
}

.world-icon-wrapper {
  margin-left: 12px;
}

#toggle-sidenav,
.search-icon-wrapper a,
.language {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: var(--s-surface-2);
  color: var(--s-text);
  cursor: pointer;
}

.language-name {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.dropdown {
  position: relative;
}

/* The language list opens from the globe on a live site (the CMS adds .show); closed in
   the preview. */
.dropdown-menu:not(.show) {
  display: none;
}

.login-btn,
.register-btn,
.btn-green {
  display: inline-grid;
  flex-shrink: 0;
  place-items: center;
  min-width: 90px;
  height: 40px;
  padding: 0 18px;
  border-radius: var(--s-radius);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}

.login-btn {
  border: 2px solid var(--s-surface-2);
  background: var(--s-sec);
  color: var(--s-sec-text);
}

.register-btn,
.btn-green {
  border: 0;
  background: linear-gradient(180deg, var(--s-green-1), var(--s-green-2));
  color: var(--s-green-text);
  box-shadow: 0 0 16px color-mix(in srgb, var(--s-green-1) 30%, transparent);
}

/* ================= Sidebar + main ================= */
.site-row {
  position: relative;
}

.with-sidebar .site-row {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  align-items: start;
  /* The sidebar slides between full width and its icon rail. */
  transition: grid-template-columns 0.25s ease;
}

/* The burger's arrow points back while the menu is open (to close it), forward when it is
   collapsed or the phone drawer is shut, as on ufo.game. */
#toggle-sidenav svg,
.tabbar [aria-label='Toggle menu'] svg {
  transition: transform 0.25s ease;
}

.with-sidebar:not(.collapsed) #toggle-sidenav svg,
.drawer-open .tabbar [aria-label='Toggle menu'] svg {
  transform: scaleX(-1);
}

/* Labels and cards fade back in when the sidebar opens. */
.sidebar .menu-label,
.sidebar .menu-chevron,
.sidebar .menu-label-only {
  animation: nav-fade 0.3s ease;
}

@keyframes nav-fade {
  from {
    opacity: 0;
  }
}

@keyframes drawer-in {
  from {
    transform: translateX(-100%);
  }
}

.with-sidebar.collapsed .site-row {
  grid-template-columns: 68px minmax(0, 1fr);
}

.sidebar {
  position: sticky;
  top: calc(60px - var(--stage-pad)); /* just under the top bar */
  display: grid;
  align-content: start;
  gap: 10px;
  /* 16px in from each side, as ufo.game: the menu lines up with the header's menu button. */
  padding: 16px 16px 20px;
  border-right: 1px solid var(--s-border);
  background: var(--s-sidebar);
}

/* In edit mode the sidebar is clickable, like a block. */
.sidebar.editable {
  outline: 2px solid transparent;
  outline-offset: -3px;
  cursor: pointer;
}

.sidebar.editable:hover {
  outline: 1px dashed rgb(201 162 39 / 60%);
}

.menu-card {
  display: grid;
  gap: 2px;
  padding: 4px;
  border-radius: 10px;
  background: var(--s-surface);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--s-text);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.menu-item:hover {
  background: var(--s-surface-2);
}

.menu-icon {
  flex-shrink: 0;
  color: var(--s-accent);
}

/* Uploaded icons sit in the same 18px slot as the built-in ones. */
.menu-icon-img {
  width: 18px;
  height: 18px;
  object-fit: contain;
}

/* No icon: the label's first letter, so a collapsed sidebar still shows something. */
.menu-initial {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  font-size: 12px;
  font-weight: 700;
  visibility: hidden;
}

.collapsed .menu-initial {
  visibility: visible;
}

.child-mark {
  display: grid;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 5px;
  color: #fff;
  font-size: 8px;
  font-style: normal;
  font-weight: 700;
}

.child-icon-img {
  width: 18px;
  height: 18px;
  object-fit: contain;
  opacity: 1;
}

.menu-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-chevron {
  flex-shrink: 0;
  color: var(--s-muted);
  transition: transform 0.15s;
}

.menu-item[aria-expanded='true'] .menu-chevron {
  transform: rotate(180deg);
}

.menu-children {
  display: grid;
  /* Not indented: sub-items' icons line up under their parent's, as on ufo.game. */
  padding: 2px 0 4px;
}

.menu-children a {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 36px;
  padding: 0 10px;
  border-radius: 8px;
  color: var(--s-muted);
  font-size: 12.5px;
  text-decoration: none;
}

.child-icon {
  flex-shrink: 0;
  color: var(--s-accent);
  opacity: 0.8;
}

.menu-children a:hover {
  background: var(--s-surface-2);
  color: var(--s-text);
}

/* The install card, as the Figma templates' Install Banner: the card's color with a soft
   shade from the corner and a glow, a thin button-colored edge, the title and a line under
   it. A theme can add a faint picture behind it (a tile, or stretched over the card), a
   picture standing out above the right side, and its own colors, title font and outline
   (--install-*, from the preset's InstallLook). The --i-* values are the current mode's. */
.install {
  --i-bg: var(--install-bg, var(--s-surface));
  --i-edge: var(--install-edge, color-mix(in srgb, var(--s-green-1) 60%, transparent));
  --i-pattern-opacity: var(--install-pattern-opacity, 0.3);
  --i-title: var(--install-title, none);
  --i-shadows: var(--install-title-shadows, none);

  position: relative;
  isolation: isolate;
  display: grid;
  align-content: start;
  gap: 6px;
  min-height: 96px;
  padding: 12px;
  border: 1px solid var(--i-edge);
  border-radius: 8px;
  background:
    radial-gradient(
      var(--install-glow-shape, 39% 133% at 84% 50%),
      color-mix(
        in srgb,
        var(--install-glow, var(--s-accent)) var(--install-glow-strength, 26%),
        transparent
      ),
      transparent
    ),
    var(
      --install-shade,
      linear-gradient(135deg, color-mix(in srgb, var(--s-sec) 55%, transparent), transparent 70%)
    ),
    var(--i-bg);
  color: var(--s-heading);
}

.install-pattern {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background-repeat: repeat;
  background-size: var(--install-pattern-size, 512px);
  opacity: var(--i-pattern-opacity);
  pointer-events: none;
}

.install strong {
  color: var(--s-heading);
  font-family: var(--install-font, inherit);
  font-size: var(--install-title-size, 15px);
  font-weight: 700;
  line-height: var(--install-title-line, 24px);
  letter-spacing: 0.01em;
  text-transform: var(--install-title-case, none);
}

/* A theme's title: its outline and shadow drawn around see-through letters (titleShadows),
   and a copy on top with the title color painted into the letters (a gradient works too). */
.install.has-title strong {
  position: relative;
  color: transparent;
  font-weight: var(--install-title-weight, 400);
  text-shadow: var(--i-shadows);
}

.install.has-title .install-fill {
  position: absolute;
  inset: 0;
  /* Exactly over the letters under it (the global reset would set its own weight). */
  font-weight: inherit;
  background: var(--i-title);
  background-clip: text;
  color: transparent;
  text-shadow: none;
}

.install > span {
  color: var(--s-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}

/* The picture stands out above the card's top on the right; the text keeps to the left. */
.install.has-art {
  margin-top: 18px;
  padding: var(--install-pad, 12px 80px 12px 12px);
}

.install-art {
  position: absolute;
  top: var(--install-art-top, -18px);
  right: var(--install-art-right, 2px);
  width: var(--install-art-w, 78px);
  height: var(--install-art-h, 110px);
  object-fit: contain;
  pointer-events: none;
}

/* A theme with its own Light picture shows that one in Light mode, the other in Dark. */
.install-pattern-light,
.site.theme-light .install.has-pattern-light > .install-pattern:not(.install-pattern-light) {
  display: none;
}

.site.theme-light .install-pattern-light {
  display: block;
}

.site.theme-light .install {
  --i-bg: var(--install-bg-light, var(--install-bg, var(--s-surface)));
  --i-edge: var(
    --install-edge-light,
    var(--install-edge, color-mix(in srgb, var(--s-green-1) 60%, transparent))
  );
  --i-pattern-opacity: var(--install-pattern-opacity-light, 0.12);
  --i-title: var(--install-title-light, var(--install-title, none));
  --i-shadows: var(--install-title-shadows-light, var(--install-title-shadows, none));
}

.theme-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: var(--s-surface);
}

.theme-switch button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  border: 0;
  border-radius: 7px;
  background: none;
  color: var(--s-muted);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.theme-switch button[aria-pressed='true'] {
  background: var(--s-surface-2);
  color: var(--s-text);
}

/* Collapsed sidebar: icons only. An open dropdown stays open, its sub-items as icons too
   (as on ufo.game), so the menu keeps its height. */
@container (min-width: 601px) {
  .collapsed .menu-children {
    padding: 2px 0 6px;
  }

  .collapsed .menu-children a {
    justify-content: center;
    gap: 0;
    padding-right: 0;
    padding-left: 0;
  }

  .collapsed .menu-children a > span {
    flex: 0 0 0;
    width: 0;
    overflow: hidden;
    opacity: 0;
    white-space: nowrap;
  }
}

.collapsed .menu-chevron,
.collapsed .menu-label-only {
  display: none;
}

/* The label stays in the row (no width, no ink), so the row keeps its height. */
@container (min-width: 601px) {
  .collapsed .menu-label {
    flex: 0 0 0;
    width: 0;
    opacity: 0;
  }

  .collapsed .menu-item {
    justify-content: center;
    gap: 0;
    padding-right: 0;
    padding-left: 0;
  }
}

.site-main {
  min-width: 0;
}

.syt-page {
  max-width: 1180px;
  margin: 0 auto;
  /* ufo.game leaves 40px between the header and the page. */
  padding: 40px 28px 28px;
}

.notice {
  margin: 0 0 14px;
  padding: 7px 12px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-surface);
  color: var(--s-text);
  font-size: 11px;
  font-weight: 600;
}

/* ================= Blocks ================= */
/* A widget switched off (Show widget): faded while editing, gone for players. */
.widget-off {
  opacity: 0.35;
}

.view-only .widget-off,
.standalone .widget-off {
  display: none;
}

.page-sportsbook {
  margin-bottom: 26px;
}

.site-body {
  display: grid;
  /* minmax(0, …) stops wide content (marquee, rows) from widening the column. */
  grid-template-columns: minmax(0, 1fr);
  gap: 32px;
}

.pv-block {
  position: relative;
  border-radius: 12px;
  outline: 2px solid transparent;
  outline-offset: 3px;
  cursor: pointer;
  transition: outline-color 0.15s;
}

.pv-block:hover {
  outline: 1px dashed rgb(201 162 39 / 60%);
}

.pv-block.selected {
  outline: 2px solid #c9a227;
}

/* Edit mode off: the site as players see it, no highlights or click-to-select. */
.view-only .pv-block,
.view-only .pv-block:hover,
.view-only .pv-block.selected {
  outline: none;
  cursor: auto;
}

/* ---- Marquee ("recent wins"-style ticker) ---- */
.marquee {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--s-surface);
}

.live-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--s-green-1);
  box-shadow: 0 0 8px var(--s-green-1);
}

.marquee-window {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
}

.marquee-track {
  display: inline-flex;
  animation: marquee 40s linear infinite;
}

.marquee-run span {
  padding-right: 32px;
  color: var(--s-muted);
  font-size: 12px;
}

@keyframes marquee {
  to {
    transform: translateX(-50%);
  }
}

/* ---- Cards (big category cards) ---- */
.cards h3 {
  margin: 0 0 12px;
  color: var(--s-heading);
  font-size: 16px;
  font-weight: 600;
}

.card-list {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cards .card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-height: 170px;
  overflow: hidden;
  padding: 22px 20px 20px;
  border-radius: 12px;
  background: var(--s-surface);
}

/* Colour glow on the right, standing in for the card artwork. */
.cards .card::after {
  content: '';
  position: absolute;
  top: -20%;
  right: -12%;
  width: 55%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(circle, var(--art-to) 0%, var(--art-from) 45%, transparent 70%);
  opacity: 0.55;
  pointer-events: none;
}

/* Card art on the right, in place of the glow. */
.cards .card.has-art::after {
  display: none;
}

.card-art {
  position: absolute;
  top: 50%;
  right: 4%;
  width: auto;
  height: 112%;
  max-width: 50%;
  object-fit: contain;
  transform: translateY(-50%);
  pointer-events: none;
}

.cards .card h4 {
  position: relative;
  margin: 0;
  color: var(--s-heading);
  font-size: 20px;
  font-weight: 800;
  text-transform: uppercase;
}

.cards .card p {
  position: relative;
  max-width: 70%;
  color: var(--s-muted);
  font-size: 12.5px;
  line-height: 1.5;
}

.card-cta {
  position: relative;
  width: min(100%, 240px);
  margin-top: auto;
}

/* ---- A card with art, as the Figma templates' Feature Card: 148px, the title (16px), a line
   (13px) and a compact button on the left, the art on the right. ---- */
.cards .card.has-art {
  box-sizing: border-box;
  justify-content: center;
  /* Figma centres the 120px of copy in the 148px card (its 20px padding is the most). */
  min-height: 148px;
  padding: 13px 20px;
  border: 1px solid var(--card-edge, transparent);
  border-radius: 12px;
}

.cards .card.has-art h4 {
  z-index: 1;
  font-size: 16px;
  line-height: 24px;
  text-transform: none;
}

.cards .card.has-art p {
  z-index: 1;
  max-width: min(300px, 56%);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}

.cards .card.has-art .card-cta {
  z-index: 1;
  width: auto;
  height: 40px;
  min-height: 0;
  margin-top: 0;
  padding: 0 18px;
  font-size: 13px;
  font-weight: 600;
}

.cards .card.has-art .card-art {
  z-index: 1;
  right: 6px;
  max-width: min(254px, 43%);
}

/* The theme's look: the scene shaded from the left in the card's color, the pattern faint
   over it, then a shade from the top-left and a glow from the right (its Light color in Light
   mode). */
.cards.has-look .card.has-art {
  --card-glow-now: var(--card-glow, transparent);
  background: var(--card-base, var(--s-surface));
  box-shadow: var(--card-shadow, none);
}

.cards.has-look .card.has-art p {
  color: var(--card-text, var(--s-muted));
}

.site.theme-light .cards.has-look .card.has-art {
  --card-glow-now: var(--card-glow-light, var(--card-glow, transparent));
}

.card-scene,
.card-pattern,
.cards.has-look .card.has-art::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}

.card-scene {
  background-position: var(--card-scene-pos, center);
  background-size: cover;
  background-repeat: no-repeat;
}

.card-scene::after {
  position: absolute;
  inset: 0;
  background: var(
    --card-shade,
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--s-surface) 94%, transparent) 0%,
      color-mix(in srgb, var(--s-surface) 80%, transparent) 40%,
      color-mix(in srgb, var(--s-surface) 30%, transparent) 70%,
      color-mix(in srgb, var(--s-surface) 8%, transparent) 100%
    )
  );
  border-radius: inherit;
  content: '';
}

.card-pattern {
  background-position: center;
  background-size: var(--card-pattern-size, cover);
  background-repeat: var(--card-pattern-repeat, no-repeat);
  opacity: var(--card-pattern-opacity, 0.12);
}

.site.theme-light .card-pattern {
  opacity: var(--card-pattern-opacity-light, var(--card-pattern-opacity, 0.12));
}

.cards.has-look .card.has-art::after {
  display: block;
  top: 0;
  right: 0;
  width: auto;
  aspect-ratio: auto;
  background:
    radial-gradient(40% 136% at 85% 50%, var(--card-glow-now, transparent), transparent),
    /* Figma's: from the top-left corner towards 71% of the way across and down. */
    linear-gradient(
        104deg,
        var(--card-top, color-mix(in srgb, var(--s-sec) 55%, transparent)),
        transparent 71%
      );
  opacity: 1;
}

/* The theme's illustration: its card-height crop, 254 wide, at the right, under the edge. On a
   narrower card it keeps the card's height and loses its sides, rather than shrinking. A
   theme can place it bigger than the card (its top and height), the card cutting it; one
   that runs past the right edge may be that much wider. */
.cards.has-look .card.has-art .card-art {
  top: var(--card-art-top, -1px);
  right: var(--card-art-right, 6px);
  width: min(var(--card-art-width, 254px), calc(44% - min(0px, var(--card-art-right, 6px))));
  height: var(--card-art-height, calc(100% + 2px));
  max-width: none;
  object-fit: cover;
  object-position: 65% center;
  transform: none;
}

.cards.has-look .card.has-art .card-cta {
  border: 1px solid var(--card-btn-edge, transparent);
  border-radius: 8px;
  background: var(--card-btn, var(--a-btn));
  box-shadow: var(--card-btn-shadow, none);
  color: var(--card-btn-text, var(--a-btn-text));
}

/* A theme's title: its font, gradient and size, its outline outside the letters and shadow. */
.cards.has-card-title .card.has-art h4 {
  align-self: flex-start;
  background: var(--card-title, var(--s-heading));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-family: var(--card-title-font, inherit);
  font-size: var(--card-title-size, 16px);
  font-weight: 400;
  line-height: var(--card-title-line, 24px);
  letter-spacing: var(--card-title-spacing, normal);
  text-transform: var(--card-title-case, none);
  filter: var(--card-title-filter, none);
}

/* A theme whose illustrations pop out of the card: at their own size, above and below it. */
.cards.has-pop .card.has-art {
  overflow: visible;
}

.cards.has-pop .card.has-art .card-art {
  top: var(--card-art-top, 0);
  width: var(--card-art-width, 254px);
  height: var(--card-art-height, 100%);
  max-width: 46%;
  object-fit: contain;
  object-position: right center;
}

.site.theme-light .cards.has-look .card.has-art {
  border-color: var(--card-edge-light, var(--card-edge, transparent));
}

.site.theme-light .cards.has-look .card.has-art .card-cta {
  border-color: var(--card-btn-edge-light, var(--card-btn-edge, transparent));
}

/* ---- Feature Showcase, as the Figma templates' CTA Strip ----
   96px tall, 16px corners: the title and a line of text on the left, the button on the
   right. A theme (--cta-*, from the preset's CtaLook) adds a picture behind it darkened from
   the left, a picture popping out above it, its title font and outline, and its button. */
.promo {
  position: relative;
  isolation: isolate;
  /* Its pictures and text size themselves to the strip (@container promo below). */
  container: promo / inline-size;
  display: flex;
  align-items: center;
  gap: 24px;
  min-height: 96px;
  margin-top: 18px;
  padding: 24px 32px;
  border: 1px solid var(--cta-edge, var(--s-border));
  border-radius: 16px;
  background: linear-gradient(90deg, var(--s-surface) 0%, var(--s-surface-2) 100%);
  box-shadow: var(--cta-shadow, none);
}

.promo.has-look {
  background: var(--cta-base, var(--s-surface));
}

/* The theme's picture, then its shade over it (::after comes after the picture). */
.promo-bg,
.promo.has-look::after {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  pointer-events: none;
}

.promo-bg {
  background-position: center;
  background-repeat: var(--cta-bg-repeat, no-repeat);
  background-size: var(--cta-bg-size, cover);
  opacity: var(--cta-bg-opacity, 1);
}

.promo.has-look::after {
  background: var(--cta-shade, none);
  content: '';
}

.promo-text {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.promo h3 {
  position: relative;
  margin: 0;
  color: var(--s-accent);
  font-family: var(--cta-font, inherit);
  font-size: var(--cta-title-size, 20px);
  font-weight: 800;
  line-height: var(--cta-title-line, 28px);
  letter-spacing: var(--cta-title-spacing, normal);
  text-transform: var(--cta-title-case, none);
}

/* A theme's title: outline and shadow around see-through letters, and a copy on top with
   the title color painted into the letters (as the install card's). */
.promo.has-title h3 {
  color: transparent;
  font-weight: var(--cta-title-weight, 400);
  text-shadow: var(--cta-title-shadows, none);
}

.promo-fill {
  position: absolute;
  inset: 0;
  /* Exactly over the letters under it (the global reset would set its own weight). */
  font-weight: inherit;
  background: var(--cta-title, var(--s-heading));
  background-clip: text;
  color: transparent;
  text-shadow: none;
}

.promo p {
  margin: 0;
  color: var(--cta-text, var(--s-muted));
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}

.promo-art {
  position: absolute;
  top: var(--cta-art-top, -18px);
  right: var(--cta-art-right, 150px);
  width: var(--cta-art-w, 200px);
  height: var(--cta-art-h, 134px);
  object-fit: contain;
  filter: var(--cta-art-shadow, none);
  pointer-events: none;
}

.promo .promo-btn {
  height: 48px;
  padding: 0 24px;
  border-radius: 8px;
  font-size: 14px;
}

.promo.has-button .promo-btn {
  border: 1px solid var(--cta-btn-edge, transparent);
  background: var(--cta-btn, var(--s-green-1));
  box-shadow: var(--cta-btn-shadow, none);
  color: var(--cta-btn-text, #fff);
  font-weight: var(--cta-btn-weight, 700);
}

.site.theme-light .promo {
  border-color: var(--cta-edge-light, var(--cta-edge, var(--s-border)));
}

.site.theme-light .promo.has-button .promo-btn {
  border-color: var(--cta-btn-edge-light, var(--cta-btn-edge, transparent));
}

/* The text keeps clear of the pop-out picture (which sits left of the 122px button). */
.promo.has-art .promo-text {
  margin-right: max(0px, calc(var(--cta-art-right, 150px) + var(--cta-art-w, 200px) - 170px));
}

/* A narrow strip: no pop-out picture (it would cover the text), and the text takes the room. */
@container promo (max-width: 860px) {
  .promo-art {
    display: none;
  }

  .promo.has-art .promo-text {
    margin-right: 0;
  }
}

/* Narrow: the button under the text. */

@container (max-width: 560px) {
  .promo {
    flex-wrap: wrap;
    gap: 14px;
    padding: 20px;
  }
}

@media (max-width: 767px) {
  .promo-art {
    display: none;
  }

  .promo.has-art .promo-text {
    margin-right: 0;
  }

  .promo {
    flex-wrap: wrap;
    gap: 14px;
    padding: 20px;
  }
}

/* ================= Footer =================
   ufo.game's class names; the look stays the template's. */
#app_footer.editable {
  outline: 2px solid transparent;
  outline-offset: -3px;
  cursor: pointer;
}

#app_footer.editable:hover {
  outline: 1px dashed rgb(201 162 39 / 60%);
}

#app_footer {
  margin-top: 16px;
  border-top: 1px solid var(--s-border);
  background: var(--s-bar);
}

.footer-container {
  max-width: 1180px;
  margin: 0 auto;
  padding: 20px 28px 28px;
}

.game-provider-wrapper {
  position: relative;
  display: grid;
  /* minmax(0, …): otherwise the column grows to fit every provider instead of clipping. */
  grid-template-columns: minmax(0, 1fr);
  padding: 8px 0 20px;
  border-bottom: 1px solid var(--s-border);
}

/* As on ufo.game: no heading, just the row of logos between two arrows. */
.game-provider-header {
  display: none;
}

.game-provider-slider-container {
  position: absolute;
  inset: 8px 0 20px;
  pointer-events: none;
}

.game-provider-slider-container button {
  position: absolute;
  top: 0;
  display: grid;
  width: 24px;
  height: 60px;
  place-items: center;
  padding: 0;
  border: 0;
  background: none;
  color: var(--s-muted);
  cursor: pointer;
  pointer-events: auto;
}

.game-provider-slider-container button:hover {
  color: var(--s-heading);
}

#slideLeft {
  left: 0;
}

#slideRight {
  right: 0;
}

/* A caret drawn in CSS (the platform's icon font isn't on every site). */
.game-provider-slider-container i {
  width: 0;
  height: 0;
  border-top: 5px solid transparent;
  border-bottom: 5px solid transparent;
}

.game-provider-slider-container .fa-caret-left {
  border-right: 6px solid currentcolor;
}

.game-provider-slider-container .fa-caret-right {
  border-left: 6px solid currentcolor;
}

.game-provider-list {
  display: grid;
  grid-auto-columns: 104px;
  grid-auto-flow: column;
  gap: 16px;
  margin: 0 30px;
  overflow-x: auto;
  scrollbar-width: none;
}

.game-provider-list::-webkit-scrollbar {
  display: none;
}

.game-provider-list-item {
  display: grid;
  width: 104px;
  height: 60px;
  place-items: center;
  padding: 0;
  border: 0;
  background: none;
  color: var(--s-muted);
  font: inherit;
  cursor: pointer;
}

/* ufo.game's greyed logos. */
.game-provider-list-item img {
  display: block;
  width: 104px;
  height: 60px;
  object-fit: contain;
  filter: grayscale(1) invert(0.5);
}

.game-provider-name {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  opacity: 0.6;
  white-space: nowrap;
}

.footer-menu-wrapper {
  display: grid;
  /* As many ~130px columns as fit, so a narrow preview wraps instead of overlapping. */
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 20px;
  padding: 24px 0;
  border-bottom: 1px solid var(--s-border);
}

.footer-column {
  display: grid;
  align-content: start;
  gap: 12px;
}

.footer-header {
  color: var(--s-heading);
  font-size: 13px;
  font-weight: 700;
}

.footer-column ul {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.footer-column .nav-item a {
  color: var(--s-link);
  font-size: 12px;
  text-decoration: none;
}

.footer-column .nav-item a:hover {
  color: var(--s-heading);
}

.footer-column .nav-item i:empty {
  display: none;
}

/* As the Figma footers: 30px round buttons, the glyph in the small-text color. */
.socials {
  display: grid;
  grid-template-columns: repeat(4, 30px);
  gap: 8px;
}

.social-btn {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: var(--s-surface-2);
  color: var(--s-muted);
  transition:
    color 0.15s,
    background-color 0.15s;
}

.social-btn:hover {
  background: color-mix(in srgb, var(--s-accent) 18%, var(--s-surface-2));
  color: var(--s-accent);
}

.social-btn svg {
  display: block;
  width: 13px;
  height: 13px;
}

/* Two columns side by side, as ufo.game's; one under the other on narrow screens. */
.about-us-main-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px 30px;
  padding: 22px 0 18px;
}

.about-us-sub-container {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 12px;
}

.about-us-sub-container .height-35 {
  display: flex;
  align-items: center;
  min-height: 38px;
}

.about-us-sub-container .license-logo {
  width: 38px;
  height: 38px;
  object-fit: contain;
}

.about-us-sub-container .footer-text {
  margin: 0;
  color: var(--s-muted);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.4;
}

.about-us-bottom-container {
  padding: 12px 0 4px;
  border-top: 1px solid var(--s-border);
}

.about-us-bottom-container .footer-text {
  color: var(--s-muted);
  font-size: 11px;
  text-align: center;
}

/* ================= Phone (frame width, not window width) ================= */
.drawer-scrim {
  display: none;
}

/* ================= Phone tab bar ================= */
.tabbar {
  display: none;
}

.tabbar > * {
  display: grid;
  flex: 1;
  justify-items: center;
  align-content: center;
  gap: 3px;
  min-width: 0;
  padding: 0 2px;
  border: 0;
  background: none;
  color: var(--s-muted);
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
}

.tabbar > * > span:last-child {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tabbar > *:hover {
  color: var(--s-heading);
}

.tab-icon-img {
  width: 22px;
  height: 22px;
  object-fit: contain;
}

.tab-initial {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border-radius: 6px;
  background: var(--s-surface-2);
  font-size: 12px;
  font-weight: 700;
}

@container (max-width: 600px) {
  /* The header's edges line up with the page's (12px) on phones. */
  .header-wrapper .header-container {
    padding: 0 12px;
    gap: 8px;
  }

  /* The menu button and search live in the tab bar on phones. */
  .hamburger-menu-button-container,
  .search-icon-wrapper {
    display: none;
  }

  .login-btn,
  .register-btn {
    min-width: 70px;
    padding: 0 12px;
  }

  .tabbar {
    position: sticky;
    bottom: calc(0px - var(--stage-pad-bottom, 0px));
    z-index: 6;
    display: flex;
    height: 60px;
    border-top: 1px solid var(--s-border);
    background: var(--s-bar);
  }

  /* Sidebar becomes a drawer opened by the menu button. */
  .with-sidebar .site-row,
  .with-sidebar.collapsed .site-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .sidebar {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 4;
    display: none;
    width: 80%;
    min-height: 100%;
    box-shadow: 8px 0 24px rgb(0 0 0 / 40%);
  }

  .drawer-open .sidebar {
    display: grid;
    animation: drawer-in 0.25s ease;
  }

  .drawer-open .drawer-scrim {
    position: absolute;
    inset: 0;
    z-index: 3;
    display: block;
    border: 0;
    background: rgb(0 0 0 / 45%);
  }

  .collapsed .menu-label,
  .collapsed .menu-chevron,
  .collapsed .menu-label-only {
    display: revert;
  }

  .syt-page {
    padding: 14px 12px 20px;
  }

  .site-body {
    gap: 22px;
  }

  .card-list {
    grid-template-columns: minmax(0, 1fr);
  }

  .cards .card p {
    max-width: 100%;
  }

  .promo {
    flex-wrap: wrap;
  }

  .footer-container {
    padding: 14px 12px 20px;
  }

  .footer-menu-wrapper {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .footer-column.community {
    grid-column: 1 / -1;
  }
}
</style>

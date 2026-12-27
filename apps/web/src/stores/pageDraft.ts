import { normalizeSocials } from '@/lib/socials'
import { acceptHMRUpdate, defineStore } from 'pinia'
import { computed, nextTick, reactive, ref, watch } from 'vue'
import {
  cloneBlock,
  createBlock,
  createPage,
  slugify,
  createSeedPages,
  vipPage,
  promotionsBlock,
  promotionsBanner,
  affiliatePage,
  provablyFairPages,
  heroBlock,
  CASINO_CARD_TEXT,
  CASINO_CARD_CTA,
  FEATURE_BODY,
  FEATURE_CTA,
  FEATURE_TITLE,
  FOOTER_ABOUT,
  SPORTS_CARD_TEXT,
  SPORTS_CARD_CTA,
  PLACEHOLDER,
  makeMenuLink,
  PROMOTIONS_MENU,
  promoDetailPage,
  CASINO_LOBBY_SLUG,
  PROVIDERS_SLUG,
  isCasinoExtra,
  lobbyTabUrl,
  splitUrl,
  containerBlock,
  fitAreas as fitContainerAreas,
  makeImageItem,
  makeTextItem,
  normalizeSlide,
  gameLobbyPage,
  hasGameLobby,
  sectionSlug,
  reserveIds,
  defaultSiteLayout,
  blockLabel,
  uid,
  type Block,
  type Slide,
  type ContainerArea,
  type MenuGroup,
  type MenuItem,
  type MenuLink,
  type Page,
} from '@/lib/pageDraft'
import { defaultAppearance, normalizeAppearance } from '@/lib/appearance'
import { PROVIDERS, defaultProviders } from '@/lib/providers'
import { defaultSports, normalizeSports, sportsbookById } from '@/lib/sports'
import { normalizeLobby, type LobbySettings } from '@/lib/lobby'
import { normalizeSlider } from '@/lib/slider'
import { normalizeUserMenu } from '@/lib/userMenu'
import { defaultAuthModal, normalizeAuthModal, type AuthText } from '@/lib/authModal'
import { normalizePreloader } from '@/lib/preloader'
import { normalizeLanguages } from '@/lib/languages'
import { VIP_SLUG, normalizeVip, type VipSection } from '@/lib/vip'
import {
  PROMOTIONS_SLUG,
  normalizePromoDetail,
  normalizePromotions,
  promoPageSlug,
  type PromoSection,
  type Promotion,
} from '@/lib/promotions'
import { AFFILIATE_SLUG, normalizeAffiliate, type AffSection } from '@/lib/affiliate'
import { CONTAINER_LAYOUTS, type ContainerSettings } from '@/lib/container'
import { normalizePf, pfSlug } from '@/lib/provablyFair'
import { LIBRARY_LIMIT_BYTES, mediaIdOf, mediaRef, type MediaFile } from '@/lib/media'
import type { SavedSite } from '@/lib/savedDrafts'
import { THEME_ART, artImages, isThemeImage, type ThemeArt } from '@/lib/themes'

export type PreviewDevice = 'desktop' | 'mobile'
/** What the area right of the app sidebar shows. */
export type EditorView =
  | 'editor'
  | 'media'
  | 'appearance'
  | 'providers'
  | 'leftnav'
  | 'usermenu'
  | 'language'
  | 'auth'
  | 'preloader'

/** Where a photo is used, for the Media library's "Used on" list. */
export interface MediaUse {
  /** Null for site-wide spots like the logo. */
  pageId: string | null
  page: string
  spot: string
  blockId?: string
}

export const SITE_PLACEHOLDER = "Casino's Name"

function firstBlockId(page: Page): string | null {
  // Prefer the banner so the editor opens on it, as the mock does.
  return (page.blocks.find((b) => b.type === 'carousel' || b.type === 'hero') ?? page.blocks[0])
    ?.id ?? null
}

export const usePageDraftStore = defineStore('pageDraft', () => {
  /** Empty until the user names the site; `siteLabel` falls back to the placeholder. */
  const site = ref('')
  const siteLabel = computed(() => site.value || SITE_PLACEHOLDER)
  const pages = ref<Page[]>(createSeedPages())
  const activePageId = ref(pages.value[0]!.id)
  /** Ids of pages whose draft differs from what is published. */
  const unpublished = reactive(new Set<string>([activePageId.value]))

  const page = computed(
    () => pages.value.find((p) => p.id === activePageId.value) ?? pages.value[0]!,
  )
  const blocks = computed(() => page.value.blocks)
  const hasUnpublishedChanges = computed(() => unpublished.has(page.value.id))

  const selectedBlockId = ref<string | null>(firstBlockId(page.value))
  /** Slide the inspector is editing, so the preview can jump to it and pause autoplay. */
  const focusedSlide = ref<number | null>(null)
  const device = ref<PreviewDevice>('desktop')
  /** Right-hand panel shows the widget library instead of the inspector. */
  const showWidgets = ref(false)
  /** Left-hand panel shows the page layout settings instead of the outline. */
  const showLayout = ref(false)
  /** Which site settings the left panel shows: the header (nav, logo, menu) or the footer. */
  const layoutSection = ref<'header' | 'footer'>('header')
  /** Edit mode: side panels and block highlights. Off shows just the site. */
  const editing = ref(true)
  const view = ref<EditorView>('editor')

  const selectedBlock = computed(
    () => blocks.value.find((b) => b.id === selectedBlockId.value) ?? null,
  )

  // Only an edit to the open page counts as a change; switching or adding pages does not.
  const snapshot = computed(() => JSON.stringify(page.value))
  watch([activePageId, snapshot], ([id, snap], [prevId, prevSnap]) => {
    if (id !== prevId || snap === prevSnap) return
    unpublished.add(id)
  })

  // Header and footer are shared by every page, so changing them changes every page.
  const siteLayout = reactive(defaultSiteLayout())
  watch(
    siteLayout,
    () => {
      pages.value.forEach((p) => unpublished.add(p.id))
    },
    { deep: true },
  )

  // Colors, font and button shape: site-wide too.
  const appearance = reactive(defaultAppearance())
  watch(appearance, () => pages.value.forEach((p) => unpublished.add(p.id)), { deep: true })

  /** Switched-on game providers, in display order (footer provider strip). */
  const providers = ref<string[]>(defaultProviders())
  watch(providers, () => pages.value.forEach((p) => unpublished.add(p.id)), { deep: true })

  /** Sportsbook settings (Providers & Sports → Sports). */
  const sports = reactive(defaultSports())
  watch(sports, () => pages.value.forEach((p) => unpublished.add(p.id)), { deep: true })

  /** The page made for a sportsbook, if it still exists. */
  function sportsbookPage(bookId: string) {
    return pages.value.find((p) => p.sportsbook === bookId)
  }

  // Every chosen sportsbook gets its own page (e.g. "Digitain Sports" at /digitain-sports),
  // with no widgets: the sportsbook itself fills it.
  // Unchoosing one doesn't delete its page here; the Sports tab asks first.
  watch(
    () => [...sports.books],
    (books) => {
      for (const id of books) {
        const book = sportsbookById(id)
        if (!book || sportsbookPage(id)) continue
        let slug = slugify(book.menuLabel)
        for (let n = 2; isSlugTaken(slug); n++) slug = `${slugify(book.menuLabel)}-${n}`
        const created = createPage({ name: book.menuLabel, slug, sportsbook: id, blocks: [] })
        pages.value.push(created)
        unpublished.add(created.id)
      }
    },
    { immediate: true },
  )

  /** Deletes a page (never the home page); the editor moves to the home page if it was open. */
  function removePage(id: string) {
    const target = pages.value.find((p) => p.id === id)
    if (!target || target.isHome) return
    pages.value = pages.value.filter((p) => p.id !== id)
    unpublished.delete(id)
    if (activePageId.value === id)
      openPage((pages.value.find((p) => p.isHome) ?? pages.value[0]!).id)
  }

  /**
   * The left navigation as players get it: Sports' sub-items are the chosen sportsbooks,
   * and Sports is hidden when Sports is switched off. Older saves mark no item as Sports,
   * so the one labelled "Sports" is used.
   */
  const siteMenu = computed((): MenuGroup[] => {
    const sportsItem = siteLayout.menu
      .flatMap((g) => g.items)
      .find((i) => i.id === sportsItemId.value)
    if (!sportsItem) return siteLayout.menu
    return siteLayout.menu.map((g) => ({
      ...g,
      items: g.items.map((item) =>
        item !== sportsItem
          ? item
          : {
              ...item,
              hidden: item.hidden || !sports.on,
              url: '',
              // No sportsbook chosen: players get Demo Sports (sample matches) instead.
              children: !sports.books.length
                ? [
                    <MenuLink>{
                      id: `${item.id}-demo`,
                      label: 'Demo Sports',
                      icon: '' as const,
                      iconUrl: '',
                      url: '',
                      mark: 'DM',
                      tile: '#475569',
                    },
                  ]
                : sports.books.flatMap((id) => {
                    const book = sportsbookById(id)
                    return book
                      ? [
                          <MenuLink>{
                            id: `${item.id}-${book.id}`,
                            label: book.menuLabel,
                            icon: '' as const,
                            iconUrl: '',
                            url: sportsbookPage(book.id)?.slug ?? '',
                            mark: book.mark,
                            tile: book.tile,
                          },
                        ]
                      : []
                  }),
            },
      ),
    }))
  })

  /** The Sports item in the left navigation, if there is one. */
  const sportsItemId = computed(() => {
    const items = siteLayout.menu.flatMap((g) => g.items)
    return (
      items.find((i) => i.role === 'sports') ??
      items.find((i) => i.label.trim().toLowerCase() === 'sports')
    )?.id
  })

  /** Whether this is the Sports item (or a copy of it, e.g. from `siteMenu`). */
  function isSportsItem(item: Pick<MenuItem, 'id'>) {
    return !!sportsItemId.value && item.id === sportsItemId.value
  }

  // ---- Media library: photos used by reference (media:<id>) from image fields ----
  const media = ref<MediaFile[]>([])
  watch(media, () => pages.value.forEach((p) => unpublished.add(p.id)), { deep: true })
  const mediaBytes = computed(() => media.value.reduce((sum, f) => sum + f.size, 0))

  /** An image field's value as something an <img> or CSS url() can show. */
  function resolveImage(url: string) {
    const id = mediaIdOf(url)
    if (id === null) return url
    return media.value.find((f) => f.id === id)?.dataUrl ?? ''
  }

  /**
   * A preset's art (lib/themes.ts, or an imported preset's own) into the site: logo, banner
   * images, card art, the VIP hero and left navigation icons. An earlier theme's art comes
   * out first; images uploaded here stay. A preset without art only takes the earlier
   * theme's out.
   */
  function applyThemeArt(presetId: string) {
    const imported = appearance.imported ?? []
    const art: Partial<ThemeArt> | undefined =
      THEME_ART[presetId] ?? imported.find((p) => p.id === presetId)?.art
    // Imported presets' art is theme art too, though it lives in the Media library.
    const importedArt = new Set(imported.flatMap((p) => artImages(p.art)))
    const isArt = (url: string) => isThemeImage(url) || importedArt.has(url)
    /** The field's new value: an upload stays; theme art is swapped for this theme's. */
    const put = (current: string | undefined, next: string | undefined) =>
      current && !isArt(current) ? current : (next ?? '')
    const banners = art?.banners ?? []
    const bannerAt = (i: number) => (banners.length ? banners[i % banners.length] : undefined)
    // Promotion cards take the theme's promotion art: the picture named for the offer (its
    // welcome or tournament art), else its promo-* pictures in turn (or every banner's, for
    // an imported preset, whose pictures have no names).
    const promoBanners = banners.filter((b) => /\/promo-[^/]*$/.test(b))
    const promoPool = promoBanners.length ? promoBanners : banners
    const promoArt = (title: string, i: number) => {
      const words = title.toLowerCase().split(/[^a-z]+/)
      const named = promoBanners.find((b) =>
        words.some((w) => w.length > 3 && b.endsWith(`/promo-${w}.webp`)),
      )
      return named ?? (promoPool.length ? promoPool[i % promoPool.length] : undefined)
    }
    siteLayout.logoUrl = put(siteLayout.logoUrl, art?.logo)
    let banner = 0
    for (const page of pages.value) {
      // A page with its own banner art (the Affiliate page) starts its banners with it.
      const pageBanner = art?.pageBanners?.[page.slug]
      for (const block of page.blocks) {
        if (block.type === 'hero') {
          block.image = put(block.image, pageBanner ?? bannerAt(banner++))
        } else if (block.type === 'carousel') {
          for (const [i, slide] of block.slides.entries()) {
            const next = pageBanner && i === 0 ? pageBanner : bannerAt(banner++)
            slide.backgroundImage = put(slide.backgroundImage, next)
            if (slide.mobileImage && isArt(slide.mobileImage)) slide.mobileImage = ''
          }
        } else if (block.type === 'cards') {
          for (const card of block.cards) {
            const image = put(card.image, art?.cards?.[card.title.trim()])
            if (image) card.image = image
            else delete card.image
          }
        } else if (block.type === 'affiliate') {
          const c = block.affiliate.content
          c.offers.forEach((o, i) => (o.image = put(o.image, art?.affiliate?.offers[i])))
          c.how.image = put(c.how.image, art?.affiliate?.how)
        } else if (block.type === 'vip') {
          const hero = block.vip.content.hero
          const image = put(hero.image, art?.vipHero)
          if (image) hero.image = image
          else delete hero.image
        } else if (block.type === 'promotions') {
          for (const [i, promo] of block.promotions.content.promos.entries())
            promo.image = put(promo.image, promoArt(promo.title, i))
        }
      }
    }
    // A promotion's detail page shows its card's picture in its banner.
    const promoImage = new Map(allPromos().map((p) => [p.id, p.image]))
    for (const page of pages.value)
      for (const block of page.blocks)
        if (block.type === 'promoDetail')
          block.detail.image = put(block.detail.image, promoImage.get(block.promoId) || undefined)
    for (const group of siteLayout.menu) {
      for (const item of group.items) {
        for (const x of [item, ...item.children]) {
          x.iconUrl = put(x.iconUrl, art?.icons?.[x.label.trim()])
        }
      }
    }
    // The install card takes the theme's look; a picture of the user's own stays.
    const ownArt = siteLayout.installLook.art && !isArt(siteLayout.installLook.art)
    siteLayout.installLook = {
      ...art?.install,
      ...(ownArt ? { art: siteLayout.installLook.art } : {}),
    }
    // So do the Feature Showcase strips and the Sign Up / Sign In modals.
    siteLayout.ctaLook = { ...art?.cta }
    siteLayout.cardLook = { ...art?.cardLook }
    siteLayout.pageGround = { ...art?.ground }
    siteLayout.authLook = { ...art?.auth }
    // The modals' wording follows the theme's, where it is still a default or a theme's.
    const defaults = defaultAuthModal().text
    for (const key of Object.keys(defaults) as AuthText[]) {
      const known = new Set([
        defaults[key],
        ...Object.values(THEME_ART).map((t) => t.auth?.copy?.[key]),
        ...imported.map((p) => p.art?.auth?.copy?.[key]),
      ])
      if (known.has(siteLayout.auth.text[key]))
        siteLayout.auth.text[key] = art?.auth?.copy?.[key] ?? defaults[key]
    }
  }

  function mediaById(id: string | null) {
    return id === null ? null : (media.value.find((f) => f.id === id) ?? null)
  }

  /** Adds photos read by `readPhoto`; refuses ones that would go over the storage limit. */
  function addMedia(file: Omit<MediaFile, 'id' | 'alt' | 'uploadedAt'>): MediaFile {
    if (mediaBytes.value + file.size > LIBRARY_LIMIT_BYTES) {
      throw new Error(`No room for ${file.name}: the library is full. Delete unused photos first.`)
    }
    const added: MediaFile = {
      ...file,
      id: uid('media'),
      alt: '',
      uploadedAt: new Date().toISOString(),
    }
    media.value.unshift(added)
    return added
  }

  /** New file for an existing photo: same id, so every field using it updates. */
  function replaceMedia(id: string, file: Omit<MediaFile, 'id' | 'alt' | 'uploadedAt'>) {
    const target = mediaById(id)
    if (!target) return
    if (mediaBytes.value - target.size + file.size > LIBRARY_LIMIT_BYTES) {
      throw new Error(`No room for ${file.name}: the library is full.`)
    }
    Object.assign(target, file, { uploadedAt: new Date().toISOString() })
  }

  /**
   * Image fields inside widgets other than banners and containers (card art, the VIP hero,
   * Affiliate and promotion art): where each is, its value, and how to clear it.
   */
  function widgetImages(b: Block): { spot: string; url: string | undefined; clear: () => void }[] {
    if (b.type === 'cards') {
      return b.cards.map((card) => ({
        spot: `${card.title || 'card'} image`,
        url: card.image,
        clear: () => delete card.image,
      }))
    }
    if (b.type === 'vip') {
      const hero = b.vip.content.hero
      return [{ spot: 'hero art', url: hero.image, clear: () => delete hero.image }]
    }
    if (b.type === 'affiliate') {
      const c = b.affiliate.content
      return [
        ...c.offers.map((o, i) => ({
          spot: `offer ${i + 1} art`,
          url: o.image,
          clear: () => (o.image = ''),
        })),
        { spot: 'How it works art', url: c.how.image, clear: () => (c.how.image = '') },
      ]
    }
    if (b.type === 'promotions') {
      return b.promotions.content.promos.map((promo) => ({
        spot: `${promo.title} image`,
        url: promo.image,
        clear: () => (promo.image = ''),
      }))
    }
    return []
  }

  /** Removes a photo and clears the fields that used it. */
  function deleteMedia(id: string) {
    const ref = mediaRef(id)
    media.value = media.value.filter((f) => f.id !== id)
    if (siteLayout.logoUrl === ref) siteLayout.logoUrl = ''
    for (const item of siteLayout.menu.flatMap((g) => g.items)) {
      if (item.iconUrl === ref) item.iconUrl = ''
      for (const child of item.children) if (child.iconUrl === ref) child.iconUrl = ''
    }
    for (const p of pages.value) {
      for (const b of p.blocks) {
        if (b.type === 'hero' && b.image === ref) b.image = ''
        if (b.type === 'carousel') {
          for (const slide of b.slides) {
            if (slide.backgroundImage === ref) slide.backgroundImage = ''
            if (slide.mobileImage === ref) slide.mobileImage = ''
          }
        }
        if (b.type === 'container') {
          for (const item of b.areas.flatMap((a) => a.items)) {
            if (item.kind === 'image' && item.image === ref) item.image = ''
          }
        }
        for (const field of widgetImages(b)) if (field.url === ref) field.clear()
      }
    }
  }

  /** Every image field using a photo, page by page. */
  function mediaUses(id: string): MediaUse[] {
    const ref = mediaRef(id)
    const uses: MediaUse[] = []
    if (siteLayout.logoUrl === ref) {
      uses.push({ pageId: null, page: 'All pages', spot: 'Header · logo image' })
    }
    for (const item of siteLayout.menu.flatMap((g) => g.items)) {
      if (item.iconUrl === ref) {
        uses.push({ pageId: null, page: 'All pages', spot: `Sidebar menu · ${item.label} icon` })
      }
      for (const child of item.children) {
        if (child.iconUrl === ref) {
          uses.push({
            pageId: null,
            page: 'All pages',
            spot: `Sidebar menu · ${item.label} › ${child.label} icon`,
          })
        }
      }
    }
    for (const p of pages.value) {
      for (const b of p.blocks) {
        if (b.type === 'container') {
          b.areas.forEach((area, ai) => {
            if (area.items.some((item) => item.kind === 'image' && item.image === ref)) {
              uses.push({
                pageId: p.id,
                page: p.name,
                spot: `${blockLabel(b)} · area ${ai + 1} image`,
                blockId: b.id,
              })
            }
          })
        }
        for (const field of widgetImages(b)) {
          if (field.url === ref) {
            uses.push({
              pageId: p.id,
              page: p.name,
              spot: `${blockLabel(b)} · ${field.spot}`,
              blockId: b.id,
            })
          }
        }
        if (b.type === 'hero' && b.image === ref)
          uses.push({ pageId: p.id, page: p.name, spot: `${blockLabel(b)} · image`, blockId: b.id })
        if (b.type !== 'carousel') continue
        b.slides.forEach((slide, i) => {
          for (const [field, what] of [
            ['backgroundImage', 'desktop image'],
            ['mobileImage', 'mobile image'],
          ] as const) {
            if (slide[field] === ref) {
              uses.push({
                pageId: p.id,
                page: p.name,
                spot: `${blockLabel(b)} · banner ${i + 1} ${what}`,
                blockId: b.id,
              })
            }
          }
        })
      }
    }
    return uses
  }

  // Selecting a block always brings the inspector back so it can be edited.
  function select(blockId: string | null) {
    selectedBlockId.value = blockId
    focusedSlide.value = null
    showWidgets.value = false
  }

  /** A Game Slider's game types: the Casino menu's sub-items, in menu order. */
  const casinoGameTypes = computed(() => {
    const casino = siteLayout.menu
      .flatMap((g) => g.items)
      .find((i) => i.label.trim().toLowerCase() === 'casino')
    return (casino?.children ?? [])
      .filter((c) => !c.hidden && !isCasinoExtra(c))
      .map((c) => c.label.trim())
  })

  /**
   * Sets a Game Slider's game type. Its title, operator category and Game Lobby follow:
   * "Slots" -> titled Slots, "See all" opens /section/slots (made if needed).
   */
  function setSliderGameType(sliderId: string, type: string) {
    const block = sliderBlock(sliderId)
    if (!block) return
    block.title = type
    block.slider.gameType = type
    block.slider.operatorGameCategories = [type]
    block.slider.redirectTo = ''
    createGameLobbyFor(sliderId)
  }

  /**
   * Puts a block right below the selected one, or at the end of the page. A new Game Slider
   * takes the first game type this page has no slider for yet, and comes with its Casino
   * Lobby (a Game Lobby page for "See all" and a place in the Main Lobby).
   */
  function insertBlock(block: Block) {
    const at = blocks.value.findIndex((b) => b.id === selectedBlockId.value)
    blocks.value.splice(at < 0 ? blocks.value.length : at + 1, 0, block)
    if (block.type === 'gameGrid') {
      const used = new Set(
        blocks.value.flatMap((b) =>
          b.type === 'gameGrid' && b.id !== block.id ? [b.slider.gameType] : [],
        ),
      )
      const types = casinoGameTypes.value
      setSliderGameType(block.id, types.find((t) => !used.has(t)) ?? types[0] ?? 'Casino')
      addToMainLobbies(block.id)
    }
    select(block.id)
  }

  /** Inserts a new widget right below the selected block, or at the end of the page. */
  function addWidget(type: Block['type']) {
    insertBlock(createBlock(type))
  }

  /** Adds a container with the settings picked in "Choose a container". */
  function addContainer(settings: ContainerSettings) {
    insertBlock(containerBlock(settings))
  }

  /** Adds text or an image at the end of one of a container's areas. */
  function addContainerItem(containerId: string, areaIndex: number, kind: 'text' | 'image') {
    const container = blockById(containerId)
    const area = container?.type === 'container' ? container.areas[areaIndex] : undefined
    area?.items.push(kind === 'text' ? makeTextItem() : makeImageItem())
  }

  /** Changes a container's layout; areas are added or merged to fit (see fitAreas). */
  function setContainerLayout(containerId: string, layout: ContainerSettings['layout']) {
    const container = blockById(containerId)
    if (container?.type !== 'container' || container.layout === layout) return
    container.layout = layout
    fitContainerAreas(container)
  }

  /** Appends a Game Slider to every Main Lobby's content (Main Lobby Content). */
  function addToMainLobbies(sliderId: string) {
    for (const p of pages.value)
      for (const b of p.blocks)
        if (
          b.type === 'casinoLobby' &&
          b.lobby.lobbyType === 'main' &&
          !b.lobby.lobbies.includes(sliderId)
        )
          b.lobby.lobbies.push(sliderId)
  }

  /** The VIP section picked in its inspector: outlined in the preview to find it. */
  const vipFocus = ref<VipSection | null>(null)
  /** The Promotions section picked in its inspector, outlined in the preview. */
  const promoFocus = ref<PromoSection | null>(null)
  /** The promotion card open in the inspector (picked there or in the preview). */
  const promoOpenId = ref<string | null>(null)
  /** The Affiliate section picked in its inspector, outlined in the preview. */
  const affFocus = ref<AffSection | null>(null)
  /** The Affiliate page as a signed-in player sees it (numbers, link, history). */
  const affSignedIn = ref(false)

  /** The open page's ?params in the preview, e.g. { tab: "slots" } on the Casino Lobby. */
  const pageParams = ref<Record<string, string>>({})

  function openPage(id: string, params: Record<string, string> = {}) {
    const target = pages.value.find((p) => p.id === id)
    if (!target) return
    pageParams.value = params
    if (activePageId.value === id) return
    activePageId.value = id
    select(firstBlockId(target))
  }

  /** Opens a link like "/casino-lobby?tab=slots" in the preview; false if no page has it. */
  function openUrl(url: string) {
    const { path, params } = splitUrl(url)
    const target = pages.value.find((p) => p.slug === path)
    if (!target) return false
    openPage(target.id, params)
    return true
  }

  /** The page with the Main Lobby: what the Casino menu and its tabs open. */
  const casinoLobbyPage = computed(() =>
    pages.value.find((p) =>
      p.blocks.some((b) => b.type === 'casinoLobby' && b.lobby.lobbyType === 'main'),
    ),
  )

  /** The Casino Lobby's tabs as links ("/casino-lobby?tab=slots"), one per Game Slider in it. */
  const casinoLobbyTabs = computed(() => {
    const page = casinoLobbyPage.value
    const lobby = page?.blocks.find((b) => b.type === 'casinoLobby' && b.lobby.lobbyType === 'main')
    if (!page || lobby?.type !== 'casinoLobby') return []
    return lobby.lobby.lobbies.flatMap((id) => {
      const s = sliderBlock(id)
      const label = s ? s.slider.gameLobbyTitle || s.title : ''
      return label ? [{ label, url: lobbyTabUrl(page.slug, label) }] : []
    })
  })

  /**
   * Moves a page to a new address and points every link at it there: menus, footer, the
   * User Menu, and widgets (banners, cards, "See all", images). Query strings are kept.
   */
  function renameSlug(from: string, to: string) {
    const page = pages.value.find((p) => p.slug === from)
    if (!page || isSlugTaken(to)) return
    page.slug = to
    const moved = (url: string) => {
      const { path } = splitUrl(url)
      return path === from ? to + url.slice(path.length) : url
    }
    for (const item of siteLayout.menu.flatMap((g) => g.items)) {
      item.url = moved(item.url)
      for (const c of item.children) c.url = moved(c.url)
    }
    for (const l of siteLayout.footerGroups.flatMap((g) => g.links)) l.url = moved(l.url)
    for (const x of siteLayout.userMenu.items) x.url = moved(x.url)
    for (const b of pages.value.flatMap((p) => p.blocks)) {
      if (b.type === 'carousel') for (const s of b.slides) s.ctaUrl = moved(s.ctaUrl)
      if (b.type === 'hero') b.ctaUrl = moved(b.ctaUrl)
      if (b.type === 'feature') b.ctaUrl = moved(b.ctaUrl)
      if (b.type === 'cards') for (const c of b.cards) c.ctaUrl = moved(c.ctaUrl)
      if (b.type === 'gameGrid') b.slider.redirectTo = moved(b.slider.redirectTo)
      if (b.type === 'promotions')
        for (const p of b.promotions.content.promos) p.page = moved(p.page)
      if (b.type === 'container') {
        for (const i of b.areas.flatMap((a) => a.items))
          if (i.kind === 'image') i.link = moved(i.link)
      }
    }
  }

  /** A block on any page, by id (Main Lobbies list their Game Sliders by id). */
  function blockById(id: string) {
    for (const p of pages.value) {
      const found = p.blocks.find((b) => b.id === id)
      if (found) return found
    }
    return undefined
  }

  /** A Game Slider on any page. */
  function sliderBlock(id: string) {
    const b = blockById(id)
    return b?.type === 'gameGrid' ? b : undefined
  }

  /** Game Sliders on every page, for picking a Main Lobby's content. */
  const gameSliders = computed(() =>
    pages.value.flatMap((p) =>
      p.blocks.flatMap((b) => (b.type === 'gameGrid' ? [{ block: b, page: p }] : [])),
    ),
  )

  function isSlugTaken(slug: string) {
    return pages.value.some((p) => p.slug === slug)
  }

  function addPage(name: string, slug: string) {
    const created = createPage({ name, slug })
    pages.value.push(created)
    unpublished.add(created.id)
    openPage(created.id)
  }

  /**
   * Points a Game Slider's "See all" at its category's Game Lobby page, making the page if needed.
   * Stays on the current page, so the slider stays selected.
   */
  function createGameLobbyFor(sliderId: string) {
    const slider = sliderBlock(sliderId)
    if (!slider) return
    const title = slider.slider.gameLobbyTitle.trim() || slider.title.trim() || 'Games'
    const base = sectionSlug(title)
    // That category already has its Game Lobby: link to it rather than make a second one.
    const existing = pages.value.find((p) => p.slug === base)
    if (existing && hasGameLobby(existing)) {
      slider.slider.redirectTo = base
      return
    }
    let slug = base
    for (let n = 2; isSlugTaken(slug); n++) slug = `${base}-${n}`
    const created = gameLobbyPage(title, slug)
    pages.value.push(created)
    unpublished.add(created.id)
    slider.slider.redirectTo = slug
    linkSectionPages()
  }

  /**
   * Menu and footer links with no page yet (blank, or a page since removed) open the Game
   * Lobby page of the same name when there is one: "Slots" -> /section/slots.
   */
  function linkSectionPages() {
    const links = [
      ...siteLayout.menu.flatMap((g) => g.items.flatMap((i) => [i, ...i.children])),
      ...siteLayout.footerGroups.flatMap((g) => g.links),
    ]
    for (const link of links) {
      if (link.url && isSlugTaken(splitUrl(link.url).path)) continue
      const slug = sectionSlug(link.label)
      if (isSlugTaken(slug)) link.url = slug
    }
    // Casino opens the Casino Lobby, and its sub-items the lobby on their tab
    // (/casino-lobby?tab=slots) rather than a Game Lobby page or nowhere.
    const lobby = casinoLobbyPage.value
    const casino = siteLayout.menu
      .flatMap((g) => g.items)
      .find((i) => i.label.trim().toLowerCase() === 'casino')
    if (!casino || !lobby) return
    if (!(casino.url && isSlugTaken(splitUrl(casino.url).path))) casino.url = lobby.slug
    for (const c of casino.children) {
      if (isCasinoExtra(c)) continue // Providers: the platform's page, not a lobby tab
      if (!c.url || c.url === sectionSlug(c.label) || !isSlugTaken(splitUrl(c.url).path)) {
        c.url = lobbyTabUrl(lobby.slug, c.label)
      }
    }
  }

  function isUnpublished(id: string) {
    return unpublished.has(id)
  }

  function duplicateBlock(index: number) {
    const source = blocks.value[index]
    if (!source) return
    const copy = cloneBlock(source)
    blocks.value.splice(index + 1, 0, copy)
    select(copy.id)
  }

  function removeBlock(index: number) {
    const [removed] = blocks.value.splice(index, 1)
    if (removed?.id === selectedBlockId.value) {
      select(blocks.value[index]?.id ?? blocks.value[index - 1]?.id ?? null)
    }
  }

  /** Moves a block to insertion point `toIndex`, counted before the block is removed. */
  function moveBlock(blockId: string, toIndex: number) {
    const fromIndex = blocks.value.findIndex((b) => b.id === blockId)
    if (fromIndex < 0) return
    const target = fromIndex < toIndex ? toIndex - 1 : toIndex
    if (target === fromIndex) return
    const [block] = blocks.value.splice(fromIndex, 1)
    blocks.value.splice(target, 0, block!)
  }

  /** Save stores the whole site, so every page counts as saved. */
  function publish() {
    unpublished.clear()
  }

  /** Plain copy of everything Save keeps. */
  function toSaved(): SavedSite {
    return JSON.parse(
      JSON.stringify({
        v: 1,
        savedAt: new Date().toISOString(),
        site: site.value,
        siteLayout,
        appearance,
        media: media.value,
        providers: providers.value,
        sports,
        pages: pages.value,
        homeHero: true,
        providersItem: true,
        current: page.value.slug,
      }),
    ) as SavedSite
  }

  /** Replaces the draft with saved work (opened from an editor URL with ?ref=…). */
  // ---- Casino sub-items and Game Sliders stay in step -------------------------------
  // The Casino menu's sub-items (Left Navigation) are the game categories. Each has a Game
  // Slider (on the home page), a Game Lobby page for "See all", a place in the Main Lobby,
  // and a link to the Casino Lobby on its tab. Adding, renaming, deleting or reordering a
  // sub-item does the same to the rest.

  /** The Casino menu item: the one opening the Casino Lobby, else the one called Casino. */
  function casinoMenuItem() {
    const items = siteLayout.menu.flatMap((g) => g.items)
    const lobby = casinoLobbyPage.value?.slug
    return (
      items.find((i) => lobby && splitUrl(i.url).path === lobby) ??
      items.find((i) => i.label.trim().toLowerCase() === 'casino')
    )
  }

  /** Sub-items as { id: label }, in order; a label being cleared keeps its last name. */
  let casinoNames: { id: string; label: string }[] = []
  /** Off while a save loads: its menu is taken as it is. */
  let syncCategories = true

  function casinoSnapshot() {
    const last = new Map(casinoNames.map((c) => [c.id, c.label]))
    // Providers opens the platform's providers page: a link, not a game category.
    return (casinoMenuItem()?.children ?? []).filter((c) => !isCasinoExtra(c)).map((c) => ({
      id: c.id,
      label: c.label.trim() || last.get(c.id) || '',
    }))
  }

  const slidersOf = (label: string) =>
    pages.value.flatMap((p) =>
      p.blocks.flatMap((b) => (b.type === 'gameGrid' && b.slider.gameType === label ? [b] : [])),
    )

  /** The Game Lobby page made for a category ("/section/slots"), if there is one. */
  const lobbyPageOf = (label: string) => {
    const p = pages.value.find((x) => x.slug === sectionSlug(label))
    return p && hasGameLobby(p) ? p : undefined
  }

  /** A new category: its Game Slider at the end of the home page's sliders, with the rest. */
  function addCategory(label: string, link: MenuLink) {
    const home = pages.value.find((p) => p.isHome)
    const lobby = casinoLobbyPage.value
    if (lobby) link.url = lobbyTabUrl(lobby.slug, label)
    if (!home || slidersOf(label).length) return
    const block = createBlock('gameGrid')
    const last = home.blocks.map((b) => b.type).lastIndexOf('gameGrid')
    home.blocks.splice(last < 0 ? home.blocks.length : last + 1, 0, block)
    setSliderGameType(block.id, label)
    addToMainLobbies(block.id)
  }

  /** A renamed category: its sliders, Game Lobby page (and address) and tab link follow. */
  function renameCategory(from: string, to: string, link: MenuLink) {
    for (const s of slidersOf(from)) {
      s.title = to
      s.slider.gameType = to
      s.slider.operatorGameCategories = s.slider.operatorGameCategories.map((c) =>
        c === from ? to : c,
      )
    }
    const page = lobbyPageOf(from)
    if (page && !isSlugTaken(sectionSlug(to))) {
      renameSlug(page.slug, sectionSlug(to))
      if (page.name === from) page.name = to
      for (const b of page.blocks) {
        if (b.type !== 'casinoLobby') continue
        if (b.title === from) b.title = to
        if (b.lobby.lobbyTitle === from) b.lobby.lobbyTitle = to
        if (b.lobby.gameType === from) b.lobby.gameType = to
        if (b.lobby.gameCategory === from) b.lobby.gameCategory = to
      }
    }
    const lobby = casinoLobbyPage.value
    if (lobby && link.url === lobbyTabUrl(lobby.slug, from)) link.url = lobbyTabUrl(lobby.slug, to)
  }

  /** A deleted category: its sliders and Game Lobby page go, and it leaves the Main Lobby. */
  function removeCategory(label: string) {
    const gone = new Set(slidersOf(label).map((s) => s.id))
    for (const p of pages.value) {
      p.blocks = p.blocks.filter((b) => !gone.has(b.id))
      for (const b of p.blocks) {
        if (b.type === 'casinoLobby')
          b.lobby.lobbies = b.lobby.lobbies.filter((id) => !gone.has(id))
      }
    }
    const page = lobbyPageOf(label)
    if (page) removePage(page.id)
  }

  /** Reordered categories: the Main Lobby and the home page's sliders take the menu's order. */
  function orderCategories(labels: string[]) {
    const rank = (b: Block | undefined) => {
      const i = b?.type === 'gameGrid' ? labels.indexOf(b.slider.gameType) : -1
      return i < 0 ? labels.length : i
    }
    for (const p of pages.value) {
      for (const b of p.blocks) {
        if (b.type === 'casinoLobby' && b.lobby.lobbyType === 'main') {
          b.lobby.lobbies = [...b.lobby.lobbies].sort(
            (x, y) => rank(sliderBlock(x)) - rank(sliderBlock(y)),
          )
        }
      }
    }
    const home = pages.value.find((p) => p.isHome)
    if (!home) return
    // The sliders keep their spots on the page; which slider sits in each follows the menu.
    const spots = home.blocks.flatMap((b, i) => (b.type === 'gameGrid' ? [i] : []))
    const sorted = spots.map((i) => home.blocks[i]!).sort((x, y) => rank(x) - rank(y))
    spots.forEach((at, k) => (home.blocks[at] = sorted[k]!))
  }

  watch(
    () => JSON.stringify(casinoSnapshot()),
    () => {
      const now = casinoSnapshot()
      if (!syncCategories) {
        casinoNames = now
        return
      }
      const before = new Map(casinoNames.map((c) => [c.id, c.label]))
      const links = new Map((casinoMenuItem()?.children ?? []).map((c) => [c.id, c]))
      for (const c of now) {
        const old = before.get(c.id)
        if (old === undefined) {
          if (c.label) addCategory(c.label, links.get(c.id)!)
        } else if (old !== c.label && c.label) renameCategory(old, c.label, links.get(c.id)!)
      }
      const kept = new Set(now.map((c) => c.id))
      for (const c of casinoNames) if (!kept.has(c.id) && c.label) removeCategory(c.label)
      const wasOrder = casinoNames.filter((c) => kept.has(c.id)).map((c) => c.id)
      const nowOrder = now.filter((c) => before.has(c.id)).map((c) => c.id)
      if (wasOrder.join() !== nowOrder.join()) orderCategories(now.map((c) => c.label))
      casinoNames = now
    },
  )
  casinoNames = casinoSnapshot()

  // ---- Promotion detail pages: every promotion card has one, under /promotions/ ----

  /** Every promotion card, on every Promotions widget. */
  const allPromos = (): Promotion[] =>
    pages.value.flatMap((p) =>
      p.blocks.flatMap((b) => (b.type === 'promotions' ? b.promotions.content.promos : [])),
    )

  /** The detail page made for a card, if there is one. */
  const promoPageOf = (id: string) =>
    pages.value.find((p) => p.blocks.some((b) => b.type === 'promoDetail' && b.promoId === id))

  /** Cards without a detail page get one at /promotions/<title>, and link to it. */
  function ensurePromoPages() {
    for (const promo of allPromos()) {
      const page = promoPageOf(promo.id)
      if (page) {
        promo.page = page.slug
        continue
      }
      const base = promoPageSlug(promo.title)
      let slug = base
      for (let n = 2; isSlugTaken(slug); n++) slug = `${base}-${n}`
      const created = promoDetailPage(promo, slug)
      pages.value.push(created)
      unpublished.add(created.id)
      promo.page = slug
    }
  }

  /** Cards as { id: title }; a title being cleared keeps its last name. */
  let promoNames: { id: string; title: string }[] = []
  /** Off while a save loads: its pages are taken as they are. */
  let syncPromos = true

  function promoSnapshot() {
    const last = new Map(promoNames.map((p) => [p.id, p.title]))
    return allPromos().map((p) => ({ id: p.id, title: p.title.trim() || last.get(p.id) || '' }))
  }

  /** A renamed card: its detail page's name, title and address follow (when not changed there). */
  function renamePromo(id: string, from: string, to: string) {
    const page = promoPageOf(id)
    if (!page) return
    if (page.name === from) page.name = to
    for (const b of page.blocks) {
      if (b.type !== 'promoDetail') continue
      if (b.title === from) b.title = to
      if (b.detail.title === from) b.detail.title = to
      for (const t of b.detail.tables) for (const r of t.rows) if (r.v === from) r.v = to
    }
    const slug = promoPageSlug(to)
    if (page.slug === promoPageSlug(from) && !isSlugTaken(slug)) renameSlug(page.slug, slug)
  }

  watch(
    () => JSON.stringify(promoSnapshot()),
    () => {
      const now = promoSnapshot()
      if (!syncPromos) {
        promoNames = now
        return
      }
      const before = new Map(promoNames.map((p) => [p.id, p.title]))
      for (const p of now) {
        const old = before.get(p.id)
        if (old !== undefined && old !== p.title && p.title) renamePromo(p.id, old, p.title)
      }
      if (now.some((p) => !before.has(p.id))) ensurePromoPages()
      const kept = new Set(now.map((p) => p.id))
      for (const p of promoNames) {
        const page = !kept.has(p.id) && promoPageOf(p.id)
        if (page) removePage(page.id)
      }
      promoNames = now
    },
  )
  ensurePromoPages()
  promoNames = promoSnapshot()

  async function loadSaved(saved: SavedSite) {
    syncCategories = false
    syncPromos = false
    reserveIds(JSON.stringify(saved))
    site.value = saved.site
    // Defaults first: older saves lack newer settings (footer groups, sidebar switches).
    Object.assign(siteLayout, defaultSiteLayout(), saved.siteLayout)
    // Older saves have no User Menu, or one missing newer fields.
    siteLayout.userMenu = normalizeUserMenu(saved.siteLayout?.userMenu)
    siteLayout.auth = normalizeAuthModal(saved.siteLayout?.auth)
    siteLayout.languages = normalizeLanguages(saved.siteLayout?.languages)
    siteLayout.installLook = { ...saved.siteLayout?.installLook }
    siteLayout.ctaLook = { ...saved.siteLayout?.ctaLook }
    siteLayout.cardLook = { ...saved.siteLayout?.cardLook }
    siteLayout.pageGround = { ...saved.siteLayout?.pageGround }
    siteLayout.authLook = { ...saved.siteLayout?.authLook }
    siteLayout.preloader = normalizePreloader(saved.siteLayout?.preloader)
    siteLayout.socials = normalizeSocials(saved.siteLayout?.socials)
    // Footer text left as the stand-in is ufo.game's footnotes now.
    if (siteLayout.footerText === PLACEHOLDER) siteLayout.footerText = FOOTER_ABOUT
    // The logo is always on the left now; drop the placement older saves carry.
    delete (siteLayout as { logoTop?: unknown }).logoTop
    Object.assign(appearance, normalizeAppearance(saved.appearance))
    media.value = Array.isArray(saved.media) ? saved.media : []
    // Older saves have no provider list: keep the defaults. Unknown ids are dropped.
    providers.value = Array.isArray(saved.providers)
      ? saved.providers.filter((id) => PROVIDERS.some((p) => p.id === id))
      : defaultProviders()
    Object.assign(sports, normalizeSports(saved.sports))
    // Older saves: Game Sliders with a few flat fields, or (briefly) Casino Lobby settings;
    // a Main Lobby saved as a slider becomes a Casino Lobby block.
    // Containers briefly held widgets; their text and pictures become the area's content.
    const migrateArea = (a: ContainerArea & { blocks?: Block[] }): ContainerArea => {
      const items = Array.isArray(a.items) ? a.items : []
      for (const w of a.blocks ?? []) {
        if (w.type === 'feature') items.push({ ...makeTextItem(), heading: w.title, body: w.body })
        if (w.type === 'cards') {
          for (const c of w.cards) items.push({ ...makeTextItem(), heading: c.title, body: c.body })
        }
        if (w.type === 'carousel') {
          for (const sl of w.slides) {
            if (sl.backgroundImage)
              items.push({ ...makeImageItem(), image: sl.backgroundImage, link: sl.ctaUrl })
          }
        }
      }
      return { id: a.id, title: a.title, items }
    }
    const migrate = (b: Block): Block => {
      const old = b as Block & { lobby?: Partial<LobbySettings> }
      if (b.type === 'gameGrid' && old.lobby?.lobbyType === 'main') {
        return {
          id: b.id,
          type: 'casinoLobby',
          label: 'Casino Lobby',
          title: b.title,
          games: b.games,
          lobby: normalizeLobby(old.lobby),
        }
      }
      if (b.type === 'gameGrid') {
        const slider = normalizeSlider(b as never)
        delete old.lobby
        // The title now follows the game type; older saves set the title, so it wins.
        if (b.title.trim()) slider.gameType = b.title.trim()
        return { ...b, slider }
      }
      if (b.type === 'casinoLobby') return { ...b, lobby: normalizeLobby(b.lobby) }
      // A Hero Banner saved while it was a list of banners (or a Banner Rotator renamed Hero
      // Banner) is one banner: its first.
      const withSlides = b as Block & { slides?: Slide[] }
      if ((b.type === 'hero' && withSlides.slides) || (b.type === 'carousel' && b.label === 'Hero Banner')) {
        const first = withSlides.slides?.[0]
        return {
          ...heroBlock({
            ...(first?.title ? { title: first.title } : {}),
            image: first?.backgroundImage ?? '',
            ...(first?.ctaUrl && first.ctaUrl !== '/' ? { ctaUrl: first.ctaUrl } : {}),
          }),
          id: b.id,
        }
      }
      // Banner Rotator (once Banner Carousel): its banners gained the CMS's fields.
      if (b.type === 'carousel')
        return {
          ...b,
          label: b.label === 'Banner Carousel' ? 'Banner Rotator' : b.label,
          slides: b.slides.map(normalizeSlide),
        }
      if (b.type === 'vip') return { ...b, vip: normalizeVip(b.vip) }
      if (b.type === 'promotions') return { ...b, promotions: normalizePromotions(b.promotions) }
      if (b.type === 'affiliate') return { ...b, affiliate: normalizeAffiliate(b.affiliate) }
      if (b.type === 'provablyFair')
        return { ...b, pf: normalizePf(b.pf, b.pf?.heading ?? b.title) }
      if (b.type === 'promoDetail')
        return {
          ...b,
          detail: normalizePromoDetail(b.detail, { title: b.title, text: '', color: '#14545a' }),
        }
      // Containers: their areas' widgets get the same updates, and areas fit the layout.
      if (b.type === 'container') {
        const c = { ...b, areas: b.areas.map(migrateArea) }
        // Layouts no longer offered (the sidebar ones) become 2 columns.
        if (!CONTAINER_LAYOUTS.some((l) => l.id === c.layout)) c.layout = 'two'
        fitContainerAreas(c)
        return c
      }
      return b
    }
    for (const p of saved.pages) p.blocks = p.blocks.map(migrate)
    pages.value = saved.pages
    // The VIP Club page is a default page: older saves get it.
    if (!pages.value.some((p) => p.blocks.some((b) => b.type === 'vip'))) {
      const slug = isSlugTaken(VIP_SLUG) ? `${VIP_SLUG}-club` : VIP_SLUG
      if (!isSlugTaken(slug)) pages.value.push(vipPage(slug))
    }
    // Older saves get the Promotions widget on their Promotions page, or a Promotions page of
    // their own.
    if (!pages.value.some((p) => p.blocks.some((b) => b.type === 'promotions'))) {
      const block = promotionsBlock()
      const page = pages.value.find((p) => p.slug === PROMOTIONS_SLUG)
      if (page) page.blocks.push(block)
      else
        pages.value.push(createPage({ name: 'Promotions', slug: PROMOTIONS_SLUG, blocks: [block] }))
    }
    // The Affiliate page is a default page: older saves get it, and their Affiliate links
    // with nowhere to go open it.
    if (!pages.value.some((p) => p.blocks.some((b) => b.type === 'affiliate'))) {
      const slug = isSlugTaken(AFFILIATE_SLUG) ? `${AFFILIATE_SLUG}-programme` : AFFILIATE_SLUG
      if (!isSlugTaken(slug)) {
        pages.value.push(affiliatePage(slug))
        const items = [
          ...siteLayout.menu.flatMap((g) => g.items),
          ...siteLayout.footerGroups.flatMap((g) => g.links),
        ]
        for (const x of items) if (x.label.trim() === 'Affiliate' && !x.url) x.url = slug
      }
    }
    // The Provably Fair pages are default pages: older saves get them, and their links with
    // nowhere to go (Provably Fair, FAQ, Privacy Policy…) open them.
    if (!pages.value.some((p) => p.blocks.some((b) => b.type === 'provablyFair'))) {
      const added = provablyFairPages().filter((p) => !isSlugTaken(p.slug))
      pages.value.push(...added)
      const items = [
        ...siteLayout.menu.flatMap((g) => g.items),
        ...siteLayout.footerGroups.flatMap((g) => g.links),
      ]
      for (const x of items) {
        if (x.url) continue
        const label = x.label.trim().toLowerCase()
        if (label === 'provably fair') x.url = pfSlug('faq')
        else x.url = added.find((p) => p.name.toLowerCase() === label)?.slug ?? ''
      }
    }
    // Casino ends with a Providers sub-item (the platform's providers page); saves made before
    // get it once, unless Casino already links there.
    const casinoItem = casinoMenuItem()
    if (!saved.providersItem && casinoItem && !casinoItem.children.some(isCasinoExtra))
      casinoItem.children.push(makeMenuLink('Providers', 'providers', PROVIDERS_SLUG))
    // The Promotions item's sub-items were once three generic bonuses; they're the promotions'
    // own pages now (Welcome Package, Level Up Bonus, Weekly Cashback).
    const OLD_PROMO_LINKS = 'Casino Bonus|Sports Bonus|Sign-up Bonus'
    for (const item of siteLayout.menu.flatMap((g) => g.items)) {
      if (item.children.map((c) => c.label).join('|') !== OLD_PROMO_LINKS) continue
      item.children = PROMOTIONS_MENU.map(([label, icon, url]) => makeMenuLink(label, icon, url))
    }
    // The Promotions item opens the Promotions page; older saves left it without a link.
    for (const item of siteLayout.menu.flatMap((g) => g.items))
      if (item.label.trim() === 'Promotions' && !item.url.trim()) item.url = PROMOTIONS_SLUG
    // The home page has no App Download strip any more (one never filled in goes), and
    // Feature Showcase strips' stand-in text is the Figma CTA Strip's.
    const home0 = pages.value.find((p) => p.isHome)
    if (home0)
      home0.blocks = home0.blocks.filter(
        (b) =>
          !(
            b.type === 'feature' &&
            b.label === 'App Download' &&
            [b.title, b.body, b.ctaText].every((t) => t === PLACEHOLDER)
          ),
      )
    for (const b of pages.value.flatMap((p) => p.blocks)) {
      if (b.type !== 'feature') continue
      if (b.title === PLACEHOLDER) b.title = FEATURE_TITLE
      if (b.body === PLACEHOLDER) b.body = FEATURE_BODY
      if (b.ctaText === PLACEHOLDER) b.ctaText = FEATURE_CTA
    }
    // The Casino and Sports cards' stand-in text and button text are ufo.game's now.
    const CARD_TEXT: Record<string, string> = { Casino: CASINO_CARD_TEXT, Sports: SPORTS_CARD_TEXT }
    const CARD_CTA: Record<string, string> = { Casino: CASINO_CARD_CTA, Sports: SPORTS_CARD_CTA }
    for (const b of pages.value.flatMap((p) => p.blocks)) {
      if (b.type !== 'cards') continue
      for (const c of b.cards) {
        const text = CARD_TEXT[c.title.trim()]
        if (text && c.body === PLACEHOLDER) c.body = text
        const cta = CARD_CTA[c.title.trim()]
        if (cta && c.ctaText === PLACEHOLDER) c.ctaText = cta
      }
    }
    // The home page opens with a Hero Banner, as ufo.game's: in saves made before, its Banner
    // Rotator becomes one (with its first banner's title and image), once.
    const home = pages.value.find((p) => p.isHome)
    const rotator = home?.blocks.findIndex((b) => b.type === 'carousel') ?? -1
    if (home && !saved.homeHero && rotator >= 0) {
      const b = home.blocks[rotator] as Extract<Block, { type: 'carousel' }>
      const first = b.slides[0]
      if (home.blocks.some((x) => x.type === 'hero')) home.blocks.splice(rotator, 1)
      else
        home.blocks[rotator] = {
          ...heroBlock({
            ...(first?.title ? { title: first.title } : {}),
            image: first?.backgroundImage ?? '',
          }),
          id: b.id,
        }
    }
    // The Promotions page's banner is a Hero Banner above the widget (it once was a section
    // of the widget): a page without one gets one.
    for (const page of pages.value) {
      const i = page.blocks.findIndex((b) => b.type === 'promotions')
      if (i >= 0 && !page.blocks.slice(0, i).some((b) => b.type === 'carousel' || b.type === 'hero')) {
        page.blocks.splice(i, 0, promotionsBanner())
      }
    }
    // The Casino Lobby moved from /casino to /casino-lobby; its links move with it.
    if (casinoLobbyPage.value?.slug === '/casino') renameSlug('/casino', CASINO_LOBBY_SLUG)
    // Sliders saved before each came with a Game Lobby get their own, and menu links with
    // nowhere to go open those pages.
    for (const g of gameSliders.value) {
      if (!g.block.slider.redirectTo) createGameLobbyFor(g.block.id)
    }
    linkSectionPages()
    openPage((pages.value.find((p) => p.slug === saved.current) ?? pages.value[0]!).id)
    // Loading trips the change watchers; nothing here is an unsaved edit.
    await nextTick()
    unpublished.clear()
    casinoNames = casinoSnapshot()
    syncCategories = true
    // Promotion cards saved without a detail page get one.
    ensurePromoPages()
    promoNames = promoSnapshot()
    syncPromos = true
  }

  return {
    site,
    siteLabel,
    siteLayout,
    pages,
    activePageId,
    page,
    blocks,
    selectedBlockId,
    selectedBlock,
    focusedSlide,
    device,
    hasUnpublishedChanges,
    showWidgets,
    showLayout,
    layoutSection,
    editing,
    view,
    appearance,
    media,
    providers,
    sports,
    siteMenu,
    isSportsItem,
    mediaBytes,
    resolveImage,
    applyThemeArt,
    mediaById,
    addMedia,
    replaceMedia,
    deleteMedia,
    mediaUses,
    select,
    addWidget,
    openPage,
    openUrl,
    vipFocus,
    promoFocus,
    promoOpenId,
    affFocus,
    affSignedIn,
    pageParams,
    casinoLobbyPage,
    casinoLobbyTabs,
    renameSlug,
    isSlugTaken,
    addPage,
    addContainer,
    addContainerItem,
    setContainerLayout,
    casinoGameTypes,
    setSliderGameType,
    createGameLobbyFor,
    removePage,
    blockById,
    sliderBlock,
    gameSliders,
    sportsbookPage,
    isUnpublished,
    duplicateBlock,
    removeBlock,
    moveBlock,
    publish,
    toSaved,
    loadSaved,
  }
})

// Without this, editing this file during `pnpm dev` leaves open tabs running the
// old store (missing new actions) until a full reload.
if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(usePageDraftStore, import.meta.hot))
}

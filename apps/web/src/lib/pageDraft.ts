import { defaultLobby, type LobbySettings, type LobbyType } from '@/lib/lobby'
import { defaultSlider, type SliderSettings } from '@/lib/slider'
import { defaultUserMenu, type UserMenu } from '@/lib/userMenu'
import { defaultAuthModal, type AuthLook, type AuthModal } from '@/lib/authModal'
import { defaultPreloader, type Preloader } from '@/lib/preloader'
import { defaultLanguages, type SiteLanguages } from '@/lib/languages'
import { VIP_SLUG, defaultVip, type VipSettings } from '@/lib/vip'
import {
  PROMOTIONS_SLUG,
  defaultPromoDetail,
  promoPageSlug,
  defaultPromotions,
  type PromoDetail,
  type PromoSettings,
  type Promotion,
} from '@/lib/promotions'
import { AFFILIATE_SLUG, defaultAffiliate, type AffSettings } from '@/lib/affiliate'
import { defaultContainerSettings, layoutOption, type ContainerSettings } from '@/lib/container'
import { PF_GROUP_TITLE, PF_PAGES, defaultPf, pfSlug, type PfSettings } from '@/lib/provablyFair'
import { defaultSocials, type SocialLink } from '@/lib/socials'
import type { IconName } from '@/components/AppIcon.vue'

export type BannerLinkType = 'internal' | 'external'
export type BannerTarget = 'parent' | 'new'

/** One Banner Rotator banner, with the CMS's Edit Banner fields. */
export interface Slide {
  id: string
  title: string
  /** Where the banner links: a page slug (internal) or a full address (external). */
  ctaUrl: string
  /** The desktop image. */
  backgroundImage: string
  /** '' = the desktop image. */
  mobileImage: string
  /** The link's title attribute (tooltip). */
  linkTitle: string
  linkType: BannerLinkType
  urlParams: string
  targetWindow: BannerTarget
  /** Publishing window, as `YYYY-MM-DDTHH:MM` (a datetime-local value); '' = open-ended. */
  publishStart: string
  publishEnd: string
}

export interface Game {
  id: string
  name: string
  from: string
  to: string
}

export interface Card {
  id: string
  title: string
  body: string
  ctaText: string
  ctaUrl: string
  from: string
  to: string
  /** Art shown on the card (a theme image or media:<id>); none shows the colour glow. */
  image?: string
}

export type CardColumns = 2 | 3 | 4

export type Block =
  | { id: string; type: 'marquee'; label: string; items: string[] }
  /** Banner Rotator: the platform's own banner widget, drawn by it from these banners. */
  | { id: string; type: 'carousel'; label: string; slides: Slide[] }
  /**
   * Hero Banner: one banner, as ufo.game's home page has it (home-page-hero-container): a
   * headline and a button on a background image. Sent as a Container widget with its HTML.
   */
  | {
      id: string
      type: 'hero'
      label: string
      title: string
      ctaText: string
      /** A page of the site, or #/register (the platform's Sign Up form). */
      ctaUrl: string
      /** The background image (a Media library photo or a theme's art); '' for none. */
      image: string
    }
  | {
      id: string
      type: 'gameGrid'
      label: string
      title: string
      games: Game[]
      /** Game Slider settings (display switches, See all target, sorting, games). */
      slider: SliderSettings
    }
  /** Casino Lobby: a Main Lobby (several Game Sliders) or a Game Lobby (one game type). */
  | {
      id: string
      type: 'casinoLobby'
      label: string
      title: string
      /** Sample tiles for a Game Lobby's grid in the preview. */
      games: Game[]
      lobby: LobbySettings
    }
  | {
      id: string
      type: 'feature'
      label: string
      title: string
      body: string
      ctaText: string
      ctaUrl: string
    }
  | { id: string; type: 'cards'; label: string; title: string; columns: CardColumns; cards: Card[] }
  /** Strip of recent wins (game, hidden player, amount), filterable by All / Slots / Live. */
  | { id: string; type: 'bigWins'; label: string; title: string }
  /** The VIP Club page: levels, benefits, how it works, questions (sections in order). */
  | { id: string; type: 'vip'; label: string; title: string; vip: VipSettings }
  /** The Promotions page: banner, promotion cards, how to claim, terms (sections in order). */
  | {
      id: string
      type: 'promotions'
      label: string
      title: string
      promotions: PromoSettings
    }
  /** A promotion's detail page (/promotions/…): banner, condition tables, notes, button. */
  | {
      id: string
      type: 'promoDetail'
      label: string
      title: string
      /** The promotion card it belongs to. */
      promoId: string
      detail: PromoDetail
    }
  /** The Affiliate page: offers, how it works, join banner, and the signed-in dashboard. */
  | { id: string; type: 'affiliate'; label: string; title: string; affiliate: AffSettings }
  /** A Provably Fair page: the category's name and menu, then the FAQ or a policy's text. */
  | { id: string; type: 'provablyFair'; label: string; title: string; pf: PfSettings }
  /** Holds other widgets in areas: columns, grids, tabs, a carousel or an accordion. */
  | ({
      id: string
      type: 'container'
      label: string
      title: string
      areas: ContainerArea[]
    } & ContainerSettings)

/** One area of a container: its content, top to bottom. Tabs and accordions show `title`. */
export interface ContainerArea {
  id: string
  title: string
  items: ContainerItem[]
}

/** What an area holds: text (a heading and/or a paragraph) or an image. */
export type ContainerItem =
  | { id: string; kind: 'text'; heading: string; body: string }
  | {
      id: string
      kind: 'image'
      /** A Media library photo (media:<id>) or a pasted link; '' until one is chosen. */
      image: string
      alt: string
      /** Page slug the image opens; '' for none. */
      link: string
    }

export function makeTextItem(): Extract<ContainerItem, { kind: 'text' }> {
  return { id: uid('item'), kind: 'text', heading: PLACEHOLDER, body: PLACEHOLDER }
}

export function makeImageItem(): Extract<ContainerItem, { kind: 'image' }> {
  return { id: uid('item'), kind: 'image', image: '', alt: '', link: '' }
}

/** Icons a sidebar menu item can use (names from AppIcon). */
export const MENU_ICONS = [
  { value: 'spade', label: 'Cards' },
  { value: 'ball', label: 'Ball' },
  { value: 'percent', label: 'Percent' },
  { value: 'crown', label: 'Crown' },
  { value: 'gift', label: 'Gift' },
  { value: 'users', label: 'People' },
  { value: 'scale', label: 'Scale' },
  { value: 'shield', label: 'Shield' },
  { value: 'headset', label: 'Headset' },
  { value: 'globe', label: 'Globe' },
  { value: 'star', label: 'Star' },
  { value: 'flame', label: 'Flame' },
  { value: 'dice', label: 'Dice' },
  { value: 'trophy', label: 'Trophy' },
  { value: 'tv', label: 'TV' },
  { value: 'zap', label: 'Lightning' },
  { value: 'sparkles', label: 'Sparkles' },
  { value: 'book', label: 'Book' },
  { value: 'ticket', label: 'Ticket' },
  { value: 'heart', label: 'Heart' },
  { value: 'providers', label: 'Providers' },
] as const

export type MenuIcon = (typeof MENU_ICONS)[number]['value']

export interface MenuLink {
  id: string
  label: string
  /** Default icon, used until one is uploaded; '' for none. */
  icon: MenuIcon | ''
  /** Icon image from the Media library (media:<id>; older saves: a data: URL); '' to use `icon`. */
  iconUrl: string
  /** Page slug the link opens; '' for none. */
  url: string
  /** Left out of the site (kept in the editor to bring back). */
  hidden?: boolean
  /** Sportsbook sub-items (added under Sports from Providers & Sports) draw a logo tile. */
  mark?: string
  tile?: string
}

export interface MenuItem {
  id: string
  label: string
  /** Default icon, used until one is uploaded; '' for none. */
  icon: MenuIcon | ''
  /** Icon image from the Media library (media:<id>; older saves: a data: URL); '' to use `icon`. */
  iconUrl: string
  /** Page slug the item opens when it has no sub-links; '' for none. */
  url: string
  /** Sub-links shown when the item is expanded; empty means a plain link. */
  children: MenuLink[]
  /** Left out of the site (kept in the editor to bring back). */
  hidden?: boolean
  /** 'sports': its sub-items are the sportsbooks chosen in Providers & Sports. */
  role?: 'sports'
}

/** One card of items in the sidebar. */
export interface MenuGroup {
  id: string
  /** What the group is for (Categories, Feature…); names its menu widget in the export. */
  name?: string
  items: MenuItem[]
}

/** A link in a footer group. */
export interface FooterLink {
  id: string
  label: string
  /** Page slug the link opens; '' for none. */
  url: string
}

/** One titled column of links in the footer (Casino, Sports, Promo…). */
export interface FooterGroup {
  id: string
  title: string
  links: FooterLink[]
}

/** Site chrome shared by every page, so the header and footer match across pages. */
export interface SiteLayout {
  /** Image URL (or uploaded data: URL) for the logo; empty shows the "Logo Here" placeholder. */
  logoUrl: string
  showFooter: boolean
  /** The footnotes' left column, under the logo: paragraphs, a blank line between them. */
  footerText: string
  /** The footnotes' right column, under the licence seal: the operator and licence. */
  footerLegal: string
  /** The licence seal above the right column (a Media library photo); '' for none. */
  licenseLogo: string
  /** Footer link columns, left to right. */
  footerGroups: FooterGroup[]
  /** The footer's Join Our Community buttons (Facebook, TikTok, X, LinkedIn). */
  socials: SocialLink[]
  /** Left navigation (the sidebar menu) on every page. */
  showSidebar: boolean
  /** "Install <site>" card at the bottom of the sidebar. */
  showInstall: boolean
  /** The install card's theme look (picture, background tile, title); {} for the plain card. */
  installLook: InstallLook
  /** The Feature Showcase strips' theme look (Figma's CTA Strip); {} for the plain strip. */
  ctaLook: CtaLook
  /** The big category cards' look (Casino, Sports), from the theme. */
  cardLook: CardLook
  /** The theme's picture behind the top of every page (see PageGround). */
  pageGround?: PageGround
  /** Sidebar menu groups (cards), top to bottom. */
  menu: MenuGroup[]
  /** The menu a signed-in player opens from their profile icon. */
  userMenu: UserMenu
  /** The Sign Up and Sign In modals (Register / Sign Up). */
  auth: AuthModal
  /** The modals' look, from the theme (empty: the platform's own). */
  authLook: AuthLook
  /** The screen that covers the site while it loads. */
  preloader: Preloader
  /** Languages players can use, the default one, and the top bar's switcher. */
  languages: SiteLanguages
}

/**
 * The footer's footnotes, as on ufo.game: what the site is and the notices players agree to
 * (left), then who operates it and under which licence (right). {site} is the site's name;
 * [brackets] are the operator's own details.
 */
export const FOOTER_ABOUT = [
  'The ultimate gaming destination, trusted by players worldwide. We bring bold entertainment, cutting edge experiences, and a thriving community together for non-stop thrills. Play, win and stay untamed.',
  'Your use of and access to {site} signifies that you fully understand and agree to be legally bound by the contents of our Terms of Service and Responsible Gaming Policy.',
  'Crypto trading is not gambling by definition, therefore it is not covered by our gaming license.',
].join('\n\n')

export const FOOTER_LEGAL = [
  'Operated by [Company Name], a limited liability company registered in [Country] with company registration number [Registration Number], with registered address at [Registered Address]. {site} is licensed and regulated by [Regulator] and operates under License No. [License Number].',
  '{site} has passed all regulatory compliance and is legally authorized to conduct gaming operations for any and all games of chance and wagering.',
].join('\n\n')

/** Footnote text as paragraphs, with the site's name for {site}. */
export function footnoteParagraphs(text: string, site: string) {
  return text
    .split(/\n\s*\n/)
    .map((x) => x.trim().replaceAll('{site}', site))
    .filter(Boolean)
}

/**
 * A theme's install card, as its Figma template's Install Banner: a picture standing out
 * above the card's right side, a background tile, and the title's color and font.
 */
export interface InstallLook {
  /** The picture on the right (a phone, say); it stands out above the card. Its box (px; 78 x
   *  110, 18 above the card and 2 from its right edge when unset). */
  art?: string
  artWidth?: number
  artHeight?: number
  artTop?: number
  artRight?: number
  /** A picture behind the card, faint: a tile, or stretched over the card (`patternFit`). */
  pattern?: string
  /** Light mode's own picture, when it has one (a scene shaded in Light's color). */
  patternLight?: string
  patternFit?: 'tile' | 'stretch'
  /** A tile's width (px; 512 when unset). */
  patternSize?: number
  /** How faint the picture is (0 to 1), in Dark and Light mode; 0.3 and 0.12 when unset. */
  patternOpacity?: number
  patternOpacityLight?: number
  /** The card's own color and edge (CSS colors), in Dark and Light mode; the theme's card
   *  color and a button-colored edge when unset. */
  background?: string
  backgroundLight?: string
  edge?: string
  edgeLight?: string
  /** The glow's color, where it sits (a radial-gradient shape: "39% 133% at 84% 50%") and how
   *  strong it is ("26%"). */
  glow?: string
  glowShape?: string
  glowStrength?: string
  /** No soft shade from the top-left corner. */
  noShade?: boolean
  /** The title's color: a color, or a gradient (painted into the letters). */
  title?: string
  /** The title's color in Light mode. */
  titleLight?: string
  /** The title's outline ("1px #000006", drawn outside the letters; 1px #000006 when unset)
   *  and shadow ("x y blur color": "0 3px 0 #021111"), in Dark and Light mode; "none" for
   *  none. Light mode keeps Dark's outline and has no shadow unless set. */
  titleStroke?: string
  titleStrokeLight?: string
  titleShadow?: string
  titleShadowLight?: string
  /** The title's size and line height in px, weight (400 when unset), and capitals only. */
  titleWeight?: number
  titleSize?: number
  titleLine?: number
  titleUpper?: boolean
  /** The title's Google font ("Sancreek"). */
  font?: string
  /** The card's padding (CSS), beside the picture. */
  padding?: string
}

/**
 * A theme's Feature Showcase, as its Figma template's CTA Strip: a picture behind it darkened
 * from the left (`shade`), a display-font title with an outline, a line of text, a picture
 * popping out above it on the right, and the theme's button. Colors are CSS values.
 */
/**
 * A theme's big category cards (Casino, Sports), as its Figma Feature Card: each card's scene
 * behind it, shaded from the left in the card's color, the theme's pattern faint over it, a
 * shade from the top-left and a glow from the right, the theme's edge and its tertiary button.
 * Colors are CSS values; the …Light ones are Light mode's.
 */
export interface CardLook {
  /** The scene behind each card, by card title ("Casino", "Sports"), and which part of it
   *  shows (a CSS background-position). */
  scenes?: Record<string, string>
  scenePosition?: string
  /** The card's own color in both modes (a theme whose cards stay dark in Light mode), the
   *  shade over its scene from the left (a CSS gradient; the card's color fading out when
   *  unset), whether it has the shade from the top-left (yes when unset), its shadow (a
   *  box-shadow) and its text's color in both modes. */
  base?: string
  shade?: string
  topShade?: boolean
  shadow?: string
  text?: string
  /** The title: color (a gradient works), Google font, size and line height (px), letter
   *  spacing, capitals, outline ("2px #0e6e78", outside the letters) and shadow. */
  title?: string
  titleFont?: string
  titleSize?: number
  titleLine?: number
  titleSpacing?: string
  titleUpper?: boolean
  titleStroke?: string
  titleShadow?: string
  /** The illustration pops out of the card (above and below it) at its own size: height and
   *  top (px) with artWidth and artRight; otherwise it is cut to the card. */
  popOut?: boolean
  artHeight?: number
  artTop?: number
  /** The button's shadow (a box-shadow). */
  buttonShadow?: string
  /** A picture over the scene (the theme's pattern): stretched over the card, or tiled
   *  `patternSize` px wide; how see-through (0–1) in Dark and Light mode. */
  pattern?: string
  patternFit?: 'cover' | 'tile'
  patternSize?: number
  patternOpacity?: number
  patternOpacityLight?: number
  /** The illustration's width and its distance from the card's right edge (px; 254 and 6
   *  when unset). It is cut to the card's height. */
  artWidth?: number
  artRight?: number
  /** The glow from the right's color (in Dark, and in Light when it differs), and the card's
   *  edge. */
  glow?: string
  glowLight?: string
  edge?: string
  edgeLight?: string
  /** The button (the theme's tertiary button): background, edge, text. */
  button?: string
  buttonEdge?: string
  buttonEdgeLight?: string
  buttonText?: string
}

/**
 * A theme's page background, as its Figma templates' "First Fold Ground": a picture behind the
 * top of every page, fading into the page color, drawn by the site's ::before (as ufo.game's
 * .home-page-content::before). Its picture in Dark and Light mode, and its height (px).
 */
export interface PageGround {
  dark?: string
  light?: string
  height?: number
}

export interface CtaLook {
  /** The picture behind the strip: stretched to cover it, or a tile `backgroundSize` wide. */
  background?: string
  backgroundFit?: 'cover' | 'tile'
  backgroundSize?: number
  backgroundOpacity?: number
  /** The strip's own color, and the gradient over its picture ("linear-gradient(90deg, …)"). */
  base?: string
  shade?: string
  /** The edge, in Dark and Light mode, and the shadow under the strip (a box-shadow). */
  edge?: string
  edgeLight?: string
  shadow?: string
  /** The title: color (a gradient works), outline ("2px #0e6e78") and shadow ("0 3px 0 #000"),
   *  size and line height (px), letter spacing (CSS), capitals only, Google font. */
  title?: string
  titleStroke?: string
  titleShadow?: string
  titleSize?: number
  titleLine?: number
  titleSpacing?: string
  titleUpper?: boolean
  /** The title's weight (400 when unset). */
  titleWeight?: number
  font?: string
  /** The line under the title. */
  text?: string
  /** The button: background (a gradient works), text color and weight, edge (Dark, Light)
   *  and shadow (a box-shadow). */
  button?: string
  buttonText?: string
  buttonWeight?: number
  buttonEdge?: string
  buttonEdgeLight?: string
  buttonShadow?: string
  /** The picture popping out above the strip's right side: its box (px), how far above the
   *  strip's top and from its right edge, and its shadow (a CSS filter). */
  art?: string
  artWidth?: number
  artHeight?: number
  artTop?: number
  artRight?: number
  artShadow?: string
}

export function defaultSiteLayout(): SiteLayout {
  return {
    logoUrl: '',
    showFooter: true,
    footerText: FOOTER_ABOUT,
    footerLegal: FOOTER_LEGAL,
    licenseLogo: '',
    footerGroups: defaultFooterGroups(),
    socials: defaultSocials(),
    showSidebar: true,
    showInstall: true,
    installLook: {},
    ctaLook: {},
    cardLook: {},
    pageGround: {},
    menu: defaultMenu(),
    userMenu: defaultUserMenu(),
    auth: defaultAuthModal(),
    authLook: {},
    preloader: defaultPreloader(),
    languages: defaultLanguages(),
  }
}

export interface Page {
  id: string
  name: string
  slug: string
  /** The site's default page. Always exists, always lives at "/". */
  isHome?: boolean
  /** Made for a sportsbook chosen in Providers & Sports (its id); Sports links here. */
  sportsbook?: string
  seoTitle: string
  seoDescription: string
  /** Top-to-bottom order of the page. */
  blocks: Block[]
}

export interface MenuAction {
  label: string
  run: () => void
  disabled?: boolean
  danger?: boolean
}

export const BLOCK_DESCRIPTIONS: Record<Block['type'], string> = {
  marquee: 'Scrolling announcement ticker shown above the hero',
  carousel: "The platform's banner widget: slides with autoplay, dots, and arrows",
  hero: 'One banner with a headline and a button, as on ufo.game, sent as a Container widget',
  gameGrid: 'Titled row of games with a "See all" link',
  feature: 'Highlight card with a headline, supporting copy, and a call to action',
  cards: 'Row of cards, each with a title, short text, and a link',
  bigWins: 'Live strip of recent wins with All, Slots and Live Casino tabs',
  casinoLobby: 'Main Lobby (several Game Sliders) or Game Lobby (a full page of one game type)',
  container: 'Text and images side by side, in a grid, or in tabs, a carousel or an accordion',
  vip: 'VIP levels, benefits, how players level up, and questions',
  promotions: 'Promotion cards with Latest and Archived tabs, how to claim, and the terms',
  affiliate: 'Referral offers, how the programme works, and the signed-in affiliate dashboard',
  promoDetail: 'One promotion in full: its banner, bonus and rolling conditions, notes and button',
  provablyFair: "The Provably Fair menu, then the FAQ's questions or a policy page's text",
}

/** Short category shown above a block's name in the inspector. */
export const BLOCK_CATEGORY: Record<Block['type'], string> = {
  marquee: 'Marquee',
  carousel: 'Hero',
  hero: 'Hero',
  gameGrid: 'Games',
  feature: 'Promos',
  cards: 'Cards',
  bigWins: 'Games',
  casinoLobby: 'Games',
  container: 'Layout',
  vip: 'Promos',
  promotions: 'Promos',
  affiliate: 'Promos',
  promoDetail: 'Promos',
  provablyFair: 'Info',
}

export interface WidgetDefinition {
  type: Block['type']
  name: string
  /** Left out of the widget library: made for you instead (Casino Lobbies come with sliders). */
  hidden?: boolean
}

export const WIDGETS: WidgetDefinition[] = [
  { type: 'carousel', name: 'Banner Rotator' },
  { type: 'hero', name: 'Hero Banner' },
  { type: 'gameGrid', name: 'Game Slider' },
  { type: 'casinoLobby', name: 'Casino Lobby', hidden: true },
  { type: 'feature', name: 'Feature Showcase' },
  { type: 'cards', name: 'Cards' },
  { type: 'bigWins', name: 'Recent Big Wins' },
  { type: 'container', name: 'Container' },
  { type: 'vip', name: 'VIP Club', hidden: true },
  { type: 'promotions', name: 'Promotions', hidden: true },
  { type: 'affiliate', name: 'Affiliate', hidden: true },
  { type: 'promoDetail', name: 'Promotion Detail', hidden: true },
  { type: 'provablyFair', name: 'Provably Fair', hidden: true },
]

export function createBlock(type: Block['type']): Block {
  const id = uid('block')
  switch (type) {
    case 'marquee':
      return { id, type, label: 'Marquee Ticker', items: [PLACEHOLDER] }
    case 'carousel':
      return { id, type, label: 'Banner Rotator', slides: [makeSlide()] }
    case 'hero':
      return heroBlock()
    case 'gameGrid':
      return {
        id,
        type,
        label: 'Game Slider',
        title: PLACEHOLDER,
        games: Array.from({ length: 12 }, () => makeGame()),
        slider: defaultSlider(),
      }
    case 'casinoLobby':
      return lobbyBlock('Casino Lobby', 'main')
    case 'feature':
      return {
        id,
        type,
        label: 'Feature Showcase',
        title: PLACEHOLDER,
        body: PLACEHOLDER,
        ctaText: PLACEHOLDER,
        ctaUrl: '/',
      }
    case 'cards':
      return {
        id,
        type,
        label: 'Cards',
        title: PLACEHOLDER,
        columns: 3,
        cards: [1, 2, 3].map(() => makeCard()),
      }
    case 'bigWins':
      return { id, type, label: 'Recent Big Wins', title: 'Recent Big Wins' }
    case 'container':
      return containerBlock(defaultContainerSettings())
    case 'vip':
      return vipBlock()
    case 'promotions':
      return promotionsBlock()
    case 'affiliate':
      return affiliateBlock()
    case 'promoDetail':
      return promoDetailBlock({ id: '', title: 'Promotion', text: '', color: '#14545a' })
    case 'provablyFair':
      return provablyFairBlock('article', PLACEHOLDER)
  }
}

/** The VIP Club page's widget, with every section shown. */
export function vipBlock(): Extract<Block, { type: 'vip' }> {
  return { id: uid('block'), type: 'vip', label: 'VIP Club', title: 'VIP Club', vip: defaultVip() }
}

/** The Promotions page's widget: banner and promotion cards shown, the rest ready to show. */
export function promotionsBlock(): Extract<Block, { type: 'promotions' }> {
  return {
    id: uid('block'),
    type: 'promotions',
    label: 'Promotions',
    title: 'Promotions',
    promotions: defaultPromotions(),
  }
}

/** The Promotions page's banner: a Hero Banner above its Promotions widget. */
export function promotionsBanner(): Block {
  return carousel([makeSlide({ title: 'Welcome! Grab Your First Bonus', ctaUrl: PROMOTIONS_SLUG })])
}

/** A promotion's detail widget, filled in from its card. */
export function promoDetailBlock(
  promo: Pick<Promotion, 'id' | 'title' | 'text' | 'color'>,
): Extract<Block, { type: 'promoDetail' }> {
  return {
    id: uid('block'),
    type: 'promoDetail',
    label: 'Promotion Detail',
    title: promo.title,
    promoId: promo.id,
    detail: defaultPromoDetail(promo),
  }
}

/** A promotion's detail page, at `slug` (/promotions/welcome-package). */
export function promoDetailPage(promo: Promotion, slug: string): Page {
  return createPage({ name: promo.title, slug, blocks: [promoDetailBlock(promo)] })
}

/** The Affiliate page's widget, with every section shown. */
export function affiliateBlock(): Extract<Block, { type: 'affiliate' }> {
  return {
    id: uid('block'),
    type: 'affiliate',
    label: 'Affiliate',
    title: 'Affiliate',
    affiliate: defaultAffiliate(),
  }
}

/** The Affiliate page: a Hero Banner, then the Affiliate widget. */
export function affiliatePage(slug = AFFILIATE_SLUG): Page {
  return createPage({
    name: 'Affiliate',
    slug,
    blocks: [
      carousel([makeSlide({ title: 'Bring Friends Down the Hole', ctaUrl: AFFILIATE_SLUG })]),
      affiliateBlock(),
    ],
  })
}

/** The VIP Club page: a default page of every site. */
export function vipPage(slug = VIP_SLUG): Page {
  return createPage({ name: 'VIP Club', slug, blocks: [vipBlock()] })
}

/** The platform's Sign Up form: a link to it opens the form over the page. */
export const SIGN_UP_URL = '#/register'

/** A Hero Banner, as ufo.game's home page opens: a headline and Join Now. */
export function heroBlock(
  fields: Partial<Omit<Extract<Block, { type: 'hero' }>, 'id' | 'type'>> = {},
): Extract<Block, { type: 'hero' }> {
  return {
    id: uid('block'),
    type: 'hero',
    label: 'Hero Banner',
    title: 'Go Limitless — Bet Bold. Win Bigger.',
    ctaText: 'Join Now',
    ctaUrl: SIGN_UP_URL,
    image: '',
    ...fields,
  }
}

/** A Provably Fair page's widget: the FAQ, or a policy page with `heading`. */
export function provablyFairBlock(
  kind: PfSettings['kind'],
  heading: string,
  menuIcon?: IconName,
  page?: string,
): Extract<Block, { type: 'provablyFair' }> {
  return {
    id: uid('block'),
    type: 'provablyFair',
    label: 'Provably Fair',
    title: PF_GROUP_TITLE,
    pf: defaultPf(kind, heading, menuIcon, page),
  }
}

/** The Provably Fair category's pages (/provably-fair/faq…), as on ufo.game. */
export function provablyFairPages(): Page[] {
  return PF_PAGES.map((p) =>
    createPage({
      name: p.name,
      slug: pfSlug(p.slug),
      seoTitle: `${p.name} | ${PF_GROUP_TITLE}`,
      blocks: [provablyFairBlock(p.slug === 'faq' ? 'faq' : 'article', p.name, p.icon, p.slug)],
    }),
  )
}

/** A new container with the dialog's settings and one empty area per layout area. */
export function containerBlock(settings: ContainerSettings): Extract<Block, { type: 'container' }> {
  const block: Extract<Block, { type: 'container' }> = {
    id: uid('block'),
    type: 'container',
    label: 'Container',
    title: 'Container',
    ...settings,
    areas: [],
  }
  fitAreas(block)
  return block
}

/**
 * Gives a container as many areas as its layout has. Extra areas' content moves into the
 * last area that stays, so changing the layout never loses any.
 */
export function fitAreas(block: Extract<Block, { type: 'container' }>) {
  const want = layoutOption(block.layout).areas
  while (block.areas.length < want) {
    block.areas.push({ id: uid('area'), title: `Tab ${block.areas.length + 1}`, items: [] })
  }
  if (block.areas.length > want) {
    const extra = block.areas.splice(want)
    block.areas[want - 1]!.items.push(...extra.flatMap((a) => a.items))
  }
}

/** Stand-in for every piece of editable copy until real content is written. */
export const PLACEHOLDER = 'Placeholder Text'

/** Game tiles aren't editable text: every tile shows this until real games are wired in. */
export const GAME_PLACEHOLDER = 'Game Placeholder'

let counter = 0
export const uid = (prefix: string) => `${prefix}-${++counter}`

/** After loading saved work, keep new ids clear of the ones it already uses. */
export function reserveIds(json: string): void {
  for (const match of json.matchAll(/"id":"[a-z]+-(\d+)"/g)) {
    counter = Math.max(counter, Number(match[1]))
  }
}

/** "Live Casino!" -> "/live-casino" */
export function slugify(name: string): string {
  return (
    '/' +
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  )
}

export function blockLabel(block: Block): string {
  if (block.type === 'gameGrid') return `Game Slider · ${block.title}`
  if (block.type === 'casinoLobby') return `Casino Lobby · ${block.title}`
  if (block.type === 'cards') return block.title ? `Cards · ${block.title}` : 'Cards'
  if (block.type === 'container') return `Container · ${layoutOption(block.layout).name}`
  return block.label
}

export function moveItem<T>(list: T[], index: number, delta: -1 | 1): void {
  const target = index + delta
  if (target < 0 || target >= list.length) return
  const [item] = list.splice(index, 1)
  list.splice(target, 0, item as T)
}

/** Deep-copies a block and gives it (and its children) fresh ids. */
export function cloneBlock(block: Block): Block {
  const copy = JSON.parse(JSON.stringify(block)) as Block
  copy.id = uid('block')
  if (copy.type === 'carousel') copy.slides.forEach((s) => (s.id = uid('slide')))
  if (copy.type === 'gameGrid' || copy.type === 'casinoLobby') {
    copy.games.forEach((g) => (g.id = uid('game')))
  }
  if (copy.type === 'cards') copy.cards.forEach((c) => (c.id = uid('card')))
  if (copy.type === 'container') {
    copy.areas.forEach((a) => {
      a.id = uid('area')
      a.items.forEach((item) => (item.id = uid('item')))
    })
  }
  return copy
}

const THUMB_GRADIENTS: [string, string][] = [
  ['#7a2e0e', '#e8a33a'],
  ['#3b0d0d', '#c43a2f'],
  ['#3a1a78', '#b04cd8'],
  ['#f4b23c', '#f7e27a'],
  ['#1d2b64', '#c0392b'],
  ['#5b2bd1', '#f06bd0'],
  ['#b3200e', '#f7a41d'],
  ['#0f5132', '#e0b33a'],
  ['#1e3a8a', '#fbbf24'],
  ['#6d28d9', '#f9a8d4'],
  ['#064e3b', '#34d399'],
  ['#7c2d12', '#fb923c'],
]

let gradientCursor = 0
export function makeGame(): Game {
  const [from, to] = THUMB_GRADIENTS[gradientCursor++ % THUMB_GRADIENTS.length]!
  return { id: uid('game'), name: GAME_PLACEHOLDER, from, to }
}

export function makeMenuLink(
  label: string = PLACEHOLDER,
  icon: MenuIcon | '' = 'star',
  url = '',
): MenuLink {
  return { id: uid('link'), label, icon, iconUrl: '', url }
}

export function makeMenuItem(
  label: string = PLACEHOLDER,
  icon: MenuIcon | '' = 'spade',
  children: [label: string, icon: MenuIcon, url?: string][] = [],
  url = '',
): MenuItem {
  return {
    id: uid('menu'),
    label,
    icon,
    iconUrl: '',
    url,
    children: children.map(([childLabel, childIcon, childUrl]) =>
      makeMenuLink(childLabel, childIcon, childUrl),
    ),
  }
}

export function makeMenuGroup(items: MenuItem[] = [makeMenuItem()], name = ''): MenuGroup {
  return { id: uid('group'), name, items }
}

export function makeFooterLink(label: string = PLACEHOLDER, url = ''): FooterLink {
  return { id: uid('flink'), label, url }
}

export function makeFooterGroup(
  title: string = PLACEHOLDER,
  links: [string, string?][] = [[PLACEHOLDER]],
): FooterGroup {
  return {
    id: uid('fgroup'),
    title,
    links: links.map(([label, url]) => makeFooterLink(label, url)),
  }
}

export function defaultFooterGroups(): FooterGroup[] {
  return [
    makeFooterGroup('Casino', [
      ['Casino Home', '/'],
      ['All Casino', sectionSlug('All Casino')],
      ['Live Casino', sectionSlug('Live Casino')],
      ['Slots', sectionSlug('Slots')],
      ['Table Games', sectionSlug('Table Games')],
    ]),
    makeFooterGroup('Sports', [['Sports Home'], ['Live'], ['Sports Rules']]),
    makeFooterGroup('Promo', [
      ['VIP Club', VIP_SLUG],
      ['Affiliate', AFFILIATE_SLUG],
      ['Promotions', '/promotions'],
    ]),
    makeFooterGroup('Support/Legal', [
      ['Live Support'],
      ['FAQ', pfSlug('faq')],
      ['Privacy Policy', pfSlug('privacy-policy')],
      ['Terms of Service', pfSlug('terms-of-service')],
      ['Responsible Gambling', pfSlug('responsible-gambling')],
    ]),
  ]
}

/** The Promotions menu item's sub-items: each opens its promotion's detail page. */
export const PROMOTIONS_MENU: [label: string, icon: MenuIcon, url: string][] = [
  ['Welcome Package', 'gift', promoPageSlug('Welcome Package')],
  ['Level Up Bonus', 'trophy', promoPageSlug('Level Up Bonus')],
  ['Weekly Cashback', 'percent', promoPageSlug('Weekly Cashback')],
]

export function defaultMenu(): MenuGroup[] {
  return [
    makeMenuGroup(
      [
        // Each opens its Game Lobby page, as on ufo.game (/section/slots).
        // Casino opens the Casino Lobby (and its dropdown); each sub-item opens the lobby
        // on its category's tab, e.g. /casino-lobby?tab=all-casino.
        makeMenuItem(
          'Casino',
          'spade',
          [
            ...(
              [
                ['All Casino', 'spade'],
                ['Live Casino', 'tv'],
                ['Slots', 'star'],
                ['Table Games', 'dice'],
                ['Top Games', 'trophy'],
                ['New Releases', 'sparkles'],
              ] as const
            ).map(
              ([label, icon]) =>
                [label, icon, lobbyTabUrl(CASINO_LOBBY_SLUG, label)] as [string, MenuIcon, string],
            ),
            // Last, the platform's providers page (as ufo.game's menu has it).
            ['Providers', 'providers', PROVIDERS_SLUG],
          ],
          CASINO_LOBBY_SLUG,
        ),
        // Sub-items come from the sportsbooks chosen in Providers & Sports.
        { ...makeMenuItem('Sports', 'ball'), role: 'sports' },
        // Promotions opens the Promotions page (and its dropdown of the promotions' pages).
        makeMenuItem('Promotions', 'percent', PROMOTIONS_MENU, PROMOTIONS_SLUG),
      ],
      'Categories',
    ),
    makeMenuGroup(
      [
        makeMenuItem('VIP Club', 'crown', [], VIP_SLUG),
        makeMenuItem('Bonus', 'gift', [], '/promotions'),
        makeMenuItem('Affiliate', 'users', [], AFFILIATE_SLUG),
        makeMenuItem('Provably Fair', 'scale', [], pfSlug('faq')),
        makeMenuItem('Responsible Gambling', 'shield', [], pfSlug('responsible-gambling')),
      ],
      'Feature',
    ),
    makeMenuGroup([makeMenuItem('Live Support', 'headset')], 'Support'),
  ]
}

export function makeCard(partial: Partial<Omit<Card, 'id' | 'from' | 'to'>> = {}): Card {
  const [from, to] = THUMB_GRADIENTS[gradientCursor++ % THUMB_GRADIENTS.length]!
  return {
    id: uid('card'),
    title: PLACEHOLDER,
    body: PLACEHOLDER,
    ctaText: PLACEHOLDER,
    ctaUrl: '/',
    from,
    to,
    ...partial,
  }
}

/** The home page's Casino and Sports card text, as on ufo.game. */
export const CASINO_CARD_TEXT = 'Dive into our in-house games, live casino and slots'
export const SPORTS_CARD_TEXT = 'Bet on Football, Cricket, NFL, eSports & over 80 sports!'
/** Their buttons' text. */
export const CASINO_CARD_CTA = 'Play Now'
export const SPORTS_CARD_CTA = 'Bet On Sports'

/** How long each Banner Rotator slide shows before the next. */
export const BANNER_AUTOPLAY_MS = 5000

/** A new banner's title, welcoming players until it's changed. */
export const BANNER_WELCOME = 'Welcome! Your Next Big Win Starts Here'

export function makeSlide(partial: Partial<Omit<Slide, 'id'>> = {}): Slide {
  return {
    id: uid('slide'),
    title: BANNER_WELCOME,
    ctaUrl: '/',
    backgroundImage: '',
    mobileImage: '',
    linkTitle: '',
    linkType: 'internal',
    urlParams: '',
    targetWindow: 'parent',
    publishStart: '',
    publishEnd: '',
    ...partial,
  }
}

/**
 * A saved slide with every field: older saves lack the CMS banner fields, and still carry a
 * subtitle and button text the banners no longer have.
 */
export function normalizeSlide(old: Partial<Slide> & { id: string }): Slide {
  const {
    subtitle: _subtitle,
    ctaText: _ctaText,
    ...rest
  } = old as typeof old & {
    subtitle?: string
    ctaText?: string
  }
  const s = makeSlide(rest)
  s.id = old.id
  // Banners saved with the old stand-in title get the welcome one.
  if (s.title === PLACEHOLDER) s.title = BANNER_WELCOME
  if (s.linkType !== 'external')
    s.linkType = /^https?:\/\//i.test(s.ctaUrl) ? 'external' : 'internal'
  if (s.targetWindow !== 'new') s.targetWindow = 'parent'
  return s
}

/** A game grid of `count` placeholder tiles. */
/** A Game Slider; its operator category defaults to its title (e.g. "Slots"). */
function grid(title: string = PLACEHOLDER, count = 12): Block {
  return {
    id: uid('block'),
    type: 'gameGrid',
    label: 'Game Slider',
    title,
    games: Array.from({ length: count }, () => makeGame()),
    // The title is the game type (a Casino sub-item such as "Slots").
    slider: {
      ...defaultSlider(),
      gameType: title,
      operatorGameCategories: title === PLACEHOLDER ? [] : [title],
    },
  }
}

export function lobbyBlock(
  title: string,
  type: LobbyType,
): Extract<Block, { type: 'casinoLobby' }> {
  return {
    id: uid('block'),
    type: 'casinoLobby',
    label: 'Casino Lobby',
    title,
    games: Array.from({ length: 24 }, () => makeGame()),
    lobby: defaultLobby(type),
  }
}

function carousel(slides: Slide[]): Block {
  return { id: uid('block'), type: 'carousel', label: 'Banner Rotator', slides }
}

/** A Feature Showcase's text on a new site, as the Figma templates' CTA Strip. */
export const FEATURE_TITLE = '300% Deposit Bonus'
export const FEATURE_BODY = 'Plus 100 free spins — new players only.'
export const FEATURE_CTA = 'Claim Now'

/** `label` is the editor-only outline name, so it stays descriptive. */
function feature(label: string, ctaUrl = '/promotions'): Block {
  return {
    id: uid('block'),
    type: 'feature',
    label,
    title: FEATURE_TITLE,
    body: FEATURE_BODY,
    ctaText: FEATURE_CTA,
    ctaUrl,
  }
}

export function createPage(fields: Pick<Page, 'name' | 'slug'> & Partial<Page>): Page {
  return {
    id: uid('page'),
    seoTitle: PLACEHOLDER,
    seoDescription: PLACEHOLDER,
    blocks: [carousel([makeSlide()])],
    ...fields,
  }
}

/** The Casino Lobby page (the Main Lobby); its tabs are ?tab=all-casino and so on. */
export const CASINO_LOBBY_SLUG = '/casino-lobby'

/** The platform's game providers page; Casino's Providers sub-item opens it (not a category). */
export const PROVIDERS_SLUG = '/providers'

/** A Casino sub-item that is a link of its own (Providers), not a game category. */
export const isCasinoExtra = (link: { url: string }) => splitUrl(link.url).path === PROVIDERS_SLUG

/** "All Casino" -> "all-casino": a Casino Lobby tab's ?tab= value. */
export function lobbyTabParam(label: string) {
  return slugify(label).slice(1)
}

/** The Casino Lobby with one category's tab open: "/casino-lobby?tab=all-casino". */
export function lobbyTabUrl(lobbySlug: string, label: string) {
  return `${lobbySlug}?tab=${lobbyTabParam(label)}`
}

/** "/casino-lobby?tab=slots" -> { path: "/casino-lobby", params: { tab: "slots" } }. */
export function splitUrl(url: string) {
  const [path = '', query = ''] = url.split('?')
  return { path, params: Object.fromEntries(new URLSearchParams(query)) as Record<string, string> }
}

/** Game Lobby pages live under /section/, as on ufo.game (/section/slots). */
export const SECTION_PREFIX = '/section/'

/** "Slots" -> "/section/slots" */
export function sectionSlug(title: string): string {
  return SECTION_PREFIX + (slugify(title).slice(1) || 'games')
}

/**
 * The page a Game Slider's "See all" opens: one Casino Lobby (Game Lobby) whose game type,
 * lobby title and category are the slider's title (e.g. "Slots").
 */
export function gameLobbyPage(title: string, slug = sectionSlug(title)): Page {
  const lobby = lobbyBlock(title, 'game')
  lobby.lobby.gameType = title
  lobby.lobby.lobbyTitle = title
  lobby.lobby.gameCategory = title
  return createPage({ name: title, slug, blocks: [lobby] })
}

/** The page has a Game Lobby on it, so it can take a Game Slider's "See all". */
export function hasGameLobby(page: Page): boolean {
  return page.blocks.some((b) => b.type === 'casinoLobby' && b.lobby.lobbyType === 'game')
}

export function createSeedPages(): Page[] {
  const home = homeBlocks()
  const sliders = home.filter(
    (b): b is Extract<Block, { type: 'gameGrid' }> => b.type === 'gameGrid',
  )
  // The Casino Lobby page is one Main Lobby made of the home page's Game Sliders.
  const mainLobby = lobbyBlock('Main Casino Lobby', 'main')
  mainLobby.lobby.lobbies = sliders.map((b) => b.id)
  // Each slider's "See all" opens its own Game Lobby page.
  const sections = sliders.map((s) => {
    const p = gameLobbyPage(s.title)
    s.slider.redirectTo = p.slug
    return p
  })
  return [
    createPage({ name: 'Home Page', slug: '/', isHome: true, blocks: home }),
    createPage({
      name: 'Casino Lobby',
      slug: CASINO_LOBBY_SLUG,
      blocks: [
        carousel([makeSlide({ title: 'Welcome to the Casino Lobby', ctaUrl: CASINO_LOBBY_SLUG })]),
        mainLobby,
      ],
    }),
    createPage({
      name: 'Promotions',
      slug: PROMOTIONS_SLUG,
      blocks: [promotionsBanner(), promotionsBlock()],
    }),
    vipPage(),
    affiliatePage(),
    ...sections,
    ...provablyFairPages(),
  ]
}

function homeBlocks(): Block[] {
  return [
    // A headline and Join Now, as ufo.game's home page opens.
    heroBlock(),
    // Right below the banner, as on ufo.game.
    createBlock('bigWins'),
    {
      id: uid('block'),
      type: 'cards',
      label: 'Cards',
      title: '',
      columns: 2,
      cards: [
        makeCard({
          title: 'Casino',
          body: CASINO_CARD_TEXT,
          ctaText: CASINO_CARD_CTA,
          ctaUrl: CASINO_LOBBY_SLUG,
        }),
        makeCard({
          title: 'Sports',
          body: SPORTS_CARD_TEXT,
          ctaText: SPORTS_CARD_CTA,
          ctaUrl: '/sports',
        }),
      ],
    },
    // Same order as the Casino menu's sub-items.
    grid('All Casino'),
    grid('Live Casino'),
    grid('Slots'),
    feature('Feature Showcase'),
    grid('Table Games'),
    grid('Top Games'),
    grid('New Releases'),
  ]
}

// Pages already in memory were built from the old version of this file, so a change
// here (new fields, new block types) can't be hot-swapped safely. Reload instead.
if (import.meta.hot) {
  import.meta.hot.accept(() => window.location.reload())
}

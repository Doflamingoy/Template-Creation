// Promotions page: the promotion cards (Latest and Archived tabs, filtered by type), how to
// claim, and the terms; the page's banner is a Hero Banner widget above it. The Promotions
// widget shows its sections in order (each can be hidden), with content edited in its settings. Text in [brackets] is a placeholder
// for the operator's own offers.

export type PromoSection = 'list' | 'how' | 'terms'

export const PROMO_SECTION_NAMES: Record<PromoSection, string> = {
  list: 'Promotion cards',
  how: 'How to claim',
  terms: 'Terms',
}

/** Available: can be claimed. In progress: started (shows how far along). Archived: ended. */
export type PromoStatus = 'available' | 'progress' | 'archived'

export const PROMO_STATUS: Record<PromoStatus, { label: string; badge: string }> = {
  available: { label: 'Available', badge: 'AVAILABLE' },
  progress: { label: 'In progress', badge: 'IN PROGRESS' },
  archived: { label: 'Archived', badge: 'ENDED' },
}

/** Promotion types, in the order their filter buttons show. */
export const PROMO_CATEGORIES = ['Casino', 'Sports', 'Live Casino'] as const
export type PromoCategory = (typeof PROMO_CATEGORIES)[number]

export interface Promotion {
  id: string
  title: string
  cat: PromoCategory
  /** One line about the offer. */
  text: string
  status: PromoStatus
  /** Card color until an image is chosen. */
  color: string
  /** Card image (media:<id>, a link or a theme image); '' shows the color. */
  image: string
  /** Available: the button's text. */
  btn: string
  /** In progress: a sample percentage, its label ("wagered") and the button's text. */
  progress: number
  progressLabel: string
  progressBtn: string
  /** Archived: when it ended. */
  ends: string
  /** Address of its detail page (/promotions/welcome-package); '' until it has one. */
  page: string
}

export interface PromoContent {
  promos: Promotion[]
  howTitle: string
  steps: { title: string; body: string }[]
  terms: { title: string; body: string; link: string }
}

export interface PromoSettings {
  /** Sections top to bottom. */
  order: PromoSection[]
  hidden: PromoSection[]
  /** The Archived tab, listing promotions that have ended. */
  showArchived: boolean
  content: PromoContent
}

let counter = 0
const promoId = () => `promo-${Date.now().toString(36)}-${++counter}`

export function makePromotion(partial: Partial<Omit<Promotion, 'id'>> = {}): Promotion {
  return {
    id: promoId(),
    title: 'New promotion',
    cat: 'Casino',
    text: 'Describe the offer in one line.',
    status: 'available',
    color: '#14545a',
    image: '',
    btn: 'Claim Now',
    progress: 60,
    progressLabel: 'wagered',
    progressBtn: 'View Progress',
    ends: 'Ended',
    page: '',
    ...partial,
  }
}

// ---- Promotion detail pages: one per promotion card, under /promotions/ ----

/** A table on a detail page: its title, value column heading and rows. */
export interface PromoDetailTable {
  title: string
  head: string
  rows: { k: string; v: string }[]
}

export interface PromoDetail {
  title: string
  subtitle: string
  /** Banner color until an image is chosen. */
  color: string
  /** Banner artwork (media:<id>, a link or a theme image); '' shows the color. */
  image: string
  /** The back link's text (it opens the Promotions page). */
  back: string
  tables: PromoDetailTable[]
  notesTitle: string
  notes: string[]
  btn: string
}

/** A promotion's detail page address: "Welcome Package" -> /promotions/welcome-package. */
export function promoPageSlug(title: string) {
  const name = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${PROMOTIONS_SLUG}/${name || 'promotion'}`
}

/** A new detail page's content, from its card; [brackets] are the operator's own figures. */
export function defaultPromoDetail(
  promo: Pick<Promotion, 'title' | 'text' | 'color'>,
): PromoDetail {
  return {
    title: promo.title,
    subtitle: promo.text,
    color: promo.color,
    image: '',
    back: 'Promotions',
    tables: [
      {
        title: 'Bonus Payment Conditions',
        head: 'Details',
        rows: [
          { k: 'Bonus Type', v: promo.title },
          { k: 'Minimum Deposit Amount', v: '[amount]' },
          { k: 'Maximum Deposit Amount', v: '[amount]' },
          { k: 'Maximum Bonus Amount', v: '[amount]' },
          { k: 'Maximum Payout', v: '[amount]' },
          { k: 'Bonus Expiration Time', v: 'Use within [time] of issuance' },
        ],
      },
      {
        title: 'Rolling Conditions',
        head: 'Conditions',
        rows: [
          { k: 'Deposit Rolling', v: '[N]x' },
          { k: 'Bonus Rolling', v: '[N]x' },
          { k: 'Available Games', v: 'Live Casino / Casino / Slots all available' },
          { k: 'Game Restrictions', v: 'No specific game restrictions' },
        ],
      },
    ],
    notesTitle: 'Important Notes',
    notes: [
      'Withdrawals are restricted while a bonus is active.',
      'Active bonuses cannot be cancelled directly by the player.',
      'Bonus amounts are deducted first when betting.',
      'Bonuses must be used within [time] of issuance; if not used within the period, they may expire.',
    ],
    btn: 'Get Bonus',
  }
}

/** A saved detail page's content with every field. */
export function normalizePromoDetail(
  saved: Partial<PromoDetail> | undefined,
  promo: Pick<Promotion, 'title' | 'text' | 'color'>,
) {
  const base = defaultPromoDetail(promo)
  const d = { ...base, ...saved }
  if (!Array.isArray(d.tables)) d.tables = base.tables
  if (!Array.isArray(d.notes)) d.notes = base.notes
  return d
}

export function defaultPromoContent(): PromoContent {
  const p = (
    title: string,
    cat: PromoCategory,
    text: string,
    status: PromoStatus,
    color: string,
    extra: Partial<Promotion> = {},
  ) => makePromotion({ title, cat, text, status, color, ...extra })
  return {
    promos: [
      p(
        'Welcome Package',
        'Casino',
        'Deposit and claim up to [amount] plus [N] free spins.',
        'available',
        '#7c4a12',
      ),
      p(
        'Weekend Reload',
        'Casino',
        '[X]% reload up to [amount] every Friday to Sunday.',
        'available',
        '#8a3b12',
      ),
      p(
        'Weekly Cashback',
        'Casino',
        '[X]% back on net losses every Monday.',
        'available',
        '#0f5f6b',
      ),
      p(
        'Level Up Bonus',
        'Casino',
        'Reach a new VIP level and get a [amount] bonus, credited right away.',
        'available',
        '#4c2a7a',
      ),
      p(
        'Weekly Tournament',
        'Casino',
        'Climb the weekly leaderboard for a [amount] prize pool.',
        'progress',
        '#5b3a1a',
      ),
      p('Summer Spin Fest', 'Casino', 'Daily free spins all summer long.', 'archived', '#3b4a4c', {
        ends: 'Ended [date]',
      }),
    ],
    howTitle: 'How to claim',
    steps: [
      { title: 'Sign in', body: 'Create an account or sign in to see the offers you can get.' },
      {
        title: 'Claim',
        body: 'Press Claim Now on the promotion. Some offers need a bonus code: [where to find it].',
      },
      {
        title: 'Track it',
        body: 'Offers you’ve started show In Progress, with how far you’ve got.',
      },
    ],
    terms: {
      title: 'Terms apply',
      body: 'Each promotion has its own rules, such as wagering requirements, eligible games and time limits. [Add your general bonus terms here.]\n18+ only. Play responsibly.',
      link: 'Read the full bonus terms',
    },
  }
}

export function defaultPromotions(): PromoSettings {
  return {
    order: ['list', 'how', 'terms'],
    hidden: ['how', 'terms'],
    showArchived: true,
    content: defaultPromoContent(),
  }
}

/** Every section once, in a saved order, and every content field (older saves lack them). */
export function normalizePromotions(saved: Partial<PromoSettings> | undefined): PromoSettings {
  const base = defaultPromotions()
  const all = base.order
  const order = (Array.isArray(saved?.order) ? saved.order : []).filter((s) => all.includes(s))
  const c = saved?.content
  // Older saves had a Banner section of their own (now a Hero Banner on the page).
  const { hero: _hero, ...kept } = (c ?? {}) as Partial<PromoContent> & { hero?: unknown }
  const content: PromoContent = { ...base.content, ...kept }
  content.terms = { ...base.content.terms, ...c?.terms }
  if (!Array.isArray(content.steps)) content.steps = base.content.steps
  content.promos = Array.isArray(c?.promos)
    ? c.promos.map((x) => ({ ...makePromotion(), ...x }))
    : base.content.promos
  return {
    order: [...new Set([...order, ...all])],
    hidden: (Array.isArray(saved?.hidden) ? saved.hidden : base.hidden).filter((s) =>
      all.includes(s),
    ),
    showArchived: typeof saved?.showArchived === 'boolean' ? saved.showArchived : true,
    content,
  }
}

/** The Promotions page's address on a new site. */
export const PROMOTIONS_SLUG = '/promotions'

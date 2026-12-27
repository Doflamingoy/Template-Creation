// Affiliate page: two offer cards, how the programme works, and a join banner for visitors;
// signed-in players see their numbers, their referral link and commission history instead
// of the join banner. The page's banner is a Hero Banner above the Affiliate widget.
// Every section stays in the page's HTML: `data-audience` marks the ones for signed-out
// ("out") or signed-in ("in") players, and the widget's `data-view` says which to show.

export type AffSection = 'offers' | 'how' | 'cta' | 'stats' | 'link' | 'history'

export const AFF_SECTION_NAMES: Record<AffSection, string> = {
  offers: 'Offer cards',
  how: 'How it works',
  cta: 'Join banner',
  stats: 'Your numbers',
  link: 'Referral link',
  history: 'Commission history',
}

/** Who sees a section: everyone, visitors (signed out), or signed-in players. */
export type AffAudience = 'all' | 'out' | 'in'

export const AFF_AUDIENCE: Record<AffSection, AffAudience> = {
  offers: 'all',
  how: 'all',
  cta: 'out',
  stats: 'in',
  link: 'in',
  history: 'in',
}

export interface AffOffer {
  title: string
  text: string
  btn: string
  /** Art on the card's right (media:<id>, a link or a theme image); '' for none. */
  image: string
}

export interface AffReferral {
  player: string
  status: string
  deposits: string
  commission: string
  joined: string
}

export interface AffContent {
  offers: AffOffer[]
  how: { title: string; body: string; btn: string; image: string }
  cta: { title: string; sub: string; btn: string }
  stats: { label: string; value: string }[]
  link: { label: string; url: string; btn: string; note: string }
  historyTitle: string
  history: AffReferral[]
}

export interface AffSettings {
  /** Sections top to bottom. */
  order: AffSection[]
  hidden: AffSection[]
  content: AffContent
}

export function defaultAffContent(): AffContent {
  return {
    offers: [
      {
        title: '₩1,400,000 per referral',
        text: 'Earn up to ₩1,400,000 for every player you bring who deposits.',
        btn: 'Refer a Friend',
        image: '',
      },
      {
        title: '25% commission',
        text: 'Take a quarter of net revenue, for the lifetime of the account.',
        btn: 'See Rates',
        image: '',
      },
    ],
    how: {
      title: 'How the programme works',
      body: 'Share your link, and every player who signs up and deposits is tied to your account for life. Commission is calculated on net revenue and paid monthly — no negative carryover, no minimum threshold.',
      btn: 'Read the terms',
      image: '',
    },
    cta: {
      title: '25% commission, for life',
      sub: 'Join free and earn from every friend you refer — no minimum threshold.',
      btn: 'Join Now',
    },
    stats: [
      { label: 'Referrals', value: '248' },
      { label: 'Active players', value: '96' },
      { label: 'Commission', value: '₩17,472,000' },
      { label: 'Month to date', value: '₩4,347,000' },
    ],
    link: {
      label: 'Your referral link',
      url: 'https://[your-site]/r/[CODE]',
      btn: 'Copy link',
      note: 'Copies with a 2-second confirmation.',
    },
    historyTitle: 'Commission history',
    history: [
      {
        player: 'M. Hatter',
        status: 'Active',
        deposits: '₩5,880,000',
        commission: '+₩1,470,000',
        joined: '12 Mar',
      },
      {
        player: 'C. Cat',
        status: 'Active',
        deposits: '₩4,004,000',
        commission: '+₩1,001,000',
        joined: '3 Apr',
      },
      {
        player: 'W. Rabbit',
        status: 'Dormant',
        deposits: '₩1,596,000',
        commission: '+₩399,000',
        joined: '21 Apr',
      },
      {
        player: 'D. Mouse',
        status: 'Active',
        deposits: '₩1,344,000',
        commission: '+₩336,000',
        joined: '2 May',
      },
    ],
  }
}

export function defaultAffiliate(): AffSettings {
  return {
    order: ['offers', 'how', 'cta', 'stats', 'link', 'history'],
    hidden: [],
    content: defaultAffContent(),
  }
}

/** Every section once, in a saved order, and every content field (older saves lack them). */
export function normalizeAffiliate(saved: Partial<AffSettings> | undefined): AffSettings {
  const base = defaultAffiliate()
  const all = base.order
  const order = (Array.isArray(saved?.order) ? saved.order : []).filter((s) => all.includes(s))
  const c = saved?.content
  const content: AffContent = { ...base.content, ...c }
  content.how = { ...base.content.how, ...c?.how }
  content.cta = { ...base.content.cta, ...c?.cta }
  content.link = { ...base.content.link, ...c?.link }
  for (const k of ['offers', 'stats', 'history'] as const) {
    if (!Array.isArray(content[k])) content[k] = base.content[k] as never
  }
  return {
    order: [...new Set([...order, ...all])],
    hidden: (Array.isArray(saved?.hidden) ? saved.hidden : []).filter((s) => all.includes(s)),
    content,
  }
}

/** The Affiliate page's address on a new site. */
export const AFFILIATE_SLUG = '/affiliate'

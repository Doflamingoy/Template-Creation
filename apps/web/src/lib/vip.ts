// VIP Club page: the levels, their benefits, how players level up, and questions. The
// VIP Club widget shows its sections in order (each can be hidden), with content edited in
// its settings. Text in [brackets] is a placeholder for the operator's own rewards and rules.

export type VipSection = 'hero' | 'level' | 'tiers' | 'benefits' | 'how' | 'faq' | 'cta'

export const VIP_SECTION_NAMES: Record<VipSection, string> = {
  hero: 'Hero banner',
  level: 'Your level (signed in)',
  tiers: 'Level cards',
  benefits: 'Benefits table',
  how: 'How it works',
  faq: 'Questions',
  cta: 'Join banner',
}

export interface VipTier {
  name: string
  /** Badge color (#rrggbb); its text color is picked to stay readable (see tierInk). */
  color: string
  /** How to reach it, e.g. "From [points] points". */
  from: string
  /** Rewards, one per line. */
  perks: string
}

export interface VipContent {
  hero: {
    eyebrow: string
    title: string
    sub: string
    btn1: string
    btn2: string
    /** Art beside the text (a theme image or media:<id>); none shows the crown. */
    image?: string
  }
  /** The signed-in player's card; `idx` is the sample level shown in the preview. */
  level: { title: string; next: string; note: string; idx: number }
  tiersTitle: string
  tiers: VipTier[]
  benefitsTitle: string
  /** Each benefit is included from level `from` (index in tiers) up. */
  benefits: { label: string; from: number }[]
  howTitle: string
  steps: { title: string; body: string }[]
  faqTitle: string
  faqs: { q: string; a: string }[]
  cta: { title: string; sub: string; btn: string }
}

export interface VipSettings {
  /** Sections top to bottom. */
  order: VipSection[]
  hidden: VipSection[]
  content: VipContent
}

/** Levels a page can have. */
export const MIN_TIERS = 2
export const MAX_TIERS = 6

export function defaultVipContent(): VipContent {
  return {
    hero: {
      eyebrow: 'VIP Club',
      title: 'Play more. Unlock more.',
      sub: 'Earn points on every bet and climb five levels, each with better rewards than the last.',
      btn1: 'Join now',
      btn2: 'See the levels',
    },
    level: {
      title: 'Your level: Silver',
      next: '[points] to Gold',
      note: 'Only signed-in players see this card. Sample player shown.',
      idx: 1,
    },
    tiersTitle: 'The levels',
    tiers: [
      { name: 'Bronze', color: '#b45309', from: 'Where everyone starts', perks: 'Weekly cashback' },
      {
        name: 'Silver',
        color: '#cbd5e1',
        from: 'From [points] points',
        perks: 'Everything in Bronze\nBirthday bonus',
      },
      {
        name: 'Gold',
        color: '#fbbf24',
        from: 'From [points] points',
        perks: 'Everything in Silver\nFaster withdrawals\nHigher limits',
      },
      {
        name: 'Platinum',
        color: '#67e8f9',
        from: 'From [points] points',
        perks: 'Everything in Gold\nPersonal account manager',
      },
      {
        name: 'Diamond',
        color: '#c4b5fd',
        from: 'By invitation',
        perks: 'Everything in Platinum\nExclusive events and gifts',
      },
    ],
    benefitsTitle: 'Compare benefits',
    benefits: [
      { label: 'Weekly cashback', from: 0 },
      { label: 'Birthday bonus', from: 1 },
      { label: 'Faster withdrawals', from: 2 },
      { label: 'Higher deposit and withdrawal limits', from: 2 },
      { label: 'Personal account manager', from: 3 },
      { label: 'Exclusive events and gifts', from: 4 },
    ],
    howTitle: 'How it works',
    steps: [
      {
        title: 'Play',
        body: 'Every real-money bet on casino or sports earns VIP points. [Your points rate]',
      },
      { title: 'Level up', body: 'Collect enough points and you move up a level automatically.' },
      {
        title: 'Enjoy rewards',
        body: 'Each level unlocks its benefits right away. Check them any time here.',
      },
    ],
    faqTitle: 'Questions',
    faqs: [
      {
        q: 'How do I join?',
        a: 'You’re in as soon as you sign up. Every player starts at Bronze.',
      },
      {
        q: 'How do I earn points?',
        a: 'You earn points on every real-money bet. [Explain your points rate and any games that don’t count.]',
      },
      {
        q: 'Can I lose my level?',
        a: '[Explain whether levels are kept for good or checked each month.]',
      },
      {
        q: 'Where can I see my progress?',
        a: 'Open VIP Club from your profile menu. Your level card shows how far you are from the next level.',
      },
    ],
    cta: {
      title: 'Start earning points today',
      sub: 'Every player starts at Bronze. Your first bet counts.',
      btn: 'Join the VIP Club',
    },
  }
}

export function defaultVip(): VipSettings {
  return {
    order: ['hero', 'level', 'tiers', 'benefits', 'how', 'faq', 'cta'],
    hidden: [],
    content: defaultVipContent(),
  }
}

/** Text on a level's badge: dark on light colors, white on dark ones. */
export function tierInk(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#ffffff'
  const [r, g, b] = [1, 3, 5].map((i) => {
    const x = parseInt(hex.slice(i, i + 2), 16) / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! > 0.3 ? '#0f172a' : '#ffffff'
}

/** A level's rewards as a list (one per non-empty line). */
export const perkList = (t: VipTier) =>
  t.perks
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)

/** Every section once, in a saved order, and every content field (older saves lack them). */
export function normalizeVip(saved: Partial<VipSettings> | undefined): VipSettings {
  const base = defaultVip()
  const all = base.order
  const order = (Array.isArray(saved?.order) ? saved.order : []).filter((s) => all.includes(s))
  const c = saved?.content
  const content: VipContent = { ...base.content, ...c }
  for (const k of ['hero', 'level', 'cta'] as const) {
    content[k] = { ...base.content[k], ...c?.[k] } as never
  }
  for (const k of ['tiers', 'benefits', 'steps', 'faqs'] as const) {
    if (!Array.isArray(content[k])) content[k] = base.content[k] as never
  }
  if (content.tiers.length < MIN_TIERS) content.tiers = base.content.tiers
  return {
    order: [...new Set([...order, ...all])],
    hidden: (Array.isArray(saved?.hidden) ? saved.hidden : []).filter((s) => all.includes(s)),
    content,
  }
}

/** The VIP page's address on a new site. */
export const VIP_SLUG = '/vip'

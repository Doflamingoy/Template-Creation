// Sports settings (Providers & Sports → Sports tab): whether the site has Sports, and which
// sportsbooks. Each chosen sportsbook becomes a sub-item of Sports in the left navigation.

export interface Sportsbook {
  id: string
  name: string
  /** Its sub-item label under Sports in the left navigation. */
  menuLabel: string
  mark: string
  tile: string
  /**
   * Its widget in the Publish JSON: type, title, the provider's own settings, and the tag
   * placed on its page ({{tag alias="…"}}).
   */
  widget: { type: string; title: string; tag: string; settings: Record<string, string | boolean> }
}

export const SPORTSBOOKS: Sportsbook[] = [
  {
    id: 'digitain',
    name: 'Digitain Sports',
    menuLabel: 'Digitain Sports',
    mark: 'DS',
    tile: '#1d4ed8',
    widget: {
      type: 'Digitain Sports',
      title: 'Digitain Sports',
      tag: 'dgtsw',
      settings: { oddsformat: 'decimal', viewtype: 'european' },
    },
  },
  {
    id: '7play',
    name: '7Play Sports',
    menuLabel: '7Play Sports',
    mark: '7P',
    tile: '#b91c1c',
    widget: {
      type: '7Play',
      title: '7Play Sports',
      tag: 'svpsb',
      settings: { oddtype: 'decimal', showwidget: true },
    },
  },
  {
    id: 'betconstruct',
    name: 'BetConstruct',
    menuLabel: 'BetConstruct Sports',
    mark: 'BC',
    tile: '#0f766e',
    widget: {
      type: 'BetConstruct Sports',
      title: 'BetConstruct Sports',
      tag: 'bcons',
      settings: { showwidget: true, default: 'Live' },
    },
  },
]

export interface SportsSettings {
  on: boolean
  /** Chosen sportsbook ids, in SPORTSBOOKS order. */
  books: string[]
}

export function defaultSports(): SportsSettings {
  return { on: true, books: ['digitain'] }
}

/** Older saves may have a single `book`, or settings that no longer exist; keep what applies. */
export function normalizeSports(
  value: (Partial<SportsSettings> & { book?: string }) | undefined,
): SportsSettings {
  const base = defaultSports()
  if (!value) return base
  const chosen = Array.isArray(value.books) ? value.books : value.book ? [value.book] : base.books
  return {
    on: typeof value.on === 'boolean' ? value.on : base.on,
    books: SPORTSBOOKS.map((b) => b.id).filter((id) => chosen.includes(id)),
  }
}

export function sportsbookById(id: string) {
  return SPORTSBOOKS.find((b) => b.id === id)
}

export function sportsbookName(id: string) {
  return sportsbookById(id)?.name ?? id
}

/** "Digitain Sports", "Digitain Sports + 1", or "None chosen". */
export function sportsbooksLabel(ids: string[]) {
  if (!ids.length) return 'None chosen'
  return ids.length === 1
    ? sportsbookName(ids[0]!)
    : `${sportsbookName(ids[0]!)} + ${ids.length - 1}`
}

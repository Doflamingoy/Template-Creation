// The platform's own ids and values for what the editor names in words: game categories,
// providers, game types, sort options. The export writes these (the platform stores ids,
// not the editor's labels).

/** A game category: its id in the platform's game catalog and its product-category slug. */
export interface PlatformCategory {
  id: string
  slug: string
  /** Live casino (the product category's game type is LVC) or casino (CAS). */
  live?: boolean
}

/** The editor's category names -> the platform's categories. */
export const CATEGORY_BY_NAME: Record<string, PlatformCategory> = {
  'all casino': { id: 'ALCAS', slug: 'all-casino' },
  'live casino': { id: 'ALLIV', slug: 'all-live-casino', live: true },
  'all live casino': { id: 'ALLIV', slug: 'all-live-casino', live: true },
  slots: { id: 'SLOTS', slug: 'slots' },
  'table games': { id: 'TBLGM', slug: 'table-games' },
  'top games': { id: 'TOPG', slug: 'top-games' },
  'new releases': { id: 'NWRLS', slug: 'new-releases' },
  'feature buy-in': { id: 'FTBUY', slug: 'feature-buy-in' },
  'fast games': { id: 'FSTGM', slug: 'fast-games' },
  'crash & instant': { id: 'FSTGM', slug: 'fast-games' },
  'game shows': { id: 'GMSHW', slug: 'game-shows', live: true },
  'virtual sports': { id: 'VRSPT', slug: 'virtual-sports' },
}

/** A category by its name in the editor ("Slots", "Live Casino"); undefined if the platform has none. */
export function categoryByName(name: string): PlatformCategory | undefined {
  return CATEGORY_BY_NAME[name.trim().toLowerCase()]
}

/**
 * The editor's provider ids -> the platform's provider ids. The platform hands these out
 * from its game catalog (/api/gm/games/providersByGameType); only those its code names are
 * known here (Evolution EVLN, Pragmatic Play PPTC, in the player portal's serviceConfig.js).
 * A provider without one can't be written as an id: the export's check reports it.
 */
export const PROVIDER_ID: Record<string, string> = {
  evolution: 'EVLN',
  pragmatic: 'PPTC',
}

/** Game Slider game types (CSNLB gameType). */
export function sliderGameType(name: string): string {
  const n = name.trim().toLowerCase()
  if (n.includes('live')) return 'liveCasino'
  if (n.includes('virtual')) return 'virtualSports'
  if (n.includes('skill')) return 'skillGames'
  if (n.includes('lottery')) return 'lottery'
  return 'casino'
}

/** Casino Lobby game types (CASLB gameType): CAS or LVC. */
export function lobbyGameType(name: string): 'CAS' | 'LVC' {
  return name.trim().toLowerCase().includes('live') ? 'LVC' : 'CAS'
}

/** Game Slider sort: the editor's value -> the platform's (popular | activePlayerCount | releaseDate). */
export const SLIDER_SORT_BY: Record<string, string> = {
  popularity: 'popular',
  activeplayercount: 'activePlayerCount',
  releasedate: 'releaseDate',
}

/** ascending / descending -> asc / desc. */
export const sortOrder = (value: string) => (value === 'descending' ? 'desc' : 'asc')

/** The platform's widget types: anything else is dropped on publish. */
export const PLATFORM_WIDGET_TYPES = new Set([
  'BNNRW',
  'CASLB',
  'CNPLF',
  'CONTW',
  'CSNLB',
  'DGTSW',
  'DGTTM',
  'GALOW',
  'GAMLW',
  'LANGW',
  'MENUW',
  'ODDWG',
  'PRVLW',
  'SCLRM',
  'SOLPW',
  'SVPSB',
  'USRNO',
  'USRPR',
  'WRCNT',
  'BCONS',
  'PCRSW',
  'VIPBW',
])

/**
 * The tag that places a widget of a type in page HTML: its type in lower case, except Recent
 * Big Wins, stored as WRCNT but placed as {{rcntw}} (the player portal's name for it; the
 * platform's own operators place it that way).
 */
export function tagForType(type: string): string {
  return type === 'WRCNT' ? 'rcntw' : type.toLowerCase()
}

// Game providers the site can show. Switched-on providers, in display order, are kept in
// the store (`draft.providers`) and fill the footer's provider strip.

export type ProviderCategory = 'slots' | 'live' | 'table' | 'instant'

export interface Provider {
  id: string
  name: string
  /** Two-letter mark for the logo tile. */
  mark: string
  /** Logo tile color. */
  tile: string
  categories: ProviderCategory[]
}

export const CATEGORY_LABEL: Record<ProviderCategory, string> = {
  slots: 'Slots',
  live: 'Live casino',
  table: 'Table games',
  instant: 'Crash & instant',
}

export const PROVIDERS: Provider[] = (
  [
    ['pragmatic', 'Pragmatic Play', 'PP', '#c2410c', ['slots', 'live', 'table']],
    ['evolution', 'Evolution', 'EV', '#1e3a8a', ['live', 'table']],
    ['netent', 'NetEnt', 'NE', '#15803d', ['slots', 'table']],
    ['playngo', "Play'n GO", 'PG', '#0e7490', ['slots']],
    ['playtech', 'Playtech', 'PT', '#1d4ed8', ['slots', 'live', 'table']],
    ['hacksaw', 'Hacksaw Gaming', 'HG', '#3f3f46', ['slots', 'instant']],
    ['nolimit', 'Nolimit City', 'NC', '#7f1d1d', ['slots']],
    ['redtiger', 'Red Tiger', 'RT', '#b91c1c', ['slots']],
    ['push', 'Push Gaming', 'PU', '#6d28d9', ['slots']],
    ['relax', 'Relax Gaming', 'RX', '#0f766e', ['slots', 'table']],
    ['btg', 'Big Time Gaming', 'BT', '#a16207', ['slots']],
    ['yggdrasil', 'Yggdrasil', 'YG', '#9a3412', ['slots']],
    ['quickspin', 'Quickspin', 'QS', '#be185d', ['slots']],
    ['elk', 'ELK Studios', 'EK', '#065f46', ['slots']],
    ['thunderkick', 'Thunderkick', 'TK', '#4338ca', ['slots']],
    ['spribe', 'Spribe', 'SP', '#991b1b', ['instant']],
    ['bgaming', 'BGaming', 'BG', '#7c3aed', ['slots', 'instant', 'table']],
    ['evoplay', 'Evoplay', 'EP', '#0369a1', ['slots', 'instant']],
    ['habanero', 'Habanero', 'HB', '#b45309', ['slots', 'table']],
    ['betsoft', 'Betsoft', 'BS', '#1e40af', ['slots', 'table']],
    ['playson', 'Playson', 'PS', '#c2410c', ['slots']],
    ['wazdan', 'Wazdan', 'WZ', '#334155', ['slots']],
    ['endorphina', 'Endorphina', 'EN', '#9d174d', ['slots']],
    ['ezugi', 'Ezugi', 'EZ', '#155e75', ['live', 'table']],
  ] as [string, string, string, string, ProviderCategory[]][]
).map(([id, name, mark, tile, categories]) => ({ id, name, mark, tile, categories }))

const BY_ID = new Map(PROVIDERS.map((p) => [p.id, p]))

export function providerById(id: string) {
  return BY_ID.get(id)
}

/** Switched on for a new site, in this order. */
export function defaultProviders(): string[] {
  return [
    'pragmatic',
    'evolution',
    'netent',
    'nolimit',
    'redtiger',
    'btg',
    'bgaming',
  ]
}

/**
 * The platform's provider logos (what {{game_provider_horizontal_list}} shows on the site),
 * by provider: the file in its logo store, in a dark and a light version.
 */
const LOGO_BASE = 'https://alpha-static.gpfront.com/global/pp/3rd-party/logos/DOSQJL'
const LOGO_FILE: Record<string, string> = {
  pragmatic: 'pragmatic-play.svg',
  evolution: 'evolution-logo.svg',
  playngo: 'play-n-go.svg',
  hacksaw: 'hacksaw-gaming.svg',
  nolimit: 'no-limit-city-logo.svg',
  redtiger: 'red-tiger.svg',
  btg: 'bigtime-gaming.svg',
  thunderkick: 'thunderkick.svg',
  bgaming: 'bgaming.svg',
  playson: 'playson.svg',
  wazdan: 'wazdan.svg',
  endorphina: 'endorphina.svg',
}

/** A provider's logo on the platform for a site theme; '' when the platform has none. */
export function providerLogo(p: Provider, theme: 'dark' | 'light') {
  const file = LOGO_FILE[p.id]
  return file ? `${LOGO_BASE}/${theme}/${file}` : ''
}

/** Short label for the provider strip: "Pragmatic Play" -> "PRAGMATIC". */
export function providerShort(p: Provider) {
  return p.name.toUpperCase().split(' ')[0]!.replace("'", '')
}

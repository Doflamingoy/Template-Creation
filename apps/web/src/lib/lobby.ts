// Casino Lobby widget, matching the CMS's Casino Lobby widget. Two lobby types:
// - Main Lobby: a lobby made of Game Sliders; its content is their {{csnlb}} tags.
// - Game Lobby: a full, paginated page of one game type + category (e.g. Slots).

export type LobbyType = 'game' | 'main'
export type LobbySort = 'popular' | 'recommended' | 'newest'
export type LobbySortType = 'ascending' | 'descending'

export const LOBBY_TYPES: { value: LobbyType; label: string }[] = [
  { value: 'game', label: 'Game Lobby' },
  { value: 'main', label: 'Main Lobby' },
]

export const LOBBY_SORTS: { value: LobbySort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'recommended', label: 'Recommended' },
  { value: 'newest', label: 'Newest' },
]

export const GAME_TYPES = ['Casino', 'Live Casino'] as const

/** The Display switches, in the CMS's order, with their JSON keys. */
export const LOBBY_DISPLAY: {
  key: keyof LobbyDisplay
  label: string
  json: string
  /** Only meaningful while this other switch is on (Search → History, Suggestion). */
  under?: keyof LobbyDisplay
}[] = [
  { key: 'showWidget', label: 'Show Widget', json: 'showwidget' },
  { key: 'showRestriction', label: 'Show Restriction Toggle', json: 'showrestrictiontoggle' },
  { key: 'showActivePlayer', label: 'Show Active Player Count', json: 'showactiveplayer' },
  { key: 'showCategoryFilter', label: 'Show Category Filter', json: 'showcategoryfilter' },
  { key: 'showProviderFilter', label: 'Show Provider Filter', json: 'showproviderfilter' },
  { key: 'showPagination', label: 'Show Pagination', json: 'showpagination' },
  { key: 'showSorting', label: 'Show Sorting', json: 'showsorting' },
  { key: 'showSearch', label: 'Show Search', json: 'showsearch' },
  { key: 'showHistory', label: 'Show History', json: 'showhistory', under: 'showSearch' },
  { key: 'showSuggestion', label: 'Show Suggestion', json: 'showsuggestion', under: 'showSearch' },
]

export interface LobbyDisplay {
  showWidget: boolean
  showRestriction: boolean
  showActivePlayer: boolean
  showCategoryFilter: boolean
  showProviderFilter: boolean
  showPagination: boolean
  showSorting: boolean
  showSearch: boolean
  showHistory: boolean
  showSuggestion: boolean
}

export interface LobbySettings extends LobbyDisplay {
  lobbyType: LobbyType
  /** HTML ID attribute and CSS class name, as in the CMS. */
  htmlId: string
  cssClass: string
  sortOption: LobbySort
  sortType: LobbySortType
  itemsPerPage: number
  /** Game Lobby: '' = the widget title. */
  lobbyTitle: string
  gameType: string
  /** Game Lobby: '' = the widget title (e.g. "Slots"). */
  gameCategory: string
  /** Game Lobby: provider ids (Providers & Sports); none = every provider. */
  gameProviders: string[]
  /** Main Lobby: its Game Sliders, as block ids, in order. */
  lobbies: string[]
}

/** Defaults follow the CMS screenshots: a Game Lobby is lean, a Main Lobby shows every tool
 * except pagination. */
export function defaultLobby(type: LobbyType = 'game'): LobbySettings {
  const main = type === 'main'
  return {
    lobbyType: type,
    htmlId: '',
    cssClass: '',
    showWidget: true,
    showRestriction: main,
    showActivePlayer: true,
    showCategoryFilter: main,
    showProviderFilter: main,
    // A Main Lobby is a stack of sliders: nothing to page through.
    showPagination: !main,
    showSorting: main,
    showSearch: main,
    showHistory: main,
    showSuggestion: main,
    sortOption: 'popular',
    sortType: 'ascending',
    itemsPerPage: main ? 24 : 40,
    lobbyTitle: '',
    gameType: 'Casino',
    gameCategory: '',
    gameProviders: [],
    lobbies: [],
  }
}

/** Fields older saves kept directly on the block, before lobby settings existed. */
interface LegacySlider {
  showWidget?: boolean
  showActivePlayer?: boolean
  showSeeAll?: boolean
  sortOption?: string
  sortType?: string
}

/** Full settings for a block, filling anything missing (older saves, older Game Sliders). */
export function normalizeLobby(
  value: Partial<LobbySettings> | undefined,
  legacy: LegacySlider = {},
): LobbySettings {
  const type: LobbyType = value?.lobbyType === 'main' ? 'main' : 'game'
  const base = defaultLobby(type)
  const out: LobbySettings = { ...base, ...value, lobbyType: type }
  if (!value) {
    if (legacy.showWidget === false) out.showWidget = false
    if (legacy.showActivePlayer === false) out.showActivePlayer = false
    if (legacy.sortType === 'descending') out.sortType = 'descending'
    if (legacy.sortOption === 'newest') out.sortOption = 'newest'
  }
  // Main Lobbies can't be edited and never paginate (older saves had it on).
  if (type === 'main') out.showPagination = false
  if (!LOBBY_SORTS.some((s) => s.value === out.sortOption)) out.sortOption = 'popular'
  if (out.sortType !== 'descending') out.sortType = 'ascending'
  out.itemsPerPage = Math.max(1, Math.round(Number(out.itemsPerPage)) || base.itemsPerPage)
  out.gameProviders = Array.isArray(out.gameProviders) ? out.gameProviders : []
  out.lobbies = Array.isArray(out.lobbies) ? out.lobbies : []
  return out
}

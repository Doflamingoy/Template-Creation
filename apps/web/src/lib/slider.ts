// Game Slider widget ({{csnlb}}), matching the CMS's Game Slider form: one titled row of
// games (a game type, categories and providers), with a "See all" link to a system page.

export type SliderSort = 'popularity' | 'activeplayercount' | 'releasedate'
export type SliderSortType = 'ascending' | 'descending'

export const SLIDER_SORTS: { value: SliderSort; label: string }[] = [
  { value: 'popularity', label: 'Popularity' },
  { value: 'activeplayercount', label: 'Active Player Count' },
  { value: 'releasedate', label: 'Release Date' },
]

/** Category names for Game Categories and Operator Game Categories. */
export const GAME_CATEGORIES = [
  'All Casino',
  'Live Casino',
  'Slots',
  'Table Games',
  'Top Games',
  'New Releases',
  'Crash & Instant',
] as const

/** The Display switches, in the CMS's order, with their JSON keys. */
export const SLIDER_DISPLAY: { key: keyof SliderDisplay; label: string; json: string }[] = [
  { key: 'showWidget', label: 'Show Widget', json: 'showwidget' },
  { key: 'showRestriction', label: 'Show Restriction Toggle', json: 'showrestrictiontoggle' },
  { key: 'showActivePlayer', label: 'Show Active Player Count', json: 'showactiveplayer' },
  { key: 'showSeeAll', label: 'Show See All', json: 'showseeall' },
]

export interface SliderDisplay {
  showWidget: boolean
  showRestriction: boolean
  showActivePlayer: boolean
  showSeeAll: boolean
}

export interface SliderSettings extends SliderDisplay {
  htmlId: string
  cssClass: string
  /** Where "See all" goes: a page of this site (a system page); '' for none. */
  redirectTo: string
  sortOption: SliderSort
  sortType: SliderSortType
  /** '' = the widget title. */
  gameLobbyTitle: string
  gameType: string
  gameCategories: string[]
  /** Provider ids (Providers & Sports); none = every provider switched on. */
  gameProviders: string[]
  operatorGameCategories: string[]
}

export function defaultSlider(): SliderSettings {
  return {
    htmlId: '',
    cssClass: '',
    showWidget: true,
    showRestriction: false,
    showActivePlayer: true,
    showSeeAll: true,
    redirectTo: '',
    sortOption: 'popularity',
    sortType: 'ascending',
    gameLobbyTitle: '',
    gameType: 'Casino',
    gameCategories: [],
    gameProviders: [],
    operatorGameCategories: [],
  }
}

/** Anything older saves may carry for a game slider. */
interface LegacySlider {
  slider?: Partial<SliderSettings>
  /** Briefly, sliders carried Casino Lobby settings. */
  lobby?: {
    htmlId?: string
    cssClass?: string
    showWidget?: boolean
    showRestriction?: boolean
    showActivePlayer?: boolean
    showSeeAll?: boolean
    sortType?: string
    lobbyTitle?: string
    gameType?: string
    gameCategory?: string
    gameProviders?: string[]
  }
  showWidget?: boolean
  showActivePlayer?: boolean
  showSeeAll?: boolean
  sortType?: string
}

/** Full settings for a slider block, filling anything missing. */
export function normalizeSlider(old: LegacySlider): SliderSettings {
  const base = defaultSlider()
  if (old.slider) {
    const out = { ...base, ...old.slider }
    if (!SLIDER_SORTS.some((s) => s.value === out.sortOption)) out.sortOption = 'popularity'
    if (out.sortType !== 'descending') out.sortType = 'ascending'
    for (const k of ['gameCategories', 'gameProviders', 'operatorGameCategories'] as const) {
      if (!Array.isArray(out[k])) out[k] = []
    }
    return out
  }
  const l = old.lobby ?? {}
  return {
    ...base,
    htmlId: l.htmlId ?? '',
    cssClass: l.cssClass ?? '',
    showWidget: (l.showWidget ?? old.showWidget) !== false,
    showRestriction: l.showRestriction === true,
    showActivePlayer: (l.showActivePlayer ?? old.showActivePlayer) !== false,
    showSeeAll: (l.showSeeAll ?? old.showSeeAll) !== false,
    sortType: (l.sortType ?? old.sortType) === 'descending' ? 'descending' : 'ascending',
    gameLobbyTitle: l.lobbyTitle ?? '',
    gameType: l.gameType ?? 'Casino',
    gameProviders: Array.isArray(l.gameProviders) ? l.gameProviders : [],
    operatorGameCategories: l.gameCategory ? [l.gameCategory] : [],
  }
}

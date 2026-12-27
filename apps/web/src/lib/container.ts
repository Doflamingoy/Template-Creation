// Container widget: holds other widgets in areas, side by side or stacked, or switched with
// tabs, a carousel or an accordion. Exported as a content widget ({{contw}}) whose HTML holds
// its areas, each with its widgets' tags.

export type ContainerLayout =
  'full' | 'two' | 'three' | 'four' | 'grid4' | 'hero2' | 'tabs' | 'carousel' | 'accordion' | 'card'
export type ContainerWidth = 'boxed' | 'full'
export type ContainerGap = 'none' | 'sm' | 'md' | 'lg'
export type ContainerBackground = 'none' | 'card' | 'color'

/** One cell of a layout's thumbnail: extra CSS for its box (span, faded…). */
type Cell = { s: string }

export interface LayoutOption {
  id: ContainerLayout
  group: 'layout' | 'special'
  name: string
  desc: string
  /** How many areas the layout has. */
  areas: number
  /** Thumbnail: grid columns, rows, and its cells. */
  cols: string
  rows: string
  cells: Cell[]
}

const R2 = 'grid-row: 1 / 3'
const cells = (n: number, s = ''): Cell[] => Array.from({ length: n }, () => ({ s }))

export const CONTAINER_LAYOUTS: LayoutOption[] = [
  {
    id: 'full',
    group: 'layout',
    name: 'Full width',
    desc: 'One area, edge to edge',
    areas: 1,
    cols: '1fr',
    rows: 'repeat(2, 1fr)',
    cells: cells(1, R2),
  },
  {
    id: 'two',
    group: 'layout',
    name: '2 columns',
    desc: 'Two equal areas',
    areas: 2,
    cols: 'repeat(2, 1fr)',
    rows: 'repeat(2, 1fr)',
    cells: cells(2, R2),
  },
  {
    id: 'three',
    group: 'layout',
    name: '3 columns',
    desc: 'Three equal areas',
    areas: 3,
    cols: 'repeat(3, 1fr)',
    rows: 'repeat(2, 1fr)',
    cells: cells(3, R2),
  },
  {
    id: 'four',
    group: 'layout',
    name: '4 columns',
    desc: 'Four equal areas',
    areas: 4,
    cols: 'repeat(4, 1fr)',
    rows: 'repeat(2, 1fr)',
    cells: cells(4, R2),
  },
  {
    id: 'grid4',
    group: 'layout',
    name: 'Grid 2 × 2',
    desc: 'Four boxes in a square',
    areas: 4,
    cols: 'repeat(2, 1fr)',
    rows: 'repeat(2, 1fr)',
    cells: cells(4),
  },
  {
    id: 'hero2',
    group: 'layout',
    name: 'Hero + 2',
    desc: 'One wide on top, two below',
    areas: 3,
    cols: 'repeat(2, 1fr)',
    rows: 'repeat(2, 1fr)',
    cells: [{ s: 'grid-column: 1 / -1' }, { s: '' }, { s: '' }],
  },
  {
    id: 'tabs',
    group: 'special',
    name: 'Tabs',
    desc: 'Areas switch with tabs',
    areas: 3,
    cols: 'repeat(3, 1fr)',
    rows: '10px 1fr',
    cells: [
      { s: '' },
      { s: 'opacity: 0.45' },
      { s: 'opacity: 0.45' },
      { s: 'grid-column: 1 / -1' },
    ],
  },
  {
    id: 'carousel',
    group: 'special',
    name: 'Carousel',
    desc: 'Areas slide left and right',
    areas: 3,
    cols: '10px 1fr 10px',
    rows: '1fr',
    cells: [{ s: 'opacity: 0.4' }, { s: '' }, { s: 'opacity: 0.4' }],
  },
  {
    id: 'accordion',
    group: 'special',
    name: 'Accordion',
    desc: 'Areas open one at a time',
    areas: 3,
    cols: '1fr',
    rows: '8px 1fr 8px',
    cells: [{ s: '' }, { s: '' }, { s: 'opacity: 0.45' }],
  },
  {
    id: 'card',
    group: 'special',
    name: 'Card box',
    desc: 'One area inside a card',
    areas: 1,
    cols: '1fr',
    rows: '1fr',
    cells: [{ s: 'border: 2px solid #60a5fa' }],
  },
]

export const LAYOUT_GROUPS = [
  { id: 'layout', label: 'Columns & grids' },
  { id: 'special', label: 'Interactive & boxed' },
] as const

export const CONTAINER_WIDTHS: { value: ContainerWidth; label: string }[] = [
  { value: 'boxed', label: 'Boxed' },
  { value: 'full', label: 'Full width' },
]
export const CONTAINER_GAPS: { value: ContainerGap; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'sm', label: 'S' },
  { value: 'md', label: 'M' },
  { value: 'lg', label: 'L' },
]
export const CONTAINER_BACKGROUNDS: { value: ContainerBackground; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'card', label: 'Card' },
  { value: 'color', label: 'Color' },
]

/** Space between areas on the site, per Gap setting. */
export const GAP_PX: Record<ContainerGap, number> = { none: 0, sm: 8, md: 16, lg: 28 }

export function layoutOption(id: ContainerLayout): LayoutOption {
  return CONTAINER_LAYOUTS.find((l) => l.id === id) ?? CONTAINER_LAYOUTS[1]!
}

/** Tabs, carousel and accordion show one area at a time, so each area has a title. */
export function isSwitched(layout: ContainerLayout) {
  return layout === 'tabs' || layout === 'carousel' || layout === 'accordion'
}

/** The settings picked when adding a container (the "Choose a container" dialog). */
export interface ContainerSettings {
  layout: ContainerLayout
  width: ContainerWidth
  gap: ContainerGap
  background: ContainerBackground
  stackOnPhones: boolean
}

export function defaultContainerSettings(): ContainerSettings {
  return { layout: 'two', width: 'boxed', gap: 'md', background: 'none', stackOnPhones: true }
}

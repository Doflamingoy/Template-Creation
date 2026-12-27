// An imported Figma theme's CTA Strip and sidebar Install Banner: the API reads each frame's
// layers in each mode; this draws its background (picture, shades, pattern, glow) into one
// picture, exactly as Figma stacks them, and turns the rest (edge, title, button, the picture
// standing out of it) into the preset's CtaLook and InstallLook.
import type { CardLook, CtaLook, InstallLook } from '@/lib/pageDraft'

type Mode = 'dark' | 'light'

/** A layer of a frame's background (colors are CSS colors). */
export type BgPaint =
  | { type: 'solid'; color: string }
  | {
      type: 'linear' | 'radial'
      /** Figma's gradient handles, in parts of the frame's width and height. */
      handles: { x: number; y: number }[]
      stops: { position: number; color: string }[]
    }
  | {
      type: 'image'
      ref: string
      /** STRETCH (cropped by `transform`), FILL, FIT or TILE (`scale` of its own size). */
      mode: string
      transform?: number[][]
      scale?: number
      opacity?: number
    }

/** A text's look: fill (a gradient works), outline ("2px #000"), shadow, font and size. */
export interface TextLook {
  fill?: string
  stroke?: string
  shadow?: string
  font?: string
  weight?: number
  size?: number
  line?: number
  spacing?: string
  upper?: boolean
}

/** A template frame in one mode, as the API reads it. */
export interface FrameLook {
  width: number
  height: number
  paints: BgPaint[]
  base?: string
  edge?: string
  shadow?: string
  title?: TextLook
  text?: string
  button?: { fill?: string; text?: string; weight?: number; edge?: string; shadow?: string }
  art?: { ref: string; width: number; height: number; top: number; right: number; shadow?: string }
}

/** The CTA Strip's and the Install Banner's looks by mode, and their pictures' links. */
export interface FigmaLooks {
  cta?: Partial<Record<Mode, FrameLook>>
  install?: Partial<Record<Mode, FrameLook>>
  /** The page's background picture behind the top of every page ("First Fold Ground"). */
  ground?: Partial<Record<Mode, FrameLook>>
  images: Record<string, string>
}

/** Drawn at twice the frame's size, as the other imported pictures. */
const SCALE = 2

/** A frame's background layers drawn into one picture (PNG), bottom first. */
export async function drawFrame(
  look: FrameLook,
  picture: (ref: string) => Promise<ImageBitmap>,
): Promise<Blob> {
  const w = look.width * SCALE
  const h = look.height * SCALE
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  for (const p of look.paints) {
    ctx.save()
    if (p.type === 'solid') {
      ctx.fillStyle = p.color
      ctx.fillRect(0, 0, w, h)
    } else if (p.type === 'linear') {
      const [a, b] = p.handles
      if (a && b) {
        const g = ctx.createLinearGradient(a.x * w, a.y * h, b.x * w, b.y * h)
        for (const s of p.stops) g.addColorStop(Math.min(1, Math.max(0, s.position)), s.color)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }
    } else if (p.type === 'radial') {
      // Figma's ellipse: centred on the first handle, its radii to the second and third.
      const [c, rx, ry] = p.handles
      if (c && rx && ry) {
        const dx = (rx.x - c.x) * w
        const dy = (rx.y - c.y) * h
        const r1 = Math.hypot(dx, dy) || 1
        const r2 = Math.hypot((ry.x - c.x) * w, (ry.y - c.y) * h) || 1
        ctx.translate(c.x * w, c.y * h)
        ctx.rotate(Math.atan2(dy, dx))
        ctx.scale(1, r2 / r1)
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r1)
        for (const s of p.stops) g.addColorStop(Math.min(1, Math.max(0, s.position)), s.color)
        ctx.fillStyle = g
        const far = (w + h) * 4
        ctx.fillRect(-far, -far * (r1 / r2), far * 2, far * 2 * (r1 / r2))
      }
    } else if (p.type === 'image') {
      const img = await picture(p.ref)
      ctx.globalAlpha = p.opacity ?? 1
      if (p.mode === 'TILE') {
        const tw = Math.max(1, Math.round(img.width * (p.scale ?? 1) * SCALE))
        const th = Math.max(1, Math.round(img.height * (p.scale ?? 1) * SCALE))
        const tile = document.createElement('canvas')
        tile.width = tw
        tile.height = th
        tile.getContext('2d')!.drawImage(img, 0, 0, tw, th)
        ctx.fillStyle = ctx.createPattern(tile, 'repeat')!
        ctx.fillRect(0, 0, w, h)
      } else if (p.mode === 'STRETCH') {
        // The transform crops the picture: [[sx, 0, tx], [0, sy, ty]] in parts of it.
        const t = p.transform
        const sx = t?.[0]?.[0] ?? 1
        const tx = t?.[0]?.[2] ?? 0
        const sy = t?.[1]?.[1] ?? 1
        const ty = t?.[1]?.[2] ?? 0
        ctx.drawImage(
          img,
          tx * img.width,
          ty * img.height,
          sx * img.width,
          sy * img.height,
          0,
          0,
          w,
          h,
        )
      } else {
        // FILL covers the frame, FIT fits in it; both centred.
        const k =
          p.mode === 'FIT'
            ? Math.min(w / img.width, h / img.height)
            : Math.max(w / img.width, h / img.height)
        const dw = img.width * k
        const dh = img.height * k
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
      }
    }
    ctx.restore()
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Couldn’t make the picture.'))),
      'image/png',
    ),
  )
}

const differs = <T>(light: T | undefined, dark: T | undefined) =>
  light !== undefined && light !== dark ? light : undefined

/** Only the set values (an unset one keeps the editor's own). */
function defined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T
}

/**
 * The Feature Showcase strips' look: the drawn background (it stays the same in both modes,
 * as the templates have it), the edge in each mode, the title, the line, the button and the
 * picture standing out above it (`art`: a Media library reference).
 */
export function ctaLookFrom(
  looks: FigmaLooks['cta'],
  pictures: { background?: string; art?: string },
): CtaLook | undefined {
  const d = looks?.dark ?? looks?.light
  if (!d) return undefined
  const l = looks?.dark && looks.light
  const t = d.title ?? {}
  const b = d.button ?? {}
  return defined<CtaLook>({
    background: pictures.background,
    backgroundFit: pictures.background ? 'cover' : undefined,
    backgroundOpacity: pictures.background ? 1 : undefined,
    base: d.base,
    edge: d.edge,
    edgeLight: differs(l?.edge, d.edge),
    shadow: d.shadow,
    title: t.fill,
    titleStroke: t.stroke ?? (t.fill ? 'none' : undefined),
    titleShadow: t.shadow ?? (t.fill ? 'none' : undefined),
    titleSize: t.size,
    titleLine: t.line,
    titleSpacing: t.spacing,
    titleUpper: t.upper,
    titleWeight: t.weight,
    font: t.font,
    text: d.text,
    button: b.fill,
    buttonText: b.text,
    buttonWeight: b.weight,
    buttonEdge: b.edge,
    buttonEdgeLight: differs(l?.button?.edge, b.edge),
    buttonShadow: b.shadow,
    art: pictures.art,
    artWidth: pictures.art ? d.art?.width : undefined,
    artHeight: pictures.art ? d.art?.height : undefined,
    artTop: pictures.art ? d.art?.top : undefined,
    artRight: pictures.art ? d.art?.right : undefined,
    artShadow: pictures.art ? d.art?.shadow : undefined,
  })
}

/**
 * The sidebar install card's look: its drawn background in each mode (stretched over the
 * card, the glow and shade in it), its color and edge in each mode, the title in each mode
 * and the picture standing out of it (Media library references).
 */
export function installLookFrom(
  looks: FigmaLooks['install'],
  pictures: { dark?: string; light?: string; art?: string },
): InstallLook | undefined {
  const d = looks?.dark ?? looks?.light
  if (!d) return undefined
  const l = looks?.dark && looks.light
  const t = d.title ?? {}
  const lt = l?.title
  const drawn = !!pictures.dark
  return defined<InstallLook>({
    pattern: pictures.dark,
    patternLight: pictures.light,
    patternFit: drawn ? 'stretch' : undefined,
    patternOpacity: drawn ? 1 : undefined,
    patternOpacityLight: drawn ? 1 : undefined,
    // The drawn background has the template's own glow and shade.
    noShade: drawn || undefined,
    glowStrength: drawn ? '0%' : undefined,
    background: d.base,
    backgroundLight: differs(l?.base, d.base),
    edge: d.edge,
    edgeLight: differs(l?.edge, d.edge),
    title: t.fill,
    titleLight: differs(lt?.fill, t.fill),
    titleStroke: t.fill ? (t.stroke ?? 'none') : undefined,
    titleStrokeLight: lt?.fill ? (lt.stroke ?? 'none') : undefined,
    titleShadow: t.fill ? (t.shadow ?? 'none') : undefined,
    titleShadowLight: lt?.fill ? (lt.shadow ?? 'none') : undefined,
    titleWeight: t.weight,
    titleSize: t.size,
    titleLine: t.line,
    titleUpper: t.upper,
    font: t.font,
    art: pictures.art,
    artWidth: pictures.art ? d.art?.width : undefined,
    artHeight: pictures.art ? d.art?.height : undefined,
    artTop: pictures.art ? d.art?.top : undefined,
    artRight: pictures.art ? d.art?.right : undefined,
  })
}

/**
 * The cards' title look, when the theme draws it its own way (a gradient, an outline or a
 * shadow); a plain one keeps the site's heading color in both modes.
 */
export function cardTitleLook(title: TextLook | undefined): Partial<CardLook> {
  if (!title) return {}
  const own = /gradient/.test(title.fill ?? '') || !!title.stroke || !!title.shadow
  if (!own) return {}
  return defined<Partial<CardLook>>({
    title: title.fill,
    titleFont: title.font,
    titleSize: title.size,
    titleLine: title.line,
    titleSpacing: title.spacing,
    titleUpper: title.upper,
    titleStroke: title.stroke,
    titleShadow: title.shadow,
  })
}

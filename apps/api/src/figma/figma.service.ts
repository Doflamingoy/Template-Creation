import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const FIGMA_API = 'https://api.figma.com';

export type Mode = 'dark' | 'light';
/** Token name ("bg/page", "text/primary"…) to #rrggbb, for each mode the file has. */
export type ModeColors = Partial<Record<Mode, Record<string, string>>>;

/** An image in the file's asset library: its layer name and a download link (CORS-open, expires in days). */
export interface FigmaImage {
  name: string;
  url: string;
}

export interface FigmaColors {
  /** The Figma file's name. */
  name: string;
  modes: ModeColors;
  images: FigmaImage[];
  /** The "Nav Icon" component set's icons, by variant name ("slots"), as SVG links. */
  icons: FigmaImage[];
  /** The Sign Up pop-up's look, when the file has one (its pictures are in `images`). */
  popup?: FigmaPopup;
  /** The Feature Cards' look, when the file has them (their pictures are in `images`). */
  cards?: FigmaCards;
  /** The CTA Strip's and the sidebar Install Banner's looks, when the file has them. */
  looks?: FigmaLooks;
}

export interface FigmaLink {
  fileKey: string;
  /** The linked layer ("24:2"), when the link has a node-id. */
  nodeId?: string;
}

/** A Figma node, as much of it as the walk reads. */
interface FigmaNode {
  name: string;
  type: string;
  fills?: {
    type: string;
    visible?: boolean;
    color?: { r: number; g: number; b: number };
    imageRef?: string;
  }[];
  children?: FigmaNode[];
}

interface FigmaVariables {
  variables: Record<
    string,
    {
      name: string;
      resolvedType: string;
      variableCollectionId: string;
      valuesByMode: Record<string, unknown>;
    }
  >;
  variableCollections: Record<
    string,
    { defaultModeId: string; modes: { modeId: string; name: string }[] }
  >;
}

/** Layers named like a token: "bg/page", "text/on-brand", "border/strong". */
const TOKEN_NAME = /^[a-z][a-z0-9-]*(\/[a-z0-9-]+)+$/i;
/** Top-level sections that hold the style guide swatches. */
const STYLE_GUIDE = /foundation|style ?guide|colou?rs?|tokens?/i;
/** Top-level frames that hold the theme's art ("_Asset Library — upgrade art", "__promo-art"). */
const ASSET_LIBRARY = /asset library|promo-art/i;
/** Figma image references are SHA-1 hashes. */
const IMAGE_REF = /^[0-9a-f]{40}$/;
/** Top-level sections that hold the component library (where the Nav Icon set lives). */
const COMPONENTS = /components?/i;

/**
 * figma.com/design/<key>/…?node-id=1-2, /file/<key>/…, or a branch link (whose branch key
 * is the file to read). Null for anything else.
 */
export function parseFigmaLink(url: string): FigmaLink | null {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  if (!/(^|\.)figma\.com$/.test(parsed.hostname)) return null;
  const m = parsed.pathname.match(
    /^\/(?:design|file)\/([0-9a-zA-Z]{10,128})(?:\/branch\/([0-9a-zA-Z]{10,128}))?/,
  );
  if (!m) return null;
  const node = parsed.searchParams.get('node-id');
  return {
    fileKey: m[2] ?? m[1],
    ...(node && /^\d+[-:]\d+$/.test(node)
      ? { nodeId: node.replace('-', ':') }
      : {}),
  };
}

const hex2 = (v: number) =>
  Math.round(Math.min(1, Math.max(0, v)) * 255)
    .toString(16)
    .padStart(2, '0');
const toHex = (c: { r: number; g: number; b: number }) =>
  `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;

function solidFill(node: FigmaNode): string | null {
  const fill = node.fills?.find(
    (f) => f.type === 'SOLID' && f.visible !== false && f.color,
  );
  return fill?.color ? toHex(fill.color) : null;
}

/**
 * A swatch's color chip: the innermost non-text layer with a solid fill. A swatch row's
 * own background loses to the chip inside it; a plain painted layer is its own chip.
 */
function swatchFill(node: FigmaNode): string | null {
  for (const child of node.children ?? []) {
    if (child.type === 'TEXT') continue;
    const found = swatchFill(child);
    if (found) return found;
  }
  return solidFill(node);
}

/**
 * Colors from style guide swatches: layers named like a token, painted with its color.
 * A swatch inside a layer named "Light…" counts for Light mode, otherwise for Dark; the
 * first swatch of a name in each mode wins.
 */
export function swatchColors(roots: FigmaNode[]): ModeColors {
  const modes: ModeColors = {};
  const walk = (node: FigmaNode, mode: Mode) => {
    const here: Mode = /\blight\b/i.test(node.name)
      ? 'light'
      : /\bdark\b/i.test(node.name)
        ? 'dark'
        : mode;
    if (node.type !== 'TEXT' && TOKEN_NAME.test(node.name)) {
      const color = swatchFill(node);
      const set = (modes[here] ??= {});
      if (color && !set[node.name]) set[node.name] = color;
    }
    for (const child of node.children ?? []) walk(child, here);
  };
  for (const root of roots) walk(root, 'dark');
  return modes;
}

/**
 * Colors from the file's local variables (Figma's Variables API). A mode named "Light…"
 * is Light; the collection's default (or one named "Dark…") is Dark. Aliases are followed.
 */
export function variableColors({
  variables,
  variableCollections,
}: FigmaVariables): ModeColors {
  const modes: ModeColors = {};
  const resolve = (value: unknown, depth = 0): string | null => {
    if (value && typeof value === 'object') {
      const v = value as {
        type?: string;
        id?: string;
        r?: number;
        g?: number;
        b?: number;
      };
      if (v.type === 'VARIABLE_ALIAS' && v.id && depth < 10) {
        const target = variables[v.id];
        const collection =
          target && variableCollections[target.variableCollectionId];
        return collection
          ? resolve(target.valuesByMode[collection.defaultModeId], depth + 1)
          : null;
      }
      if (
        typeof v.r === 'number' &&
        typeof v.g === 'number' &&
        typeof v.b === 'number'
      ) {
        return toHex({ r: v.r, g: v.g, b: v.b });
      }
    }
    return null;
  };
  for (const variable of Object.values(variables)) {
    if (variable.resolvedType !== 'COLOR') continue;
    const collection = variableCollections[variable.variableCollectionId];
    if (!collection) continue;
    for (const { modeId, name } of collection.modes) {
      const mode: Mode | null = /light/i.test(name)
        ? 'light'
        : /dark/i.test(name) || modeId === collection.defaultModeId
          ? 'dark'
          : null;
      const color = mode && resolve(variable.valuesByMode[modeId]);
      if (mode && color) (modes[mode] ??= {})[variable.name] ??= color;
    }
  }
  return modes;
}

/** The image-filled layers directly inside asset library frames, by layer name. */
export function libraryImages(
  frames: FigmaNode[],
): { name: string; ref: string }[] {
  return frames.flatMap((frame) =>
    (frame.children ?? []).flatMap((layer) => {
      const fill = layer.fills?.find(
        (f) => f.type === 'IMAGE' && f.visible !== false && f.imageRef,
      );
      return fill?.imageRef && IMAGE_REF.test(fill.imageRef)
        ? [{ name: layer.name.trim(), ref: fill.imageRef }]
        : [];
    }),
  );
}

/** The variants of the first "Nav Icon" component set ("Name=slots" -> slots), by node id. */
export function navIconIds(roots: FigmaNode[]): Record<string, string> {
  const find = (node: FigmaNode): FigmaNode | null => {
    if (node.type === 'COMPONENT_SET' && /^nav icons?$/i.test(node.name.trim()))
      return node;
    for (const child of node.children ?? []) {
      const found = find(child);
      if (found) return found;
    }
    return null;
  };
  for (const root of roots) {
    const set = find(root);
    if (!set) continue;
    const ids: Record<string, string> = {};
    for (const variant of (set.children ?? []) as (FigmaNode & {
      id: string;
    })[]) {
      const name = variant.name
        .match(/(?:^|,\s*)name=([\w-]+)/i)?.[1]
        ?.toLowerCase();
      if (name && !ids[name]) ids[name] = variant.id;
    }
    return ids;
  }
  return {};
}

/**
 * The logo component's node id, for a file whose asset library has no logo image: the first
 * component named "Logo…" ("Logo / Lockup"), a lockup or horizontal one first.
 */
export function logoComponentId(roots: FigmaNode[]): string | null {
  const found: { id: string; name: string }[] = [];
  const walk = (node: FigmaNode) => {
    const id = (node as FigmaNode & { id?: string }).id;
    if (node.type === 'COMPONENT' && id && /^logo\b/i.test(node.name.trim()))
      found.push({ id, name: node.name });
    // A component set's variants are components too; its first one stands for the set.
    if (node.type === 'COMPONENT_SET' && /^logo\b/i.test(node.name.trim())) {
      const first = (node.children ?? [])[0] as
        (FigmaNode & { id?: string }) | undefined;
      if (first?.id) found.push({ id: first.id, name: node.name });
      return;
    }
    (node.children ?? []).forEach(walk);
  };
  roots.forEach(walk);
  const best = found.find((f) => /lockup|horizontal/i.test(f.name)) ?? found[0];
  return best?.id ?? null;
}

const count = (modes: ModeColors) =>
  Object.keys(modes.dark ?? {}).length + Object.keys(modes.light ?? {}).length;

/** Reads a theme's color tokens from a Figma link, for the editor's Import Preset. */
/** Top-level sections that hold the pop-ups ("Pop-ups — DARK", "Pop-ups — LIGHT"). */
const POPUPS = /pop-?ups?/i;
/** The Sign Up pop-up, as the templates name it ("Pop-up / Sign Up"). */
const SIGN_UP_POPUP = /^pop-?up\s*\/\s*sign ?up$/i;
/** The phone version ("Pop-up / Sign In — Mobile"): where its picture strip is read from. */
const MOBILE_POPUP = /^pop-?up\s*\/\s*sign ?(in|up)\s*[—–-]+\s*mobile/i;

/** A Figma paint, as much of it as the pop-up reading needs. */
interface Paint {
  type: string;
  visible?: boolean;
  opacity?: number;
  color?: { r: number; g: number; b: number; a?: number };
  imageRef?: string;
  /** IMAGE paints: STRETCH, FILL, FIT or TILE, and a tile's size as a part of the picture's. */
  scaleMode?: string;
  scalingFactor?: number;
  gradientStops?: {
    position: number;
    color: { r: number; g: number; b: number; a?: number };
  }[];
  gradientHandlePositions?: { x: number; y: number }[];
  /** An image's crop: [[scaleX, 0, offsetX], [0, scaleY, offsetY]], in parts of the image. */
  imageTransform?: number[][];
}

/** A layer of the pop-up, with the styling it is read for. */
interface PopupNode {
  name: string;
  type: string;
  visible?: boolean;
  id?: string;
  absoluteBoundingBox?: { x: number; y: number; width: number; height: number };
  fills?: Paint[];
  strokes?: Paint[];
  strokeWeight?: number;
  effects?: {
    type: string;
    visible?: boolean;
    radius: number;
    offset?: { x: number; y: number };
    color?: { r: number; g: number; b: number; a?: number };
  }[];
  characters?: string;
  style?: {
    fontFamily?: string;
    fontWeight?: number;
    fontSize?: number;
    lineHeightPx?: number;
    letterSpacing?: number;
    textCase?: string;
  };
  children?: PopupNode[];
}

/** One mode's look of a Sign Up pop-up: CSS values, named as the editor's modal look. */
export type PopupStyle = Partial<
  Record<
    | 'background'
    | 'edge'
    | 'shade'
    | 'title'
    | 'titleStroke'
    | 'titleShadow'
    | 'font'
    | 'titleSpacing'
    | 'text'
    | 'input'
    | 'inputEdge'
    | 'placeholder'
    | 'box'
    | 'control'
    | 'controlEdge'
    | 'controlIcon'
    | 'socialIcon'
    | 'button'
    | 'buttonText'
    | 'buttonShadow',
    string
  >
> & { titleSize?: number; titleLine?: number; titleWeight?: number };

/**
 * The file's Sign Up pop-up, for the editor's Sign Up / Sign In modals: its look in each mode
 * it has, its headline and line, and its pictures (the art panel's art, the form's pattern
 * and how see-through the pattern is) as images named "auth-art" and "auth-pattern".
 */
export interface FigmaPopup {
  dark?: PopupStyle;
  light?: PopupStyle;
  copy: { sideTitle?: string; sideText?: string };
  patternOpacity?: number;
  /** The phone version's picture strip: its height (px) and the shade over it. */
  mobileBanner?: number;
  mobileShade?: string;
  /** Which part of the picture the strip shows (a CSS background-position). */
  mobileArtPosition?: string;
  /**
   * The strip as layers to put together into one picture (the art, its shade, the logo; not
   * the close button), each a 2x render with its place in the strip (px), and the strip's size.
   */
  mobileLayers?: { url: string; x: number; y: number; w: number; h: number }[];
  mobileSize?: { w: number; h: number };
}

/** A color as CSS: #rrggbb, or rgb(r g b / a%) when see-through. */
function cssColor(
  c: { r: number; g: number; b: number; a?: number },
  opacity = 1,
): string {
  const a = (c.a ?? 1) * opacity;
  if (a >= 0.995) return toHex(c);
  const ch = (v: number) => Math.round(v * 255);
  return `rgb(${ch(c.r)} ${ch(c.g)} ${ch(c.b)} / ${Math.round(a * 100)}%)`;
}

/** A paint as CSS: a color, or a linear-gradient at the paint's angle. */
function cssPaint(p: Paint): string | undefined {
  if (p.type === 'SOLID' && p.color) return cssColor(p.color, p.opacity);
  if (p.type === 'GRADIENT_LINEAR' && p.gradientStops?.length) {
    const [from, to] = p.gradientHandlePositions ?? [];
    const angle =
      from && to
        ? Math.round(
            (Math.atan2(to.x - from.x, -(to.y - from.y)) * 180) / Math.PI + 360,
          ) % 360
        : 180;
    const stops = p.gradientStops
      .map(
        (s) =>
          `${cssColor(s.color, p.opacity)} ${Math.round(s.position * 100)}%`,
      )
      .join(', ');
    return `linear-gradient(${angle}deg, ${stops})`;
  }
  return undefined;
}

const shown = <T extends { visible?: boolean }>(list: T[] | undefined) =>
  (list ?? []).filter((x) => x.visible !== false);
const fillOf = (n: PopupNode | undefined) =>
  n ? shown(n.fills).map(cssPaint).find(Boolean) : undefined;
const strokeOf = (n: PopupNode | undefined) =>
  n ? shown(n.strokes).map(cssPaint).find(Boolean) : undefined;

/** The first layer (this one or inside) that passes the test. */
function findLayer(
  node: PopupNode,
  test: (n: PopupNode) => boolean,
): PopupNode | undefined {
  if (node.visible === false) return undefined;
  if (test(node)) return node;
  for (const c of node.children ?? []) {
    const hit = findLayer(c, test);
    if (hit) return hit;
  }
  return undefined;
}

const named = (re: RegExp) => (n: PopupNode) => re.test(n.name.trim());
const glyphOf = (n: PopupNode | undefined) =>
  n
    ? fillOf(findLayer(n, (x) => x.type === 'VECTOR' || x.type === 'TEXT'))
    : undefined;

/** A pop-up's look in one mode, read from its layers by the templates' names. */
export function popupStyle(root: PopupNode): PopupStyle {
  const style: PopupStyle = {};
  const put = (key: keyof PopupStyle, value: string | number | undefined) => {
    if (value !== undefined && value !== '')
      (style as Record<string, string | number>)[key] = value;
  };
  put('background', fillOf(root));
  put('edge', strokeOf(root));
  const panel = findLayer(root, named(/^art panel$/i)) ?? root;
  put('shade', fillOf(findLayer(panel, named(/^(scrim|shade)$/i))));
  // The headline is the panel's biggest text; the line under it, the next.
  const texts: PopupNode[] = [];
  const collect = (n: PopupNode) => {
    if (n.visible === false) return;
    if (n.type === 'TEXT') texts.push(n);
    else (n.children ?? []).forEach(collect);
  };
  collect(panel);
  texts.sort((a, b) => (b.style?.fontSize ?? 0) - (a.style?.fontSize ?? 0));
  const [headline, line] = texts;
  if (headline) {
    put('title', fillOf(headline));
    const stroke = strokeOf(headline);
    if (stroke) put('titleStroke', `${headline.strokeWeight ?? 1}px ${stroke}`);
    const shadow = shown(headline.effects).find(
      (e) => e.type === 'DROP_SHADOW',
    );
    if (shadow?.color)
      put(
        'titleShadow',
        `${shadow.offset?.x ?? 0}px ${shadow.offset?.y ?? 0}px ${shadow.radius}px ${cssColor(shadow.color)}`,
      );
    put('font', headline.style?.fontFamily);
    put('titleWeight', headline.style?.fontWeight);
    put('titleSize', headline.style?.fontSize);
    put(
      'titleLine',
      Math.round(headline.style?.lineHeightPx ?? 0) || undefined,
    );
    if (headline.style?.letterSpacing)
      put('titleSpacing', `${+headline.style.letterSpacing.toFixed(2)}px`);
  }
  if (line) put('text', fillOf(line));
  const input = findLayer(
    root,
    (n) => /e-?mail|phone|input/i.test(n.name) && !!fillOf(n) && !!strokeOf(n),
  );
  put('input', fillOf(input));
  put('inputEdge', strokeOf(input));
  put('placeholder', glyphOf(input));
  put('box', strokeOf(findLayer(root, named(/^checkbox$/i))));
  const close = findLayer(root, named(/^close$/i));
  put('control', fillOf(close));
  put('controlEdge', strokeOf(close));
  put('controlIcon', glyphOf(close));
  put(
    'socialIcon',
    glyphOf(findLayer(root, named(/^(google|telegram|apple|facebook)$/i))),
  );
  const button = findLayer(
    root,
    (n) =>
      /^(register|sign ?up|submit)$/i.test(n.name.trim()) && n.type !== 'TEXT',
  );
  put('button', fillOf(button));
  put('buttonText', glyphOf(button));
  const inner = shown(button?.effects).find((e) => e.type === 'INNER_SHADOW');
  if (inner?.color)
    put(
      'buttonShadow',
      `inset ${inner.offset?.x ?? 0}px ${inner.offset?.y ?? 0}px ${inner.radius}px ${cssColor(inner.color)}`,
    );
  return style;
}

/** The pop-up's headline and line, and its picture refs: the art and the form's pattern. */
/** The phone version's picture strip ("Art Banner"): its height and its shade. */
export function mobileStrip(root: PopupNode) {
  const strip =
    findLayer(root, named(/^art ?banner$/i)) ??
    findLayer(
      root,
      (n) => n !== root && /banner|art/i.test(n.name) && !!n.children?.length,
    );
  const height = strip?.absoluteBoundingBox?.height;
  // The picture's crop: its transform's scale is the part of the picture shown, its offset
  // where that part starts, which as a CSS background-position is offset / (1 - scale).
  const art = strip
    ? findLayer(strip, (n) => shown(n.fills).some((f) => f.type === 'IMAGE'))
    : undefined;
  const crop = shown(art?.fills).find(
    (f) => f.type === 'IMAGE',
  )?.imageTransform;
  const position = cropPosition(crop);
  return {
    ...(height ? { mobileBanner: Math.round(height) } : {}),
    ...(strip
      ? { mobileShade: fillOf(findLayer(strip, named(/^(scrim|shade)$/i))) }
      : {}),
    ...(position ? { mobileArtPosition: position } : {}),
  };
}

/**
 * A picture's crop as a CSS background-position: its transform's scale is the part of the
 * picture shown and its offset where that part starts, so the position is offset / (1 - scale).
 */
function cropPosition(crop: number[][] | undefined) {
  if (!crop) return undefined;
  const at = (scale: number | undefined, offset: number | undefined) =>
    scale !== undefined && offset !== undefined && scale < 0.999
      ? `${Math.round((offset / (1 - scale)) * 100)}%`
      : 'center';
  return `${at(crop[0]?.[0], crop[0]?.[2])} ${at(crop[1]?.[1], crop[1]?.[2])}`;
}

/** Top-level sections holding the page templates ("Page Templates — DARK", "… LIGHT MODE"). */
const PAGE_TEMPLATES = /page templates/i;
/** The desktop landing page's template, where the Feature Cards are read from. */
const LANDING_TEMPLATE = /^template\s*\/\s*landing\b(?!.*mobile)/i;
const CASINO_CARD = /^feature card\s*\/\s*casino$/i;
const SPORTS_CARD = /^feature card\s*\/\s*sports?(book)?$/i;

/** One mode's Feature Card look: CSS values named as the editor's card look. */
export type CardStyle = Partial<
  Record<'glow' | 'edge' | 'button' | 'buttonEdge' | 'buttonText', string>
> & { patternOpacity?: number; title?: TextLook };

/**
 * The file's Feature Cards (Casino, Sports), for the editor's big category cards: their look
 * in each mode, which part of the scene shows, the pattern's tile size (a part of the
 * picture's own width) and the illustration's place (px from the card's top and right edge).
 * The scenes and the pattern are the images "card-scene-casino", "card-scene-sports" and
 * "card-pattern".
 */
export interface FigmaCards {
  dark?: CardStyle;
  light?: CardStyle;
  scenePosition?: string;
  patternScale?: number;
  artWidth?: number;
  artHeight?: number;
  artTop?: number;
  artRight?: number;
}

const imageFills = (n: PopupNode | undefined) =>
  shown(n?.fills).filter((f) => f.type === 'IMAGE' && f.imageRef);

/** A Feature Card's look in one mode, read from its layers. */
export function cardStyle(card: PopupNode): CardStyle {
  const style: CardStyle = {};
  const glow = shown(card.fills).find((f) => f.type === 'GRADIENT_RADIAL');
  const glowStop = glow?.gradientStops?.[0];
  if (glowStop) style.glow = cssColor(glowStop.color, glow.opacity);
  const edge = strokeOf(card);
  if (edge) style.edge = edge;
  const button = findLayer(
    card,
    (n) => n !== card && /^button/i.test(n.name.trim()) && n.type !== 'TEXT',
  );
  const put = (key: 'button' | 'buttonEdge' | 'buttonText', v?: string) => {
    if (v) style[key] = v;
  };
  put('button', fillOf(button));
  put('buttonEdge', strokeOf(button));
  put('buttonText', glyphOf(button));
  // The title: the biggest text outside the button.
  const texts: PopupNode[] = [];
  const collect = (n: PopupNode) => {
    if (n.visible === false || n === button) return;
    if (n.type === 'TEXT') texts.push(n);
    else (n.children ?? []).forEach(collect);
  };
  collect(card);
  texts.sort((a, b) => (b.style?.fontSize ?? 0) - (a.style?.fontSize ?? 0));
  if (texts[0]) style.title = textLook(texts[0]);
  const pattern = imageFills(card).find((f) => f.scaleMode === 'TILE');
  if (pattern?.opacity !== undefined)
    style.patternOpacity = +pattern.opacity.toFixed(2);
  return style;
}

/** A Feature Card's pictures (its scene, the tiled pattern) and the illustration's place. */
export function cardParts(card: PopupNode) {
  const fills = imageFills(card);
  const scene = fills.find((f) => f.scaleMode !== 'TILE');
  const pattern = fills.find((f) => f.scaleMode === 'TILE');
  const box = card.absoluteBoundingBox;
  const art = findLayer(card, named(/^illustration$/i))?.absoluteBoundingBox;
  const place =
    box && art
      ? {
          artWidth: Math.round(art.width),
          artHeight: Math.round(art.height),
          artTop: Math.round(art.y - box.y),
          artRight: Math.round(box.x + box.width - (art.x + art.width)),
        }
      : {};
  const position = cropPosition(scene?.imageTransform);
  return {
    scene: scene?.imageRef,
    pattern: pattern?.imageRef,
    ...(pattern?.scalingFactor ? { patternScale: pattern.scalingFactor } : {}),
    ...(position ? { scenePosition: position } : {}),
    ...place,
  };
}

/** A layer of a frame's background, for the editor to draw (colors are CSS colors). */
export type BgPaint =
  | { type: 'solid'; color: string }
  | {
      type: 'linear' | 'radial';
      /** Figma's gradient handles, in parts of the frame's width and height. */
      handles: { x: number; y: number }[];
      stops: { position: number; color: string }[];
    }
  | {
      type: 'image';
      /** The picture (a key of FigmaLooks.images). */
      ref: string;
      /** STRETCH (cropped by `transform`), FILL, FIT or TILE (`scale` of its own size). */
      mode: string;
      transform?: number[][];
      scale?: number;
      opacity?: number;
    };

/** A text's look: fill (a gradient works), outline ("2px #000"), shadow, font and size. */
export interface TextLook {
  fill?: string;
  stroke?: string;
  shadow?: string;
  font?: string;
  weight?: number;
  size?: number;
  line?: number;
  spacing?: string;
  upper?: boolean;
}

/**
 * A frame of the templates (the CTA Strip, the Install Banner) in one mode: its size and its
 * background's layers, its color, edge and shadow, its title and line, its button, and the
 * picture standing out of it (its place in px from the frame's top and right edge).
 */
export interface FrameLook {
  width: number;
  height: number;
  paints: BgPaint[];
  base?: string;
  edge?: string;
  shadow?: string;
  title?: TextLook;
  text?: string;
  button?: {
    fill?: string;
    text?: string;
    weight?: number;
    edge?: string;
    shadow?: string;
  };
  art?: {
    ref: string;
    width: number;
    height: number;
    top: number;
    right: number;
    shadow?: string;
  };
}

/** The CTA Strip's and the Install Banner's looks by mode, and their pictures' links. */
export interface FigmaLooks {
  cta?: Partial<Record<Mode, FrameLook>>;
  install?: Partial<Record<Mode, FrameLook>>;
  /** The page's background picture behind the top of every page ("First Fold Ground"). */
  ground?: Partial<Record<Mode, FrameLook>>;
  images: Record<string, string>;
}

const CTA_STRIP = /cta strip/i;
const INSTALL_BANNER = /^install banner$/i;
const PAGE_GROUND = /^first fold ground$/i;

const effectCss = (
  e: NonNullable<PopupNode['effects']>[number],
  inset = false,
) =>
  e.color
    ? `${inset ? 'inset ' : ''}${e.offset?.x ?? 0}px ${e.offset?.y ?? 0}px ${e.radius}px ${cssColor(e.color)}`
    : undefined;

/** A layer's drop shadows (and inner ones) as a CSS box-shadow. */
function boxShadow(n: PopupNode | undefined) {
  const list = shown(n?.effects)
    .filter((e) => e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW')
    .map((e) => effectCss(e, e.type === 'INNER_SHADOW'))
    .filter(Boolean);
  return list.length ? list.join(', ') : undefined;
}

/** A text layer's look. */
export function textLook(n: PopupNode): TextLook {
  const look: TextLook = {};
  const fill = fillOf(n);
  if (fill) look.fill = fill;
  const stroke = strokeOf(n);
  if (stroke) look.stroke = `${n.strokeWeight ?? 1}px ${stroke}`;
  const shadow = shown(n.effects).find((e) => e.type === 'DROP_SHADOW');
  const css = shadow && effectCss(shadow);
  if (css) look.shadow = css;
  const st = n.style ?? {};
  if (st.fontFamily) look.font = st.fontFamily;
  if (st.fontWeight) look.weight = st.fontWeight;
  if (st.fontSize) look.size = st.fontSize;
  if (st.lineHeightPx) look.line = Math.round(st.lineHeightPx);
  if (st.letterSpacing) look.spacing = `${+st.letterSpacing.toFixed(2)}px`;
  if (st.textCase === 'UPPER') look.upper = true;
  return look;
}

/** A frame's background layers, bottom first. */
function bgPaints(n: PopupNode): BgPaint[] {
  return shown(n.fills).flatMap((p): BgPaint[] => {
    const alpha = p.opacity ?? 1;
    if (p.type === 'SOLID' && p.color)
      return [{ type: 'solid', color: cssColor(p.color, alpha) }];
    if (
      (p.type === 'GRADIENT_LINEAR' || p.type === 'GRADIENT_RADIAL') &&
      p.gradientStops?.length &&
      p.gradientHandlePositions?.length
    )
      return [
        {
          type: p.type === 'GRADIENT_LINEAR' ? 'linear' : 'radial',
          handles: p.gradientHandlePositions,
          stops: p.gradientStops.map((st) => ({
            position: st.position,
            color: cssColor(st.color, alpha),
          })),
        },
      ];
    if (p.type === 'IMAGE' && p.imageRef)
      return [
        {
          type: 'image',
          ref: p.imageRef,
          mode: p.scaleMode ?? 'FILL',
          ...(p.imageTransform ? { transform: p.imageTransform } : {}),
          ...(p.scalingFactor ? { scale: p.scalingFactor } : {}),
          ...(alpha < 1 ? { opacity: +alpha.toFixed(3) } : {}),
        },
      ];
    return [];
  });
}

/** A template frame's look in one mode, read from its layers. */
export function frameLook(frame: PopupNode): FrameLook | null {
  const box = frame.absoluteBoundingBox;
  if (!box) return null;
  const look: FrameLook = {
    width: Math.round(box.width),
    height: Math.round(box.height),
    paints: bgPaints(frame),
  };
  const solid = shown(frame.fills).find((p) => p.type === 'SOLID' && p.color);
  if (solid?.color) look.base = cssColor(solid.color, solid.opacity);
  const edge = strokeOf(frame);
  if (edge) look.edge = edge;
  const shadow = boxShadow(frame);
  if (shadow) look.shadow = shadow;
  const button = findLayer(
    frame,
    (n) => n !== frame && /^button/i.test(n.name.trim()) && n.type !== 'TEXT',
  );
  if (button) {
    const label = findLayer(button, (n) => n.type === 'TEXT');
    look.button = {};
    const b = look.button;
    const fill = fillOf(button);
    if (fill) b.fill = fill;
    const text = label && fillOf(label);
    if (text) b.text = text;
    if (label?.style?.fontWeight) b.weight = label.style.fontWeight;
    const bEdge = strokeOf(button);
    if (bEdge) b.edge = bEdge;
    const bShadow = boxShadow(button);
    if (bShadow) b.shadow = bShadow;
  }
  // The title is the biggest text outside the button; the line, the next.
  const texts: PopupNode[] = [];
  const collect = (n: PopupNode) => {
    if (n.visible === false || n === button) return;
    if (n.type === 'TEXT') texts.push(n);
    else (n.children ?? []).forEach(collect);
  };
  collect(frame);
  texts.sort((a, b) => (b.style?.fontSize ?? 0) - (a.style?.fontSize ?? 0));
  if (texts[0]) look.title = textLook(texts[0]);
  const line = texts[1] && fillOf(texts[1]);
  if (line) look.text = line;
  const art = findLayer(
    frame,
    (n) =>
      n !== frame &&
      n !== button &&
      /art|illustration|image|picture/i.test(n.name) &&
      shown(n.fills).some((f) => f.type === 'IMAGE' && f.imageRef),
  );
  const artBox = art?.absoluteBoundingBox;
  const artRef = shown(art?.fills).find((f) => f.type === 'IMAGE')?.imageRef;
  if (art && artBox && artRef) {
    const drop = shown(art.effects).find((e) => e.type === 'DROP_SHADOW');
    look.art = {
      ref: artRef,
      width: Math.round(artBox.width),
      height: Math.round(artBox.height),
      top: Math.round(artBox.y - box.y),
      right: Math.round(box.x + box.width - (artBox.x + artBox.width)),
      ...(drop?.color
        ? {
            shadow: `drop-shadow(${drop.offset?.x ?? 0}px ${drop.offset?.y ?? 0}px ${drop.radius / 2}px ${cssColor(drop.color)})`,
          }
        : {}),
    };
  }
  return look;
}

/** The phone strip's layers to render (all but the close button), placed in the strip. */
export function stripLayers(root: PopupNode) {
  const strip = findLayer(root, named(/^art ?banner$/i));
  const box = strip?.absoluteBoundingBox;
  if (!strip || !box) return null;
  const layers = (strip.children ?? [])
    .filter(
      (c) =>
        c.visible !== false &&
        c.id &&
        c.absoluteBoundingBox &&
        !/^close$/i.test(c.name.trim()),
    )
    .map((c) => ({
      id: c.id!,
      x: c.absoluteBoundingBox!.x - box.x,
      y: c.absoluteBoundingBox!.y - box.y,
      w: c.absoluteBoundingBox!.width,
      h: c.absoluteBoundingBox!.height,
    }));
  return layers.length
    ? { layers, size: { w: box.width, h: box.height } }
    : null;
}

export function popupParts(root: PopupNode) {
  const image = (n: PopupNode | undefined) =>
    n
      ? shown(n.fills).find((f) => f.type === 'IMAGE' && f.imageRef)
      : undefined;
  const panel = findLayer(root, named(/^art panel$/i));
  const art = panel
    ? (image(findLayer(panel, (n) => n !== panel && !!image(n))) ??
      image(panel))
    : undefined;
  const form = findLayer(root, named(/^form$/i));
  const pattern = image(form);
  const texts: PopupNode[] = [];
  const collect = (n: PopupNode) => {
    if (n.visible === false) return;
    if (n.type === 'TEXT') texts.push(n);
    else (n.children ?? []).forEach(collect);
  };
  if (panel) collect(panel);
  texts.sort((a, b) => (b.style?.fontSize ?? 0) - (a.style?.fontSize ?? 0));
  return {
    art: art?.imageRef,
    pattern: pattern?.imageRef,
    patternOpacity: pattern?.opacity,
    copy: {
      ...(texts[0]?.characters
        ? { sideTitle: texts[0].characters.trim() }
        : {}),
      ...(texts[1]?.characters ? { sideText: texts[1].characters.trim() } : {}),
    },
  };
}

@Injectable()
export class FigmaService {
  constructor(private readonly config: ConfigService) {}

  async colors(url: string): Promise<FigmaColors> {
    const link = parseFigmaLink(url);
    if (!link) throw new BadRequestException('That isn’t a Figma file link.');
    const file = await this.get<{ name: string; document: FigmaNode }>(
      `/v1/files/${link.fileKey}?depth=2`,
    );
    const topLevel = (file.document.children ?? []).flatMap(
      (page) => (page.children ?? []) as (FigmaNode & { id: string })[],
    );

    // Variables need a Figma Enterprise plan; without one, read the style guide swatches.
    let modes = await this.get<{ meta: FigmaVariables }>(
      `/v1/files/${link.fileKey}/variables/local`,
    )
      .then(({ meta }) => variableColors(meta))
      .catch(() => ({}) as ModeColors);
    if (!count(modes)) {
      const sections = topLevel
        .filter((n) => STYLE_GUIDE.test(n.name))
        .map((n) => n.id);
      // A link to a whole page (node-id=0-1) would read every frame on it, tens of MB; the
      // style guide sections are on the page anyway.
      const pages = new Set(
        ((file.document.children ?? []) as (FigmaNode & { id: string })[]).map(
          (p) => p.id,
        ),
      );
      const linked =
        link.nodeId && !pages.has(link.nodeId) ? [link.nodeId] : [];
      const ids = [...new Set([...sections, ...linked])];
      if (ids.length) {
        const { nodes } = await this.get<{
          nodes: Record<string, { document: FigmaNode } | null>;
        }>(
          `/v1/files/${link.fileKey}/nodes?ids=${encodeURIComponent(ids.join(','))}`,
        );
        modes = swatchColors(
          ids
            .map((id) => nodes[id]?.document)
            .filter((n): n is FigmaNode => !!n),
        );
      }
    }
    if (!count(modes)) {
      throw new UnprocessableEntityException(
        'No color tokens found. Link a file with a style guide of named swatches (bg/page, text/primary…), or link the swatch frame itself.',
      );
    }
    const [images, icons, popup, landing] = await Promise.all([
      this.images(link.fileKey, topLevel),
      this.icons(link.fileKey, topLevel),
      this.popup(link.fileKey, topLevel),
      this.landing(link.fileKey, topLevel),
    ]);
    if (popup) images.push(...popup.images);
    if (landing) images.push(...landing.images);
    // No full logo in the asset library ("logo" / "logo-horizontal"; a "logo-mark" is only the
    // emblem): the logo component, rendered (e.g. "Logo / Lockup", which the page templates'
    // headers use). Named "logo", so it fills the logo slot before any "logo-…" image.
    if (!images.some((i) => /^logo(-horizontal)?$/i.test(i.name))) {
      const logo = await this.logoComponent(link.fileKey, topLevel);
      if (logo) images.push(logo);
    }
    return {
      name: file.name,
      modes,
      images,
      icons,
      ...(popup ? { popup: popup.popup } : {}),
      ...(landing?.cards ? { cards: landing.cards } : {}),
      ...(landing?.looks ? { looks: landing.looks } : {}),
    };
  }

  /**
   * The desktop Landing template's Feature Cards ("Feature Card / Casino", "… / Sports"), CTA
   * Strip and sidebar Install Banner (a section named "…Light…" holds Light mode's): the
   * cards' look, with their scenes and pattern as images, and the strip's and banner's looks
   * with their pictures' links. Extra like the art: failures give none.
   */
  private async landing(
    fileKey: string,
    topLevel: (FigmaNode & { id: string })[],
  ): Promise<{
    cards?: FigmaCards;
    looks?: FigmaLooks;
    images: FigmaImage[];
  } | null> {
    const sections = topLevel.filter((n) => PAGE_TEMPLATES.test(n.name));
    if (!sections.length) return null;
    try {
      const { nodes: outline } = await this.get<{
        nodes: Record<string, { document: FigmaNode & { id: string } } | null>;
      }>(
        `/v1/files/${fileKey}/nodes?depth=1&ids=${encodeURIComponent(sections.map((n) => n.id).join(','))}`,
      );
      const found: { mode: Mode; id: string }[] = [];
      for (const section of sections) {
        const mode: Mode = /light/i.test(section.name) ? 'light' : 'dark';
        if (found.some((f) => f.mode === mode)) continue;
        const children = (outline[section.id]?.document.children ??
          []) as (FigmaNode & { id: string })[];
        const hit = children.find((c) => LANDING_TEMPLATE.test(c.name.trim()));
        if (hit) found.push({ mode, id: hit.id });
      }
      if (!found.length) return null;
      const { nodes } = await this.get<{
        nodes: Record<string, { document: PopupNode } | null>;
      }>(
        `/v1/files/${fileKey}/nodes?ids=${encodeURIComponent(found.map((f) => f.id).join(','))}`,
      );
      const cards: FigmaCards = {};
      const looks: Omit<FigmaLooks, 'images'> = {};
      for (const { mode, id } of found) {
        const page = nodes[id]?.document;
        if (!page) continue;
        for (const [key, re] of [
          ['cta', CTA_STRIP],
          ['install', INSTALL_BANNER],
          ['ground', PAGE_GROUND],
        ] as const) {
          const frame = findLayer(page, named(re));
          const look = frame && frameLook(frame);
          if (look) (looks[key] ??= {})[mode] = look;
        }
      }
      let refs:
        { casino?: string; sports?: string; pattern?: string } | undefined;
      // Dark mode's pictures and places, else the first mode's.
      const darkFirst = [...found].sort(
        (a, b) => Number(b.mode === 'dark') - Number(a.mode === 'dark'),
      );
      for (const { mode, id } of darkFirst) {
        const page = nodes[id]?.document;
        const casino = page && findLayer(page, named(CASINO_CARD));
        const sports = page && findLayer(page, named(SPORTS_CARD));
        const card = casino ?? sports;
        if (!card) continue;
        cards[mode] = cardStyle(card);
        if (refs) continue;
        const { scene, pattern, ...place } = cardParts(card);
        Object.assign(cards, place);
        refs = {
          casino: casino ? scene : undefined,
          sports: sports ? cardParts(sports).scene : undefined,
          pattern,
        };
      }
      const lookRefs = new Set<string>();
      for (const byMode of [looks.cta, looks.install, looks.ground])
        for (const look of Object.values(byMode ?? {})) {
          for (const p of look.paints)
            if (p.type === 'image') lookRefs.add(p.ref);
          if (look.art) lookRefs.add(look.art.ref);
        }
      if (!refs && !lookRefs.size) return null;
      const images: FigmaImage[] = [];
      const lookImages: Record<string, string> = {};
      if (refs?.casino || refs?.sports || refs?.pattern || lookRefs.size) {
        const { meta } = await this.get<{
          meta: { images: Record<string, string> };
        }>(`/v1/files/${fileKey}/images`);
        const add = (name: string, ref: string | undefined) => {
          if (ref && meta.images[ref])
            images.push({ name, url: meta.images[ref] });
        };
        add('card-scene-casino', refs?.casino);
        add('card-scene-sports', refs?.sports);
        add('card-pattern', refs?.pattern);
        for (const ref of lookRefs)
          if (meta.images[ref]) lookImages[ref] = meta.images[ref];
      }
      return {
        ...(refs ? { cards } : {}),
        ...(looks.cta || looks.install || looks.ground
          ? { looks: { ...looks, images: lookImages } }
          : {}),
        images,
      };
    } catch {
      return null;
    }
  }

  /**
   * The Sign Up pop-up ("Pop-up / Sign Up" in the Pop-ups sections; a section named "…Light…"
   * holds Light mode's): its look, and its art and pattern as images. Extra like the art:
   * failures give none.
   */
  private async popup(
    fileKey: string,
    topLevel: (FigmaNode & { id: string })[],
  ): Promise<{ popup: FigmaPopup; images: FigmaImage[] } | null> {
    const sections = topLevel.filter((n) => POPUPS.test(n.name));
    if (!sections.length) return null;
    try {
      const { nodes: outline } = await this.get<{
        nodes: Record<string, { document: FigmaNode & { id: string } } | null>;
      }>(
        `/v1/files/${fileKey}/nodes?depth=1&ids=${encodeURIComponent(sections.map((n) => n.id).join(','))}`,
      );
      const found: { mode: Mode; id: string }[] = [];
      let mobileId: string | undefined;
      for (const section of sections) {
        const mode: Mode = /light/i.test(section.name) ? 'light' : 'dark';
        const children = (outline[section.id]?.document.children ??
          []) as (FigmaNode & { id: string })[];
        const hit = children.find((c) => SIGN_UP_POPUP.test(c.name.trim()));
        if (hit && !found.some((f) => f.mode === mode))
          found.push({ mode, id: hit.id });
        // The phone version: Dark mode's, else the first.
        const mobile = children.find((c) => MOBILE_POPUP.test(c.name.trim()));
        if (mobile && (!mobileId || mode === 'dark')) mobileId = mobile.id;
      }
      if (!found.length) return null;
      const ids = [...found.map((f) => f.id), ...(mobileId ? [mobileId] : [])];
      const { nodes } = await this.get<{
        nodes: Record<string, { document: PopupNode } | null>;
      }>(`/v1/files/${fileKey}/nodes?ids=${encodeURIComponent(ids.join(','))}`);
      const popup: FigmaPopup = { copy: {} };
      let refs: ReturnType<typeof popupParts> | undefined;
      for (const { mode, id } of found) {
        const root = nodes[id]?.document;
        if (!root) continue;
        popup[mode] = popupStyle(root);
        if (!refs || mode === 'dark') refs = popupParts(root);
      }
      if (!refs) return null;
      popup.copy = refs.copy;
      if (refs.patternOpacity !== undefined)
        popup.patternOpacity = refs.patternOpacity;
      const mobile = mobileId ? nodes[mobileId]?.document : undefined;
      if (mobile) {
        Object.assign(popup, mobileStrip(mobile));
        // Its strip as renders of its layers, which the editor puts into one picture.
        // Extra like the art: a failed render leaves the strip to the CSS.
        const parts = stripLayers(mobile);
        if (parts) {
          try {
            const { images: renders } = await this.get<{
              images: Record<string, string | null>;
            }>(
              `/v1/images/${fileKey}?format=png&scale=2&ids=${encodeURIComponent(parts.layers.map((l) => l.id).join(','))}`,
            );
            const layers = parts.layers.flatMap(({ id, ...at }) =>
              renders[id] ? [{ url: renders[id], ...at }] : [],
            );
            if (layers.length === parts.layers.length) {
              popup.mobileLayers = layers;
              popup.mobileSize = parts.size;
            }
          } catch {
            // No strip picture.
          }
        }
      }
      const images: FigmaImage[] = [];
      if (refs.art || refs.pattern) {
        const { meta } = await this.get<{
          meta: { images: Record<string, string> };
        }>(`/v1/files/${fileKey}/images`);
        if (refs.art && meta.images[refs.art])
          images.push({ name: 'auth-art', url: meta.images[refs.art] });
        if (refs.pattern && meta.images[refs.pattern])
          images.push({ name: 'auth-pattern', url: meta.images[refs.pattern] });
      }
      return { popup, images };
    } catch {
      return null;
    }
  }

  /** The logo component as a 2x PNG named "logo". Extra like the art: failures give none. */
  private async logoComponent(
    fileKey: string,
    topLevel: (FigmaNode & { id: string })[],
  ): Promise<FigmaImage | null> {
    const sections = topLevel
      .filter((n) => COMPONENTS.test(n.name))
      .map((n) => n.id);
    if (!sections.length) return null;
    try {
      // Section > page frame > panel > component.
      const { nodes } = await this.get<{
        nodes: Record<string, { document: FigmaNode } | null>;
      }>(
        `/v1/files/${fileKey}/nodes?depth=4&ids=${encodeURIComponent(sections.join(','))}`,
      );
      const id = logoComponentId(
        sections
          .map((s) => nodes[s]?.document)
          .filter((n): n is FigmaNode => !!n),
      );
      if (!id) return null;
      const { images } = await this.get<{
        images: Record<string, string | null>;
      }>(
        `/v1/images/${fileKey}?format=png&scale=2&ids=${encodeURIComponent(id)}`,
      );
      return images[id] ? { name: 'logo', url: images[id] } : null;
    } catch {
      return null;
    }
  }

  /**
   * The asset library images with download links. The art is extra: a file without an asset
   * library, or a failed lookup, still imports its colors.
   */
  private async images(
    fileKey: string,
    topLevel: (FigmaNode & { id: string })[],
  ) {
    const libraries = topLevel
      .filter((n) => ASSET_LIBRARY.test(n.name))
      .map((n) => n.id);
    if (!libraries.length) return [];
    try {
      const { nodes } = await this.get<{
        nodes: Record<string, { document: FigmaNode } | null>;
      }>(
        `/v1/files/${fileKey}/nodes?depth=1&ids=${encodeURIComponent(libraries.join(','))}`,
      );
      const found = libraryImages(
        libraries
          .map((id) => nodes[id]?.document)
          .filter((n): n is FigmaNode => !!n),
      );
      if (!found.length) return [];
      const { meta } = await this.get<{
        meta: { images: Record<string, string> };
      }>(`/v1/files/${fileKey}/images`);
      return found.flatMap(({ name, ref }): FigmaImage[] =>
        meta.images[ref] ? [{ name, url: meta.images[ref] }] : [],
      );
    } catch {
      return [];
    }
  }

  /** The Nav Icon set's icons exported as SVG. Extra like the art: failures give none. */
  private async icons(
    fileKey: string,
    topLevel: (FigmaNode & { id: string })[],
  ) {
    const sections = topLevel
      .filter((n) => COMPONENTS.test(n.name))
      .map((n) => n.id);
    if (!sections.length) return [];
    try {
      // Section > panel > component set > variants.
      const { nodes } = await this.get<{
        nodes: Record<string, { document: FigmaNode } | null>;
      }>(
        `/v1/files/${fileKey}/nodes?depth=4&ids=${encodeURIComponent(sections.join(','))}`,
      );
      const ids = navIconIds(
        sections
          .map((id) => nodes[id]?.document)
          .filter((n): n is FigmaNode => !!n),
      );
      const names = Object.keys(ids);
      if (!names.length) return [];
      const { images } = await this.get<{
        images: Record<string, string | null>;
      }>(
        `/v1/images/${fileKey}?format=svg&ids=${encodeURIComponent(names.map((n) => ids[n]).join(','))}`,
      );
      return names.flatMap((name): FigmaImage[] => {
        const url = images[ids[name]];
        return url ? [{ name, url }] : [];
      });
    } catch {
      return [];
    }
  }

  private async get<T>(path: string): Promise<T> {
    const token = this.config.get<string>('FIGMA_TOKEN');
    if (!token)
      throw new ServiceUnavailableException(
        'Figma import isn’t set up on this server (FIGMA_TOKEN).',
      );
    let response: Response;
    let body: unknown;
    try {
      response = await fetch(`${FIGMA_API}${path}`, {
        headers: { 'X-Figma-Token': token },
        signal: AbortSignal.timeout(30_000),
      });
      // The timeout also covers reading the body, so read it in here too.
      body = response.ok ? await response.json() : null;
    } catch {
      throw new BadGatewayException('Couldn’t reach Figma. Try again.');
    }
    if (response.status === 404)
      throw new NotFoundException('Figma file not found. Check the link.');
    if (response.status === 403) {
      throw new BadGatewayException(
        'Figma refused access. Share the file with the account that owns FIGMA_TOKEN.',
      );
    }
    if (!response.ok)
      throw new BadGatewayException(
        `Figma answered ${response.status}. Try again.`,
      );
    return body as T;
  }
}

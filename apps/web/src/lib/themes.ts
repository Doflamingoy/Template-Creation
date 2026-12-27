// Theme art: the images a preset brings with it (logo, banner images, card art, the VIP
// hero, left navigation icons). The files live in public/themes/<theme>/; picking the
// preset puts them into the site, and picking another preset takes them out again.

import type { AuthLook } from '@/lib/authModal'
import type { CardLook, CtaLook, InstallLook, PageGround } from '@/lib/pageDraft'

/** Theme images are served from here; Publish copies them into the zip's images/ folder. */
export const THEME_PREFIX = `${import.meta.env.BASE_URL}themes/`

export interface ThemeArt {
  logo: string
  /** Banner images, used in turn by every Hero Banner's banners. */
  banners: string[]
  /** Card art by card title ("Casino", "Sports"…). */
  cards: Record<string, string>
  /** Art beside the VIP Club page's hero text. */
  vipHero: string
  /** Left navigation icons by item label. */
  icons: Record<string, string>
  /** A page's own first banner image, by page address (/affiliate…). */
  pageBanners: Record<string, string>
  /** The Affiliate page: its two offer cards' art and the How it works art. */
  affiliate: { offers: string[]; how: string }
  /** The sidebar's install card, when the theme has its own (see InstallLook). */
  install?: InstallLook
  /** The Feature Showcase strips, when the theme has its own (see CtaLook). */
  cta?: CtaLook
  /** The big category cards, when the theme has its own (see CardLook). */
  cardLook?: CardLook
  /** The picture behind the top of every page, when the theme has one (see PageGround). */
  ground?: PageGround
  /** The Sign Up / Sign In modals, when the theme has its own (see AuthLook). */
  auth?: AuthLook
}

export function isThemeImage(url: string | undefined) {
  return !!url && url.startsWith(THEME_PREFIX)
}

/** Every image in some art (an imported preset's media:<id> images, say). */
export function artImages(art: Partial<ThemeArt> | undefined): string[] {
  const out: string[] = []
  const walk = (v: unknown) => {
    if (typeof v === 'string') {
      if (v) out.push(v)
    } else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  walk(art)
  return out
}

/** Left navigation icons by item label: the icon's name in a theme's icon set. */
export const NAV_ICONS: Record<string, string> = {
  Casino: 'casino-lobby',
  'All Casino': 'casino-lobby',
  'Live Casino': 'live-casino',
  Slots: 'slots',
  'Table Games': 'poker',
  'New Releases': 'fast-games',
  Sports: 'sportsbook',
  Promotions: 'promotions',
  'Casino Bonus': 'bonuses',
  'Sports Bonus': 'bonuses',
  'Sign-up Bonus': 'bonuses',
  'Welcome Package': 'bonuses',
  'Level Up Bonus': 'bonuses',
  'Weekly Cashback': 'bonuses',
  'VIP Club': 'vip-club',
  Bonus: 'bonuses',
  Affiliate: 'affiliate',
  'Live Support': 'live-support',
  Providers: 'providers',
}

/**
 * A theme's art, from public/themes/<theme>/: its logo, the banner images (in the order
 * banners use them), the Casino and Sports card art, the VIP hero, and its icon set for the
 * mode (icons/ or icons-light/).
 */
function themeArt(theme: string, banners: string[], iconSet: 'icons' | 'icons-light'): ThemeArt {
  const art = (file: string) => `${THEME_PREFIX}${theme}/${file}`
  return {
    logo: art('logo.webp'),
    banners: banners.map((b) => art(`${b}.webp`)),
    cards: { Casino: art('feature-casino.webp'), Sports: art('feature-sports.webp') },
    vipHero: art('hero-vip.webp'),
    icons: Object.fromEntries(
      Object.entries(NAV_ICONS).map(([label, name]) => [label, art(`${iconSet}/${name}.svg`)]),
    ),
    pageBanners: { '/affiliate': art('hero-affiliate.webp') },
    affiliate: {
      offers: [art('aff-referral.webp'), art('aff-commission.webp')],
      how: art('aff-how.webp'),
    },
  }
}

const PIRATE_BANNERS = ['hero-landing', 'promo-kraken', 'promo-tournament']
/** Pirate Ship's Install Banner, from its Figma file: a sea chart behind, a teal glow from the
 *  left, a gold edge, and a gold Pirata One title outlined in teal. */
const PIRATE_INSTALL: InstallLook = {
  art: `${THEME_PREFIX}pirate/install-art.webp`,
  pattern: `${THEME_PREFIX}pirate/install-pattern.webp`,
  patternFit: 'stretch',
  patternOpacity: 0.35,
  patternOpacityLight: 0.14,
  background: '#12292b',
  backgroundLight: '#eef3f2',
  edge: 'rgb(242 192 74 / 60%)',
  edgeLight: 'rgb(158 110 12 / 60%)',
  glow: '#00a6d6',
  glowShape: '83% 36% at -8% 50%',
  glowStrength: '22%',
  noShade: true,
  title: 'linear-gradient(180deg, #fcebc0 0%, #f2c04a 50%, #ebaf25 100%)',
  titleLight: '#644408',
  titleStroke: '2px #0e6e78',
  titleStrokeLight: 'none',
  titleShadow: '0 3px 0 rgb(2 17 17 / 90%)',
  titleSize: 20,
  titleLine: 28,
  titleUpper: true,
  font: 'Pirata One',
  padding: '16px 80px 16px 14px',
}
/** Pirate Ship's CTA Strip, from its Figma file: a golden sea behind, the treasure chest, a
 *  gold Pirata One title outlined in teal and a gold button. */
const PIRATE_GOLD = 'linear-gradient(180deg, #fcebc0 0%, #f2c04a 40%, #ebaf25 52%, #f2c04a 60%, #9e6e0c 100%)'
/** Pirate Ship's Feature Cards, from its Figma file: the sea at dawn behind them shaded from the
 *  left in deep teal (dark in both modes), a gold Pirata One title outlined in teal, the gold
 *  button, and the chest and the trophy popping out of the card. */
const PIRATE_CARDS: CardLook = {
  scenes: {
    Casino: `${THEME_PREFIX}pirate/scene-sea.webp`,
    Sports: `${THEME_PREFIX}pirate/scene-sea.webp`,
  },
  scenePosition: 'center 72%',
  base: '#061a1a',
  shade:
    'linear-gradient(90deg, rgb(6 26 26 / 92%) 0%, rgb(6 26 26 / 80%) 45%, rgb(6 26 26 / 0%) 72%)',
  topShade: false,
  shadow: '0 10px 28px rgb(0 0 0 / 45%)',
  text: '#a7aebe',
  title: PIRATE_GOLD,
  titleFont: 'Pirata One',
  titleSize: 24,
  titleLine: 32,
  titleSpacing: '0.5px',
  titleUpper: true,
  titleStroke: '2.25px #0e6e78',
  titleShadow: '0 3px 0 rgb(2 17 17 / 90%)',
  edge: 'rgb(242 192 74 / 60%)',
  edgeLight: 'rgb(158 110 12 / 60%)',
  button: PIRATE_GOLD,
  buttonEdge: '#f2c04a',
  buttonEdgeLight: '#9e6e0c',
  buttonText: '#000000',
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 45%), 0 4px 10px rgb(2 17 17 / 70%)',
  popOut: true,
  artWidth: 274,
  artHeight: 178,
  artTop: -18,
  artRight: 12,
}
const PIRATE_CARD_ART = {
  Casino: `${THEME_PREFIX}pirate/card-casino.webp`,
  Sports: `${THEME_PREFIX}pirate/card-sports.webp`,
}
/** Pirate Ship's Sign Up pop-up, from its Figma file: the captain at sea under a deep-teal
 *  shade with the logo on it, a gold Pirata One headline outlined in teal, teal fields, teal
 *  close and social buttons, the gold button; on phones its strip as one picture. */
const PIRATE_AUTH: AuthLook = {
  art: `${THEME_PREFIX}pirate/auth-art.webp`,
  logo: `${THEME_PREFIX}pirate/logo.webp`,
  shade:
    'linear-gradient(180deg, rgb(2 17 17 / 55%) 0%, rgb(2 17 17 / 0%) 20%, rgb(2 17 17 / 0%) 60%, rgb(2 17 17 / 85%) 78%, #021111 100%)',
  mobileBanner: 240,
  mobileArtPosition: 'center 0%',
  mobileShade:
    'linear-gradient(180deg, rgb(2 17 17 / 72%) 0%, rgb(2 17 17 / 0%) 42%, rgb(2 17 17 / 0%) 78%, rgb(2 17 17 / 55%) 100%)',
  mobileArt: `${THEME_PREFIX}pirate/auth-mobile.webp`,
  background: '#0c2828',
  backgroundLight: '#fffdf8',
  edge: 'rgb(242 192 74 / 60%)',
  edgeLight: '#9e6e0c',
  title: PIRATE_GOLD,
  titleStroke: '2.25px #0e6e78',
  titleShadow: '0px 3px 0px rgb(2 17 17 / 90%)',
  titleSize: 34,
  titleLine: 40,
  titleSpacing: '0.5px',
  font: 'Pirata One',
  text: 'rgb(255 255 255 / 85%)',
  input: '#0a2222',
  inputLight: '#eae2cf',
  inputEdge: '#eef3f2',
  inputEdgeLight: '#55626c',
  placeholder: '#959eab',
  placeholderLight: '#55626c',
  box: '#1e4848',
  boxLight: '#0b5a62',
  control: '#0e6e78',
  controlEdge: '#5cc8d2',
  controlEdgeLight: '#0b5a62',
  controlIcon: '#eef3f2',
  controlIconLight: '#021111',
  socialIcon: '#ffffff',
  button: PIRATE_GOLD,
  buttonText: '#000000',
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 45%)',
  copy: {
    sideTitle: 'Unlock Endless Plunder',
    sideText: 'Join the crew and set sail on a journey of luck, adventure and reward.',
  },
}
const PIRATE_CTA: CtaLook = {
  background: `${THEME_PREFIX}pirate/cta-bg.webp`,
  backgroundFit: 'cover',
  base: '#061a1a',
  shade: 'linear-gradient(90deg, rgb(6 26 26 / 90%) 0%, rgb(6 26 26 / 0%) 50%)',
  edge: 'rgb(242 192 74 / 60%)',
  edgeLight: 'rgb(158 110 12 / 60%)',
  shadow: '0 10px 28px rgb(0 0 0 / 45%)',
  title: PIRATE_GOLD,
  titleStroke: '2.5px #0e6e78',
  titleShadow: '0 3px 0 rgb(2 17 17 / 90%)',
  titleSize: 34,
  titleLine: 36,
  titleSpacing: '0.5px',
  titleUpper: true,
  font: 'Pirata One',
  text: '#ffffff',
  button: PIRATE_GOLD,
  buttonText: '#000000',
  buttonWeight: 800,
  buttonEdge: '#f2c04a',
  buttonEdgeLight: '#9e6e0c',
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 45%), 0 4px 10px rgb(2 17 17 / 70%)',
  art: `${THEME_PREFIX}pirate/cta-art.webp`,
  artWidth: 223,
  artHeight: 134,
  artTop: -18,
  artRight: 144,
  artShadow: 'drop-shadow(0 8px 16px rgb(0 0 0 / 50%))',
}
const CASTLE_BANNERS = ['hero-landing', 'promo-welcome', 'promo-tournament']
const CASTLE_GOLD =
  'linear-gradient(180deg, #fdebc4 0%, #f8bf4e 40%, #f6ae2b 52%, #f8bf4e 60%, #a06d0c 100%)'
/** Casino Castle's Install Banner, from its Figma file: the damask faint behind, a blue glow,
 *  a gold edge and a gold Cinzel title. */
const CASTLE_INSTALL: InstallLook = {
  art: `${THEME_PREFIX}castle/install-art.webp`,
  pattern: `${THEME_PREFIX}castle/damask.webp`,
  patternFit: 'stretch',
  patternOpacity: 0.22,
  patternOpacityLight: 0.22,
  background: '#1e1230',
  backgroundLight: '#f4eff8',
  edge: 'rgb(248 191 78 / 60%)',
  edgeLight: 'rgb(160 109 12 / 60%)',
  glow: '#4c8df6',
  glowShape: '41% 109% at 90% 50%',
  title: 'linear-gradient(180deg, #fdebc4 0%, #f8bf4e 50%, #f6ae2b 100%)',
  titleLight: '#644308',
  titleStroke: '1px #07020c',
  titleStrokeLight: 'none',
  titleShadow: '0 1px 2px rgb(0 0 0 / 50%)',
  titleWeight: 900,
  font: 'Cinzel',
  padding: '16px 80px 16px 14px',
}
/** Casino Castle's CTA Strip, from its Figma file: the damask behind, the crown, a gold Cinzel
 *  title and a gold button. */
/** Casino Castle's Feature Cards, from its Figma file: the damask over the card's own plum, a
 *  royal-blue glow, a gold edge and purple buttons; the roulette and the trophy at the right. */
const CASTLE_CARDS: CardLook = {
  pattern: `${THEME_PREFIX}castle/card-pattern.webp`,
  patternOpacity: 0.22,
  glow: 'rgb(76 141 246 / 26%)',
  edge: 'rgb(248 191 78 / 60%)',
  edgeLight: 'rgb(160 109 12 / 60%)',
  button: '#5e2d93',
  buttonEdge: '#b48de8',
  buttonEdgeLight: '#4b2477',
  buttonText: '#ffffff',
}
const CASTLE_CARD_ART = {
  Casino: `${THEME_PREFIX}castle/card-casino.webp`,
  Sports: `${THEME_PREFIX}castle/card-sports.webp`,
}
/** Casino Castle's Sign Up pop-up, from its Figma file: the throne room under a plum shade with
 *  the logo on it, a gold Cinzel headline, the form on a faint damask, plum fields, purple close
 *  and social buttons, a gold button; on phones its strip as one picture. */
const CASTLE_AUTH: AuthLook = {
  art: `${THEME_PREFIX}castle/auth-art.webp`,
  logo: `${THEME_PREFIX}castle/logo.webp`,
  shade:
    'linear-gradient(180deg, rgb(14 5 22 / 55%) 0%, rgb(14 5 22 / 0%) 20%, rgb(14 5 22 / 0%) 60%, rgb(14 5 22 / 85%) 78%, #0e0516 100%)',
  mobileBanner: 240,
  mobileArtPosition: 'center 4%',
  mobileShade:
    'linear-gradient(180deg, rgb(14 5 22 / 72%) 0%, rgb(14 5 22 / 0%) 42%, rgb(14 5 22 / 0%) 78%, rgb(14 5 22 / 55%) 100%)',
  mobileArt: `${THEME_PREFIX}castle/auth-mobile.webp`,
  pattern: `${THEME_PREFIX}castle/auth-pattern.webp`,
  background: '#21142f',
  backgroundLight: '#fffdf9',
  edge: 'rgb(248 191 78 / 60%)',
  edgeLight: '#a06d0c',
  title: CASTLE_GOLD,
  titleStroke: '1.25px #07020c',
  titleShadow: '0px 2px 4px rgb(0 0 0 / 55%)',
  titleSize: 34,
  titleLine: 40,
  titleSpacing: '0.34px',
  titleWeight: 900,
  font: 'Cinzel',
  text: 'rgb(255 255 255 / 85%)',
  input: '#1a0f28',
  inputLight: '#e9e0d0',
  inputEdge: '#f4eff8',
  inputEdgeLight: '#5f536e',
  placeholder: '#a196b3',
  placeholderLight: '#5f536e',
  box: '#46305f',
  boxLight: '#4b2477',
  control: '#5e2d93',
  controlEdge: '#b48de8',
  controlEdgeLight: '#4b2477',
  controlIcon: '#f4eff8',
  controlIconLight: '#0e0516',
  socialIcon: '#ffffff',
  button: CASTLE_GOLD,
  buttonText: '#000000',
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 45%)',
  copy: {
    sideTitle: 'Unlock Endless Riches',
    sideText: 'Enter the castle and begin a journey of luck, splendour and reward.',
  },
}
const CASTLE_CTA: CtaLook = {
  background: `${THEME_PREFIX}castle/damask.webp`,
  backgroundFit: 'cover',
  backgroundOpacity: 0.45,
  base: '#140a1f',
  shade:
    'linear-gradient(90deg, rgb(20 10 31 / 94%) 0%, rgb(20 10 31 / 55%) 55%, rgb(20 10 31 / 5%) 100%)',
  edge: 'rgb(248 191 78 / 60%)',
  edgeLight: 'rgb(160 109 12 / 60%)',
  shadow: '0 8px 24px rgb(0 0 0 / 45%)',
  title: CASTLE_GOLD,
  titleStroke: '1px #07020c',
  titleShadow: '0 2px 2px rgb(0 0 0 / 60%)',
  titleSize: 20,
  titleLine: 28,
  titleSpacing: '0.8px',
  titleUpper: true,
  titleWeight: 900,
  font: 'Cinzel',
  text: '#b6abc6',
  button: CASTLE_GOLD,
  buttonText: '#000000',
  buttonWeight: 600,
  buttonEdge: '#f8bf4e',
  buttonEdgeLight: '#a06d0c',
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 45%)',
  art: `${THEME_PREFIX}castle/cta-art.webp`,
  artWidth: 178,
  artHeight: 134,
  artTop: -23,
  artRight: 155,
}
const HALLOWEEN_BANNERS = ['hero-landing', 'promo-welcome', 'promo-tournament']
/** Halloween's Feature Cards, from its Figma file: the damask tiled over the card's own blue, an
 *  orange glow, a blue edge and purple buttons; the pumpkin and the trophy run off its right
 *  edge (cut to the card). */
const HALLOWEEN_CARDS: CardLook = {
  pattern: `${THEME_PREFIX}halloween/card-pattern.webp`,
  patternFit: 'tile',
  patternSize: 512,
  patternOpacity: 0.3,
  patternOpacityLight: 0.12,
  glow: 'rgb(242 107 29 / 26%)',
  edge: 'rgb(61 99 242 / 60%)',
  edgeLight: 'rgb(14 44 134 / 60%)',
  button: '#5b2ecc',
  buttonEdge: '#9c7cf5',
  buttonEdgeLight: '#3a2c9e',
  buttonText: '#ffffff',
  artWidth: 260,
  artRight: 0,
}
const HALLOWEEN_CARD_ART = {
  Casino: `${THEME_PREFIX}halloween/card-casino.webp`,
  Sports: `${THEME_PREFIX}halloween/card-sports.webp`,
}
/** Halloween's Sign Up pop-up, from its Figma file: the haunted art under a midnight shade with
 *  the logo on it, an orange Sancreek headline, the form on a faint damask, deep-blue fields,
 *  purple close and social buttons, a blue button; on phones its strip as one picture. */
const HALLOWEEN_AUTH: AuthLook = {
  art: `${THEME_PREFIX}halloween/auth-art.webp`,
  logo: `${THEME_PREFIX}halloween/logo.webp`,
  shade:
    'linear-gradient(180deg, rgb(1 0 15 / 55%) 0%, rgb(1 0 15 / 0%) 20%, rgb(1 0 15 / 0%) 60%, rgb(1 0 15 / 85%) 78%, #01000f 100%)',
  mobileBanner: 240,
  mobileArtPosition: 'center 14%',
  mobileShade:
    'linear-gradient(180deg, rgb(1 0 15 / 72%) 0%, rgb(1 0 15 / 0%) 42%, rgb(1 0 15 / 0%) 78%, rgb(1 0 15 / 55%) 100%)',
  mobileArt: `${THEME_PREFIX}halloween/auth-mobile.webp`,
  pattern: `${THEME_PREFIX}halloween/auth-pattern.webp`,
  background: '#080e41',
  backgroundLight: '#fdfdff',
  edge: 'rgb(61 99 242 / 60%)',
  edgeLight: '#0e2c86',
  title: 'linear-gradient(180deg, #ff9550 0%, #f26b1d 40%, #c9520f 52%, #f26b1d 60%, #a3400a 100%)',
  titleStroke: '1.25px #000006',
  titleShadow: '0px 2px 4px rgb(0 0 0 / 55%)',
  titleSize: 34,
  titleLine: 40,
  font: 'Sancreek',
  text: 'rgb(255 255 255 / 85%)',
  input: '#06082f',
  inputLight: '#e8e8f4',
  inputEdge: '#f2f2f2',
  inputEdgeLight: '#5a5e8a',
  placeholder: '#9a9ec8',
  placeholderLight: '#5a5e8a',
  box: '#232c78',
  boxLight: '#3a2c9e',
  control: '#5b2ecc',
  controlEdge: '#9c7cf5',
  controlEdgeLight: '#3a2c9e',
  controlIcon: '#f2f2f2',
  controlIconLight: '#01000f',
  socialIcon: '#ffffff',
  button: 'linear-gradient(90deg, #1741bf 0%, #1236a3 100%)',
  buttonText: '#ffffff',
  copy: {
    sideTitle: 'Unlock Endless Treats',
    sideText: 'Join the midnight revels and set off on a journey of luck, thrills and reward.',
  },
}
/** Halloween's CTA Strip, from its Figma file: the damask tile behind, the cauldron, an orange
 *  Sancreek title and a royal-blue button. */
const HALLOWEEN_CTA: CtaLook = {
  background: `${THEME_PREFIX}halloween/install-pattern.webp`,
  backgroundFit: 'tile',
  backgroundSize: 512,
  backgroundOpacity: 0.45,
  base: '#04041f',
  shade:
    'linear-gradient(90deg, rgb(4 4 31 / 94%) 0%, rgb(4 4 31 / 55%) 55%, rgb(4 4 31 / 5%) 100%)',
  edge: 'rgb(61 99 242 / 60%)',
  edgeLight: 'rgb(14 44 134 / 60%)',
  shadow: '0 8px 24px rgb(0 0 0 / 45%)',
  title: 'linear-gradient(180deg, #ff9550 0%, #f26b1d 40%, #c9520f 52%, #f26b1d 60%, #a3400a 100%)',
  titleStroke: '1px #000006',
  titleShadow: '0 2px 2px rgb(0 0 0 / 60%)',
  titleSize: 20,
  titleLine: 28,
  titleSpacing: '0.6px',
  titleUpper: true,
  font: 'Sancreek',
  text: '#aeb2d6',
  button: 'linear-gradient(180deg, #3d63f2 0%, #1741bf 50%, #0e2c86 100%)',
  buttonText: '#ffffff',
  buttonWeight: 600,
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 28%), 0 2px 6px rgb(0 0 0 / 40%)',
  art: `${THEME_PREFIX}halloween/cta-art.webp`,
  artWidth: 186,
  artHeight: 139,
  artTop: -30,
  artRight: 191,
}
/** Halloween's Install Banner, from its Figma file: pumpkin-orange Sancreek title, the phone. */
const HALLOWEEN_INSTALL: InstallLook = {
  art: `${THEME_PREFIX}halloween/install-art.webp`,
  pattern: `${THEME_PREFIX}halloween/install-pattern.webp`,
  background: '#161a3d',
  backgroundLight: '#f2f2f2',
  edge: 'rgb(61 99 242 / 60%)',
  edgeLight: 'rgb(14 44 134 / 60%)',
  title: 'linear-gradient(180deg, #ff9550 0%, #f26b1d 55%, #ff9550 100%)',
  titleLight: '#a3400a',
  glow: '#f26b1d',
  font: 'Sancreek',
}
const ALICE_BANNERS = [
  'hero-landing',
  'promo-welcome',
  'promo-rabbithole',
  'hero-promotion',
  'promo-tournament',
]

/** Alice Casinoland's Install Banner, from its Figma file: card suits tiled over the rose-plum
 *  card, an amber glow, a gold Titan One title and the Wonderland phone. */
const ALICE_INSTALL: InstallLook = {
  art: `${THEME_PREFIX}alice/install-art.webp`,
  pattern: `${THEME_PREFIX}alice/card-pattern.webp`,
  patternSize: 256,
  patternOpacity: 0.5,
  patternOpacityLight: 0.1,
  background: '#2b1014',
  backgroundLight: '#fffdfd',
  edge: 'rgb(222 150 5 / 60%)',
  edgeLight: 'rgb(138 92 3 / 60%)',
  glow: '#faad07',
  glowShape: '41% 109% at 90% 50%',
  glowStrength: '18%',
  title: 'linear-gradient(180deg, #ffe49c 0%, #fcc94a 55%, #ffe49c 100%)',
  titleLight: '#6e4902',
  titleStroke: '1px #030102',
  titleStrokeLight: 'none',
  titleShadow: '0 2px 2px rgb(0 0 0 / 60%)',
  titleSize: 15,
  titleLine: 24,
  font: 'Titan One',
  padding: '12px 60px 12px 12px',
}
/** Alice Casinoland's CTA Strip, from its Figma file: the card table behind it shaded from the
 *  left, a gold Titan One title, an amber button and the teacup of gold popping out. */
const ALICE_CTA: CtaLook = {
  background: `${THEME_PREFIX}alice/cta-bg.webp`,
  backgroundFit: 'cover',
  backgroundOpacity: 0.75,
  base: '#14070a',
  shade:
    'linear-gradient(90deg, rgb(20 7 10 / 94%) 0%, rgb(20 7 10 / 55%) 55%, rgb(20 7 10 / 5%) 100%)',
  edge: 'rgb(222 150 5 / 60%)',
  edgeLight: 'rgb(138 92 3 / 60%)',
  shadow: '0 8px 24px rgb(0 0 0 / 45%)',
  title: 'linear-gradient(180deg, #fff1ce 0%, #fcc94a 40%, #faad07 52%, #fcc94a 60%, #b57804 100%)',
  titleStroke: '1px #030102',
  titleShadow: '0 2px 2px rgb(0 0 0 / 60%)',
  titleSize: 20,
  titleLine: 28,
  font: 'Titan One',
  text: '#bd9997',
  button: 'linear-gradient(180deg, #fcc94a 0%, #faad07 50%, #b57804 100%)',
  buttonText: '#000000',
  buttonWeight: 600,
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 28%), 0 2px 6px rgb(0 0 0 / 40%)',
  art: `${THEME_PREFIX}alice/cta-art.webp`,
  artWidth: 186,
  artHeight: 138,
  artTop: -19,
  artRight: 169,
}
/** Alice Casinoland's Feature Cards, from its Figma file: card suits tiled over the card's rose-
 *  plum, an amber glow, an amber edge and deep-red buttons; the illustrations run off its right
 *  edge (cut to the card). */
const ALICE_CARDS: CardLook = {
  pattern: `${THEME_PREFIX}alice/card-pattern.webp`,
  patternFit: 'tile',
  patternSize: 256,
  patternOpacity: 0.5,
  patternOpacityLight: 0.1,
  glow: 'rgb(250 173 7 / 18%)',
  glowLight: 'rgb(250 173 7 / 10%)',
  edge: 'rgb(222 150 5 / 60%)',
  edgeLight: 'rgb(138 92 3 / 60%)',
  button: '#8e2a32',
  buttonEdge: '#d9505a',
  buttonEdgeLight: '#7a1f27',
  buttonText: '#ffffff',
  artWidth: 260,
  artRight: 0,
}
const ALICE_CARD_ART = {
  Casino: `${THEME_PREFIX}alice/card-casino.webp`,
  Sports: `${THEME_PREFIX}alice/card-sports.webp`,
}
/** Alice Casinoland's Sign Up pop-up, from its Figma file: Wonderland at night under a plum
 *  shade with the logo on it, a gold Titan One headline, rose-plum fields, red close and social
 *  buttons, an amber button; on phones its strip as one picture. */
const ALICE_AUTH: AuthLook = {
  art: `${THEME_PREFIX}alice/auth-art.webp`,
  logo: `${THEME_PREFIX}alice/logo.webp`,
  shade:
    'linear-gradient(180deg, rgb(10 4 7 / 55%) 0%, rgb(10 4 7 / 0%) 20%, rgb(10 4 7 / 0%) 60%, rgb(10 4 7 / 85%) 78%, #0a0407 100%)',
  mobileBanner: 240,
  mobileArtPosition: 'center 14%',
  mobileShade:
    'linear-gradient(180deg, rgb(10 4 7 / 72%) 0%, rgb(10 4 7 / 0%) 42%, rgb(10 4 7 / 0%) 78%, rgb(10 4 7 / 55%) 100%)',
  mobileArt: `${THEME_PREFIX}alice/auth-mobile.webp`,
  background: '#2b1014',
  backgroundLight: '#fffdfd',
  edge: 'rgb(222 150 5 / 60%)',
  edgeLight: '#8a5c03',
  title: 'linear-gradient(180deg, #fff1ce 0%, #fcc94a 40%, #faad07 52%, #fcc94a 60%, #b57804 100%)',
  titleStroke: '1.25px #030102',
  titleShadow: '0px 2px 4px rgb(0 0 0 / 55%)',
  titleSize: 34,
  titleLine: 40,
  font: 'Titan One',
  text: 'rgb(255 255 255 / 85%)',
  input: '#1f0b0f',
  inputLight: '#f0e6e8',
  inputEdge: '#f4eced',
  inputEdgeLight: '#7c5d64',
  placeholder: '#aa8886',
  placeholderLight: '#7c5d64',
  box: '#511015',
  boxLight: '#7a1f27',
  control: '#8e2a32',
  controlEdge: '#d9505a',
  controlEdgeLight: '#7a1f27',
  controlIcon: '#ffffff',
  controlIconLight: '#0a0407',
  socialIcon: '#ffffff',
  button: 'linear-gradient(90deg, #faad07 0%, #de9605 100%)',
  buttonText: '#000000',
  copy: {
    sideTitle: 'Unlock Endless Wonders',
    sideText: 'Step through the looking glass and set off on a journey of luck, magic and reward.',
  },
}

/** Presets (by id) that come with art. */
const TREASURE_BANNERS = ['hero-landing', 'promo-welcome', 'promo-tournament']
const TREASURE_GREEN =
  'linear-gradient(180deg, #c1f0db 0%, #2ed18a 40%, #16b170 52%, #2ed18a 60%, #0e8a5a 100%)'
/** Treasure Island's Install Banner, from its Figma file: the beach behind it shaded from the
 *  left (in each mode's color), a teal glow, a green Lilita One title and a bigger phone running
 *  off its right side. */
const TREASURE_INSTALL: InstallLook = {
  art: `${THEME_PREFIX}treasure/install-art.webp`,
  artWidth: 120,
  artHeight: 170,
  artTop: -38,
  artRight: -10,
  pattern: `${THEME_PREFIX}treasure/install-bg.webp`,
  patternLight: `${THEME_PREFIX}treasure/install-bg-light.webp`,
  patternFit: 'stretch',
  patternOpacity: 1,
  patternOpacityLight: 1,
  background: '#0d2418',
  backgroundLight: '#eef5ef',
  edge: 'rgb(46 209 138 / 60%)',
  edgeLight: 'rgb(14 138 90 / 60%)',
  glow: '#30c9dd',
  glowShape: '41% 109% at 90% 50%',
  title: 'linear-gradient(180deg, #c1f0db 0%, #2ed18a 50%, #16b170 100%)',
  titleLight: '#075036',
  titleStroke: '1px #020a06',
  titleStrokeLight: 'none',
  titleShadow: '0 1px 2px rgb(0 0 0 / 50%)',
  titleSize: 15,
  titleLine: 24,
  font: 'Lilita One',
  padding: '16px 80px 16px 14px',
}
/** Treasure Island's CTA Strip, from its Figma file: the lagoon behind it (with the sea chart
 *  faint over it) shaded from the left, a green Lilita One title, the green button and the
 *  treasure chest popping out. */
const TREASURE_CTA: CtaLook = {
  background: `${THEME_PREFIX}treasure/cta-bg.webp`,
  backgroundFit: 'cover',
  base: '#071a10',
  shade:
    'linear-gradient(90deg, rgb(7 26 16 / 94%) 0%, rgb(7 26 16 / 55%) 55%, rgb(7 26 16 / 5%) 100%)',
  edge: 'rgb(46 209 138 / 60%)',
  edgeLight: 'rgb(14 138 90 / 60%)',
  shadow: '0 8px 24px rgb(0 0 0 / 45%)',
  title: TREASURE_GREEN,
  titleStroke: '1px #020a06',
  titleShadow: '0 2px 2px rgb(0 0 0 / 60%)',
  titleSize: 20,
  titleLine: 28,
  titleSpacing: '0.4px',
  titleUpper: true,
  font: 'Lilita One',
  text: '#a9bcb0',
  button: TREASURE_GREEN,
  buttonText: '#000000',
  buttonWeight: 600,
  buttonEdge: '#2ed18a',
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 45%)',
  art: `${THEME_PREFIX}treasure/cta-art.webp`,
  artWidth: 252,
  artHeight: 190,
  artTop: -41,
  artRight: 118,
}
/** Treasure Island's Sign Up pop-up, from its Figma file: the expedition art under a dark-green
 *  shade with the logo on it, a green Lilita One headline, the form on a faint sea chart,
 *  bronze close and social buttons, and a green button. */
/** Treasure Island's Feature Cards, from its Figma file: the jungle (Casino) and the beach
 *  (Sports) behind them, the sea chart faint over them, a teal glow, a green edge and bronze
 *  buttons. */
const TREASURE_CARDS: CardLook = {
  scenes: {
    Casino: `${THEME_PREFIX}treasure/scene-casino.webp`,
    Sports: `${THEME_PREFIX}treasure/scene-sports.webp`,
  },
  scenePosition: 'center 62%',
  pattern: `${THEME_PREFIX}treasure/pattern.webp`,
  patternOpacity: 0.12,
  glow: 'rgb(48 201 221 / 26%)',
  edge: 'rgb(46 209 138 / 60%)',
  edgeLight: 'rgb(14 138 90 / 60%)',
  button: '#7a4a22',
  buttonEdge: '#d9a66b',
  buttonEdgeLight: '#5e3818',
  buttonText: '#ffffff',
}
/** The Feature Cards' illustrations as the Figma file shows them in a card (cropped, 254 × 148). */
const TREASURE_CARD_ART = {
  Casino: `${THEME_PREFIX}treasure/card-casino.webp`,
  Sports: `${THEME_PREFIX}treasure/card-sports.webp`,
}
const TREASURE_AUTH: AuthLook = {
  art: `${THEME_PREFIX}treasure/auth-art.webp`,
  logo: `${THEME_PREFIX}treasure/logo.webp`,
  shade:
    'linear-gradient(180deg, rgb(4 20 12 / 55%) 0%, rgb(4 20 12 / 0%) 20%, rgb(4 20 12 / 0%) 60%, rgb(4 20 12 / 85%) 78%, #04140c 100%)',
  // The mobile pop-up's: a 240px strip of the art a little below its top, darker at its top
  // behind the logo.
  mobileBanner: 240,
  mobileArtPosition: 'center 14%',
  // …and that strip as one picture (art, shade, logo), as ufo.game's Auth_Graphics_Mobile.png.
  mobileArt: `${THEME_PREFIX}treasure/auth-mobile.webp`,
  mobileShade:
    'linear-gradient(180deg, rgb(4 20 12 / 72%) 0%, rgb(4 20 12 / 0%) 42%, rgb(4 20 12 / 0%) 78%, rgb(4 20 12 / 55%) 100%)',
  pattern: `${THEME_PREFIX}treasure/auth-pattern.webp`,
  background: '#0e2a1c',
  backgroundLight: '#fffdf7',
  edge: 'rgb(46 209 138 / 60%)',
  edgeLight: '#0e8a5a',
  title: TREASURE_GREEN,
  titleStroke: '1.25px #020a06',
  titleShadow: '0 2px 4px rgb(0 0 0 / 55%)',
  titleSize: 34,
  titleLine: 40,
  titleSpacing: '0.68px',
  font: 'Lilita One',
  text: 'rgb(255 255 255 / 85%)',
  input: '#0a2015',
  inputLight: '#e7dcc2',
  inputEdge: '#eef5ef',
  inputEdgeLight: '#52635a',
  placeholder: '#93a89a',
  placeholderLight: '#52635a',
  box: '#24503a',
  boxLight: '#5e3818',
  control: '#7a4a22',
  controlEdge: '#d9a66b',
  controlEdgeLight: '#5e3818',
  controlIcon: '#eef5ef',
  controlIconLight: '#04140c',
  socialIcon: '#ffffff',
  button: TREASURE_GREEN,
  buttonText: '#000000',
  buttonShadow: 'inset 0 1px 0 rgb(255 255 255 / 45%)',
  copy: {
    sideTitle: 'Unlock Endless Treasure',
    sideText: 'Join the expedition and set off on a journey of luck, discovery and reward.',
  },
}
export const THEME_ART: Record<string, ThemeArt> = {
  pirate: {
    ...themeArt('pirate', PIRATE_BANNERS, 'icons'),
    cards: PIRATE_CARD_ART,
    install: PIRATE_INSTALL,
    cta: PIRATE_CTA,
    auth: PIRATE_AUTH,
    cardLook: PIRATE_CARDS,
  },
  'pirate-light': {
    ...themeArt('pirate', PIRATE_BANNERS, 'icons-light'),
    cards: PIRATE_CARD_ART,
    install: PIRATE_INSTALL,
    cta: PIRATE_CTA,
    auth: PIRATE_AUTH,
    cardLook: PIRATE_CARDS,
  },
  castle: {
    ...themeArt('castle', CASTLE_BANNERS, 'icons'),
    cards: CASTLE_CARD_ART,
    install: CASTLE_INSTALL,
    cta: CASTLE_CTA,
    auth: CASTLE_AUTH,
    cardLook: CASTLE_CARDS,
  },
  'castle-light': {
    ...themeArt('castle', CASTLE_BANNERS, 'icons-light'),
    cards: CASTLE_CARD_ART,
    install: CASTLE_INSTALL,
    cta: CASTLE_CTA,
    auth: CASTLE_AUTH,
    cardLook: CASTLE_CARDS,
  },
  halloween: {
    ...themeArt('halloween', HALLOWEEN_BANNERS, 'icons'),
    cards: HALLOWEEN_CARD_ART,
    install: HALLOWEEN_INSTALL,
    cta: HALLOWEEN_CTA,
    auth: HALLOWEEN_AUTH,
    cardLook: HALLOWEEN_CARDS,
  },
  'halloween-light': {
    ...themeArt('halloween', HALLOWEEN_BANNERS, 'icons-light'),
    cards: HALLOWEEN_CARD_ART,
    install: HALLOWEEN_INSTALL,
    cta: HALLOWEEN_CTA,
    auth: HALLOWEEN_AUTH,
    cardLook: HALLOWEEN_CARDS,
  },
  treasure: {
    ...themeArt('treasure', TREASURE_BANNERS, 'icons'),
    cards: TREASURE_CARD_ART,
    auth: TREASURE_AUTH,
    cardLook: TREASURE_CARDS,
    cta: TREASURE_CTA,
    install: TREASURE_INSTALL,
  },
  'treasure-light': {
    ...themeArt('treasure', TREASURE_BANNERS, 'icons-light'),
    cards: TREASURE_CARD_ART,
    auth: TREASURE_AUTH,
    cardLook: TREASURE_CARDS,
    cta: TREASURE_CTA,
    install: TREASURE_INSTALL,
  },
  alice: {
    ...themeArt('alice', ALICE_BANNERS, 'icons'),
    cards: ALICE_CARD_ART,
    auth: ALICE_AUTH,
    cardLook: ALICE_CARDS,
    cta: ALICE_CTA,
    install: ALICE_INSTALL,
  },
  'alice-light': {
    ...themeArt('alice', ALICE_BANNERS, 'icons-light'),
    cards: ALICE_CARD_ART,
    auth: ALICE_AUTH,
    cardLook: ALICE_CARDS,
    cta: ALICE_CTA,
    install: ALICE_INSTALL,
  },
}


// Register / Sign Up: the sign-up and sign-in modals a player sees after pressing Sign Up or
// Sign In. The platform draws them (.authentication-modal); the editor sets their look (the
// side image, the button color), which the export turns into CSS, and the fields, sign-in
// method, social buttons and texts, which the export hands the back office as settings.

import { translateText } from '@/lib/siteText'

/**
 * Where Publish puts the modals' pictures, named as the platform's theme names them (as on
 * ufo.game, …/images/others/auth/): the side panel's picture, and the phone strip's.
 */
export const AUTH_DESKTOP_PATH = 'images/others/auth/Auth_Graphics_Desktop.webp'
export const AUTH_MOBILE_PATH = 'images/others/auth/Auth_Graphics_Mobile.webp'

export type AuthField =
  | 'email'
  | 'username'
  | 'phone'
  | 'password'
  | 'confirm'
  | 'currency'
  | 'dob'
  | 'promo'
export type AuthSocial = 'google' | 'telegram' | 'apple' | 'x'
export type SignInWith = 'email' | 'emailOrUser' | 'phone'
export type AuthText =
  | 'sideTitle'
  | 'sideText'
  | 'signupTitle'
  | 'signupButton'
  | 'loginTitle'
  | 'loginButton'
  | 'agreeTerms'
  | 'agreeMarketing'

export interface AuthModal {
  /** The buttons and links; empty for Appearance's button color. */
  buttonColor: string
  /** The side panel's color; empty for the theme's surface color. */
  sideColor: string
  /** The side panel's image (media:<id> or a theme image), or empty. */
  sideImage: string
  signInWith: SignInWith
  fields: Record<AuthField, { show: boolean; required: boolean }>
  social: Record<AuthSocial, boolean>
  /** The marketing emails checkbox (the age and terms one is always there). */
  marketing: boolean
  text: Record<AuthText, string>
}

/** The sign-up fields in form order: label, placeholder, and whether it is always on. */
export const AUTH_FIELDS: { id: AuthField; label: string; placeholder: string; locked?: boolean }[] =
  [
    { id: 'email', label: 'Email', placeholder: 'Email', locked: true },
    { id: 'username', label: 'Username', placeholder: 'Username' },
    { id: 'phone', label: 'Phone number', placeholder: 'Phone Number' },
    { id: 'password', label: 'Password', placeholder: 'Password', locked: true },
    { id: 'confirm', label: 'Confirm password', placeholder: 'Confirm Password' },
    { id: 'currency', label: 'Currency', placeholder: 'Currency' },
    { id: 'dob', label: 'Date of birth', placeholder: 'Date of Birth' },
    { id: 'promo', label: 'Affiliate code', placeholder: 'Enter Affiliate Code' },
  ]

/** The social logins, with their marks (Simple Icons 13.21.0, CC0; viewBox 0 0 24 24). */
export const AUTH_SOCIALS: { id: AuthSocial; name: string; d: string }[] = [
  {
    id: 'google',
    name: 'Google',
    d: 'M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    d: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
  },
  {
    id: 'apple',
    name: 'Apple',
    d: 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701',
  },
  {
    id: 'x',
    name: 'X',
    d: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z',
  },
]

/** What the sign-in form asks for: its label and placeholder. */
export const SIGN_IN_WITH: Record<SignInWith, { label: string; placeholder: string }> = {
  email: { label: 'Email', placeholder: 'Email' },
  emailOrUser: { label: 'Email or username', placeholder: 'Email / Phone / Username' },
  phone: { label: 'Phone number', placeholder: 'Phone Number' },
}

export function defaultAuthModal(): AuthModal {
  return {
    buttonColor: '',
    sideColor: '',
    sideImage: '',
    signInWith: 'emailOrUser',
    fields: {
      email: { show: true, required: true },
      username: { show: false, required: false },
      phone: { show: true, required: false },
      password: { show: true, required: true },
      confirm: { show: false, required: false },
      currency: { show: true, required: true },
      dob: { show: false, required: false },
      promo: { show: true, required: false },
    },
    social: { google: true, telegram: true, apple: false, x: false },
    marketing: true,
    text: {
      // As ufo.game's modals.
      sideTitle: 'Unlock Endless Benefits',
      sideText: 'Join now and embark on an exhilarating journey of luck and reward',
      signupTitle: 'Sign Up',
      signupButton: 'Register',
      loginTitle: 'Sign In',
      loginButton: 'Sign In',
      agreeTerms: 'I agree to the User Agreement & confirm I am at least 18 years old',
      agreeMarketing: 'I agree to receive marketing promotions',
    },
  }
}

/** A saved Register / Sign Up with every field (older saves have none). */
export function normalizeAuthModal(saved: Partial<AuthModal> | undefined): AuthModal {
  const base = defaultAuthModal()
  if (!saved) return base
  const fields = { ...base.fields }
  for (const f of AUTH_FIELDS) {
    const s = saved.fields?.[f.id]
    if (s) fields[f.id] = { show: f.locked || !!s.show, required: f.locked || (!!s.show && !!s.required) }
  }
  return {
    buttonColor: typeof saved.buttonColor === 'string' ? saved.buttonColor : '',
    sideColor: typeof saved.sideColor === 'string' ? saved.sideColor : '',
    sideImage: typeof saved.sideImage === 'string' ? saved.sideImage : '',
    signInWith: saved.signInWith && saved.signInWith in SIGN_IN_WITH ? saved.signInWith : base.signInWith,
    fields,
    social: { ...base.social, ...saved.social },
    marketing: saved.marketing ?? base.marketing,
    // Only the texts there are now (older saves have a small label).
    text: Object.fromEntries(
      (Object.keys(base.text) as AuthText[]).map((k) => [k, saved.text?.[k] ?? base.text[k]]),
    ) as Record<AuthText, string>,
  }
}

/**
 * A theme's Sign Up / Sign In modal, as its Figma file's pop-up: an art panel (a picture under
 * a shade, the logo at its top, a display-font headline at its foot), the form on a faint
 * pattern with its own fields, controls (the close and social buttons) and button. Colors are
 * CSS values; the …Light ones are Light mode's, the others both modes'.
 */
export interface AuthLook {
  /** The art panel's picture (filling it), the logo on it, and the shade over the picture. */
  art?: string
  logo?: string
  shade?: string
  /** Phones: the picture is a strip above the form, this tall (px; 240 when unset), the logo
   *  at its top, under its own shade; the form on its plain color (no pattern). */
  mobileBanner?: number
  mobileShade?: string
  /** Which part of the picture the strip shows (a CSS background-position; "center top"
   *  when unset). */
  mobileArtPosition?: string
  /** The phone version's whole picture strip as one picture (the art, its shade and the logo,
   *  as on ufo.game's Auth_Graphics_Mobile.png): swapped in for the platform's banner picture
   *  on phones, at the full width and its own height. */
  mobileArt?: string
  /** A see-through picture over the form's color. */
  pattern?: string
  background?: string
  backgroundLight?: string
  /** The modal's edge. */
  edge?: string
  edgeLight?: string
  /** The headline: color (a gradient works), outline ("1px #000"), shadow (a CSS filter
   *  drop-shadow's value), size and line height (px), letter spacing, Google font. */
  title?: string
  titleStroke?: string
  titleShadow?: string
  titleSize?: number
  titleLine?: number
  titleSpacing?: string
  /** The headline's weight (400 when unset; Cinzel's is 900). */
  titleWeight?: number
  font?: string
  /** The line under the headline. */
  text?: string
  /** The fields: background, edge and placeholder; the checkboxes' edge. */
  input?: string
  inputLight?: string
  inputEdge?: string
  inputEdgeLight?: string
  placeholder?: string
  placeholderLight?: string
  box?: string
  boxLight?: string
  /** The close and social buttons: background, edge, the close's icon, the social marks. */
  control?: string
  controlEdge?: string
  controlEdgeLight?: string
  controlIcon?: string
  controlIconLight?: string
  socialIcon?: string
  /** The Register / Sign In button: background (a gradient works), text, shadow. */
  button?: string
  buttonText?: string
  buttonShadow?: string
  /** The theme's own wording (its pop-up's headline…); picking the theme puts it in place of
   *  default or other themes' wording, never of the user's own. */
  copy?: Partial<Record<AuthText, string>>
}

/**
 * The headline's outline and shadow as a CSS filter. Figma draws a text outline outside the
 * letters; a CSS text stroke is centred on their edges and eats into thin strokes (Cinzel's
 * serifs, a gradient's fill), so the outline is a ring of hard drop-shadows instead, then the
 * shadow. `stroke` is "1.25px #07020c"; empty when there is neither.
 */
export function titleFilter(stroke: string | undefined, shadow: string | undefined): string {
  const parts: string[] = []
  const m = /^\s*([\d.]+)px\s+(.+)$/.exec(stroke ?? '')
  if (m && Number(m[1]) > 0) {
    // A little under the stroke's width: Figma's outline reads lighter than a full ring.
    const d = `${+(Number(m[1]) * 0.6).toFixed(2)}px`
    const c = m[2]!.trim()
    parts.push(
      `drop-shadow(${d} 0 0 ${c})`,
      `drop-shadow(-${d} 0 0 ${c})`,
      `drop-shadow(0 ${d} 0 ${c})`,
      `drop-shadow(0 -${d} 0 ${c})`,
    )
  }
  if (shadow) parts.push(`drop-shadow(${shadow})`)
  return parts.join(' ')
}

/**
 * The modals' look on the live site, on the platform's markup (laid out as ufo.game's: the
 * side panel beside the form; on phones its picture is a strip above the form). With a theme's
 * look (see AuthLook), its art panel, form and controls; otherwise the chosen picture in place
 * of the platform's. Then the side panel's color and the button color, when set. `path` gives
 * an image's path in the export (images/…).
 */
export function authModalCss(a: AuthModal, look: AuthLook, path: (url: string) => string): string {
  const M = '.authentication-modal .authentication-modal-container'
  const L = `body.light-theme ${M}`
  const image = a.sideImage ? path(a.sideImage) : ''
  let css = ''
  /** A rule, and its Light mode version when that differs. */
  const rule = (sel: string, dark: string, light?: string) => {
    css += `${M} ${sel} {\n${dark}}\n`
    if (light) css += `${L} ${sel} {\n${light}}\n`
  }
  const has = Object.keys(look).length > 0
  if (has) {
    const art = image || (look.art ? path(look.art) : '')
    const pattern = look.pattern ? `url("${path(look.pattern)}") center / cover no-repeat, ` : ''
    css += `@media (min-width: 768px) {
  ${M} {
    border: 1px solid ${look.edge};
    border-radius: 16px;
    box-shadow: 0 24px 64px rgb(0 0 0 / 55%);
  }
  ${L} {
    border-color: ${look.edgeLight ?? look.edge};
  }
  /* The art is the panel's background, so the platform's (hidden) picture is taken out of the
     flow: in it, it was as tall as the panel and pushed the caption below the modal's edge.
     The caption sits at the panel's foot instead, as on ufo.game. */
  ${M} .authentication-modal-banner {
    display: flex !important;
    flex-direction: column;
  }
  ${M} .authentication-modal-banner .authentication-modal-banner-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  ${M} .authentication-modal-banner .authentication-modal-banner-caption {
    margin: auto 0 0 !important;
  }
}
`
    // The art panel: the picture fills it under the shade; the logo and caption sit on top.
    rule(
      '.authentication-modal-banner',
      // The platform's theme blends its banner picture (color-dodge); the art shows as it is.
      `  position: relative;
  background: ${art ? `url("${art}") center / cover no-repeat, ` : ''}var(--base-color-background-page) !important;
  background-blend-mode: normal !important;
`,
    )
    if (look.shade)
      rule(
        '.authentication-modal-banner::after',
        `  position: absolute;
  inset: 0;
  background: ${look.shade};
  content: "";
  pointer-events: none;
`,
      )
    rule('.authentication-modal-banner > *', '  position: relative;\n  z-index: 1;\n')
    rule('.authentication-modal-banner .authentication-modal-banner-img', '  visibility: hidden;\n')
    if (look.logo)
      rule(
        '.authentication-modal-banner .authentication-modal-header-logo',
        `  display: block;
  width: 260px;
  max-width: 70%;
  height: auto;
  margin: 0 auto;
  content: url("${path(look.logo)}");
  visibility: visible;
`,
      )
    rule(
      '.authentication-modal-banner .authentication-modal-banner-caption h3',
      `  ${look.font ? `font-family: "${look.font}", var(--base-font-family);\n  font-weight: ${look.titleWeight ?? 400};\n  ` : ''}font-size: ${look.titleSize ?? 34}px;
  line-height: ${look.titleLine ?? 40}px;
  letter-spacing: ${look.titleSpacing ?? 'normal'};
  background: ${look.title};
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent !important;
  -webkit-text-stroke: 0;
  filter: ${titleFilter(look.titleStroke, look.titleShadow) || 'none'};
`,
    )
    rule(
      '.authentication-modal-banner .authentication-modal-banner-caption p',
      `  color: ${look.text} !important;
  font-size: 14px;
  font-weight: 600;
  line-height: 21px;
`,
    )
    // The form on its pattern.
    rule(
      '.authentication-modal-content',
      `  padding: 24px 28px 28px;
  background: ${pattern}${look.background} !important;
`,
      `  background: ${pattern}${look.backgroundLight ?? look.background} !important;
`,
    )
    rule(
      '.authentication-modal-header .authentication-modal-header-title',
      '  font-size: 24px;\n  font-weight: 600;\n  line-height: 32px;\n',
    )
    rule(
      '.authentication-modal-header .authentication-modal-header-close-button',
      `  width: 32px;
  height: 32px;
  border: 1px solid ${look.controlEdge};
  border-radius: 8px;
  background-color: ${look.control} !important;
`,
      `  border-color: ${look.controlEdgeLight ?? look.controlEdge};
  background-color: ${look.control} !important;
`,
    )
    rule(
      '.authentication-modal-header .authentication-modal-header-close-button i',
      `  color: ${look.controlIcon} !important;\n  filter: none !important;\n`,
      `  color: ${look.controlIconLight ?? look.controlIcon} !important;\n`,
    )
    rule(
      '.authentication-form .base-input-wrapper',
      `  padding: 9px 14px;
  border: 1px solid ${look.inputEdge} !important;
  border-radius: 8px;
  background: ${look.input} !important;
`,
      `  border-color: ${look.inputEdgeLight ?? look.inputEdge} !important;
  background: ${look.inputLight ?? look.input} !important;
`,
    )
    rule('.authentication-form .base-input-field input', '  font-size: 13px;\n  font-weight: 600;\n')
    rule(
      '.authentication-form .base-input-field input::placeholder',
      `  color: ${look.placeholder};\n`,
      `  color: ${look.placeholderLight ?? look.placeholder};\n`,
    )
    rule('.authentication-form .authentication-form-toggle', '  font-size: 13px;\n  font-weight: 600;\n')
    rule(
      '.authentication-form .authentication-form-checkbox .authentication-form-input-label',
      '  font-size: 13px;\n  font-weight: 600;\n  line-height: 20px;\n',
    )
    rule(
      '.authentication-form .authentication-form-checkbox .base-checkbox-icon',
      `  border: 1.5px solid ${look.box} !important;
  border-radius: 2px;
  background: ${look.input};
`,
      `  border-color: ${look.boxLight ?? look.box} !important;
  background: ${look.inputLight ?? look.input};
`,
    )
    rule(
      '.authentication-form .authentication-form-submit',
      `  height: 48px;
  border: 0 !important;
  border-radius: 8px;
  background: ${look.button} !important;
  box-shadow: ${look.buttonShadow ?? 'none'} !important;
  color: ${look.buttonText} !important;
  font-size: 15px;
  font-weight: 800;
`,
    )
    rule('.authentication-form .authentication-form-label', '  font-size: 14px;\n  font-weight: 600;\n')
    rule(
      '.authentication-sso .authentication-sso-provider-button',
      `  border: 1px solid ${look.controlEdge} !important;
  background-color: ${look.control} !important;
`,
      `  border-color: ${look.controlEdgeLight ?? look.controlEdge} !important;
`,
    )
    rule(
      '.authentication-sso .authentication-sso-provider-button img',
      '  width: 20px;\n  height: 20px;\n  filter: brightness(0) invert(1) !important;\n',
      '  filter: brightness(0) invert(1) !important;\n',
    )
    // Phones, as the theme's mobile pop-up. With its strip as one picture (and no picture of
    // the user's own), that picture in place of the platform's, as ufo.game does
    // (content: url(…Auth_Graphics_Mobile.png)); otherwise the art a strip, the logo at its top
    // under the strip's shade. The close button in its corner, the form on its plain color.
    const B = `${M} .authentication-modal-banner`
    const strip = look.mobileArt && !image ? path(look.mobileArt) : ''
    css += `@media (max-width: 767.98px) {
${
  strip
    ? `  ${B} {
    height: auto !important;
  }
  ${B}::after,
  ${B} .authentication-modal-header-logo {
    display: none !important;
  }
  ${B} .authentication-modal-banner-img {
    display: block !important;
    width: 100%;
    height: auto;
    max-height: none;
    object-fit: cover;
    content: url("${strip}") !important;
    visibility: visible !important;
  }
`
    : `  ${B} {
    height: ${look.mobileBanner ?? 240}px !important;
    background-position: ${look.mobileArtPosition ?? 'center top'}, 0 0 !important;
  }
${look.mobileShade ? `  ${B}::after {\n    background: ${look.mobileShade};\n  }\n` : ''}  ${B} .authentication-modal-banner-img {
    display: none !important;
  }
`
}  ${B} .authentication-modal-header {
    position: absolute;
    inset: 0 0 auto;
    /* Over the strip picture, which comes after it. */
    z-index: 2;
    display: flex;
    justify-content: center;
    margin: 0;
    padding: 22px 16px 0;
  }
  ${B} .authentication-modal-header .authentication-modal-header-close-button {
    position: absolute;
    top: 16px;
    right: 16px;
    visibility: visible;
  }
  ${M} .authentication-modal-content {
    padding: 28px 24px 32px;
    background: ${look.background} !important;
  }
  ${L} .authentication-modal-content {
    background: ${look.backgroundLight ?? look.background} !important;
  }
}
`
  } else if (image) {
    rule(
      '.authentication-modal-banner .authentication-modal-banner-img',
      `  content: url("${image}") !important;\n`,
    )
  }
  if (a.sideColor) rule('.authentication-modal-banner', `  background-color: ${a.sideColor} !important;\n`)
  if (a.buttonColor) {
    rule(
      '.authentication-modal-content .authentication-form .authentication-form-submit',
      `  background: ${a.buttonColor} !important;\n  border-color: ${a.buttonColor} !important;\n`,
    )
    rule(
      '.authentication-modal-content .authentication-form .authentication-form-label button',
      `  color: ${a.buttonColor} !important;\n`,
    )
    rule(
      '.authentication-modal-content .authentication-form .authentication-form-switch-label-link',
      `  color: ${a.buttonColor} !important;\n`,
    )
  }
  return css
}

/**
 * The settings the back office applies to the modals, for the export's JSON; the texts in
 * every language players can use (built-in ones translated), keyed like the JSON's other
 * per-language names (EN, KO…).
 */
export function authModalSettings(a: AuthModal, image: string, languages: string[]) {
  const text = { ...a.text, ...(a.marketing ? {} : { agreeMarketing: '' }) }
  return {
    sideImage: image,
    signInWith: a.signInWith,
    signUpFields: AUTH_FIELDS.filter((f) => a.fields[f.id].show).map((f) => ({
      field: f.id,
      required: f.id !== 'promo' && a.fields[f.id].required,
    })),
    socialLogin: AUTH_SOCIALS.filter((s) => a.social[s.id]).map((s) => s.id),
    marketingCheckbox: a.marketing,
    text: Object.fromEntries(
      languages.map((code) => [
        code.toUpperCase(),
        Object.fromEntries(
          Object.entries(text).map(([k, v]) => [k, v && translateText(v, code)]),
        ),
      ]),
    ),
  }
}

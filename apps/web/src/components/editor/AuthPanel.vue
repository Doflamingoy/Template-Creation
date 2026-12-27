<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import ImageField from './ImageField.vue'
import { appearanceVars, fontStylesheet } from '@/lib/appearance'
import { AUTH_FIELDS, AUTH_SOCIALS, SIGN_IN_WITH, type AuthField, type AuthText, titleFilter } from '@/lib/authModal'
import { usePageDraftStore } from '@/stores/pageDraft'

// Register / Sign Up: the modals a player sees after pressing Sign Up or Sign In. A preview of
// either one (desktop or phone) beside its settings: button color, side panel, sign-up fields, how
// players sign in, social buttons and the texts.
const draft = usePageDraftStore()
const auth = computed(() => draft.siteLayout.auth)

const mode = ref<'signup' | 'login'>('signup')
const device = ref<'desktop' | 'phone'>('desktop')

const theme = ref<'dark' | 'light'>('dark')

const isSignup = computed(() => mode.value === 'signup')
const showSide = computed(() => device.value === 'desktop')

/**
 * The site's colors on the preview, mapped as the live theme maps them: the side panel in the
 * surface color, the form on the page color, the button a gradient of the button color.
 */
const siteVars = computed(() => {
  const a = draft.appearance
  const colors = theme.value === 'light' && a.light ? a.light : a.colors
  const btn = auth.value.buttonColor || colors.btnBg
  return {
    ...appearanceVars({ ...a, colors }),
    '--auth-btn': btn,
    '--auth-btn-dark': `color-mix(in srgb, ${btn} 60%, #000)`,
    '--auth-btn-light': `color-mix(in srgb, ${btn} 60%, #fff)`,
    '--auth-btn-text': colors.btnText,
    '--auth-side': auth.value.sideColor || 'color-mix(in srgb, var(--a-card) 90%, var(--a-body))',
  }
})
const sideImage = computed(() =>
  auth.value.sideImage ? draft.resolveImage(auth.value.sideImage) : '',
)

/** The theme's look for the modals (its Figma pop-up), if it has one. */
const look = computed(() => draft.siteLayout.authLook ?? {})
const hasLook = computed(() => Object.keys(look.value).length > 0)
/** On a phone, the theme's strip as one picture (none when the user has a picture of their own). */
const mobileStrip = computed(() =>
  device.value === 'phone' && hasLook.value && look.value.mobileArt && !auth.value.sideImage
    ? draft.resolveImage(look.value.mobileArt)
    : '',
)
/** The look as CSS variables, in the preview's mode; a picture of the user's own replaces the
 *  look's art, and a button color of their own its button. */
const lookVars = computed(() => {
  const l = look.value
  if (!hasLook.value) return {}
  const light = theme.value === 'light'
  const pick = (dark?: string, lightValue?: string) => (light ? (lightValue ?? dark) : dark)
  const url = (v?: string) => (v ? `url("${draft.resolveImage(v)}")` : undefined)
  const px = (n?: number) => (n === undefined ? undefined : `${n}px`)
  const vars: Record<string, string | undefined> = {
    '--al-art': url(auth.value.sideImage || l.art),
    '--al-shade': l.shade,
    '--al-mshade': l.mobileShade,
    '--al-mbanner': px(l.mobileBanner),
    '--al-mpos': l.mobileArtPosition,
    '--al-pattern': url(l.pattern),
    '--al-bg': pick(l.background, l.backgroundLight),
    '--al-edge': pick(l.edge, l.edgeLight),
    '--al-title': l.title,
    '--al-title-filter': titleFilter(l.titleStroke, l.titleShadow) || undefined,
    '--al-title-size': px(l.titleSize),
    '--al-title-line': px(l.titleLine),
    '--al-title-spacing': l.titleSpacing,
    '--al-font': l.font ? `'${l.font}'` : undefined,
    '--al-title-weight': l.titleWeight === undefined ? undefined : String(l.titleWeight),
    '--al-text': l.text,
    '--al-input': pick(l.input, l.inputLight),
    '--al-input-edge': pick(l.inputEdge, l.inputEdgeLight),
    '--al-placeholder': pick(l.placeholder, l.placeholderLight),
    '--al-box': pick(l.box, l.boxLight),
    '--al-control': l.control,
    '--al-control-edge': pick(l.controlEdge, l.controlEdgeLight),
    '--al-control-icon': pick(l.controlIcon, l.controlIconLight),
    '--al-social-icon': l.socialIcon,
    '--al-button': auth.value.buttonColor || l.button,
    '--al-button-text': l.buttonText,
    '--al-button-shadow': l.buttonShadow,
  }
  return Object.fromEntries(Object.entries(vars).filter(([, v]) => v !== undefined && v !== ''))
})

// The look's headline font, from Google Fonts.
watch(
  () => look.value.font,
  (font) => {
    if (!font) return
    const href = fontStylesheet(font)
    if (document.querySelector(`link[href="${href}"]`)) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    document.head.append(link)
  },
  { immediate: true },
)

const shownFields = computed(() =>
  AUTH_FIELDS.filter((f) => f.id !== 'promo' && auth.value.fields[f.id].show),
)
const shownSocials = computed(() => AUTH_SOCIALS.filter((s) => auth.value.social[s.id]))
const signIn = computed(() => SIGN_IN_WITH[auth.value.signInWith])
/** The side panel's color box: the theme's surface color until one is picked. */
const sideColor = computed({
  get: () => auth.value.sideColor || draft.appearance.colors.card,
  set: (v: string) => (auth.value.sideColor = v),
})

function toggleShow(id: AuthField) {
  const f = auth.value.fields[id]
  f.show = !f.show
  if (!f.show) f.required = false
}

const SIDE_TEXT: { key: AuthText; label: string }[] = [
  { key: 'sideTitle', label: 'Headline' },
  { key: 'sideText', label: 'Text' },
]

/** The button color box: Appearance's color until one is picked. */
const buttonColor = computed({
  get: () => auth.value.buttonColor || draft.appearance.colors.btnBg,
  set: (v: string) => (auth.value.buttonColor = v),
})
</script>

<template>
  <div class="auth">
    <section class="stage" aria-label="Modal preview">
      <div class="stage-bar">
        <div class="seg" role="tablist" aria-label="Which modal">
          <button
            v-for="[id, label] in [
              ['signup', 'Sign Up modal'],
              ['login', 'Sign In modal'],
            ] as const"
            :key="id"
            type="button"
            role="tab"
            :aria-selected="mode === id"
            @click="mode = id"
          >
            {{ label }}
          </button>
        </div>
        <div class="seg" role="group" aria-label="Device">
          <button
            v-for="[id, label] in [
              ['desktop', 'Desktop'],
              ['phone', 'Phone'],
            ] as const"
            :key="id"
            type="button"
            :aria-pressed="device === id"
            @click="device = id"
          >
            {{ label }}
          </button>
        </div>
        <div class="seg" role="group" aria-label="Mode">
          <button
            v-for="[id, label] in [
              ['dark', 'Dark'],
              ['light', 'Light'],
            ] as const"
            :key="id"
            type="button"
            :aria-pressed="theme === id"
            @click="theme = id"
          >
            {{ label }}
          </button>
        </div>
        <span class="grow" />
        <span class="muted small"
          >Preview · what a player sees after pressing {{ isSignup ? 'Sign Up' : 'Sign In' }}</span
        >
      </div>

      <!-- Laid out as ufo.game's modals: desktop is the side panel (picture, caption) beside the
           form; a phone is the whole screen, the picture a strip above the form. -->
      <div class="site" :class="{ phone: device === 'phone' }" :style="siteVars">
        <div v-if="device === 'desktop'" class="backdrop" aria-hidden="true">
          <div class="site-head">
            <span class="logo">Logo Here</span>
            <span class="grow" />
            <span class="head-btn">Sign In</span>
            <span class="head-btn primary">Sign Up</span>
          </div>
          <div class="site-body">
            <span class="hero" />
            <span v-for="n in 4" :key="n" class="tile" />
          </div>
          <div class="overlay" />
        </div>

        <div
          class="modal"
          :class="{ split: showSide, look: hasLook }"
          :style="lookVars"
          role="dialog"
          aria-modal="false"
          aria-labelledby="auth-title"
        >
          <div v-if="showSide || device === 'phone'" class="side" :class="{ 'has-strip': mobileStrip }">
            <img v-if="mobileStrip" :src="mobileStrip" alt="" class="strip-art" />
            <!-- A theme's look: its art fills the panel (the background), the logo on top. -->
            <img
              v-if="hasLook && look.logo && !mobileStrip"
              :src="draft.resolveImage(look.logo)"
              alt=""
              class="side-logo"
            />
            <img v-else-if="!hasLook && sideImage" :src="sideImage" alt="" class="side-img" />
            <span v-else-if="!hasLook" class="side-img slot">
              <AppIcon name="image" :size="28" />
              <span>Side image</span>
            </span>
            <span v-if="device === 'phone'" class="close strip-close" aria-hidden="true"
              ><AppIcon name="close" :size="16" :stroke-width="2.5"
            /></span>
            <span v-if="showSide" class="caption">
              <strong>{{ auth.text.sideTitle }}</strong>
              <span>{{ auth.text.sideText }}</span>
            </span>
          </div>

          <div class="form">
            <div class="form-head">
              <h2 id="auth-title">{{ isSignup ? auth.text.signupTitle : auth.text.loginTitle }}</h2>
              <span v-if="device === 'desktop'" class="close" aria-hidden="true"
                ><AppIcon name="close" :size="16" :stroke-width="2.5"
              /></span>
            </div>

            <template v-if="isSignup">
              <span v-for="f in shownFields" :key="f.id" class="input">
                <span v-if="f.id === 'phone'" class="prefix">+63</span>
                <span class="grow">{{ f.placeholder }}</span>
                <AppIcon v-if="f.id === 'currency'" name="chevronDown" :size="16" />
                <AppIcon
                  v-if="f.id === 'password' || f.id === 'confirm'"
                  name="eyeOff"
                  :size="18"
                />
              </span>
              <span v-if="auth.fields.promo.show" class="toggle"
                >Enter Affiliate Code <AppIcon name="chevronDown" :size="14"
              /></span>
              <span class="agree">
                <span class="box" aria-hidden="true" />{{ auth.text.agreeTerms }}
              </span>
              <span v-if="auth.marketing" class="agree">
                <span class="box" aria-hidden="true" />{{ auth.text.agreeMarketing }}
              </span>
              <span class="submit">{{ auth.text.signupButton }}</span>
              <span class="switch"
                >Already have an account? <span class="link">Sign In</span></span
              >
            </template>

            <template v-else>
              <span class="input">{{ signIn.placeholder }}</span>
              <span class="input"
                ><span class="grow">Password</span><AppIcon name="eyeOff" :size="18"
              /></span>
              <span class="forgot">Forgot Password</span>
              <span class="submit">{{ auth.text.loginButton }}</span>
              <span class="switch"
                >Don&rsquo;t have an account? <span class="link">Create an account</span></span
              >
            </template>

            <div v-if="shownSocials.length" class="sso">
              <span class="sso-title">Log in directly with</span>
              <span class="sso-row">
                <span
                  v-for="so in shownSocials"
                  :key="so.id"
                  class="sso-btn"
                  :title="so.name"
                  :aria-label="`Sign in with ${so.name}`"
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path :d="so.d" fill="currentColor" />
                  </svg>
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <aside class="settings" aria-label="Modal settings">
      <div class="group">
        <span class="eyebrow">Button</span>
        <div class="color-row">
          <label class="swatch" :style="{ background: buttonColor }">
            <span class="visually-hidden">Button color</span>
            <input v-model="buttonColor" type="color" />
          </label>
          <span class="muted small grow">Button color (comes from Appearance by default)</span>
          <button
            v-if="auth.buttonColor"
            type="button"
            class="text-btn"
            @click="auth.buttonColor = ''"
          >
            Reset
          </button>
        </div>
      </div>

      <div class="group">
        <span class="eyebrow">Side panel</span>
        <label v-for="t in SIDE_TEXT" :key="t.key" class="text-field">
          <span>{{ t.label }}</span>
          <input v-model="auth.text[t.key]" type="text" />
        </label>
        <div class="color-row">
          <label class="swatch" :style="{ background: sideColor }">
            <span class="visually-hidden">Side panel color</span>
            <input v-model="sideColor" type="color" />
          </label>
          <span class="muted small grow">Side panel color (the theme's by default)</span>
          <button v-if="auth.sideColor" type="button" class="text-btn" @click="auth.sideColor = ''">
            Reset
          </button>
        </div>
        <ImageField
          v-model="auth.sideImage"
          label="Side image"
          picker-title="Choose the side image"
          picker-subtitle="About 800 × 800: it fills the top of the side panel on desktop and a strip above the form on phones."
          placeholder="The back office's picture"
          hint="Shown above the headline on desktop, and as the strip on phones."
        />
      </div>

      <div class="group">
        <span class="eyebrow">Sign-up fields</span>
        <span class="muted small"
          >Choose what new players fill in. Fewer fields means more sign-ups.</span
        >
        <div class="table">
          <div class="tr th"><span>Field</span><span>Show</span><span>Required</span></div>
          <div v-for="f in AUTH_FIELDS" :key="f.id" class="tr">
            <span class="name"
              >{{ f.label }}<small v-if="f.locked">Always on</small></span
            >
            <label class="check">
              <input
                type="checkbox"
                :checked="auth.fields[f.id].show"
                :disabled="f.locked"
                :aria-label="`Show ${f.label}`"
                @change="toggleShow(f.id)"
              />
            </label>
            <label class="check">
              <input
                v-model="auth.fields[f.id].required"
                type="checkbox"
                :disabled="f.locked || f.id === 'promo' || !auth.fields[f.id].show"
                :aria-label="`${f.label} required`"
              />
            </label>
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.auth {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  min-height: 0;
  background: var(--ed-canvas);
}

.stage,
.settings {
  /* Anchors the visually-hidden labels inside, so they scroll with the column. */
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
}

.stage {
  gap: 12px;
  padding: 18px 20px 28px;
}

.stage > *,
.settings > * {
  flex-shrink: 0;
}

.grow {
  flex-grow: 1;
}

.muted {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.muted.small {
  font-size: 12px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ---- Preview controls ---- */
.stage-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.seg {
  display: flex;
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
}

.seg button {
  height: 40px;
  padding: 0 14px;
  border: 0;
  background: transparent;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.seg button[aria-selected='true'],
.seg button[aria-pressed='true'] {
  background: var(--ed-primary);
  color: #fff;
  font-weight: 600;
}

/* ---- The player's view, in the site's colors, as ufo.game's modals ---- */
.site {
  display: grid;
  min-height: 760px;
  overflow: hidden;
  border: 1px solid #334155;
  border-radius: 14px;
  background: var(--a-page);
  color: var(--a-heading);
  font-family: var(--a-font);
  font-size: 14px;
  line-height: 1.5;
}

/* A phone: the modal is the whole screen. */
.site.phone {
  width: 390px;
  min-height: 844px;
  align-self: center;
  border-radius: 28px;
}

.backdrop,
.modal {
  grid-area: 1 / 1;
}

.backdrop {
  position: relative;
}

.site-head {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 56px;
  padding: 0 16px;
  border-bottom: 1px solid var(--a-border);
  background: var(--a-header);
}

.logo {
  display: flex;
  align-items: center;
  height: 30px;
  padding: 0 12px;
  border: 1px dashed var(--a-muted);
  border-radius: 6px;
  font-size: 12px;
}

.head-btn {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 14px;
  border: 1px solid var(--a-border);
  border-radius: var(--a-radius);
  font-size: 13px;
  font-weight: 600;
}

.head-btn.primary {
  border-color: var(--auth-btn);
  background: var(--auth-btn);
  color: var(--auth-btn-text);
  font-weight: 700;
}

.site-body {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  padding: 18px;
}

.hero {
  grid-column: 1 / -1;
  height: 180px;
  border-radius: 12px;
  background: var(--a-card);
}

.tile {
  height: 110px;
  border-radius: 10px;
  background: var(--a-card);
}

.overlay {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 67%);
}

/* Desktop: 800 × 640, half side panel, half form. */
.modal {
  position: relative;
  display: grid;
  align-self: center;
  justify-self: center;
  width: 400px;
  max-width: calc(100% - 40px);
  overflow: hidden;
  margin: 40px 0;
  border-radius: 8px;
  background: var(--a-page);
  box-shadow: 0 24px 64px rgb(0 0 0 / 50%);
}

.modal.split {
  width: 800px;
  min-height: 640px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.side {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--auth-side);
}

.side-img {
  display: block;
  width: 100%;
  aspect-ratio: 400 / 398;
  object-fit: cover;
}

.side-img.slot {
  display: flex;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px dashed color-mix(in srgb, var(--a-muted) 60%, transparent);
  color: var(--a-muted);
  font-size: 11px;
  font-weight: 600;
}

.caption {
  display: flex;
  flex-direction: column;
  margin-top: 50px;
  padding: 0 24px 24px;
  text-align: center;
}

.caption strong {
  margin-bottom: 11px;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
}

.caption span {
  color: var(--a-muted);
  font-size: 16px;
  line-height: 1.5;
}

.form {
  display: flex;
  flex-direction: column;
  padding: 24px;
  background: var(--a-page);
}

.form-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 40px;
  margin-bottom: 24px;
}

.form-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}

.close {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 8px;
  background: rgb(255 255 255 / 5%);
  color: var(--a-heading);
}

.input {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 47px;
  box-sizing: border-box;
  margin-bottom: 12px;
  padding: 12px;
  border: 1px solid var(--a-border);
  border-radius: 8px;
  color: color-mix(in srgb, var(--a-body) 80%, transparent);
}

.prefix {
  padding-right: 10px;
  border-right: 1px solid var(--a-border);
}

.toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  margin-bottom: 12px;
  color: var(--a-muted);
}

.agree {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 18px;
  margin-bottom: 12px;
  padding-left: 28px;
  font-size: 12px;
  line-height: 18px;
}

.box {
  position: absolute;
  top: 50%;
  left: 0;
  width: 18px;
  height: 18px;
  box-sizing: border-box;
  border: 1px solid color-mix(in srgb, var(--a-muted) 45%, var(--a-page));
  border-radius: 6px;
  transform: translateY(-50%);
}

.forgot {
  align-self: flex-end;
  margin-bottom: 12px;
}

.submit {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  box-sizing: border-box;
  border-top: 2px solid var(--auth-btn);
  border-bottom: 2px solid var(--auth-btn-light);
  border-radius: 8px;
  background: linear-gradient(
    33.25deg,
    var(--auth-btn-dark) -48.91%,
    var(--auth-btn-light) 3.39%,
    var(--auth-btn) 55.69%
  );
  box-shadow: 0 0 12px 0 color-mix(in srgb, var(--auth-btn-light) 30%, transparent);
  color: var(--auth-btn-text);
  font-weight: 700;
}

.switch {
  margin-top: 12px;
}

.link {
  color: var(--auth-btn);
  font-weight: 600;
}

/* Social logins: at the foot of the form. */
.sso {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: auto;
  padding-top: 40px;
}

.sso-title {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  color: var(--a-muted);
}

.sso-title::before,
.sso-title::after {
  height: 1px;
  flex-grow: 1;
  background: var(--a-border);
  content: '';
}

.sso-row {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.sso-btn {
  display: grid;
  width: 40px;
  height: 40px;
  box-sizing: border-box;
  place-items: center;
  border: 1px solid var(--a-border);
  border-radius: 8px;
  color: var(--a-muted);
}

/* A phone: the picture is a 208px strip with the close button on it, the form below. */
.site.phone .modal {
  display: flex;
  flex-direction: column;
  align-self: stretch;
  justify-self: stretch;
  width: auto;
  max-width: none;
  margin: 0;
  border-radius: 0;
  box-shadow: none;
}

.site.phone .side-img {
  height: 208px;
  aspect-ratio: auto;
}

.site.phone .side:not(:has(.side-img)) {
  min-height: 64px;
}

.strip-close {
  position: absolute;
  top: 12px;
  right: 24px;
}

.site.phone .form {
  flex-grow: 1;
}

.site.phone .sso {
  margin-top: 0;
}

/* ---- A theme's look (its Figma pop-up): the art panel, the form on its pattern ---- */
.modal.look {
  border: 1px solid var(--al-edge);
  border-radius: 16px;
  background: var(--al-bg);
  box-shadow: 0 24px 64px rgb(0 0 0 / 55%);
}

.look .side {
  align-items: center;
  padding: 32px 28px 36px;
  background: var(--al-art, none) center / cover no-repeat, var(--a-page);
}

.look .side::after {
  position: absolute;
  inset: 0;
  background: var(--al-shade, none);
  content: '';
  pointer-events: none;
}

.look .side > * {
  position: relative;
  z-index: 1;
}

.look .side > .strip-close {
  position: absolute;
}

.side-logo {
  width: 260px;
  max-width: 100%;
  height: auto;
}

.look .caption {
  gap: 10px;
  margin-top: auto;
  padding: 0;
}

.look .caption strong {
  margin: 0;
  background: var(--al-title, var(--a-heading));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-family: var(--al-font, inherit);
  font-size: var(--al-title-size, 34px);
  font-weight: var(--al-title-weight, 400);
  line-height: var(--al-title-line, 40px);
  letter-spacing: var(--al-title-spacing, normal);
  /* Its outline (outside the letters, as Figma draws it) and shadow. */
  filter: var(--al-title-filter, none);
}

.look .caption span {
  color: var(--al-text, var(--a-body));
  font-size: 14px;
  font-weight: 600;
  line-height: 21px;
}

.look .form {
  padding: 24px 28px 28px;
  background: var(--al-pattern, none) center / cover no-repeat, var(--al-bg);
}

.look .form-head {
  min-height: 32px;
  margin-bottom: 16px;
}

.look .form-head h2 {
  font-size: 24px;
  font-weight: 600;
  line-height: 32px;
}

.look .close {
  width: 32px;
  height: 32px;
  box-sizing: border-box;
  border: 1px solid var(--al-control-edge);
  background: var(--al-control);
  color: var(--al-control-icon);
}

.look .input {
  height: 40px;
  padding: 0 14px;
  border-color: var(--al-input-edge);
  background: var(--al-input);
  color: var(--al-placeholder);
  font-size: 13px;
  font-weight: 600;
}

.look .prefix {
  border-color: var(--al-input-edge);
}

.look .toggle {
  margin-block: 4px 16px;
  font-size: 13px;
  font-weight: 600;
}

.look .agree {
  min-height: 20px;
  color: var(--a-muted);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}

.look .box {
  top: 1px;
  border: 1.5px solid var(--al-box);
  border-radius: 2px;
  background: var(--al-input);
  transform: none;
}

.look .submit {
  height: 48px;
  margin-top: 4px;
  border: 0;
  background: var(--al-button);
  box-shadow: var(--al-button-shadow, none);
  color: var(--al-button-text);
  font-size: 15px;
  font-weight: 800;
}

.look .switch {
  margin-top: 16px;
  color: var(--a-muted);
  font-weight: 600;
}

.look .link {
  color: var(--a-accent);
}

.look .sso-title {
  color: var(--al-placeholder);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}

.look .sso-title::before,
.look .sso-title::after {
  background: var(--al-input-edge);
}

.look .sso-row {
  gap: 12px;
}

.look .sso-btn {
  border-color: var(--al-control-edge);
  background: var(--al-control);
  color: var(--al-social-icon);
}

/* A phone, as the theme's mobile pop-up: the art a strip from its top, the logo at the top
   under the strip's own shade, the close button in the corner, the form on its plain color. */
.site.phone .modal.look {
  border: 0;
}

.site.phone .look .side {
  height: var(--al-mbanner, 240px);
  box-sizing: border-box;
  justify-content: flex-start;
  padding: 22px 16px 0;
  background: var(--al-art, none) var(--al-mpos, center top) / cover no-repeat, var(--a-page);
}

.site.phone .look .side::after {
  background: var(--al-mshade, var(--al-shade, none));
}

/* The theme's strip as one picture: it is the strip, at the full width and its own height. */
.site.phone .look .side.has-strip {
  height: auto;
  padding: 0;
}

.site.phone .look .side.has-strip::after {
  display: none;
}

.strip-art {
  display: block;
  width: 100%;
  height: auto;
}

.site.phone .look .strip-close {
  top: 16px;
  right: 16px;
}

.site.phone .look .form {
  padding: 28px 24px 32px;
  background: var(--al-bg);
}

/* ---- Settings ---- */
.settings {
  gap: 18px;
  padding: 18px 18px 28px;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.eyebrow {
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.color-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.swatch {
  position: relative;
  display: block;
  width: 36px;
  height: 36px;
  box-sizing: border-box;
  flex-shrink: 0;
  border: 2px solid var(--ed-border-strong);
  border-radius: 8px;
  cursor: pointer;
}

.swatch input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.text-btn {
  border: 0;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.text-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.text-field > span {
  color: var(--ed-text-soft);
  font-size: 12px;
}

.text-field input {
  box-sizing: border-box;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-canvas);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
}

.text-field input {
  height: 36px;
  padding: 0 10px;
}

.table {
  overflow: hidden;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
}

.tr {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 56px 70px;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 10px;
  border-top: 1px solid var(--ed-border);
  font-size: 13px;
}

.tr.th {
  min-height: 0;
  padding-block: 8px;
  border-top: 0;
  background: var(--ed-canvas);
  color: var(--ed-text-soft);
  font-size: 11px;
  font-weight: 600;
}

.tr.th span:not(:first-child) {
  text-align: center;
}

.name {
  display: flex;
  flex-direction: column;
}

.name small {
  color: var(--ed-muted);
  font-size: 10px;
}

.check {
  display: flex;
  justify-content: center;
  cursor: pointer;
}

.check input {
  width: 18px;
  height: 18px;
  accent-color: var(--ed-primary);
}
</style>

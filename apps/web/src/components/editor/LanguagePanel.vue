<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { LANGUAGES, languageByCode, sortedLanguages } from '@/lib/languages'
import { usePageDraftStore } from '@/stores/pageDraft'

// Language: the languages players can use, the default one, browser matching and the
// top bar's switcher. The default can't be switched off; pick another default first.
const draft = usePageDraftStore()
const langs = computed(() => draft.siteLayout.languages)

const query = ref('')
const filter = ref<'all' | 'on' | 'off'>('all')

const isOn = (code: string) => langs.value.enabled.includes(code)

const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return LANGUAGES.filter(
    (l) =>
      (!q || `${l.name} ${l.native}`.toLowerCase().includes(q)) &&
      (filter.value === 'all' || (filter.value === 'on') === isOn(l.code)),
  )
})
const enabled = computed(() => LANGUAGES.filter((l) => isOn(l.code)))

function toggle(code: string) {
  if (code === langs.value.default) return
  const cur = langs.value.enabled
  langs.value.enabled = isOn(code) ? cur.filter((c) => c !== code) : sortedLanguages([...cur, code])
}

function makeDefault(code: string) {
  langs.value.default = code
  preview.value = code
}

// ---- Preview: the top bar with its switcher ----
const open = ref(true)
const preview = ref(langs.value.default)
const shownLang = computed(
  () => languageByCode(isOn(preview.value) ? preview.value : langs.value.default) ?? LANGUAGES[0]!,
)

function pick(code: string) {
  preview.value = code
  open.value = false
}
</script>

<template>
  <div class="language">
    <section class="items" aria-label="Languages">
      <p class="muted">
        Choose which languages players can use on your site. The default language is what new
        players see first.
      </p>

      <div class="cards">
        <label class="card default-card">
          <span class="card-text">
            <strong>Default language</strong>
            <small>Shown to new players</small>
          </span>
          <select v-model="langs.default" @change="preview = langs.default">
            <option v-for="l in enabled" :key="l.code" :value="l.code">
              {{ l.name }} · {{ l.native }}
            </option>
          </select>
        </label>
        <label class="card switch-card">
          <span class="card-text">
            <strong>Match player’s browser</strong>
            <small>Use their browser language when it’s switched on</small>
          </span>
          <input v-model="langs.detectBrowser" type="checkbox" role="switch" />
          <span class="track" aria-hidden="true"><span class="knob" /></span>
        </label>
        <label class="card switch-card">
          <span class="card-text">
            <strong>Show language switcher</strong>
            <small>Globe button in the top bar</small>
          </span>
          <input v-model="langs.showSwitcher" type="checkbox" role="switch" />
          <span class="track" aria-hidden="true"><span class="knob" /></span>
        </label>
      </div>

      <div class="toolbar">
        <label class="search">
          <span class="visually-hidden">Search languages</span>
          <AppIcon name="search" :size="16" class="search-icon" />
          <input v-model="query" type="search" placeholder="Search languages" />
        </label>
        <div class="chips" role="group" aria-label="Show">
          <button
            v-for="f in [
              { id: 'all', label: 'All' },
              { id: 'on', label: 'Switched on' },
              { id: 'off', label: 'Switched off' },
            ] as const"
            :key="f.id"
            type="button"
            :aria-pressed="filter === f.id"
            @click="filter = f.id"
          >
            {{ f.label }}
          </button>
        </div>
        <span class="spacer" />
        <span class="count">{{ enabled.length }} of {{ LANGUAGES.length }} on</span>
      </div>

      <ul class="list">
        <li
          v-for="l in shown"
          :key="l.code"
          :class="{ on: isOn(l.code), default: l.code === langs.default }"
        >
          <span class="tile" aria-hidden="true" :style="{ background: l.tile }">{{ l.short }}</span>
          <span class="names">
            <span class="name-row">
              <strong>{{ l.name }}</strong>
              <span v-if="l.code === langs.default" class="badge default-badge">Default</span>
              <span v-if="l.rtl" class="badge">Right to left</span>
            </span>
            <span :lang="l.code" class="native">{{ l.native }}</span>
          </span>
          <button
            v-if="isOn(l.code) && l.code !== langs.default"
            type="button"
            class="make-default"
            @click="makeDefault(l.code)"
          >
            Make default
          </button>
          <label class="row-switch" :class="{ locked: l.code === langs.default }">
            <input
              type="checkbox"
              role="switch"
              :checked="isOn(l.code)"
              :disabled="l.code === langs.default"
              :aria-label="`Offer ${l.name} on your site`"
              @change="toggle(l.code)"
            />
            <span class="track" aria-hidden="true"><span class="knob" /></span>
          </label>
        </li>
      </ul>
      <p v-if="!shown.length" class="none">No language matches that search.</p>
      <p class="muted small">
        The default language can't be switched off. Pick another default first.
      </p>
    </section>

    <aside class="preview" aria-label="Language switcher preview">
      <div class="preview-head">
        <span class="eyebrow">Preview</span>
        <h2>Language switcher</h2>
        <p>Click the globe to open it, then pick a language to see the top bar change.</p>
      </div>
      <div class="site">
        <div class="bar" :dir="shownLang.rtl ? 'rtl' : 'ltr'">
          <span class="logo">Logo</span>
          <span class="spacer" />
          <span :lang="shownLang.code" class="sign-in">{{ shownLang.signIn }}</span>
          <span :lang="shownLang.code" class="sign-up">{{ shownLang.signUp }}</span>
          <button
            v-if="langs.showSwitcher"
            type="button"
            class="globe"
            :class="{ open }"
            :aria-label="`Change language, now ${shownLang.name}`"
            :aria-expanded="open"
            @click="open = !open"
          >
            <AppIcon name="globe" :size="18" />{{ shownLang.short }}
          </button>
        </div>
        <div
          v-if="langs.showSwitcher && open"
          class="options"
          role="listbox"
          aria-label="Languages"
        >
          <button
            v-for="l in enabled"
            :key="l.code"
            type="button"
            role="option"
            :aria-selected="l.code === shownLang.code"
            @click="pick(l.code)"
          >
            <span class="opt-short" aria-hidden="true">{{ l.short }}</span>
            <span :lang="l.code" class="opt-name">{{ l.native }}</span>
            <AppIcon v-if="l.code === shownLang.code" name="check" :size="15" class="opt-check" />
          </button>
        </div>
        <p v-if="!langs.showSwitcher" class="off-note">
          The switcher is hidden. Players see {{ languageByCode(langs.default)?.name }}, or their
          browser’s language if matching is on.
        </p>
      </div>
      <p class="muted small">
        Only the Sign In and Sign Up buttons are translated in this preview. Changes reach players
        after you save.
      </p>
    </aside>
  </div>
</template>

<style scoped>
.language {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  min-height: 0;
  background: var(--ed-canvas);
}

.items,
.preview {
  /* Anchors the visually-hidden labels inside, so they scroll with the column. */
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
}

.items {
  padding: 20px 24px 32px;
}

.items > *,
.preview > * {
  flex-shrink: 0;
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

/* ---- Default + switches ---- */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.card {
  position: relative;
  display: flex;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
}

.default-card {
  flex-direction: column;
  gap: 8px;
}

.switch-card {
  align-items: center;
  cursor: pointer;
}

.card-text {
  display: grid;
  flex: 1;
  gap: 2px;
}

.card-text strong {
  font-size: 14px;
  font-weight: 600;
}

.card-text small {
  color: var(--ed-text-soft);
  font-size: 12px;
}

.default-card select {
  height: 40px;
  padding: 0 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.switch-card input,
.row-switch input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.track {
  position: relative;
  display: block;
  flex-shrink: 0;
  width: 42px;
  height: 24px;
  border-radius: 999px;
  background: var(--ed-border-strong);
}

.knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  transition: left 0.15s;
}

input:checked + .track {
  background: var(--ed-primary);
}

input:checked + .track .knob {
  left: 21px;
}

input:focus-visible + .track {
  outline: 2px solid var(--ed-primary);
  outline-offset: 2px;
}

/* ---- Search and filters ---- */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.search {
  position: relative;
  display: block;
  width: 260px;
}

.search-icon {
  position: absolute;
  top: 12px;
  left: 12px;
  color: var(--ed-muted);
}

.search input {
  width: 100%;
  height: 40px;
  box-sizing: border-box;
  padding: 0 12px 0 38px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.chips {
  display: flex;
  gap: 6px;
}

.chips button {
  height: 38px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.chips button[aria-pressed='true'] {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
  color: var(--ed-primary);
  font-weight: 600;
}

.spacer {
  flex: 1;
}

.count {
  padding: 6px 12px;
  border-radius: 999px;
  background: color-mix(in srgb, #16a34a 16%, transparent);
  color: #15803d;
  font-size: 13px;
  font-weight: 600;
}

/* ---- Language list ---- */
.list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.list li {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  padding: 10px 12px;
  box-sizing: border-box;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
}

.list li.on {
  border-color: color-mix(in srgb, var(--ed-primary) 45%, var(--ed-border));
  background: var(--ed-primary-soft);
}

.list li.default {
  border: 2px solid var(--ed-primary);
}

.tile {
  display: grid;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
}

.names {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 0;
}

.name-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.name-row strong {
  font-size: 14px;
}

.badge {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--ed-hover);
  color: var(--ed-text-soft);
  font-size: 10px;
  font-weight: 600;
}

.default-badge {
  background: var(--ed-primary);
  color: #fff;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.native {
  color: var(--ed-text-soft);
  font-size: 12px;
}

.make-default {
  height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.make-default:hover {
  background: var(--ed-hover);
}

.row-switch {
  position: relative;
  padding: 10px 0 10px 4px;
  cursor: pointer;
}

.row-switch.locked {
  cursor: not-allowed;
}

.row-switch.locked .track {
  opacity: 0.55;
}

.none {
  margin: 0;
  padding: 24px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  color: var(--ed-text-soft);
  font-size: 13px;
  text-align: center;
}

/* ---- Preview ---- */
.preview {
  gap: 14px;
  padding: 20px 20px 24px;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.preview-head {
  display: grid;
  gap: 4px;
}

.eyebrow {
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.preview-head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.preview-head p {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

/* The player's view: dark, like the site. */
.site {
  display: grid;
  gap: 8px;
  padding: 12px;
  border: 1px solid #334155;
  border-radius: 14px;
  background: #111827;
  color: #fff;
}

.bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo {
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 10px;
  border: 1px dashed #64748b;
  border-radius: 4px;
  font-size: 12px;
}

.sign-in,
.sign-up {
  display: flex;
  align-items: center;
  height: 38px;
  padding: 0 12px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.sign-in {
  border: 1px solid #334155;
  background: #1e293b;
}

.sign-up {
  background: #4ade80;
  color: #052e16;
  font-weight: 700;
}

.globe {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 38px;
  padding: 0 8px;
  border: 1px solid #334155;
  border-radius: 10px;
  background: #1e293b;
  color: #fff;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.globe.open {
  border: 2px solid #4ade80;
}

.options {
  display: grid;
  gap: 2px;
  padding: 6px;
  border-radius: 12px;
  background: #2b2d35;
  box-shadow: 0 12px 28px rgb(0 0 0 / 45%);
}

.options button {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 40px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: #fff;
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.options button[aria-selected='true'] {
  background: #3a3d47;
}

.opt-short {
  width: 26px;
  color: #4ade80;
  font-size: 11px;
  font-weight: 700;
}

.opt-name {
  flex: 1;
}

.opt-check {
  color: #4ade80;
}

.off-note {
  margin: 0;
  color: #94a3b8;
  font-size: 12px;
}

@media (max-width: 1100px) {
  .list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

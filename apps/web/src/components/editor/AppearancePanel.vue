<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import ImportPresetDialog from './ImportPresetDialog.vue'
import {
  BUTTON_RADIUS,
  COLOR_GROUPS,
  FONTS,
  PLAIN_LIGHT,
  PRESETS,
  contrastRatio,
  isHex,
  type ButtonShape,
  type ColorKey,
  type Preset,
  type SiteColors,
} from '@/lib/appearance'
import { THEME_ART, type ThemeArt } from '@/lib/themes'
import { usePageDraftStore } from '@/stores/pageDraft'

// Appearance: colors, font and button corners for every page. The site preview next to
// this panel updates as they change.
const draft = usePageDraftStore()
const emit = defineEmits<{ notify: [text: string] }>()
const colors = computed(() => draft.appearance.colors)

/** Hex boxes being typed in; only a full #rrggbb is applied. */
const drafts = reactive<Partial<Record<ColorKey, string>>>({})

function setColor(key: ColorKey, value: string) {
  draft.appearance.colors[key] = value.toLowerCase()
  delete drafts[key]
}

function onHex(key: ColorKey, raw: string) {
  let v = raw.trim()
  if (v && !v.startsWith('#')) v = '#' + v
  if (isHex(v)) setColor(key, v)
  else drafts[key] = v
}

function clearDraft(key: ColorKey) {
  delete drafts[key]
}

/** Imported presets first (under Imported), then the built-in Dark and Light ones. */
const allPresets = computed<Preset[]>(() => [
  ...(draft.appearance.imported ?? []).map((p) => ({ ...p, group: 'Imported' as const })),
  ...PRESETS,
])

function applyPreset(id: string) {
  const preset = allPresets.value.find((p) => p.id === id)
  if (!preset) return
  Object.assign(draft.appearance.colors, preset.colors)
  // The theme's own Light mode colors, if it has them (otherwise the plain light look).
  if (preset.light) draft.appearance.light = { ...preset.light }
  else delete draft.appearance.light
  // A themed preset brings its logo, banner images, card art and menu icons too.
  draft.applyThemeArt(preset.id)
  for (const k of Object.keys(drafts)) delete drafts[k as ColorKey]
  closePresets()
}

const activePreset = computed(
  () =>
    allPresets.value.find((p) =>
      (Object.keys(p.colors) as ColorKey[]).every((k) => p.colors[k] === colors.value[k]),
    ) ?? null,
)

// ---- Preset dropdown: search, grouped Dark / Light themes ----
const presetsOpen = ref(false)
const presetQuery = ref('')
const presetRoot = ref<HTMLElement | null>(null)
const presetSearch = ref<HTMLInputElement | null>(null)

/** A built-in preset that brings its own art (logo, banners, cards…): a theme from Figma. */
const isThemed = (p: Preset) => p.group !== 'Imported' && !!THEME_ART[p.id]

/**
 * The themed presets first, then Imported, then the plain Dark and Light color presets. A theme
 * shows once: its Light version (Treasure Island light…) is the same theme's Light mode, which
 * the site's Dark / Light switch shows, so it isn't listed.
 */
const presetGroups = computed(() => {
  const q = presetQuery.value.trim().toLowerCase()
  const shown = (p: Preset) => !q || p.label.toLowerCase().includes(q)
  const themed = allPresets.value.filter((p) => isThemed(p) && p.group === 'Dark')
  const rest = (['Imported', 'Dark', 'Light'] as const).map((group) => ({
    group,
    label: group === 'Imported' ? 'Imported' : `${group} themes`,
    items: allPresets.value.filter((p) => p.group === group && !isThemed(p) && shown(p)),
  }))
  return [
    { group: 'Themed', label: 'Themed', items: themed.filter(shown) },
    ...rest,
  ].filter((g) => g.items.length)
})

async function togglePresets() {
  presetsOpen.value = !presetsOpen.value
  if (presetsOpen.value) {
    await nextTick()
    presetSearch.value?.focus()
  }
}

// ---- Import Preset: paste or upload preset code; it joins the list under Imported ----
const importOpen = ref(false)
const nextImportName = computed(
  () => `Imported preset ${(draft.appearance.imported?.length ?? 0) + 1}`,
)

function openImport() {
  closePresets()
  importOpen.value = true
}

/**
 * The colors found apply over the current ones, and the result is kept as a preset. Light
 * mode colors (a Figma theme has them) apply over the current Light mode, or the plain one.
 */
function importPreset({
  label,
  found,
  light,
  art,
}: {
  label: string
  found: Partial<SiteColors>
  light?: Partial<SiteColors>
  art?: Partial<ThemeArt>
}) {
  const merged: SiteColors = { ...colors.value, ...found }
  const mergedLight = light && { ...(draft.appearance.light ?? PLAIN_LIGHT), ...light }
  const id = `imported-${Date.now().toString(36)}`
  draft.appearance.imported = [
    ...(draft.appearance.imported ?? []),
    {
      id,
      label,
      colors: merged,
      ...(mergedLight ? { light: mergedLight } : {}),
      ...(art ? { art } : {}),
    },
  ]
  applyPreset(id)
  importOpen.value = false
  const what = art ? 'imported with its images and applied' : 'imported and applied'
  emit('notify', `“${label}” ${what}. Press Save to keep it.`)
}

function closePresets() {
  presetsOpen.value = false
  presetQuery.value = ''
}

function onDocumentPointer(event: MouseEvent) {
  if (presetRoot.value && !presetRoot.value.contains(event.target as Node)) closePresets()
}

onMounted(() => document.addEventListener('mousedown', onDocumentPointer))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocumentPointer))

function check(key: ColorKey, against: ColorKey) {
  const ratio = contrastRatio(colors.value[key], colors.value[against])
  return { ok: ratio >= 4.5, text: `${ratio >= 4.5 ? 'AA' : 'Low'} ${ratio.toFixed(1)}:1` }
}

const SHAPES: { id: ButtonShape; label: string }[] = [
  { id: 'square', label: 'Square' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'pill', label: 'Pill' },
]
</script>

<template>
  <aside class="appearance" aria-label="Appearance settings">
    <p class="description">
      Colors, fonts and button shape for every page of {{ draft.siteLabel }}. The preview updates as
      you change them.
    </p>

    <section ref="presetRoot" class="group preset-picker" @keydown.esc="closePresets">
      <div class="preset-head">
        <h3 id="preset-label">Start from a preset</h3>
        <span class="preset-count">{{ allPresets.length }} presets</span>
      </div>
      <button
        type="button"
        class="preset-trigger"
        :class="{ open: presetsOpen }"
        aria-haspopup="listbox"
        :aria-expanded="presetsOpen"
        aria-labelledby="preset-label preset-current"
        @click="togglePresets"
      >
        <span class="swatches" aria-hidden="true">
          <span :style="{ background: colors.btnBg }" />
          <span :style="{ background: colors.page }" />
          <span :style="{ background: colors.heading }" />
        </span>
        <span class="trigger-text">
          <strong id="preset-current">{{ activePreset?.label ?? 'Custom' }}</strong>
          <small>{{
            activePreset
              ? activePreset.group === 'Imported'
                ? 'Imported preset'
                : `${activePreset.group} theme`
              : 'Edited from a preset'
          }}</small>
        </span>
        <AppIcon name="chevronDown" :size="16" class="chev" />
      </button>

      <div v-if="presetsOpen" class="preset-menu">
        <div class="preset-search">
          <AppIcon name="search" :size="16" />
          <input
            ref="presetSearch"
            v-model="presetQuery"
            type="search"
            placeholder="Search presets"
            aria-label="Search presets"
          />
        </div>
        <div class="preset-list" role="listbox" aria-label="Presets">
          <div
            v-for="g in presetGroups"
            :key="g.group"
            role="group"
            :aria-label="g.label"
            class="preset-group"
          >
            <span class="group-label">{{ g.label }}</span>
            <button
              v-for="p in g.items"
              :key="p.id"
              type="button"
              role="option"
              class="preset-option"
              :aria-selected="activePreset?.id === p.id"
              @click="applyPreset(p.id)"
            >
              <span
                class="mini"
                aria-hidden="true"
                :style="{ background: p.colors.page, borderColor: p.colors.border }"
              >
                <span :style="{ background: p.colors.btnBg }" />
                <span :style="{ background: p.colors.heading }" />
              </span>
              <span class="option-label">{{ p.label }}</span>
              <AppIcon v-if="activePreset?.id === p.id" name="check" :size="16" class="tick" />
            </button>
          </div>
          <p v-if="!presetGroups.length" class="no-presets">No preset with that name.</p>
        </div>
      </div>
      <p class="preset-hint">
        Picking a preset replaces the colors below. You can still change any of them after.
      </p>
      <button type="button" class="import-btn" aria-haspopup="dialog" @click="openImport">
        <AppIcon name="download" :size="17" /> Import Preset
      </button>
    </section>

    <ImportPresetDialog
      :open="importOpen"
      :next-name="nextImportName"
      @close="importOpen = false"
      @import="importPreset"
    />

    <fieldset v-for="g in COLOR_GROUPS" :key="g.title" class="group">
      <legend>{{ g.title }}</legend>
      <div v-for="r in g.rows" :key="r.key" class="color-row">
        <label class="swatch" :style="{ background: colors[r.key] }">
          <span class="visually-hidden">{{ r.label }} color picker</span>
          <input
            type="color"
            :value="colors[r.key]"
            @input="setColor(r.key, ($event.target as HTMLInputElement).value)"
          />
        </label>
        <span class="row-text">
          <span class="row-label">{{ r.label }}</span>
          <span class="row-hint">{{ r.hint ?? `Shown on the ${r.againstLabel}` }}</span>
        </span>
        <span
          v-if="r.against"
          class="check"
          :class="{ ok: check(r.key, r.against).ok }"
          :title="`Contrast against the ${r.againstLabel}`"
          >{{ check(r.key, r.against).text }}</span
        >
        <label>
          <span class="visually-hidden">{{ r.label }} hex code</span>
          <input
            class="hex"
            :class="{ invalid: drafts[r.key] !== undefined }"
            type="text"
            maxlength="7"
            spellcheck="false"
            :value="drafts[r.key] ?? colors[r.key]"
            @input="onHex(r.key, ($event.target as HTMLInputElement).value)"
            @blur="clearDraft(r.key)"
          />
        </label>
      </div>
    </fieldset>

    <fieldset class="group">
      <legend>Fonts &amp; shape</legend>
      <label class="field">
        <span>Font</span>
        <select v-model="draft.appearance.font">
          <option v-for="f in FONTS" :key="f" :value="f">{{ f }}</option>
        </select>
      </label>
      <div class="field">
        <span id="shape-label">Button corners</span>
        <div class="shapes" role="group" aria-labelledby="shape-label">
          <button
            v-for="sh in SHAPES"
            :key="sh.id"
            type="button"
            :aria-pressed="draft.appearance.shape === sh.id"
            @click="draft.appearance.shape = sh.id"
          >
            <span class="shape-mark" :style="{ borderRadius: BUTTON_RADIUS[sh.id] }" />
            {{ sh.label }}
          </button>
        </div>
      </div>
    </fieldset>

    <p class="footnote">
      Contrast badges check text against its background: AA means most people can read it; Low means
      some players will struggle.
    </p>
  </aside>
</template>

<style scoped>
.import-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 44px;
  margin-top: 10px;
  border: 1px dashed var(--ed-border-strong);
  border-radius: 10px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.import-btn:hover {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
}

.appearance {
  /* Anchors the visually-hidden labels inside, so they scroll with it instead of stretching
     the whole window (an empty strip below the editor). */
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 20px 22px 32px;
  overflow-y: auto;
  border-right: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.description,
.footnote {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
  line-height: 1.5;
}

.footnote {
  color: var(--ed-muted);
  font-size: 12px;
}

.group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

h3,
legend {
  margin: 0;
  padding: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
}

.preset-picker {
  position: relative;
  gap: 8px;
}

.preset-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.preset-head h3 {
  padding: 0;
}

.preset-count,
.preset-hint {
  margin: 0;
  color: var(--ed-muted);
  font-size: 12px;
}

.preset-trigger {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 52px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.preset-trigger:hover,
.preset-trigger.open {
  border-color: var(--ed-primary);
}

.trigger-text {
  display: grid;
  flex: 1;
  gap: 1px;
  min-width: 0;
}

.trigger-text strong {
  font-size: 14px;
  font-weight: 600;
}

.trigger-text small {
  color: var(--ed-text-soft);
  font-size: 12px;
}

.chev {
  flex-shrink: 0;
  color: var(--ed-muted);
  transition: transform 0.15s;
}

.open .chev {
  transform: rotate(180deg);
}

.swatches {
  display: flex;
}

.swatches span {
  width: 20px;
  height: 20px;
  border: 2px solid var(--ed-surface);
  border-radius: 50%;
}

.swatches span + span {
  margin-left: -7px;
}

.preset-menu {
  position: absolute;
  top: 88px;
  right: 0;
  left: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 12px;
  background: var(--ed-surface);
  box-shadow: 0 18px 48px rgb(0 0 0 / 35%);
}

.preset-search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  margin: 10px;
  padding: 0 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  color: var(--ed-muted);
}

.preset-search:focus-within {
  border-color: var(--ed-primary);
}

.preset-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
}

.preset-list {
  max-height: 380px;
  overflow: auto;
  padding: 0 6px 6px;
  border-top: 1px solid var(--ed-border);
}

.preset-group {
  display: grid;
  gap: 2px;
  padding-bottom: 6px;
}

.group-label {
  padding: 8px 10px 4px;
  color: var(--ed-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.preset-option {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 44px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.preset-option:hover {
  background: var(--ed-hover);
}

.preset-option[aria-selected='true'] {
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.mini {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: 3px;
  width: 46px;
  height: 30px;
  border: 1px solid;
  border-radius: 6px;
}

.mini span:first-child {
  width: 16px;
  height: 8px;
  border-radius: 3px;
}

.mini span:last-child {
  width: 10px;
  height: 8px;
  border-radius: 3px;
}

.option-label {
  flex: 1;
}

.tick {
  color: var(--ed-primary);
}

.no-presets {
  margin: 0;
  padding: 16px 10px;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.color-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-top: 1px solid var(--ed-border);
}

.swatch {
  position: relative;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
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

.row-text {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.row-label {
  font-size: 13px;
  font-weight: 500;
}

.row-hint {
  color: var(--ed-muted);
  font-size: 12px;
}

.check {
  padding: 3px 7px;
  border-radius: 6px;
  background: #fee2e2;
  color: #991b1b;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.check.ok {
  background: var(--ed-ok-bg);
  color: var(--ed-ok);
}

.hex {
  width: 84px;
  height: 40px;
  padding: 0 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font-family: ui-monospace, Menlo, monospace;
  font-size: 13px;
  text-transform: uppercase;
}

.hex:focus {
  border-color: var(--ed-primary);
  outline: none;
}

.hex.invalid {
  border-color: var(--ed-danger);
}

.field {
  display: grid;
  gap: 6px;
  margin-bottom: 12px;
}

.field > span {
  color: var(--ed-text-soft);
  font-size: 13px;
  font-weight: 500;
}

select {
  height: 44px;
  padding: 0 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.shapes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
}

.shapes button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 44px;
  border: 0;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.shapes button[aria-pressed='true'] {
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.shape-mark {
  width: 26px;
  height: 14px;
  border: 2px solid currentColor;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>

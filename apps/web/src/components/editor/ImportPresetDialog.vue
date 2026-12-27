<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import {
  COLOR_SHORT_LABELS,
  PRESET_CODE_EXAMPLE,
  parsePresetCode,
  type ColorKey,
  type SiteColors,
} from '@/lib/appearance'
import {
  fetchFigmaColors,
  importThemeArt,
  isFigmaLink,
  pickThemeArt,
  pickedImages,
  presetCodeFromFigma,
  tokenFileThemes,
  type ArtPicks,
  type FigmaColors,
  type FigmaCards,
  type FigmaPopup,
} from '@/lib/figmaPreset'
import type { FigmaLooks } from '@/lib/figmaLooks'
import type { ThemeArt } from '@/lib/themes'
import { usePageDraftStore } from '@/stores/pageDraft'

// Import preset: paste preset code, upload a preset or design-token .json file, or read a
// Figma file's color tokens (and its theme images); name it, and import. The colors found
// apply right away and the preset joins the list under Imported; colors the code doesn't have
// keep the site's current ones.
const props = defineProps<{ open: boolean; nextName: string }>()
const emit = defineEmits<{
  close: []
  import: [
    preset: {
      label: string
      found: Partial<SiteColors>
      light?: Partial<SiteColors>
      art?: Partial<ThemeArt>
    },
  ]
}>()
const draft = usePageDraftStore()

type Tab = 'paste' | 'upload' | 'figma'
const tab = ref<Tab>('paste')
const text = ref('')
const name = ref('')
const dropping = ref(false)
const fileError = ref('')
const figmaUrl = ref('')
const figmaBusy = ref(false)
const figmaError = ref('')
/** The themes of an uploaded design-token file; the all-themes file has several. */
const tokenThemes = ref<FigmaColors[]>([])
const themeIndex = ref(0)
/** A Figma file's images for the site's logo, banners, card art…, and whether to bring them. */
const artPicks = ref<ArtPicks>({})
/** The file's Sign Up pop-up, which becomes the preset's look for the Sign Up / Sign In modals. */
const popup = ref<FigmaPopup>()
/** The file's Feature Cards, which become the preset's look for the Casino and Sports cards. */
const cards = ref<FigmaCards>()
/** The file's CTA Strip and Install Banner, which become the preset's strip and install card. */
const looks = ref<FigmaLooks>()
const withArt = ref(true)
const importing = ref('')
const importError = ref('')
const dialog = ref<HTMLElement | null>(null)

// Each opening starts empty, with focus in the code box.
watch(
  () => props.open,
  async (open) => {
    if (!open) return
    tab.value = 'paste'
    text.value = ''
    name.value = ''
    fileError.value = ''
    figmaUrl.value = ''
    figmaError.value = ''
    tokenThemes.value = []
    artPicks.value = {}
    withArt.value = true
    importing.value = ''
    importError.value = ''
    await nextTick()
    dialog.value?.querySelector<HTMLElement>('textarea')?.focus()
  },
)

const result = computed(() => (text.value.trim() ? parsePresetCode(text.value.trim()) : null))
const swatches = computed(() =>
  result.value?.ok
    ? (Object.keys(COLOR_SHORT_LABELS) as ColorKey[])
        .filter((k) => result.value!.found[k])
        .map((k) => ({ key: k, label: COLOR_SHORT_LABELS[k], value: result.value!.found[k]! }))
    : [],
)
const artCount = computed(() => pickedImages(artPicks.value).length)
/** What the images are for: "logo, 3 banners, 2 card images…". */
const artSummary = computed(() => {
  const slots = Object.keys(artPicks.value)
  const n = (prefix: string) => slots.filter((s) => s.startsWith(prefix)).length
  const parts: [number, string, string][] = [
    [n('logo'), 'logo', 'logo'],
    [n('banner') + n('page:'), 'banner', 'banners'],
    [n('card:'), 'card image', 'card images'],
    [n('vipHero'), 'VIP image', 'VIP images'],
    [n('offer') + n('how'), 'Affiliate image', 'Affiliate images'],
    [n('icon:'), 'menu icon', 'menu icons'],
  ]
  return parts
    .filter(([count]) => count)
    .map(([count, one, many]) => (count === 1 ? `1 ${one}` : `${count} ${many}`))
    .join(', ')
})
/** The name it gets: typed here, else the code's own, else "Imported preset N". */
const finalName = computed(() => name.value.trim() || result.value?.name || props.nextName)

function readFile(file: File | undefined) {
  fileError.value = ''
  if (!file) return
  if (!/\.json$/i.test(file.name) && file.type !== 'application/json') {
    fileError.value = /\.css$/i.test(file.name)
      ? 'Pick the .json file with the same name; the .css one can’t be imported.'
      : 'That isn’t a .json file. Pick a preset file exported from Appearance.'
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    artPicks.value = {}
    const raw = String(reader.result ?? '')
    let data: unknown = null
    try {
      data = JSON.parse(raw)
    } catch {
      // Not JSON: the Paste tab says so.
    }
    const themes = tokenFileThemes(data)
    tokenThemes.value = themes ?? []
    if (themes) pickTheme(0)
    else {
      text.value = raw
      if (!name.value.trim()) name.value = result.value?.name || file.name.replace(/\.json$/i, '')
    }
    // The code shows in the Paste tab, to check or tweak before importing.
    tab.value = 'paste'
  }
  reader.onerror = () => (fileError.value = 'Couldn’t read that file. Try again.')
  reader.readAsText(file)
}

/** A design-token file's theme (figd_<template>.json) as preset code, named after it. */
function pickTheme(index: number) {
  const theme = tokenThemes.value[index]
  if (!theme) return
  themeIndex.value = index
  text.value = presetCodeFromFigma(theme)
  name.value = result.value?.name ?? theme.name
}

function onDrop(event: DragEvent) {
  dropping.value = false
  readFile(event.dataTransfer?.files[0])
}

/** Reads the file's color tokens through the API and shows them as preset code. */
async function readFigma() {
  figmaError.value = ''
  if (!isFigmaLink(figmaUrl.value)) {
    figmaError.value = 'Paste a figma.com/design/… file link.'
    return
  }
  figmaBusy.value = true
  try {
    const colors = await fetchFigmaColors(figmaUrl.value)
    const code = presetCodeFromFigma(colors)
    if (!parsePresetCode(code).ok) {
      figmaError.value =
        'The file’s color tokens don’t use names we know (bg/page, bg/brand, text/primary…).'
      return
    }
    text.value = code
    artPicks.value = pickThemeArt(colors.images, colors.icons)
    popup.value = colors.popup
    cards.value = colors.cards
    looks.value = colors.looks
    if (!name.value.trim()) name.value = result.value?.name ?? ''
    // As with a file, the code shows in the Paste tab to check or tweak before importing.
    tab.value = 'paste'
  } catch (error) {
    figmaError.value = error instanceof Error ? error.message : 'Couldn’t read that Figma file.'
  } finally {
    figmaBusy.value = false
  }
}

async function doImport() {
  const found = result.value
  if (!found?.ok || importing.value) return
  importError.value = ''
  let art: Partial<ThemeArt> | undefined
  if (withArt.value && artCount.value) {
    try {
      const iconColor = found.found.accent ?? draft.appearance.colors.accent
      art = await importThemeArt(
        artPicks.value,
        iconColor,
        draft,
        (done, total) => {
          importing.value = `Adding images ${done} of ${total}…`
        },
        popup.value,
        cards.value,
        looks.value,
      )
    } catch (error) {
      importError.value = error instanceof Error ? error.message : 'Couldn’t add the images.'
      return
    } finally {
      importing.value = ''
    }
  }
  emit('import', { label: finalName.value, found: found.found, light: found.light, art })
}
</script>

<template>
  <div v-if="open" class="overlay" @keydown.esc="emit('close')">
    <div class="scrim" aria-hidden="true" @click="emit('close')" />
    <div ref="dialog" class="dialog" role="dialog" aria-modal="true" aria-labelledby="imp-title">
      <header class="head">
        <div class="head-text">
          <h2 id="imp-title">Import preset</h2>
          <p>
            Bring in a color preset from another site, a designer or a Figma file. It's added to
            your preset list under Imported.
          </p>
        </div>
        <button type="button" class="icon-btn" aria-label="Close" @click="emit('close')">
          <AppIcon name="close" :size="18" />
        </button>
      </header>

      <div class="tabs" role="tablist" aria-label="Import from">
        <button type="button" role="tab" :aria-selected="tab === 'paste'" @click="tab = 'paste'">
          Paste code
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'upload'" @click="tab = 'upload'">
          Upload file
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'figma'" @click="tab = 'figma'">
          Figma link
        </button>
      </div>

      <div class="body">
        <label v-if="tab === 'paste' && tokenThemes.length > 1" class="field">
          <span>Theme from the file</span>
          <select
            :value="themeIndex"
            @change="pickTheme(Number(($event.target as HTMLSelectElement).value))"
          >
            <option v-for="(t, i) in tokenThemes" :key="t.name" :value="i">{{ t.name }}</option>
          </select>
        </label>

        <label v-if="tab === 'paste'" class="field">
          <span class="field-head">
            <span>Preset code</span>
            <button type="button" class="link-btn" @click="text = PRESET_CODE_EXAMPLE">
              Paste an example
            </button>
          </span>
          <textarea
            v-model="text"
            rows="8"
            spellcheck="false"
            placeholder="Paste the preset code here"
            :class="{ invalid: result && !result.ok }"
          />
        </label>

        <form v-else-if="tab === 'figma'" class="field" @submit.prevent="readFigma">
          <label for="imp-figma">Figma file link</label>
          <span class="figma-row">
            <input
              id="imp-figma"
              v-model="figmaUrl"
              type="url"
              inputmode="url"
              spellcheck="false"
              placeholder="https://www.figma.com/design/…"
              :class="{ invalid: figmaError }"
            />
            <button type="submit" class="btn" :disabled="figmaBusy || !figmaUrl.trim()">
              {{ figmaBusy ? 'Reading…' : 'Get colors' }}
            </button>
          </span>
          <small class="hint">
            Reads the file's color tokens (bg/page, text/primary…) for Dark and Light mode, and the
            logo, banners, card art and menu icons. Any page of the file works.
          </small>
          <p v-if="figmaError" class="error" role="alert">{{ figmaError }}</p>
        </form>

        <template v-else>
          <label
            class="drop"
            :class="{ over: dropping }"
            @dragover.prevent="dropping = true"
            @dragleave="dropping = false"
            @drop.prevent="onDrop"
          >
            <AppIcon name="upload" :size="28" />
            <strong>Drop a preset file here, or <u>browse</u></strong>
            <small>
              A .json file exported from Appearance, or a design-token file (figd_….json)
            </small>
            <input
              type="file"
              accept=".json,application/json"
              class="visually-hidden"
              @change="readFile(($event.target as HTMLInputElement).files?.[0])"
            />
          </label>
          <p v-if="fileError" class="error" role="alert">{{ fileError }}</p>
        </template>

        <label class="field">
          <span>Preset name</span>
          <input v-model="name" type="text" :placeholder="result?.name || 'My imported preset'" />
        </label>

        <div v-if="result" class="result" :class="{ ok: result.ok }" role="status">
          <strong>{{ result.message }}</strong>
          <span v-if="swatches.length" class="swatches">
            <span v-for="sw in swatches" :key="sw.key" class="sw">
              <span class="dot" :style="{ background: sw.value }" aria-hidden="true" />{{
                sw.label
              }}
            </span>
          </span>
          <small v-if="result.note">{{ result.note }}</small>
        </div>

        <label v-if="artCount" class="art-toggle">
          <input v-model="withArt" type="checkbox" :disabled="!!importing" />
          <span>
            <strong>Bring the theme's images and icons too</strong>
            <small>
              {{ artSummary }} from the Figma file, added to your Media library ({{ artCount }}
              files).
            </small>
          </span>
        </label>
        <p v-if="importError" class="error" role="alert">{{ importError }}</p>
      </div>

      <footer class="foot">
        <span>Importing applies the colors right away. Press Save to keep them.</span>
        <button type="button" class="btn" @click="emit('close')">Cancel</button>
        <button
          type="button"
          class="btn primary"
          :disabled="!result?.ok || !!importing"
          @click="doImport"
        >
          {{ importing || 'Import preset' }}
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: start center;
  padding: 72px 24px;
  overflow-y: auto;
}

.scrim {
  position: fixed;
  inset: 0;
  background: rgb(3 7 18 / 60%);
}

.dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(600px, 100%);
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 16px;
  background: var(--ed-surface);
  box-shadow: 0 24px 64px rgb(0 0 0 / 45%);
  color: var(--ed-text);
}

.head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 20px 22px 14px;
}

.head-text {
  flex: 1;
}

.head h2 {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 600;
}

.head p {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.icon-btn {
  display: grid;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.icon-btn:hover {
  background: var(--ed-hover);
}

.tabs {
  display: flex;
  gap: 4px;
  padding: 0 22px;
  border-bottom: 1px solid var(--ed-border);
}

.tabs button {
  height: 44px;
  padding: 0 14px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}

.tabs button[aria-selected='true'] {
  border-bottom-color: var(--ed-primary);
  color: var(--ed-text);
  font-weight: 600;
}

.body {
  display: grid;
  gap: 12px;
  padding: 16px 22px;
}

.field {
  display: grid;
  gap: 6px;
  color: var(--ed-text-soft);
  font-size: 13px;
  font-weight: 500;
}

.field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.link-btn {
  height: 32px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.field textarea,
.field input,
.field select {
  box-sizing: border-box;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-canvas);
  color: var(--ed-text);
  font: inherit;
}

.field textarea {
  padding: 10px 12px;
  font-family: ui-monospace, Menlo, monospace;
  font-size: 12px;
  resize: vertical;
}

.field textarea.invalid,
.field input.invalid {
  border-color: var(--ed-danger);
}

.art-toggle {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-canvas);
  font-size: 13px;
  cursor: pointer;
}

.art-toggle input {
  width: 18px;
  height: 18px;
  margin: 1px 0 0;
  accent-color: var(--ed-primary);
}

.art-toggle span {
  display: grid;
  gap: 2px;
}

.art-toggle small {
  color: var(--ed-text-soft);
  font-size: 12px;
}

.figma-row {
  display: flex;
  gap: 8px;
}

.figma-row input {
  flex: 1;
  min-width: 0;
}

.figma-row .btn {
  flex-shrink: 0;
}

.hint {
  color: var(--ed-muted);
  font-size: 12px;
  font-weight: 400;
}

.field input,
.field select {
  height: 40px;
  padding: 0 12px;
  font-size: 14px;
}

.drop {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 28px 16px;
  border: 1.5px dashed var(--ed-border-strong);
  border-radius: 12px;
  background: var(--ed-canvas);
  color: var(--ed-primary);
  text-align: center;
  cursor: pointer;
}

.drop.over,
.drop:focus-within {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
}

.drop strong {
  color: var(--ed-text);
  font-size: 14px;
}

.drop u {
  color: var(--ed-primary);
}

.drop small {
  color: var(--ed-muted);
  font-size: 12px;
}

.error {
  margin: 0;
  color: var(--ed-danger);
  font-size: 12px;
}

.result {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--ed-danger) 50%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--ed-danger) 8%, var(--ed-surface));
  color: var(--ed-danger);
  font-size: 13px;
}

.result.ok {
  border-color: #16a34a;
  background: color-mix(in srgb, #16a34a 10%, var(--ed-surface));
  color: #15803d;
}

.result small {
  color: var(--ed-text-soft);
  font-size: 12px;
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sw {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 8px 0 4px;
  border-radius: 999px;
  background: var(--ed-canvas);
  color: var(--ed-text-soft);
  font-size: 11px;
}

.dot {
  width: 20px;
  height: 20px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 50%;
}

.foot {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 22px;
  border-top: 1px solid var(--ed-border);
  background: var(--ed-canvas);
}

.foot span {
  flex: 1;
  color: var(--ed-muted);
  font-size: 12px;
}

.btn {
  height: 40px;
  padding: 0 18px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn.primary {
  border-color: var(--ed-primary);
  background: var(--ed-primary);
  color: #fff;
}

.btn:disabled {
  border-color: var(--ed-border);
  background: var(--ed-hover);
  color: var(--ed-muted);
  cursor: not-allowed;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 560px) {
  .foot {
    flex-wrap: wrap;
  }

  .foot span {
    flex-basis: 100%;
  }
}
</style>

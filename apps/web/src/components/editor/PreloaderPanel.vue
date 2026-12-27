<script setup lang="ts">
import { computed, ref } from 'vue'
import ImageField from './ImageField.vue'
import { appearanceVars } from '@/lib/appearance'
import { mediaIdOf } from '@/lib/media'
import {
  PLAY_BUTTON_MAX,
  PLAY_BUTTON_MIN,
  PLAY_BUTTON_PATH,
  PRELOADER_MAX,
  PRELOADER_MIN,
  PRELOADER_PATH,
} from '@/lib/preloader'
import { usePageDraftStore } from '@/stores/pageDraft'

// Preloader: the platform's loading screen, shown while the site starts up. It can't be styled:
// it is one animated picture over the page, which the platform fades out once the site is
// ready (as on ufo.game). So the settings are that GIF, which Publish puts where the platform
// reads it, and its size; the preview shows it as the platform does. A second tab sets the game
// cards' play button: the GIF a card shows in its middle when hovered (ufo.game's play-button.gif).
const draft = usePageDraftStore()
const pl = computed(() => draft.siteLayout.preloader)

const tab = ref<'preloader' | 'play'>('preloader')
const device = ref<'desktop' | 'phone'>('desktop')

const file = computed(() => draft.mediaById(mediaIdOf(pl.value.image)))
/** Only a GIF can stand in for preloader.gif. */
const notGif = computed(() => !!pl.value.image && file.value?.type !== 'image/gif')
const src = computed(() =>
  pl.value.image && !notGif.value ? draft.resolveImage(pl.value.image) : '',
)

/** The GIF's own width: the size it shows at until one is set (ufo.game's is 300). */
const ownWidth = computed(() => (file.value && !notGif.value ? file.value.width : 300))
/** The size box: the set width, or the GIF's own until one is set. */
const width = computed({
  get: () => pl.value.size || ownWidth.value,
  set: (v: number) => {
    const n = Math.round(Number(v))
    if (!Number.isFinite(n)) return
    pl.value.size = Math.min(PRELOADER_MAX, Math.max(PRELOADER_MIN, n))
  },
})
const height = computed(() =>
  file.value && !notGif.value && file.value.width
    ? Math.round((width.value * file.value.height) / file.value.width)
    : width.value,
)
/** The preview's picture at the set width (never wider than most of the screen). */
const pictureStyle = computed(() => ({ width: `${width.value}px`, maxWidth: '80%' }))

// ---- Game Play Button Loader ----
const playFile = computed(() => draft.mediaById(mediaIdOf(pl.value.playButton)))
const playNotGif = computed(() => !!pl.value.playButton && playFile.value?.type !== 'image/gif')
const playSrc = computed(() =>
  pl.value.playButton && !playNotGif.value ? draft.resolveImage(pl.value.playButton) : '',
)
/** The size box, kept in range however it is typed. */
const playSize = computed({
  get: () => pl.value.playButtonSize,
  set: (v: number) => {
    const n = Math.round(Number(v))
    if (Number.isFinite(n)) pl.value.playButtonSize = Math.min(PLAY_BUTTON_MAX, Math.max(PLAY_BUTTON_MIN, n))
  },
})
/** The preview cards' play button, as the theme draws it: the link's background, centred. */
const playStyle = computed(() => ({
  backgroundImage: playSrc.value ? `url("${playSrc.value}")` : undefined,
  backgroundSize: `${pl.value.playButtonSize}px`,
  '--play-size': `${pl.value.playButtonSize}px`,
}))
/** Sample game cards for the preview: a name and the colors of their art. */
const CARDS = [
  ['Gates of Fortune', '#7c3aed', '#f59e0b'],
  ['Sweet Treats', '#db2777', '#fde68a'],
  ['Dragon Hoard', '#b91c1c', '#fb923c'],
  ['Lucky Clover', '#15803d', '#a3e635'],
  ['Neon Nights', '#1d4ed8', '#22d3ee'],
  ['Golden Pharaoh', '#a16207', '#fde047'],
]
</script>

<template>
  <div class="preloader-panel">
    <section class="stage" aria-label="Preloader preview">
      <div class="stage-bar">
        <div class="seg" role="tablist" aria-label="Loader">
          <button
            v-for="[id, label] in [
              ['preloader', 'Preloader'],
              ['play', 'Game Play Button Loader'],
            ] as const"
            :key="id"
            type="button"
            role="tab"
            :aria-selected="tab === id"
            @click="tab = id"
          >
            {{ label }}
          </button>
        </div>
        <div v-if="tab === 'preloader'" class="seg" role="group" aria-label="Device">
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
        <span class="grow" />
        <span v-if="tab === 'preloader'" class="muted small"
          >Preview · on your site it shows while the site starts up, then fades out.</span
        >
        <span v-else class="muted small"
          >Preview · hover a card to see its play button (the first shows it all the time).</span
        >
      </div>

      <div v-if="tab === 'play'" class="backdrop cards-backdrop" :style="appearanceVars(draft.appearance)">
        <!-- A row of game cards as the platform draws them: on hover the overlay darkens the
             card, the game's name at the top and the play button in the middle. -->
        <div class="cards">
          <figure v-for="([name, from, to], i) in CARDS" :key="name" class="game-card" :class="{ shown: i === 0 }">
            <span class="art" :style="{ background: `linear-gradient(160deg, ${from}, ${to})` }" aria-hidden="true" />
            <figcaption class="overlay">
              <span class="name">{{ name }}</span>
              <span class="link" :style="playStyle">
                <span v-if="!playSrc" class="play-placeholder">play-button<br />.gif</span>
              </span>
            </figcaption>
          </figure>
        </div>
      </div>

      <div v-else class="backdrop">
        <div class="frame" :class="device">
          <div v-if="device === 'desktop'" class="chrome" aria-hidden="true">
            <span /><span /><span /><i />
          </div>
          <!-- As the platform shows it: the picture, at its size, in the middle of the page. -->
          <div class="pl-stage" :style="appearanceVars(draft.appearance)">
            <img v-if="src" :src="src" alt="Preloader" class="pl-gif" :style="pictureStyle" />
            <span
              v-else
              class="pl-placeholder"
              :style="{ ...pictureStyle, height: `${height}px`, maxHeight: '80%' }"
              >The site’s current<br />preloader.gif</span
            >
          </div>
        </div>
      </div>
    </section>

    <aside v-if="tab === 'play'" class="settings" aria-label="Game Play Button Loader settings">
      <div class="group">
        <span class="eyebrow">Play button GIF</span>
        <p class="muted small">
          When a player hovers a game card, the card darkens and shows this picture in its middle,
          as on ufo.game. Upload your own animated GIF.
        </p>
        <ImageField
          v-model="pl.playButton"
          label="Play button GIF"
          picker-title="Choose the play button GIF"
          picker-subtitle="An animated GIF with a see-through background, square (ufo.game’s shows at 80 × 80)."
          placeholder="No play button"
          hint="Leave empty for none: hovered cards just darken."
        />
        <p v-if="playNotGif" class="warn" role="alert">
          That picture isn’t a GIF. The play button has to be a .gif file; Publish leaves it out.
        </p>
        <p class="muted small">
          Publish puts it in the zip as <code>{{ PLAY_BUTTON_PATH }}</code>.
        </p>
      </div>

      <div class="group">
        <span class="eyebrow">Size</span>
        <div class="size-row">
          <input
            v-model.number="playSize"
            type="range"
            :min="PLAY_BUTTON_MIN"
            :max="PLAY_BUTTON_MAX"
            step="4"
            aria-label="Play button size"
          />
          <label class="px-field">
            <span class="visually-hidden">Size in pixels</span>
            <input
              v-model.number="playSize"
              type="number"
              :min="PLAY_BUTTON_MIN"
              :max="PLAY_BUTTON_MAX"
              step="4"
            />
            px
          </label>
        </div>
        <p class="muted small">How wide it shows on a card. ufo.game’s is 80 px.</p>
      </div>
    </aside>

    <aside v-else class="settings" aria-label="Preloader settings">
      <div class="group">
        <span class="eyebrow">Preloader GIF</span>
        <p class="muted small">
          While the site starts up, the platform shows a loading animation in the middle of the
          page (from the back office), then fades it out. Upload your own animated GIF to show
          in its place.
        </p>
        <ImageField
          v-model="pl.image"
          label="Preloader GIF"
          picker-title="Choose the preloader GIF"
          picker-subtitle="An animated GIF with a see-through background, about 300 × 300 (ufo.game’s is 300 × 300)."
          placeholder="The site’s current one"
          hint="Leave empty to keep the site’s current preloader."
        />
        <p v-if="notGif" class="warn" role="alert">
          That picture isn’t a GIF. The preloader has to be a .gif file; Publish leaves it out.
        </p>
        <p class="muted small">
          Publish puts it in the zip as <code>{{ PRELOADER_PATH }}</code>.
        </p>
      </div>

      <div class="group">
        <span class="eyebrow">Size</span>
        <div class="size-row">
          <input
            v-model.number="width"
            type="range"
            :min="PRELOADER_MIN"
            :max="PRELOADER_MAX"
            step="10"
            aria-label="Preloader width"
          />
          <label class="px-field">
            <span class="visually-hidden">Width in pixels</span>
            <input
              v-model.number="width"
              type="number"
              :min="PRELOADER_MIN"
              :max="PRELOADER_MAX"
              step="10"
            />
            px
          </label>
        </div>
        <p class="muted small">
          {{ width }} × {{ height }} px{{ pl.size ? '' : ' · the GIF’s own size' }}. On phones it
          never gets wider than most of the screen.
        </p>
        <button v-if="pl.size" type="button" class="text-btn" @click="pl.size = 0">
          Use the GIF’s own size
        </button>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.preloader-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  min-height: 0;
  background: var(--ed-canvas);
}

.stage,
.settings {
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
  line-height: 1.5;
}

.muted.small {
  font-size: 12px;
}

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

/* ---- The preview ---- */
.backdrop {
  display: flex;
  flex-grow: 1;
  align-items: center;
  justify-content: center;
  min-height: 640px;
  padding: 24px;
  border: 1px solid #334155;
  border-radius: 14px;
  background: #0f172a;
}

.frame {
  display: flex;
  width: 100%;
  height: 560px;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #334155;
  border-radius: 10px;
  box-shadow: 0 20px 50px rgb(0 0 0 / 45%);
}

.frame.phone {
  width: 300px;
  height: 580px;
  border-radius: 28px;
}

.chrome {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  background: #1e293b;
}

.chrome span {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #475569;
}

.chrome i {
  flex-grow: 1;
  max-width: 300px;
  height: 16px;
  margin-left: 10px;
  border-radius: 4px;
  background: #0f172a;
}

/* The platform's backdrop is see-through: the page's color shows. */
.pl-stage {
  display: flex;
  flex-grow: 1;
  align-items: center;
  justify-content: center;
  background: var(--a-page, #1b1c21);
  color: var(--a-heading, #f4f4f5);
}

.pl-gif {
  display: block;
  height: auto;
}

.pl-placeholder {
  display: grid;
  box-sizing: border-box;
  place-items: center;
  border: 1px dashed currentColor;
  border-radius: 12px;
  font-size: 12px;
  line-height: 1.4;
  opacity: 0.6;
  text-align: center;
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
  gap: 10px;
}

.eyebrow {
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.size-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.size-row input[type='range'] {
  flex: 1;
  min-width: 0;
  accent-color: var(--ed-primary);
}

.px-field {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--ed-text-soft);
  font-size: 12px;
}

.px-field input {
  width: 72px;
  height: 36px;
  box-sizing: border-box;
  padding: 0 8px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-canvas);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.text-btn {
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

/* ---- The game cards ---- */
.cards-backdrop {
  align-items: flex-start;
}

.cards {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
  padding: 24px;
  border-radius: 10px;
  background: var(--a-page, #1b1c21);
}

.game-card {
  position: relative;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  margin: 0;
  border-radius: 10px;
}

.art {
  position: absolute;
  inset: 0;
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  background: rgb(0 0 0 / 60%);
  opacity: 0;
  transition: opacity 0.2s ease-in-out;
}

.game-card:hover .overlay,
.game-card.shown .overlay {
  opacity: 1;
}

.name {
  position: absolute;
  top: 15%;
  left: 50%;
  width: 100%;
  box-sizing: border-box;
  padding: 8px;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  text-align: center;
  transform: translateX(-50%);
}

.link {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  background-position: center;
  background-repeat: no-repeat;
}

.play-placeholder {
  display: grid;
  width: var(--play-size);
  height: var(--play-size);
  box-sizing: border-box;
  place-items: center;
  border: 1px dashed rgb(255 255 255 / 60%);
  border-radius: 50%;
  color: rgb(255 255 255 / 75%);
  font-size: 10px;
  line-height: 1.3;
  text-align: center;
}

.warn {
  margin: 0;
  color: var(--ed-danger);
  font-size: 12px;
}

code {
  font-size: 11.5px;
}
</style>

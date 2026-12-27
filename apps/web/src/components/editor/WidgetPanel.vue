<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import ContainerDialog from './ContainerDialog.vue'
import type { ContainerSettings } from '@/lib/container'
import { BLOCK_DESCRIPTIONS, WIDGETS } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

/** Casino Lobbies aren't added by hand: each Game Slider brings its own. */
const libraryWidgets = WIDGETS.filter((w) => !w.hidden)

const draft = usePageDraftStore()

/** The Container widget asks for its layout first ("Choose a container"). */
const choosing = ref(false)

function pick(type: (typeof libraryWidgets)[number]['type']) {
  if (type === 'container') choosing.value = true
  else draft.addWidget(type)
}

function addContainer(settings: ContainerSettings) {
  choosing.value = false
  draft.addContainer(settings)
}
</script>

<template>
  <aside class="widgets" aria-labelledby="widgets-title">
    <div class="head">
      <div>
        <p class="eyebrow">Widgets</p>
        <h2 id="widgets-title">Add a widget</h2>
      </div>
      <button
        type="button"
        class="icon-btn"
        aria-label="Close widgets"
        @click="draft.showWidgets = false"
      >
        <AppIcon name="close" :size="18" />
      </button>
    </div>
    <p class="description">
      Pick a widget to add it to {{ draft.page.name }}. It goes right below the selected block; drag
      it in the outline to move it.
    </p>

    <ul class="list">
      <li v-for="widget in libraryWidgets" :key="widget.type">
        <button
          type="button"
          class="widget"
          :aria-haspopup="widget.type === 'container' ? 'dialog' : undefined"
          @click="pick(widget.type)"
        >
          <span class="thumb" :class="widget.type" aria-hidden="true">
            <template v-if="widget.type === 'marquee'">
              <i v-for="n in 3" :key="n" />
            </template>
            <template v-else-if="widget.type === 'carousel'">
              <b />
              <span class="dots"><i v-for="n in 3" :key="n" /></span>
            </template>
            <template v-else-if="widget.type === 'gameGrid'">
              <i v-for="n in 6" :key="n" />
            </template>
            <template v-else-if="widget.type === 'casinoLobby'">
              <i v-for="n in 9" :key="n" />
            </template>
            <template v-else-if="widget.type === 'bigWins'">
              <i v-for="n in 5" :key="n" />
            </template>
            <template v-else-if="widget.type === 'cards'">
              <i v-for="n in 3" :key="n"><b /></i>
            </template>
            <template v-else-if="widget.type === 'container'">
              <i v-for="n in 2" :key="n" />
              <span class="new">New</span>
            </template>
            <template v-else>
              <b />
              <em />
            </template>
          </span>
          <span class="text">
            <span class="name">{{ widget.name }}</span>
            <span class="desc">{{ BLOCK_DESCRIPTIONS[widget.type] }}</span>
            <span class="target">{{
              draft.selectedBlock ? 'Adds below the selected block' : 'Adds to the end of the page'
            }}</span>
          </span>
          <span class="add"><AppIcon name="plus" :size="16" /></span>
        </button>
      </li>
    </ul>

    <ContainerDialog :open="choosing" @close="choosing = false" @add="addContainer" />
  </aside>
</template>

<style scoped>
.widgets {
  overflow-y: auto;
  padding: 18px 16px 32px;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.eyebrow {
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

h2 {
  margin-top: 8px;
  color: var(--ed-text);
  font-size: 17px;
  font-weight: 600;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.icon-btn:hover {
  background: var(--ed-hover);
}

.description {
  margin-top: 6px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--ed-border);
  color: var(--ed-text-soft);
  font-size: 12.5px;
  line-height: 1.5;
}

.list {
  display: grid;
  gap: 10px;
  margin: 18px 0 0;
  padding: 0;
  list-style: none;
}

.widget {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s,
    background 0.15s;
}

.widget:hover {
  border-color: var(--ed-primary-border);
  background: var(--ed-primary-soft);
}

.text {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.name {
  font-size: 13.5px;
  font-weight: 600;
}

.desc {
  color: var(--ed-text-soft);
  font-size: 12px;
  line-height: 1.4;
}

.target {
  margin-top: 2px;
  color: var(--ed-muted);
  font-size: 11px;
}

.add {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 50%;
  color: var(--ed-text-soft);
}

.widget:hover .add {
  border-color: var(--ed-primary);
  background: var(--ed-primary);
  color: #fff;
}

/* ---- Tiny schematic thumbnails ---- */
.thumb.container {
  grid-template-columns: repeat(2, 1fr);
  gap: 4px;
}

.thumb.container i {
  border: 1px dashed #60a5fa;
  background: rgb(59 130 246 / 35%);
}

.thumb .new {
  position: absolute;
  top: 3px;
  left: 3px;
  padding: 1px 4px;
  border-radius: 999px;
  background: #2563eb;
  color: #fff;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.thumb {
  position: relative;
  display: grid;
  flex-shrink: 0;
  width: 64px;
  height: 48px;
  overflow: hidden;
  padding: 6px;
  border-radius: 6px;
  background: #0b0b0f;
}

.thumb i,
.thumb b,
.thumb em {
  display: block;
  border-radius: 2px;
}

.thumb.marquee {
  grid-template-columns: repeat(3, 1fr);
  align-items: center;
  gap: 4px;
}

.thumb.marquee i {
  height: 4px;
  background: #d4d4d8;
}

.thumb.carousel {
  place-items: center;
  background: radial-gradient(ellipse at center, #26262e, #070709);
}

.thumb.carousel b {
  width: 22px;
  height: 7px;
  border-radius: 999px;
  background: #f07a34;
}

.thumb.carousel .dots {
  position: absolute;
  bottom: 5px;
  display: flex;
  gap: 3px;
}

.thumb.carousel .dots i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #52525b;
}

.thumb.carousel .dots i:first-child {
  background: #8b2fd6;
}

.thumb.gameGrid {
  grid-template-columns: repeat(3, 1fr);
  gap: 3px;
}

.thumb.gameGrid i:nth-child(3n + 1) {
  background: linear-gradient(145deg, #7a2e0e, #e8a33a);
}

.thumb.gameGrid i:nth-child(3n + 2) {
  background: linear-gradient(145deg, #3a1a78, #b04cd8);
}

.thumb.gameGrid i:nth-child(3n) {
  background: linear-gradient(145deg, #0f5132, #e0b33a);
}

/* Casino Lobby: stacked rows of tiles. */
.thumb.casinoLobby {
  grid-template-columns: repeat(3, 1fr);
  gap: 3px;
}

.thumb.casinoLobby i {
  aspect-ratio: 4 / 3;
  background: linear-gradient(145deg, #0f5132, #e0b33a);
}

.thumb.casinoLobby i:nth-child(3n + 2) {
  background: linear-gradient(145deg, #3a1a78, #b04cd8);
}

/* Recent big wins: a row of small portrait tiles with a green amount under each. */
.thumb.bigWins {
  grid-template-columns: repeat(5, 1fr);
  align-items: start;
  gap: 3px;
}

.thumb.bigWins i {
  aspect-ratio: 3 / 4;
  border-bottom: 3px solid #4ade80;
  background: linear-gradient(145deg, #3a1a78, #b04cd8);
}

.thumb.bigWins i:nth-child(even) {
  background: linear-gradient(145deg, #7a2e0e, #e8a33a);
}

.thumb.cards {
  grid-template-columns: repeat(3, 1fr);
  align-items: stretch;
  gap: 3px;
}

.thumb.cards i {
  overflow: hidden;
  background: #1f1f27;
}

.thumb.cards i b {
  height: 45%;
  border-radius: 0;
}

.thumb.cards i:nth-child(1) b {
  background: linear-gradient(145deg, #7a2e0e, #e8a33a);
}

.thumb.cards i:nth-child(2) b {
  background: linear-gradient(145deg, #3a1a78, #b04cd8);
}

.thumb.cards i:nth-child(3) b {
  background: linear-gradient(145deg, #0f5132, #e0b33a);
}

.thumb.feature {
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px;
  background: linear-gradient(120deg, #1a1030, #2b1654 55%, #3a2408);
}

.thumb.feature b {
  height: 6px;
  background: #fde68a;
}

.thumb.feature em {
  width: 14px;
  height: 7px;
  border-radius: 999px;
  background: #7a1fd0;
}
</style>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import type { Game } from '@/lib/pageDraft'

const props = defineProps<{
  title: string
  games: Game[]
  showPlayers?: boolean
  showSeeAll?: boolean
  /** Where "All" goes (the slider's Redirect to); the site's link handler opens it. */
  seeAllHref?: string
}>()

const track = ref<HTMLElement | null>(null)
const canPrev = ref(false)
const canNext = ref(false)

function updateArrows() {
  const el = track.value
  if (!el) return
  canPrev.value = el.scrollLeft > 2
  canNext.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
}

/** Scroll by one "page" of visible tiles. */
function page(direction: -1 | 1) {
  const el = track.value
  if (el) el.scrollBy({ left: direction * el.clientWidth, behavior: 'smooth' })
}

/** Stable pseudo player count per tile, so it doesn't jump on re-render. */
function players(id: string) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return 40 + (h % 110)
}

let observer: ResizeObserver | undefined
onMounted(() => {
  updateArrows()
  observer = new ResizeObserver(updateArrows)
  if (track.value) observer.observe(track.value)
})
onBeforeUnmount(() => observer?.disconnect())
watch(
  () => props.games.length,
  () => requestAnimationFrame(updateArrows),
)
</script>

<template>
  <section class="row">
    <div class="row-head">
      <h3>{{ title }}</h3>
      <div class="row-actions">
        <a v-if="showSeeAll !== false" :href="seeAllHref || '#'" class="all" @click.prevent
          >All <AppIcon name="chevronRight" :size="12"
        /></a>
        <button
          type="button"
          class="nav"
          aria-label="Previous games"
          :disabled="!canPrev"
          @click.stop="page(-1)"
        >
          <AppIcon name="chevronLeft" :size="14" :stroke-width="2.5" />
        </button>
        <button
          type="button"
          class="nav"
          aria-label="Next games"
          :disabled="!canNext"
          @click.stop="page(1)"
        >
          <AppIcon name="chevronRight" :size="14" :stroke-width="2.5" />
        </button>
      </div>
    </div>

    <ul ref="track" class="track" @scroll.passive="updateArrows">
      <li
        v-for="game in games"
        :key="game.id"
        class="tile"
        :style="{ background: `linear-gradient(160deg, ${game.from}, ${game.to})` }"
      >
        <span class="tile-name">{{ game.name }}</span>
        <span v-if="showPlayers !== false" class="tile-players"
          ><AppIcon name="user" :size="10" />{{ players(game.id) }}</span
        >
      </li>
    </ul>
  </section>
</template>

<style scoped>
.row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

h3 {
  margin: 0;
  color: var(--s-heading);
  font-size: 16px;
  font-weight: 600;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.all {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 24px;
  padding: 0 8px 0 10px;
  border-radius: 6px;
  background: var(--s-surface-2);
  color: var(--s-text);
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
}

.nav {
  display: grid;
  place-items: center;
  width: 26px;
  height: 24px;
  border: 0;
  border-radius: 6px;
  background: var(--s-surface-2);
  color: var(--s-text);
  cursor: pointer;
}

.nav:disabled {
  color: var(--s-muted);
  opacity: 0.5;
  cursor: default;
}

/* One row: eight portrait tiles fit, the rest scroll sideways (arrows or swipe). */
.track {
  --visible: 8;
  --gap: 10px;
  display: grid;
  grid-auto-columns: calc((100% - (var(--visible) - 1) * var(--gap)) / var(--visible));
  grid-auto-flow: column;
  gap: var(--gap);
  margin: 0;
  padding: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  list-style: none;
}

.track::-webkit-scrollbar {
  display: none;
}

.tile {
  position: relative;
  container-type: inline-size;
  display: grid;
  place-items: center;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  padding: 8px;
  border-radius: 8px;
  scroll-snap-align: start;
}

.tile-name {
  color: #fff7cc;
  /* Sized to the tile (cqi = tile width here), so long names fit at any row width. */
  font-size: clamp(7px, 12cqi, 16px);
  font-weight: 900;
  line-height: 1.05;
  text-align: center;
  text-transform: uppercase;
  text-shadow:
    0 2px 0 rgb(0 0 0 / 55%),
    0 0 12px rgb(0 0 0 / 35%);
}

.tile-players {
  position: absolute;
  right: 6px;
  bottom: 6px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgb(0 0 0 / 55%);
  color: #fff;
  font-size: 9.5px;
  font-weight: 600;
}

@container (max-width: 600px) {
  .track {
    --visible: 3;
  }

  .nav {
    display: none;
  }
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import GameRow from './GameRow.vue'
import LobbyTools, { type LobbyTab } from './LobbyTools.vue'
import {
  GAME_PLACEHOLDER,
  lobbyTabParam,
  lobbyTabUrl,
  type Block,
  type MenuIcon,
} from '@/lib/pageDraft'
import { providerById } from '@/lib/providers'
import { usePageDraftStore } from '@/stores/pageDraft'

type LobbyBlock = Extract<Block, { type: 'casinoLobby' }>
type SliderBlock = Extract<Block, { type: 'gameGrid' }>

// Casino Lobby widget. A Main Lobby stacks its Game Sliders (picked in the inspector); a Game
// Lobby is a full grid of one game type with pagination. Lobby tools sit on top of both.
const props = defineProps<{ block: LobbyBlock }>()
const draft = usePageDraftStore()

const settings = computed(() => props.block.lobby)
const isMain = computed(() => settings.value.lobbyType === 'main')

/** Main Lobby content: its Game Sliders, wherever they live. Deleted ones are skipped. */
const sliders = computed(() => settings.value.lobbies.flatMap((id) => draft.sliderBlock(id) ?? []))

const providerNames = computed(() => {
  const ids = settings.value.gameProviders.length ? settings.value.gameProviders : draft.providers
  return ids.flatMap((id) => providerById(id)?.name ?? [])
})

/** Icon of the Casino menu item with this label, so tabs match the menu. */
function menuIcon(label: string): MenuIcon | '' {
  for (const g of draft.siteMenu)
    for (const item of g.items)
      for (const link of item.children) if (link.label === label) return link.icon
  return ''
}

/**
 * Category tabs. Main Lobby: "Lobby" (this page), then one per Game Slider, opening its
 * Game Lobby, as on ufo.game. Game Lobby: "All", then its own category.
 */
const tabs = computed((): LobbyTab[] =>
  isMain.value
    ? [
        { label: 'Lobby', href: draft.page.slug, icon: 'apps' },
        ...sliders.value.map((s) => {
          const label = sliderTitle(s)
          return { label, href: lobbyTabUrl(draft.page.slug, label), icon: menuIcon(label) }
        }),
      ]
    : [
        { label: 'All', href: '', icon: '' },
        ...[settings.value.gameCategory || props.block.title].map((label) => ({
          label,
          href: '',
          icon: menuIcon(label),
        })),
      ],
)

/** Main Lobby on a category's tab (?tab=slots): that Game Slider's games as a grid. */
const activeSlider = computed(() => {
  const tab = isMain.value ? draft.pageParams.tab : undefined
  return tab ? sliders.value.find((s) => lobbyTabParam(sliderTitle(s)) === tab) : undefined
})
/** The tab shown as current: Lobby (0), or the open category's. */
const activeTab = computed(() =>
  activeSlider.value ? sliders.value.indexOf(activeSlider.value) + 1 : 0,
)

/** Grid tiles: a Game Lobby's page of games (Items Per Page), or the open tab's games. */
const gridGames = computed(() =>
  activeSlider.value
    ? activeSlider.value.games
    : props.block.games.slice(0, Math.min(settings.value.itemsPerPage, props.block.games.length)),
)

/** Back to the page this lobby was opened from: the one whose slider redirects here. */
function goBack() {
  if (draft.editing) return
  const here = draft.page.slug
  const from = draft.gameSliders.find((s) => s.block.slider.redirectTo === here)?.page
  draft.openPage((from ?? draft.pages.find((p) => p.isHome) ?? draft.pages[0]!).id)
}

function sliderTitle(s: SliderBlock) {
  return s.slider.gameLobbyTitle || s.title
}

/** Stable sample player count per tile. */
function players(id: string) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return 40 + (h % 110)
}
</script>

<template>
  <section class="casino-lobby">
    <!-- A Main Lobby shows no title of its own (ufo.game /casino): its sliders carry titles. -->
    <!-- A Game Lobby is a "See all" page, so it leads with a back button (ufo.game /section/slots). -->
    <div v-if="!isMain" class="lobby-head">
      <a href="#" class="back" aria-label="Back" @click.prevent="goBack"
        ><AppIcon name="chevronLeft" :size="16" :stroke-width="2.5"
      /></a>
      <h3 class="lobby-title">{{ settings.lobbyTitle || block.title }}</h3>
    </div>
    <LobbyTools :settings="settings" :tabs="tabs" :active="activeTab" :providers="providerNames" />

    <h3 v-if="activeSlider" class="lobby-title">{{ sliderTitle(activeSlider) }}</h3>
    <template v-if="isMain && !activeSlider">
      <GameRow
        v-for="s in sliders"
        :key="s.id"
        class="lobby-row"
        :title="sliderTitle(s)"
        :games="s.games"
        :show-players="settings.showActivePlayer && s.slider.showActivePlayer"
        :show-see-all="s.slider.showSeeAll"
        :see-all-href="s.slider.redirectTo"
      />
      <p v-if="!sliders.length" class="empty">
        No Game Sliders in this Main Lobby yet. Add some in the inspector.
      </p>
    </template>
    <ul v-else class="grid">
      <li
        v-for="g in gridGames"
        :key="g.id"
        class="tile"
        :style="{ background: `linear-gradient(160deg, ${g.from}, ${g.to})` }"
      >
        <span class="tile-name">{{ GAME_PLACEHOLDER }}</span>
        <span v-if="settings.showActivePlayer" class="tile-players"
          ><AppIcon name="user" :size="10" />{{ players(g.id) }}</span
        >
      </li>
    </ul>

    <nav v-if="!isMain && settings.showPagination" class="pager" aria-label="Pages">
      <span aria-current="page">1</span><span>2</span><span>3</span><span>›</span>
    </nav>
  </section>
</template>

<style scoped>
.lobby-title {
  margin: 0 0 12px;
  color: var(--s-heading);
  font-size: 17px;
  font-weight: 700;
}

.lobby-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.lobby-head .lobby-title {
  margin: 0;
}

.back {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 8px;
  background: var(--s-surface-2);
  color: var(--s-heading);
}

.lobby-row + .lobby-row {
  margin-top: 22px;
}

.empty {
  margin: 0;
  padding: 18px;
  border: 1px dashed var(--s-border);
  border-radius: 10px;
  color: var(--s-muted);
  font-size: 12px;
  text-align: center;
}

/* Game Lobby: a full grid of portrait tiles. */
.grid {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tile {
  position: relative;
  display: grid;
  aspect-ratio: 3 / 4;
  place-items: center;
  padding: 6px;
  border-radius: 8px;
  container-type: inline-size;
}

.tile-name {
  color: #fff7cc;
  font-size: clamp(7px, 12cqi, 14px);
  font-weight: 900;
  text-align: center;
  text-transform: uppercase;
  text-shadow: 0 2px 0 rgb(0 0 0 / 55%);
}

.tile-players {
  position: absolute;
  right: 5px;
  bottom: 5px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgb(0 0 0 / 55%);
  color: #fff;
  font-size: 9px;
  font-weight: 600;
}

.pager {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 18px;
}

.pager span {
  display: grid;
  min-width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 8px;
  background: var(--s-surface-2);
  color: var(--s-text);
  font-size: 12px;
  font-weight: 600;
}

.pager [aria-current='page'] {
  background: var(--s-green-1);
  color: var(--s-green-text);
}

@container (max-width: 600px) {
  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>

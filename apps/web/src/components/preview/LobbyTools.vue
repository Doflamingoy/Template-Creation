<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import { LOBBY_SORTS, type LobbySettings } from '@/lib/lobby'

export interface LobbyTab {
  label: string
  /** Page the tab opens (a Game Slider's Game Lobby); '' stays put. */
  href: string
  icon: IconName | ''
}

// The tools a Casino Lobby shows above its games, laid out like ufo.game's lobby: a full-width
// search bar, a scrolling tab bar of categories (the first tab is the current view), then
// the provider filter, sorting and restriction toggle. Each part follows its
// Display switch. Preview only: they look and respond like the real ones but don't filter.
const props = defineProps<{
  settings: LobbySettings
  tabs: LobbyTab[]
  /** The current tab's index (0: the first). */
  active?: number
  providers: string[]
}>()

const query = ref('')
const searching = ref(false)
const restricted = ref(false)

const showTabs = computed(() => props.settings.showCategoryFilter && props.tabs.length > 0)
const showControls = computed(
  () =>
    props.settings.showProviderFilter ||
    props.settings.showSorting ||
    props.settings.showRestriction,
)

// ---- Tab bar scroll arrow, shown while more tabs are off to the right ----
const bar = ref<HTMLElement | null>(null)
const canScroll = ref(false)

function updateScroll() {
  const el = bar.value
  canScroll.value = !!el && el.scrollLeft + el.clientWidth < el.scrollWidth - 2
}

function scrollTabs() {
  bar.value?.scrollBy({ left: bar.value.clientWidth * 0.7, behavior: 'smooth' })
}

let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(updateScroll)
  watch(
    bar,
    (el, old) => {
      if (old) observer?.unobserve(old)
      if (el) observer?.observe(el)
      updateScroll()
    },
    { immediate: true },
  )
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div v-if="settings.showSearch || showTabs || showControls" class="lobby-tools">
    <div v-if="settings.showSearch" class="search" @click.stop>
      <AppIcon name="search" :size="15" />
      <input
        v-model="query"
        type="search"
        placeholder="Search Games"
        aria-label="Search games"
        @focus="searching = true"
        @blur="searching = false"
      />
      <div v-if="searching && (settings.showHistory || settings.showSuggestion)" class="drop">
        <template v-if="settings.showHistory">
          <span class="drop-title">Recent searches</span>
          <span class="drop-item">Sweet Bonanza</span>
          <span class="drop-item">Roulette</span>
        </template>
        <template v-if="settings.showSuggestion">
          <span class="drop-title">Suggested</span>
          <span class="drop-item">Gates of Olympus</span>
          <span class="drop-item">Crazy Time</span>
        </template>
      </div>
    </div>

    <div v-if="showTabs" class="tabs-wrap">
      <nav ref="bar" class="tabs" aria-label="Category" @scroll="updateScroll">
        <a
          v-for="(t, i) in tabs"
          :key="t.label + i"
          :href="t.href || '#'"
          :aria-current="i === (active ?? 0) ? 'page' : undefined"
          @click.prevent
        >
          <AppIcon :name="t.icon || 'layoutGrid'" :size="13" />
          {{ t.label }}
        </a>
      </nav>
      <button
        v-if="canScroll"
        type="button"
        class="more"
        aria-label="More categories"
        @click.stop="scrollTabs"
      >
        <AppIcon name="chevronRight" :size="14" :stroke-width="2.5" />
      </button>
    </div>

    <div v-if="showControls" class="controls" @click.stop>
      <label v-if="settings.showProviderFilter" class="select">
        <span class="sr">Provider</span>
        <select>
          <option>All providers</option>
          <option v-for="p in providers" :key="p">{{ p }}</option>
        </select>
      </label>
      <label v-if="settings.showSorting" class="select">
        <span class="sr">Sort</span>
        <select :value="settings.sortOption">
          <option v-for="s in LOBBY_SORTS" :key="s.value" :value="s.value">
            {{ s.label }}
          </option>
        </select>
      </label>
      <label v-if="settings.showRestriction" class="restrict">
        <input v-model="restricted" type="checkbox" role="switch" />
        Hide restricted
      </label>
    </div>
  </div>
</template>

<style scoped>
.lobby-tools {
  display: grid;
  gap: 10px;
  margin-bottom: 16px;
}

.search {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-surface);
  color: var(--s-muted);
}

.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  color: var(--s-text);
  font: inherit;
  font-size: 12px;
}

.drop {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 3;
  display: grid;
  gap: 2px;
  width: 240px;
  padding: 8px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-surface);
  box-shadow: 0 8px 20px rgb(0 0 0 / 35%);
}

.drop-title {
  padding: 4px 6px 2px;
  color: var(--s-muted);
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
}

.drop-item {
  padding: 5px 6px;
  border-radius: 6px;
  color: var(--s-text);
  font-size: 12px;
}

.tabs-wrap {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
}

.tabs {
  display: flex;
  flex: 1;
  gap: 4px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.tabs::-webkit-scrollbar {
  display: none;
}

.tabs a {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  color: var(--s-text);
  font-size: 11px;
  text-decoration: none;
  white-space: nowrap;
}

.tabs a :deep(svg) {
  color: var(--s-green-1);
}

.tabs a:hover {
  background: var(--s-surface);
}

.tabs a[aria-current='page'] {
  background: var(--s-surface-2);
  font-weight: 700;
}

.more {
  position: absolute;
  right: 0;
  display: grid;
  width: 28px;
  height: 32px;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: var(--s-surface-2);
  box-shadow: -12px 0 12px var(--s-bg);
  color: var(--s-heading);
  cursor: pointer;
}

.controls {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
}

.select select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-surface);
  color: var(--s-text);
  font: inherit;
  font-size: 12px;
}

.restrict {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--s-muted);
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}

.restrict input {
  accent-color: var(--s-green-1);
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>

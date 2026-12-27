<script setup lang="ts">
import { computed, ref } from 'vue'
import { GAME_PLACEHOLDER } from '@/lib/pageDraft'

// "Recent Big Wins" strip, like ufo.game's: filter tabs, then a scrolling row of recent
// wins — game art, a hidden player name and the amount won. Wins are sample data until
// the site is connected to real results.
defineProps<{ title: string }>()

type Tab = 'all' | 'slots' | 'live'
const TABS: { id: Tab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'slots', label: 'Slots' },
  { id: 'live', label: 'Live Casino' },
]
const tab = ref<Tab>('all')

const ART: [string, string][] = [
  ['#3a1a78', '#b04cd8'],
  ['#7a2e0e', '#e8a33a'],
  ['#3b0d0d', '#c43a2f'],
  ['#0f5132', '#e0b33a'],
  ['#0c3a5e', '#38bdf8'],
  ['#4a1d1d', '#f97316'],
]
const AMOUNTS = ['¥2.00K', '¥14.48K', '11.52K USDT', '96.18K ETH', '¥8.75K', '3.20K USDT']

/** Twelve sample wins; odd ones are slots, even ones live casino, so the tabs filter. */
const WINS = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  kind: (i % 2 ? 'slots' : 'live') as Exclude<Tab, 'all'>,
  from: ART[i % ART.length]![0],
  to: ART[i % ART.length]![1],
  amount: AMOUNTS[i % AMOUNTS.length]!,
}))

const shown = computed(() => WINS.filter((w) => tab.value === 'all' || w.kind === tab.value))
</script>

<template>
  <section class="big-wins">
    <div class="wins-head">
      <h3>{{ title }}</h3>
      <div class="wins-tabs" role="tablist" :aria-label="title">
        <button
          v-for="t in TABS"
          :key="t.id"
          type="button"
          role="tab"
          :aria-selected="tab === t.id"
          @click.stop="tab = t.id"
        >
          {{ t.label }}
        </button>
      </div>
    </div>
    <ul class="wins-track">
      <li v-for="w in shown" :key="w.id" class="win">
        <span
          class="win-art"
          :style="{ background: `linear-gradient(160deg, ${w.from}, ${w.to})` }"
        >
          <span class="win-game">{{ GAME_PLACEHOLDER }}</span>
        </span>
        <span class="win-player"><i aria-hidden="true" />Hidden</span>
        <span class="win-amount">{{ w.amount }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.wins-head {
  display: flex;
  align-items: baseline;
  gap: 16px;
  margin-bottom: 12px;
}

h3 {
  margin: 0;
  color: var(--s-heading);
  font-size: 15px;
  font-weight: 600;
}

.wins-tabs {
  display: flex;
  gap: 12px;
}

.wins-tabs button {
  padding: 0 0 3px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--s-muted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.wins-tabs button[aria-selected='true'] {
  border-bottom-color: var(--s-accent);
  color: var(--s-heading);
  font-weight: 600;
}

/* Wins are 56px wide (game art 56 × 74); as many as fit show, the rest scroll sideways. */
.wins-track {
  display: grid;
  grid-auto-columns: 56px;
  grid-auto-flow: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  overflow-x: auto;
  scrollbar-width: none;
  list-style: none;
}

.wins-track::-webkit-scrollbar {
  display: none;
}

.win {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.win-art {
  display: grid;
  width: 56px;
  height: 74px;
  box-sizing: border-box;
  place-items: center;
  padding: 4px;
  border-radius: 8px;
  container-type: inline-size;
}

.win-game {
  color: #fff7cc;
  font-size: clamp(6px, 13cqi, 12px);
  font-weight: 900;
  line-height: 1.05;
  text-align: center;
  text-transform: uppercase;
  text-shadow: 0 2px 0 rgb(0 0 0 / 55%);
}

.win-player {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  color: var(--s-muted);
  font-size: 10.5px;
  white-space: nowrap;
}

.win-player i {
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--s-surface-2);
}

.win-amount {
  overflow: hidden;
  color: var(--s-green-1);
  font-size: 11px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

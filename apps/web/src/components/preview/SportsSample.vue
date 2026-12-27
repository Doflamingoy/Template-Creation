<script setup lang="ts">
import { computed, ref } from 'vue'

// Sample sportsbook: sport filters and a list of matches with 1 / X / 2 odds. Layout only —
// the real sportsbook supplies its own matches. Used in Providers & Sports (with a tab per
// chosen sportsbook) and on each sportsbook's page in the site preview.
const props = defineProps<{
  /** One tab per sportsbook; none shows the Demo Sports fallback. */
  books: { id: string; label: string; mark: string; tile: string }[]
  /** Hide the sportsbook tabs (a sportsbook's own page shows just that book). */
  hideTabs?: boolean
}>()

const DEMO = { id: 'demo', label: 'Demo Sports', mark: 'DM', tile: '#475569' }
const tabs = computed(() => (props.books.length ? props.books : [DEMO]))
const tabIndex = ref(0)
const current = computed(() => Math.min(tabIndex.value, tabs.value.length - 1))
const demo = computed(() => !props.books.length)

type Sport = 'football' | 'basketball' | 'tennis' | 'esports'
const SPORTS: { id: Sport; label: string }[] = [
  { id: 'football', label: 'Football' },
  { id: 'basketball', label: 'Basketball' },
  { id: 'tennis', label: 'Tennis' },
  { id: 'esports', label: 'Esports' },
]
const sport = ref<Sport>('football')

type Row = [
  time: string,
  league: string,
  home: string,
  away: string,
  hs: string,
  as: string,
  o1: string,
  ox: string,
  o2: string,
]
const MATCHES: Record<Sport, Row[]> = {
  football: [
    [
      'LIVE 63’',
      'Sample League',
      'Northbridge FC',
      'Harbor City',
      '1',
      '1',
      '2.40',
      '3.10',
      '2.95',
    ],
    [
      'LIVE 21’',
      'Sample League',
      'Red Valley',
      'Eastport United',
      '0',
      '0',
      '1.85',
      '3.40',
      '4.20',
    ],
    ['Today 20:45', 'Sample Cup', 'Silver Lake', 'Pine Rovers', '', '', '2.10', '3.25', '3.40'],
    [
      'Tomorrow 18:00',
      'Sample Cup',
      'Kingsford Athletic',
      'Westmoor',
      '',
      '',
      '1.65',
      '3.80',
      '5.00',
    ],
  ],
  basketball: [
    [
      'LIVE Q3',
      'Sample Pro League',
      'Metro Hawks',
      'Lakeside Kings',
      '68',
      '71',
      '1.95',
      '–',
      '1.85',
    ],
    [
      'Today 21:30',
      'Sample Pro League',
      'Capital Stars',
      'Bay Runners',
      '',
      '',
      '1.70',
      '–',
      '2.15',
    ],
    ['Tomorrow 19:00', 'Sample Cup', 'Granite City', 'Riverside Owls', '', '', '2.30', '–', '1.60'],
  ],
  tennis: [
    ['LIVE Set 2', 'Sample Open', 'A. Moreno', 'K. Ishida', '1', '0', '1.45', '–', '2.70'],
    ['Today 16:00', 'Sample Open', 'L. Petrova', 'J. Okafor', '', '', '1.90', '–', '1.90'],
    ['Tomorrow 12:00', 'Sample Masters', 'R. Lindqvist', 'T. Alves', '', '', '2.25', '–', '1.62'],
  ],
  esports: [
    ['LIVE Map 2', 'Sample Series', 'Team Nova', 'Blackwater', '1', '0', '1.55', '–', '2.40'],
    ['Today 22:00', 'Sample Series', 'Frostline', 'Crimson Owls', '', '', '1.80', '–', '1.95'],
    ['Tomorrow 17:30', 'Sample Cup', 'Iron Pulse', 'Echo Five', '', '', '2.05', '–', '1.75'],
  ],
}
const matches = computed(() =>
  MATCHES[sport.value].map(([time, league, home, away, hs, as, o1, ox, o2]) => ({
    time,
    league,
    home,
    away,
    hs,
    as,
    o1,
    ox,
    o2,
    live: time.startsWith('LIVE'),
  })),
)
</script>

<template>
  <div class="sports-sample">
    <div v-if="!hideTabs" class="book-tabs" role="tablist" aria-label="Sportsbook">
      <button
        v-for="(t, i) in tabs"
        :key="t.id"
        type="button"
        role="tab"
        :aria-selected="i === current"
        @click.stop="tabIndex = i"
      >
        <span class="mark" :style="{ background: t.tile }" aria-hidden="true">{{ t.mark }}</span>
        {{ t.label }}
      </button>
    </div>
    <p v-if="demo" class="demo-note">
      Demo Sports: sample matches shown to players until a sportsbook is connected. Betting is
      turned off here.
    </p>
    <div class="sport-chips" role="group" aria-label="Sport">
      <button
        v-for="s in SPORTS"
        :key="s.id"
        type="button"
        :aria-pressed="sport === s.id"
        @click.stop="sport = s.id"
      >
        {{ s.label }}
      </button>
    </div>
    <div class="matches">
      <div class="match head" aria-hidden="true">
        <span>Time</span><span>Match</span><span class="odd-h">1</span><span class="odd-h">X</span
        ><span class="odd-h">2</span>
      </div>
      <div v-for="(m, i) in matches" :key="i" class="match">
        <span class="when">
          <strong :class="{ live: m.live }">{{ m.time }}</strong>
          <small>{{ m.league }}</small>
        </span>
        <span class="teams">
          <span
            ><span class="team">{{ m.home }}</span
            ><b>{{ m.hs }}</b></span
          >
          <span
            ><span class="team">{{ m.away }}</span
            ><b>{{ m.as }}</b></span
          >
        </span>
        <span class="odd">{{ m.o1 }}</span>
        <span class="odd">{{ m.ox }}</span>
        <span class="odd">{{ m.o2 }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Site colors when shown on the site; the design's dark palette elsewhere (fallbacks). */
.sports-sample {
  overflow: hidden;
  border: 1px solid var(--s-border, #334155);
  border-radius: 14px;
  background: var(--s-bg, #0f172a);
  color: var(--s-text, #fff);
  font-size: 13px;
}

.book-tabs {
  display: flex;
  gap: 4px;
  padding: 0 12px;
  border-bottom: 1px solid var(--s-border, #334155);
  background: var(--s-bar, #111827);
}

.book-tabs button {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 12px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--s-muted, #cbd5e1);
  font: inherit;
  cursor: pointer;
}

.book-tabs button[aria-selected='true'] {
  border-bottom-color: var(--s-accent, #4ade80);
  color: var(--s-heading, #fff);
  font-weight: 600;
}

.mark {
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 5px;
  color: #fff;
  font-size: 8px;
  font-weight: 700;
}

.demo-note {
  margin: 12px 14px 0;
  padding: 10px 12px;
  border: 1px dashed #475569;
  border-radius: 8px;
  background: var(--s-surface, #1e293b);
  color: var(--s-muted, #cbd5e1);
  font-size: 12px;
}

.sport-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 12px 14px;
}

.sport-chips button {
  height: 34px;
  padding: 0 12px;
  border: 1px solid var(--s-border, #334155);
  border-radius: 999px;
  background: none;
  color: var(--s-muted, #cbd5e1);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.sport-chips button[aria-pressed='true'] {
  border-color: var(--s-green-1, #4ade80);
  background: var(--s-green-1, #4ade80);
  color: var(--s-green-text, #052e16);
  font-weight: 700;
}

.matches {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0 14px 14px;
}

.match {
  display: grid;
  /* Columns give way on narrow pages instead of overlapping. */
  grid-template-columns: minmax(64px, 110px) minmax(0, 1fr) repeat(3, minmax(40px, 64px));
  align-items: center;
  gap: 8px;
  padding: 10px;
  border-radius: 10px;
  background: var(--s-surface, #1e293b);
}

.match.head {
  padding: 0 10px;
  background: none;
  color: var(--s-muted, #94a3b8);
  font-size: 11px;
  font-weight: 600;
}

.odd-h {
  text-align: center;
}

.when {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.when strong {
  color: var(--s-muted, #94a3b8);
  font-size: 11px;
  font-weight: 700;
}

.when strong.live {
  color: #f87171;
}

.when small {
  overflow: hidden;
  color: var(--s-muted, #94a3b8);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.teams {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.teams > span {
  display: flex;
  min-width: 0;
  justify-content: space-between;
  gap: 8px;
  color: var(--s-heading, #fff);
}

.team {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.odd {
  display: grid;
  height: 36px;
  place-items: center;
  border-radius: 8px;
  background: var(--s-surface-2, #334155);
  color: var(--s-heading, #fff);
  font-weight: 600;
}

@container (max-width: 600px) {
  .match {
    grid-template-columns: 72px minmax(0, 1fr) repeat(3, 44px);
    gap: 6px;
  }
}
</style>

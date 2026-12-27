<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import {
  CATEGORY_LABEL,
  PROVIDERS,
  providerById,
  providerShort,
  type Provider,
  type ProviderCategory,
} from '@/lib/providers'
import { moveItem } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

// Game providers: switch providers on or off, and order the ones that are on.
// The order is the order of the footer's provider strip.
const draft = usePageDraftStore()

const query = ref('')
const category = ref<'all' | ProviderCategory>('all')
const show = ref<'all' | 'on' | 'off'>('all')

const onSet = computed(() => new Set(draft.providers))

const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return PROVIDERS.filter(
    (p) =>
      (category.value === 'all' || p.categories.includes(category.value)) &&
      (!q || p.name.toLowerCase().includes(q)) &&
      (show.value === 'all' || (show.value === 'on') === onSet.value.has(p.id)),
  )
})

const ordered = computed(() => draft.providers.map(providerById).filter((p): p is Provider => !!p))

const CATEGORIES: { id: 'all' | ProviderCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  ...(Object.keys(CATEGORY_LABEL) as ProviderCategory[]).map((id) => ({
    id,
    label: CATEGORY_LABEL[id],
  })),
]

/** Switching on adds it at the end of the display order. */
function setOn(id: string, on: boolean) {
  const rest = draft.providers.filter((x) => x !== id)
  draft.providers = on ? [...rest, id] : rest
}

function allShown(on: boolean) {
  if (on) {
    const add = shown.value.map((p) => p.id).filter((id) => !onSet.value.has(id))
    draft.providers = [...draft.providers, ...add]
  } else {
    const ids = new Set(shown.value.map((p) => p.id))
    draft.providers = draft.providers.filter((id) => !ids.has(id))
  }
}

function clearFilters() {
  query.value = ''
  category.value = 'all'
  show.value = 'all'
}
</script>

<template>
  <div class="providers">
    <section class="all" aria-label="All providers">
      <div class="intro">
        <div>
          <h2>Choose your providers</h2>
          <p>
            Games from the providers you switch on show up on your casino pages, casino lobbies and
            search. Switched-off providers are hidden from players.
          </p>
        </div>
        <span class="on-count">{{ draft.providers.length }} of {{ PROVIDERS.length }} on</span>
      </div>

      <div class="toolbar">
        <label class="search">
          <AppIcon name="search" :size="16" />
          <span class="visually-hidden">Search providers</span>
          <input v-model="query" type="search" placeholder="Search providers" />
        </label>
        <div class="chips" role="group" aria-label="Game type">
          <button
            v-for="c in CATEGORIES"
            :key="c.id"
            type="button"
            class="chip"
            :aria-pressed="category === c.id"
            @click="category = c.id"
          >
            {{ c.label }}
          </button>
        </div>
        <span class="spacer" />
        <label class="show">
          Show
          <select v-model="show">
            <option value="all">All providers</option>
            <option value="on">Switched on</option>
            <option value="off">Switched off</option>
          </select>
        </label>
      </div>

      <div class="bulk">
        <span>{{ shown.length }} shown</span>
        <button type="button" class="small-btn" @click="allShown(true)">Switch on all shown</button>
        <button type="button" class="small-btn" @click="allShown(false)">
          Switch off all shown
        </button>
      </div>

      <ul v-if="shown.length" class="grid">
        <li v-for="p in shown" :key="p.id" class="card" :class="{ on: onSet.has(p.id) }">
          <span class="mark" :style="{ background: p.tile }" aria-hidden="true">{{ p.mark }}</span>
          <span class="card-text">
            <strong>{{ p.name }}</strong>
            <span class="tags">
              <span v-for="c in p.categories" :key="c" class="tag">{{ CATEGORY_LABEL[c] }}</span>
            </span>
          </span>
          <label class="switch">
            <input
              type="checkbox"
              role="switch"
              :checked="onSet.has(p.id)"
              :aria-label="`Show ${p.name} games`"
              @change="setOn(p.id, ($event.target as HTMLInputElement).checked)"
            />
            <span class="track" aria-hidden="true"><span class="knob" /></span>
          </label>
        </li>
      </ul>
      <div v-else class="empty">
        <strong>No providers match</strong>
        <button type="button" class="small-btn" @click="clearFilters">Clear filters</button>
      </div>
    </section>

    <aside class="order" aria-label="Provider order">
      <div>
        <p class="eyebrow">On your site</p>
        <h2>Display order</h2>
        <p class="muted">The order providers appear in the footer's provider strip.</p>
      </div>

      <div class="strip-preview" aria-label="Provider strip preview">
        <span class="muted small">Preview</span>
        <span class="strip">
          <span v-for="p in ordered.slice(0, 6)" :key="p.id">{{ providerShort(p) }}</span>
        </span>
      </div>

      <ol class="order-list">
        <li v-for="(p, i) in ordered" :key="p.id">
          <span class="pos">{{ i + 1 }}</span>
          <span class="mark small" :style="{ background: p.tile }" aria-hidden="true">{{
            p.mark
          }}</span>
          <span class="order-name">{{ p.name }}</span>
          <button
            type="button"
            :aria-label="`Move ${p.name} up`"
            :disabled="i === 0"
            @click="moveItem(draft.providers, i, -1)"
          >
            <AppIcon name="arrowUp" :size="16" />
          </button>
          <button
            type="button"
            :aria-label="`Move ${p.name} down`"
            :disabled="i === ordered.length - 1"
            @click="moveItem(draft.providers, i, 1)"
          >
            <AppIcon name="arrowDown" :size="16" />
          </button>
        </li>
      </ol>
      <p v-if="!ordered.length" class="warn">
        No providers are on, so your game pages will be empty. Switch on at least one.
      </p>
    </aside>
  </div>
</template>

<style scoped>
.providers {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  min-height: 0;
  background: var(--ed-canvas);
}

.all {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;
  padding: 20px 24px 28px;
  overflow-y: auto;
}

.intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

h2 {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 600;
}

.intro p,
.muted {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.small {
  font-size: 11px;
}

.on-count {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--ed-ok-bg);
  color: var(--ed-ok);
  font-size: 13px;
  font-weight: 600;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 240px;
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-muted);
}

.search:focus-within {
  border-color: var(--ed-primary);
}

.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.chip[aria-pressed='true'] {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.spacer {
  flex: 1;
}

.show {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ed-muted);
  font-size: 13px;
}

.show select {
  height: 44px;
  padding: 0 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.bulk {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.small-btn {
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.small-btn:hover {
  background: var(--ed-hover);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
}

.card.on {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
}

.mark {
  display: grid;
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.mark.small {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  font-size: 10px;
}

.card-text {
  display: grid;
  flex: 1;
  gap: 5px;
  min-width: 0;
}

.card-text strong {
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tag {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--ed-hover);
  color: var(--ed-text-soft);
  font-size: 11px;
}

.switch {
  position: relative;
  display: flex;
  align-items: center;
  padding: 10px 0 10px 6px;
  cursor: pointer;
}

.switch input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.track {
  position: relative;
  display: block;
  width: 42px;
  height: 24px;
  border-radius: 999px;
  background: var(--ed-border-strong);
  transition: background 0.15s;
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

.switch input:checked + .track {
  background: var(--ed-primary);
}

.switch input:checked + .track .knob {
  left: 21px;
}

.switch input:focus-visible + .track {
  outline: 2px solid var(--ed-primary);
  outline-offset: 2px;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 40px 20px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
}

/* ---- Display order ---- */
.order {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  padding: 20px 20px 24px;
  overflow-y: auto;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.eyebrow {
  margin: 0 0 4px;
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.order h2 {
  font-size: 16px;
}

.strip-preview {
  display: grid;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: #0b1322;
}

.strip {
  display: flex;
  gap: 6px;
  overflow: hidden;
}

.strip span {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  height: 28px;
  padding: 0 9px;
  border-radius: 6px;
  background: #15213a;
  color: #c3cede;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.order-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.order-list li {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 4px 0 10px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-sidebar);
}

.pos {
  width: 20px;
  color: var(--ed-muted);
  font-size: 12px;
  text-align: right;
}

.order-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-list button {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.order-list button:hover:not(:disabled) {
  background: var(--ed-hover);
}

.order-list button:disabled {
  color: var(--ed-border-strong);
  cursor: default;
}

.warn {
  margin: 0;
  color: var(--ed-warn-text);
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

@media (max-width: 900px) {
  .providers {
    grid-template-columns: minmax(0, 1fr);
    overflow-y: auto;
  }

  .all,
  .order {
    overflow: visible;
  }

  .order {
    border-top: 1px solid var(--ed-border);
    border-left: 0;
  }
}
</style>

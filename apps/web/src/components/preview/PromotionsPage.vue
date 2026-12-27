<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Block } from '@/lib/pageDraft'
import { PROMO_CATEGORIES, PROMO_STATUS, type PromoSection, type Promotion } from '@/lib/promotions'
import { usePageDraftStore } from '@/stores/pageDraft'

// Promotions page: its sections in order, hidden ones left out. The cards sit under Latest
// and Archived tabs and type filters; every card stays in the page (hidden when filtered
// out), so the published page's script can filter them the same way (data-promo-*).
// In edit mode, clicking a section picks it for editing, and clicking a card opens it.
const props = defineProps<{ block: Extract<Block, { type: 'promotions' }> }>()
const draft = usePageDraftStore()

const settings = computed(() => props.block.promotions)
const c = computed(() => settings.value.content)
const sections = computed(() =>
  settings.value.order.filter((s) => !settings.value.hidden.includes(s)),
)

type ListId = 'latest' | 'archived'
const list = ref<ListId>('latest')
const cat = ref<string>('All')

const listOf = (p: Promotion): ListId => (p.status === 'archived' ? 'archived' : 'latest')
/** The tab shown: Latest when the Archived tab is turned off. */
const shownList = computed<ListId>(() => (settings.value.showArchived ? list.value : 'latest'))
const pool = computed(() => c.value.promos.filter((p) => listOf(p) === shownList.value))
/** Types with a promotion anywhere get a filter button; ones empty in this tab are hidden. */
const cats = computed(() => PROMO_CATEGORIES.filter((k) => c.value.promos.some((p) => p.cat === k)))
const usedCats = computed(() => cats.value.filter((k) => pool.value.some((p) => p.cat === k)))
const shownCat = computed(() =>
  cat.value === 'All' || usedCats.value.includes(cat.value as never) ? cat.value : 'All',
)
const visible = (p: Promotion) =>
  listOf(p) === shownList.value && (shownCat.value === 'All' || p.cat === shownCat.value)
const anyVisible = computed(() => c.value.promos.some(visible))

function pickList(id: ListId) {
  list.value = id
  cat.value = 'All'
}

function pick(event: MouseEvent, s: PromoSection) {
  if (!draft.editing) return
  event.stopPropagation()
  draft.select(props.block.id)
  draft.promoFocus = s
}

function openCard(event: MouseEvent, p: Promotion) {
  if (!draft.editing) return
  event.stopPropagation()
  draft.select(props.block.id)
  draft.promoFocus = 'list'
  draft.promoOpenId = p.id
}

/** A card's button opens its detail page (while that page exists). */
const linkOf = (p: Promotion) => (p.page && draft.isSlugTaken(p.page) ? p.page : '#')

const progress = (p: Promotion) => Math.max(0, Math.min(100, Number(p.progress) || 0))
</script>

<template>
  <div class="pr-page">
    <section
      v-for="s in sections"
      :key="s"
      class="pr-section"
      :class="[`pr-sec-${s}`, { focused: draft.editing && draft.promoFocus === s }]"
      @click="pick($event, s)"
    >
      <!-- Promotion cards -->
      <div
        v-if="s === 'list'"
        id="promo-list"
        class="promo-cards"
        :data-list="shownList"
        :data-cat="shownCat"
      >
        <div class="pr-tabs" role="tablist" aria-label="Promotion list">
          <button
            type="button"
            role="tab"
            class="pr-pill"
            data-promo-list="latest"
            :aria-selected="shownList === 'latest'"
            @click.stop="pickList('latest')"
          >
            Latest Promotions
          </button>
          <button
            v-if="settings.showArchived"
            type="button"
            role="tab"
            class="pr-pill"
            data-promo-list="archived"
            :aria-selected="shownList === 'archived'"
            @click.stop="pickList('archived')"
          >
            Archived
          </button>
        </div>
        <div class="pr-cats" role="group" aria-label="Promotion type">
          <button
            type="button"
            class="pr-pill small"
            data-promo-cat="All"
            :aria-pressed="shownCat === 'All'"
            @click.stop="cat = 'All'"
          >
            All
          </button>
          <button
            v-for="k in cats"
            v-show="usedCats.includes(k)"
            :key="k"
            type="button"
            class="pr-pill small"
            :data-promo-cat="k"
            :aria-pressed="shownCat === k"
            @click.stop="cat = k"
          >
            {{ k }}
          </button>
        </div>

        <div class="pr-cards">
          <article
            v-for="p in c.promos"
            v-show="visible(p)"
            :key="p.id"
            class="pr-card"
            :class="{
              open: draft.editing && draft.promoFocus === 'list' && draft.promoOpenId === p.id,
            }"
            :data-list="listOf(p)"
            :data-cat="p.cat"
            @click="openCard($event, p)"
          >
            <div class="pr-card-art" :style="{ background: p.color }">
              <img v-if="p.image" :src="draft.resolveImage(p.image)" :data-media="p.image" alt="" />
              <span class="pr-badge" :class="p.status">{{ PROMO_STATUS[p.status].badge }}</span>
            </div>
            <div class="pr-card-body">
              <h3>{{ p.title }}</h3>
              <p>{{ p.text }}</p>
              <template v-if="p.status === 'progress'">
                <span
                  class="pr-bar"
                  role="progressbar"
                  :aria-label="`${p.title} progress`"
                  :aria-valuenow="progress(p)"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  ><span class="pr-bar-fill" :style="{ width: `${progress(p)}%` }"
                /></span>
                <small>{{ progress(p) }}% {{ p.progressLabel }}</small>
                <a v-if="p.progressBtn" :href="linkOf(p)" class="pr-btn-soft" @click.prevent>{{
                  p.progressBtn
                }}</a>
              </template>
              <a
                v-else-if="p.status === 'available' && p.btn"
                :href="linkOf(p)"
                class="pr-btn-main small"
                @click.prevent
                >{{ p.btn }}</a
              >
              <small v-else-if="p.status === 'archived'" class="pr-ended">{{ p.ends }}</small>
            </div>
          </article>
        </div>
        <p v-show="!anyVisible" class="pr-empty">No promotions here yet.</p>
      </div>

      <!-- How to claim -->
      <div v-else-if="s === 'how'" class="pr-block">
        <h3 class="pr-title">{{ c.howTitle }}</h3>
        <div class="pr-steps">
          <div v-for="(st, i) in c.steps" :key="i" class="pr-step">
            <span class="pr-step-n" aria-hidden="true">{{ i + 1 }}</span>
            <strong>{{ st.title }}</strong>
            <p>{{ st.body }}</p>
          </div>
        </div>
      </div>

      <!-- Terms -->
      <div v-else-if="s === 'terms'" class="pr-terms">
        <strong>{{ c.terms.title }}</strong>
        <p>{{ c.terms.body }}</p>
        <a v-if="c.terms.link" href="#" @click.prevent>{{ c.terms.link }}</a>
      </div>
    </section>
    <p v-if="!sections.length" class="pr-empty">
      All sections are hidden. Show at least one so the page isn't empty.
    </p>
  </div>
</template>

<style scoped>
.pr-page {
  display: grid;
  gap: 22px;
  container-type: inline-size;
}

.pr-section {
  border-radius: 16px;
  outline: 2px solid transparent;
  outline-offset: 4px;
}

.pr-section.focused {
  outline-color: #3b82f6;
}

.pr-card-art img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.pr-btn-main,
.pr-btn-soft {
  display: inline-flex;
  align-items: center;
  height: 44px;
  margin-top: 4px;
  padding: 0 20px;
  border-radius: var(--s-radius, 8px);
  font-size: 14px;
  font-weight: 800;
  text-decoration: none;
  white-space: nowrap;
}

.pr-btn-main {
  background: linear-gradient(180deg, var(--s-green-1), var(--s-green-2));
  color: var(--s-green-text);
}

.pr-btn-main.small,
.pr-btn-soft {
  align-self: flex-start;
  height: 36px;
  padding: 0 16px;
  font-size: 13px;
}

.pr-btn-soft {
  border: 1px solid var(--s-border);
  background: var(--s-bg);
  color: var(--s-heading);
  font-weight: 600;
}

/* ---- Promotion cards ---- */
.promo-cards {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.pr-tabs,
.pr-cats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.pr-cats {
  gap: 6px;
}

.pr-pill {
  height: 34px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: none;
  color: var(--s-muted);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.pr-pill.small {
  height: 30px;
}

.pr-pill[aria-selected='true'],
.pr-pill[aria-pressed='true'] {
  border-color: var(--s-accent);
  background: color-mix(in srgb, var(--s-accent) 22%, transparent);
  color: var(--s-heading);
  font-weight: 700;
}

.pr-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.pr-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--s-border);
  border-radius: 14px;
  background: var(--s-surface);
}

.pr-card.open {
  outline: 2px solid var(--s-green-1);
}

.pr-card-art {
  position: relative;
  height: 112px;
}

.pr-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 3px 7px;
  border-radius: 5px;
  background: rgb(3 20 22 / 75%);
  color: #5eead4;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.pr-badge.progress {
  background: #ea580c;
  color: #fff;
}

.pr-badge.archived {
  color: #cbd5e1;
}

.pr-card-body {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
}

.pr-card h3 {
  margin: 0;
  color: var(--s-heading);
  font-size: 15px;
  font-weight: 700;
}

.pr-card p {
  flex-grow: 1;
  margin: 0;
  color: var(--s-muted);
  font-size: 12px;
}

.pr-card small {
  color: var(--s-muted);
  font-size: 11px;
}

.pr-card .pr-ended {
  font-size: 12px;
}

.pr-bar {
  display: block;
  height: 6px;
  border-radius: 999px;
  background: var(--s-bg);
}

.pr-bar-fill {
  display: block;
  height: 6px;
  border-radius: 999px;
  background: var(--s-green-1);
}

/* ---- How to claim ---- */
.pr-block {
  display: grid;
  gap: 14px;
}

.pr-title {
  margin: 0;
  color: var(--s-heading);
  font-size: 18px;
  font-weight: 700;
}

.pr-steps {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}

.pr-step,
.pr-terms {
  display: grid;
  gap: 8px;
  padding: 16px;
  border: 1px solid var(--s-border);
  border-radius: 14px;
  background: var(--s-surface);
}

.pr-step-n {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: var(--s-green-1);
  color: var(--s-green-text);
  font-size: 13px;
  font-weight: 800;
}

.pr-step strong,
.pr-terms strong {
  color: var(--s-heading);
  font-size: 14px;
}

.pr-step p,
.pr-terms p {
  margin: 0;
  color: var(--s-muted);
  font-size: 12px;
  white-space: pre-line;
}

/* ---- Terms ---- */
.pr-terms {
  padding: 16px 18px;
}

.pr-terms a {
  color: var(--s-link);
  font-size: 12px;
}

.pr-empty {
  margin: 0;
  padding: 24px;
  border: 1px dashed var(--s-border);
  border-radius: 14px;
  color: var(--s-muted);
  font-size: 13px;
  text-align: center;
}

/* Narrower pages: two cards a row. */
@container (max-width: 720px) {
  .pr-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Phones: one card a row. */
@container (max-width: 420px) {
  .pr-cards {
    grid-template-columns: 1fr;
  }
}
</style>

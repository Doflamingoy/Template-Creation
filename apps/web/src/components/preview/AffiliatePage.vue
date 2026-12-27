<script setup lang="ts">
import { computed } from 'vue'
import type { Block } from '@/lib/pageDraft'
import { AFF_AUDIENCE, type AffSection } from '@/lib/affiliate'
import { usePageDraftStore } from '@/stores/pageDraft'

// Affiliate page: its sections in order, hidden ones left out. Sections for signed-out
// visitors (the join banner) and signed-in players (numbers, referral link, history) all stay
// in the page, marked with data-audience; the widget's data-view picks which show, so the
// published page can switch them. In edit mode, clicking a section picks it for editing.
const props = defineProps<{ block: Extract<Block, { type: 'affiliate' }> }>()
const draft = usePageDraftStore()

const settings = computed(() => props.block.affiliate)
const c = computed(() => settings.value.content)
const sections = computed(() =>
  settings.value.order.filter((s) => !settings.value.hidden.includes(s)),
)
const view = computed(() => (draft.affSignedIn ? 'in' : 'out'))
const shown = computed(() =>
  sections.value.filter((s) => AFF_AUDIENCE[s] === 'all' || AFF_AUDIENCE[s] === view.value),
)

function pick(event: MouseEvent, s: AffSection) {
  if (!draft.editing) return
  event.stopPropagation()
  draft.select(props.block.id)
  draft.affFocus = s
}
</script>

<template>
  <div class="af-page" :data-view="view">
    <section
      v-for="s in sections"
      :key="s"
      class="af-section"
      :class="[`af-sec-${s}`, { focused: draft.editing && draft.affFocus === s }]"
      :data-audience="AFF_AUDIENCE[s]"
      @click="pick($event, s)"
    >
      <!-- Offer cards -->
      <div v-if="s === 'offers'" class="af-offers">
        <div
          v-for="(o, i) in c.offers"
          :key="i"
          class="af-card af-offer"
          :class="{ 'has-art': o.image }"
        >
          <img
            v-if="o.image"
            class="af-art"
            :src="draft.resolveImage(o.image)"
            :data-media="o.image"
            alt=""
          />
          <div class="af-text">
            <h3>{{ o.title }}</h3>
            <p>{{ o.text }}</p>
            <a v-if="o.btn" href="#" class="af-btn-alt" @click.prevent>{{ o.btn }}</a>
          </div>
        </div>
      </div>

      <!-- How it works -->
      <div v-else-if="s === 'how'" class="af-card af-how" :class="{ 'has-art': c.how.image }">
        <img
          v-if="c.how.image"
          class="af-art"
          :src="draft.resolveImage(c.how.image)"
          :data-media="c.how.image"
          alt=""
        />
        <div class="af-text">
          <h2>{{ c.how.title }}</h2>
          <p>{{ c.how.body }}</p>
          <a v-if="c.how.btn" href="#" class="af-btn-alt" @click.prevent>{{ c.how.btn }}</a>
        </div>
      </div>

      <!-- Join banner (signed out) -->
      <div v-else-if="s === 'cta'" class="af-card af-cta">
        <span class="af-cta-text">
          <strong>{{ c.cta.title }}</strong>
          <span>{{ c.cta.sub }}</span>
        </span>
        <a v-if="c.cta.btn" href="#" class="af-btn-main" @click.prevent>{{ c.cta.btn }}</a>
      </div>

      <!-- Your numbers (signed in) -->
      <div v-else-if="s === 'stats'" class="af-stats">
        <div v-for="(st, i) in c.stats" :key="i" class="af-card af-stat">
          <small>{{ st.label }}</small>
          <strong>{{ st.value }}</strong>
        </div>
      </div>

      <!-- Referral link (signed in) -->
      <div v-else-if="s === 'link'" class="af-card af-link">
        <label :for="`af-link-${block.id}`">{{ c.link.label }}</label>
        <div class="af-link-row">
          <input :id="`af-link-${block.id}`" type="text" :value="c.link.url" readonly />
          <button type="button" class="af-btn-main" @click.stop>{{ c.link.btn }}</button>
        </div>
        <small>{{ c.link.note }}</small>
      </div>

      <!-- Commission history (signed in) -->
      <div v-else-if="s === 'history'" class="af-history">
        <h3>{{ c.historyTitle }}</h3>
        <div class="af-card af-table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Referred player</th>
                <th>Status</th>
                <th class="num">Deposits</th>
                <th class="num">Commission</th>
                <th class="num">Joined</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in c.history" :key="i">
                <td class="rank">{{ i + 1 }}</td>
                <td class="player">{{ r.player }}</td>
                <td>{{ r.status }}</td>
                <td class="num">{{ r.deposits }}</td>
                <td class="num win">{{ r.commission }}</td>
                <td class="num">{{ r.joined }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
    <p v-if="!shown.length" class="af-empty">
      All sections for this view are hidden. Show at least one so the page isn't empty.
    </p>
  </div>
</template>

<style scoped>
.af-page {
  display: grid;
  gap: 22px;
  container-type: inline-size;
}

/* Sections for the other audience stay in the page, out of sight. */
.af-page[data-view='out'] [data-audience='in'],
.af-page[data-view='in'] [data-audience='out'] {
  display: none;
}

.af-section {
  border-radius: 16px;
  outline: 2px solid transparent;
  outline-offset: 4px;
}

.af-section.focused {
  outline-color: #3b82f6;
}

.af-card {
  position: relative;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--s-green-1) 45%, var(--s-border));
  border-radius: 14px;
  background:
    radial-gradient(
      120% 140% at 85% 50%,
      color-mix(in srgb, var(--s-green-1) 10%, transparent),
      transparent 60%
    ),
    var(--s-surface);
}

.af-art {
  position: absolute;
  top: 50%;
  right: 2%;
  width: auto;
  height: 112%;
  max-width: 40%;
  object-fit: contain;
  transform: translateY(-50%);
  pointer-events: none;
}

.af-text {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.has-art .af-text {
  max-width: 56%;
}

.af-text h2,
.af-text h3 {
  margin: 0;
  color: var(--s-heading);
  font-weight: 700;
}

.af-text h3 {
  font-size: 17px;
}

.af-text h2 {
  font-size: 22px;
}

.af-text p {
  margin: 0;
  color: var(--s-muted);
  font-size: 13.5px;
  line-height: 1.5;
}

.af-btn-main,
.af-btn-alt {
  display: inline-flex;
  align-items: center;
  height: 40px;
  margin-top: 4px;
  padding: 0 18px;
  border-radius: var(--s-radius, 8px);
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}

.af-btn-main {
  border: 0;
  background: linear-gradient(180deg, var(--s-green-1), var(--s-green-2));
  color: var(--s-green-text);
}

.af-btn-alt {
  border: 1px solid var(--s-border);
  background: var(--s-sec);
  color: var(--s-sec-text);
}

/* ---- Offer cards ---- */
.af-offers {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.af-offer {
  min-height: 148px;
  padding: 20px;
}

/* ---- How it works ---- */
.af-how {
  min-height: 196px;
  padding: 28px 32px;
}

.af-how .af-art {
  max-width: 34%;
}

/* ---- Join banner ---- */
.af-cta {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 26px 32px;
  background:
    linear-gradient(
      90deg,
      var(--s-surface) 30%,
      color-mix(in srgb, var(--s-green-1) 18%, var(--s-surface))
    ),
    var(--s-surface);
}

.af-cta-text {
  display: grid;
  flex: 1;
  gap: 6px;
}

.af-cta-text strong {
  color: var(--s-green-1);
  font-size: 22px;
  font-weight: 800;
}

.af-cta-text span {
  color: var(--s-text);
  font-size: 14px;
}

.af-cta .af-btn-main {
  height: 48px;
  margin: 0;
  padding: 0 24px;
  font-size: 15px;
}

/* ---- Your numbers ---- */
.af-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.af-stat {
  display: grid;
  gap: 10px;
  padding: 22px 24px;
  border-color: transparent;
  background: var(--s-surface);
}

.af-stat small {
  color: var(--s-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.af-stat strong {
  color: var(--s-green-1);
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
  overflow-wrap: anywhere;
}

/* ---- Referral link ---- */
.af-link {
  display: grid;
  gap: 12px;
  padding: 24px;
  border-color: transparent;
  background: var(--s-surface);
}

.af-link label {
  color: var(--s-heading);
  font-size: 14px;
  font-weight: 600;
}

.af-link-row {
  display: flex;
  gap: 12px;
}

.af-link input {
  flex: 1;
  min-width: 0;
  height: 40px;
  box-sizing: border-box;
  padding: 0 14px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-bg);
  color: var(--s-heading);
  font: inherit;
  font-size: 14px;
}

.af-link .af-btn-main {
  height: 40px;
  margin: 0;
}

.af-link small {
  color: var(--s-muted);
  font-size: 12px;
}

/* ---- Commission history ---- */
.af-history {
  display: grid;
  gap: 16px;
}

.af-history h3 {
  margin: 0;
  color: var(--s-heading);
  font-size: 18px;
  font-weight: 700;
}

.af-table-wrap {
  padding: 8px 24px 12px;
  overflow-x: auto;
  border-color: transparent;
  background: var(--s-surface);
}

.af-table-wrap table {
  width: 100%;
  min-width: 520px;
  border-collapse: collapse;
  font-size: 14px;
}

.af-table-wrap th {
  padding: 16px 8px 10px;
  color: var(--s-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-align: left;
  text-transform: uppercase;
}

.af-table-wrap td {
  padding: 14px 8px;
  color: var(--s-text);
}

.af-table-wrap .num {
  text-align: right;
}

.af-table-wrap .rank {
  color: var(--s-green-1);
}

.af-table-wrap .player {
  color: var(--s-heading);
  font-weight: 600;
}

.af-table-wrap .win {
  color: #4ade80;
  font-weight: 600;
}

.af-empty {
  margin: 0;
  padding: 40px;
  color: var(--s-muted);
  font-size: 14px;
  text-align: center;
}

/* Narrower pages: numbers two a row. */
@container (max-width: 720px) {
  .af-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .has-art .af-text {
    max-width: 66%;
  }
}

/* Phones: offers stack, the join banner and link row stack, art fades behind the text. */
@container (max-width: 480px) {
  .af-offers {
    grid-template-columns: 1fr;
  }

  .af-cta,
  .af-link-row {
    flex-direction: column;
    align-items: stretch;
  }

  .af-how {
    padding: 22px 20px;
  }

  .af-art,
  .af-how .af-art {
    opacity: 0.35;
  }

  .has-art .af-text {
    max-width: none;
  }
}
</style>

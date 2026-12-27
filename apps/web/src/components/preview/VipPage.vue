<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import type { Block } from '@/lib/pageDraft'
import { perkList, tierInk, type VipSection } from '@/lib/vip'
import { usePageDraftStore } from '@/stores/pageDraft'

// VIP Club page: its sections in order, hidden ones left out, with the content from its
// settings. In edit mode, clicking a section picks it for editing (and outlines it).
const props = defineProps<{ block: Extract<Block, { type: 'vip' }> }>()
const draft = usePageDraftStore()

const c = computed(() => props.block.vip.content)
const sections = computed(() =>
  props.block.vip.order.filter((s) => !props.block.vip.hidden.includes(s)),
)
const tiers = computed(() =>
  c.value.tiers.map((t, i) => ({ ...t, n: i + 1, ink: tierInk(t.color), list: perkList(t) })),
)
/** The sample level on the signed-in card. */
const sample = computed(() => tiers.value[Math.min(c.value.level.idx, tiers.value.length - 1)]!)
const tableCols = computed(() => `minmax(0, 2fr) repeat(${tiers.value.length}, minmax(0, 1fr))`)
const faqOpen = ref(0)

function pick(event: MouseEvent, s: VipSection) {
  if (!draft.editing) return
  event.stopPropagation()
  draft.select(props.block.id)
  draft.vipFocus = s
}
</script>

<template>
  <div class="vip">
    <section
      v-for="s in sections"
      :key="s"
      class="vip-section"
      :class="[`vip-${s}`, { focused: draft.editing && draft.vipFocus === s }]"
      @click="pick($event, s)"
    >
      <!-- Hero -->
      <div v-if="s === 'hero'" class="hero" :class="{ 'has-art': c.hero.image }">
        <img
          v-if="c.hero.image"
          class="hero-art"
          :src="draft.resolveImage(c.hero.image)"
          :data-media="c.hero.image"
          alt=""
        />
        <div class="hero-text">
          <span class="kicker">{{ c.hero.eyebrow }}</span>
          <h2>{{ c.hero.title }}</h2>
          <p>{{ c.hero.sub }}</p>
          <span class="actions">
            <a v-if="c.hero.btn1" href="#" class="btn-green" @click.prevent>{{ c.hero.btn1 }}</a>
            <a v-if="c.hero.btn2" href="#vip-levels" class="btn-line" @click.prevent>{{
              c.hero.btn2
            }}</a>
          </span>
        </div>
        <span v-if="!c.hero.image" class="crown" aria-hidden="true"
          ><AppIcon name="crown" :size="64" :stroke-width="1.5"
        /></span>
      </div>

      <!-- Your level (signed-in players only) -->
      <div v-else-if="s === 'level'" class="level">
        <span
          class="level-badge"
          :style="{ background: sample.color, color: sample.ink }"
          aria-hidden="true"
          >{{ sample.n }}</span
        >
        <span class="level-body">
          <span class="level-row"
            ><strong>{{ c.level.title }}</strong
            ><span>{{ c.level.next }}</span></span
          >
          <span class="bar" aria-hidden="true"><span class="bar-fill" /></span>
          <small>{{ c.level.note }}</small>
        </span>
      </div>

      <!-- Level cards -->
      <div v-else-if="s === 'tiers'" id="vip-levels" class="block">
        <h3>{{ c.tiersTitle }}</h3>
        <div class="tiers">
          <div v-for="t in tiers" :key="t.n" class="tier" :style="{ '--tier': t.color }">
            <span
              class="tier-n"
              :style="{ background: t.color, color: t.ink }"
              aria-hidden="true"
              >{{ t.n }}</span
            >
            <span class="tier-name"
              ><strong>{{ t.name }}</strong
              ><small>{{ t.from }}</small></span
            >
            <ul class="perks">
              <li v-for="p in t.list" :key="p">
                <AppIcon name="check" :size="14" class="tick" />{{ p }}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Benefits table -->
      <div v-else-if="s === 'benefits'" class="block">
        <h3>{{ c.benefitsTitle }}</h3>
        <div class="table" role="table" aria-label="Benefits by level">
          <div class="tr head" role="row" :style="{ gridTemplateColumns: tableCols }">
            <span role="columnheader">Benefit</span>
            <span
              v-for="t in tiers"
              :key="t.n"
              role="columnheader"
              class="c"
              :style="{ color: t.color }"
              >{{ t.name }}</span
            >
          </div>
          <div
            v-for="(b, bi) in c.benefits"
            :key="bi"
            class="tr"
            role="row"
            :style="{ gridTemplateColumns: tableCols }"
          >
            <span role="cell">{{ b.label }}</span>
            <span
              v-for="(t, i) in tiers"
              :key="t.n"
              role="cell"
              class="c"
              :class="i >= b.from ? 'yes' : 'no'"
              :aria-label="`${t.name}: ${i >= b.from ? 'included' : 'not included'}`"
              >{{ i >= b.from ? '✓' : '–' }}</span
            >
          </div>
        </div>
      </div>

      <!-- How it works -->
      <div v-else-if="s === 'how'" class="block">
        <h3>{{ c.howTitle }}</h3>
        <div class="steps">
          <div v-for="(st, i) in c.steps" :key="i" class="step">
            <span class="step-n" aria-hidden="true">{{ i + 1 }}</span>
            <strong>{{ st.title }}</strong>
            <p>{{ st.body }}</p>
          </div>
        </div>
      </div>

      <!-- Questions -->
      <div v-else-if="s === 'faq'" class="block faq">
        <h3>{{ c.faqTitle }}</h3>
        <div v-for="(f, i) in c.faqs" :key="i" class="faq-item">
          <button
            type="button"
            :aria-expanded="faqOpen === i"
            @click.stop="faqOpen = faqOpen === i ? -1 : i"
          >
            {{ f.q }}<AppIcon name="chevronDown" :size="16" class="chev" />
          </button>
          <p v-if="faqOpen === i">{{ f.a }}</p>
        </div>
      </div>

      <!-- Join banner -->
      <div v-else-if="s === 'cta'" class="cta">
        <span class="cta-text">
          <strong>{{ c.cta.title }}</strong>
          <span>{{ c.cta.sub }}</span>
        </span>
        <a v-if="c.cta.btn" href="#" class="btn-green" @click.prevent>{{ c.cta.btn }}</a>
      </div>
    </section>
    <p v-if="!sections.length" class="empty">
      All sections are hidden. Show at least one so the page isn't empty.
    </p>
  </div>
</template>

<style scoped>
.vip {
  display: grid;
  gap: 22px;
  container-type: inline-size;
}

.vip .vip-section {
  border-radius: 14px;
  cursor: default;
  outline: 2px solid transparent;
  outline-offset: 4px;
}

.vip .vip-section.focused {
  outline-color: #3b82f6;
}

.vip .hero,
.vip .level,
.vip .tier,
.vip .step,
.vip .faq-item,
.vip .table .tr {
  border: 1px solid var(--s-border);
  background: var(--s-surface);
}

/* ---- Hero ---- */
/* The same height as the Hero Banner. */
.vip .hero {
  display: flex;
  align-items: center;
  gap: 28px;
  min-height: 340px;
  padding: 40px 36px;
  border-radius: 16px;
}

/* Theme art fills the right side and fades into the panel behind the text. */
.vip .hero.has-art {
  position: relative;
  overflow: hidden;
}

.vip .hero-art {
  position: absolute;
  inset: 0 0 0 auto;
  width: 64%;
  height: 100%;
  object-fit: cover;
  object-position: right center;
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 55%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 55%);
  pointer-events: none;
}

.vip .hero.has-art .hero-text {
  position: relative;
  max-width: 46%;
}

.vip .hero-text {
  display: grid;
  flex: 1;
  justify-items: start;
  gap: 12px;
}

.vip .kicker {
  color: #fbbf24;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.vip .hero h2 {
  margin: 0;
  color: var(--s-heading);
  font-size: 34px;
  font-weight: 800;
  line-height: 1.15;
}

.vip .hero p {
  max-width: 520px;
  margin: 0;
  color: var(--s-text);
  font-size: 15px;
}

.vip .actions {
  display: flex;
  gap: 10px;
  margin-top: 6px;
}

.vip .btn-green,
.vip .btn-line {
  display: inline-flex;
  align-items: center;
  height: 44px;
  padding: 0 22px;
  border-radius: var(--s-radius, 10px);
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.vip .btn-green {
  background: var(--s-green-1);
  color: var(--s-green-text);
}

.vip .btn-line {
  border: 1px solid var(--s-border);
  color: var(--s-heading);
  font-weight: 600;
}

.vip .crown {
  display: grid;
  flex-shrink: 0;
  width: 130px;
  height: 130px;
  place-items: center;
  border: 3px solid #fbbf24;
  border-radius: 50%;
  background: #422006;
  color: #fbbf24;
}

/* ---- Your level ---- */
.vip .level {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 18px 20px;
  border-radius: 14px;
}

.vip .level-badge {
  display: grid;
  flex-shrink: 0;
  width: 52px;
  height: 52px;
  place-items: center;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 800;
}

.vip .level-body {
  display: grid;
  flex: 1;
  gap: 8px;
}

.vip .level-row {
  display: flex;
  justify-content: space-between;
  color: var(--s-muted);
  font-size: 14px;
}

.vip .level-row strong {
  color: var(--s-heading);
}

.vip .bar {
  display: block;
  height: 10px;
  border-radius: 999px;
  background: var(--s-bg);
}

.vip .bar-fill {
  display: block;
  width: 58%;
  height: 10px;
  border-radius: 999px;
  background: #fbbf24;
}

.vip .level small {
  color: var(--s-muted);
  font-size: 12px;
}

/* ---- Shared section heading ---- */
.vip .block {
  display: grid;
  gap: 14px;
}

.vip .block h3 {
  margin: 0;
  color: var(--s-heading);
  font-size: 20px;
  font-weight: 700;
}

/* ---- Level cards ---- */
.vip .tiers {
  display: grid;
  /* Five across on a wide page; fewer per row as space runs out. */
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.vip .tier {
  display: grid;
  align-content: start;
  gap: 10px;
  padding: 16px 14px;
  border-top: 4px solid var(--tier);
  border-radius: 14px;
}

.vip .tier-n {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 50%;
  font-size: 13px;
  font-weight: 800;
}

.vip .tier-name {
  display: grid;
  gap: 2px;
}

.vip .tier-name strong {
  color: var(--s-heading);
  font-size: 16px;
}

.vip .tier-name small {
  color: var(--s-muted);
  font-size: 12px;
}

.vip .perks {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.vip .perks li {
  display: flex;
  gap: 6px;
  color: var(--s-text);
  font-size: 12px;
}

.vip .tick {
  flex-shrink: 0;
  margin-top: 1px;
  color: var(--s-green-1);
}

/* ---- Benefits table ---- */
.vip .table {
  overflow: hidden;
  border-radius: 14px;
}

.vip .table .tr {
  display: grid;
  padding: 12px 16px;
  border-width: 1px 1px 0;
  color: var(--s-heading);
  font-size: 13px;
}

.vip .table .tr:last-child {
  border-bottom-width: 1px;
}

.vip .table .tr.head {
  background: var(--s-bar);
  color: var(--s-muted);
  font-size: 12px;
  font-weight: 700;
}

.vip .table .c {
  text-align: center;
  font-weight: 700;
}

.vip .table .yes {
  color: var(--s-green-1);
}

.vip .table .no {
  color: var(--s-muted);
}

/* ---- How it works ---- */
.vip .steps {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

.vip .step {
  display: grid;
  gap: 8px;
  padding: 18px;
  border-radius: 14px;
}

.vip .step-n {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
  background: var(--s-green-1);
  color: var(--s-green-text);
  font-size: 14px;
  font-weight: 800;
}

.vip .step strong {
  color: var(--s-heading);
  font-size: 15px;
}

.vip .step p {
  margin: 0;
  color: var(--s-text);
  font-size: 13px;
}

/* ---- Questions ---- */
.vip .faq {
  gap: 10px;
}

.vip .faq-item {
  border-radius: 12px;
}

.vip .faq-item button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 48px;
  padding: 0 16px;
  border: 0;
  background: none;
  color: var(--s-heading);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.vip .faq-item button[aria-expanded='true'] .chev {
  transform: rotate(180deg);
}

.vip .faq-item p {
  margin: 0;
  white-space: pre-line;
  padding: 0 16px 14px;
  color: var(--s-text);
  font-size: 13px;
}

/* ---- Join banner ---- */
.vip .cta {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 28px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--s-green-1) 22%, var(--s-surface));
}

.vip .cta-text {
  display: grid;
  flex: 1;
  gap: 4px;
}

.vip .cta-text strong {
  color: var(--s-heading);
  font-size: 20px;
  font-weight: 800;
}

.vip .cta-text span {
  color: var(--s-text);
  font-size: 14px;
}

.vip .empty {
  margin: 0;
  padding: 40px;
  color: var(--s-muted);
  font-size: 14px;
  text-align: center;
}

/* Narrow: the benefits table scrolls sideways instead of squeezing its columns. */
@container (max-width: 560px) {
  .vip .table {
    overflow-x: auto;
  }

  .vip .table .tr {
    min-width: 520px;
  }
}

/* Phones: the hero and join banner stack, without the crown. */
@container (max-width: 420px) {
  .vip .hero,
  .vip .cta {
    flex-direction: column;
    align-items: flex-start;
  }

  .vip .hero {
    min-height: 300px;
    padding: 28px 22px;
  }

  .vip .hero h2 {
    font-size: 28px;
  }

  .vip .crown {
    display: none;
  }

  /* The art sits behind the text, faded from the bottom. */
  .vip .hero-art {
    width: 100%;
    opacity: 0.2;
    -webkit-mask-image: linear-gradient(180deg, #000 0%, transparent 100%);
    mask-image: linear-gradient(180deg, #000 0%, transparent 100%);
  }

  .vip .hero.has-art .hero-text {
    max-width: none;
  }
}
</style>

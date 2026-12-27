<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { titleFilter } from '@/lib/authModal'
import type { Block } from '@/lib/pageDraft'
import { PROMOTIONS_SLUG } from '@/lib/promotions'
import { usePageDraftStore } from '@/stores/pageDraft'

// A promotion's detail page: a back link to Promotions, the banner (title, subtitle, art),
// the condition tables, the notes, and the button.
const props = defineProps<{ block: Extract<Block, { type: 'promoDetail' }> }>()
const draft = usePageDraftStore()

const d = computed(() => props.block.detail)

/** The theme's display title (its pop-ups' headline: font, gradient fill, outline, shadow). */
const look = computed(() => draft.siteLayout.authLook)
const titleStyle = computed(() => {
  const l = look.value
  if (!l.title) return undefined
  return {
    '--pd-title-fill': l.title,
    '--pd-title-font': l.font ? `"${l.font}", sans-serif` : undefined,
    '--pd-title-weight': l.font ? String(l.titleWeight ?? 400) : undefined,
    '--pd-title-filter': titleFilter(l.titleStroke, l.titleShadow) || undefined,
  }
})

/** The Promotions page listing this promotion (the back link opens it). */
const backUrl = computed(
  () =>
    draft.pages.find((p) =>
      p.blocks.some(
        (b) =>
          b.type === 'promotions' &&
          b.promotions.content.promos.some((x) => x.id === props.block.promoId),
      ),
    )?.slug ?? PROMOTIONS_SLUG,
)
</script>

<template>
  <article class="pd">
    <div class="pd-back">
      <a :href="backUrl" class="pd-back-btn" :aria-label="`Back to ${d.back}`"
        ><AppIcon name="chevronLeft" :size="16"
      /></a>
      <span>{{ d.back }}</span>
    </div>

    <!-- With artwork: the picture alone, then the title and lead under it (as the theme files
         draw it). Without: the color with the title across it. -->
    <template v-if="d.image">
      <div class="pd-banner has-art">
        <img class="pd-art" :src="draft.resolveImage(d.image)" :data-media="d.image" alt="" />
      </div>
      <div class="pd-head" :class="{ themed: !!look.title }" :style="titleStyle">
        <h1 class="pd-title">{{ d.title }}</h1>
        <p v-if="d.subtitle" class="pd-lead">{{ d.subtitle }}</p>
      </div>
    </template>
    <div v-else class="pd-banner" :style="{ background: d.color }">
      <h1>{{ d.title }}</h1>
      <span class="pd-sub">{{ d.subtitle }}</span>
    </div>

    <section v-for="(t, ti) in d.tables" :key="ti" class="pd-table">
      <h2>{{ t.title }}</h2>
      <div role="table" :aria-label="t.title">
        <div role="row" class="pd-row head">
          <span role="columnheader">Category</span><span role="columnheader">{{ t.head }}</span>
        </div>
        <div v-for="(r, ri) in t.rows" :key="ri" role="row" class="pd-row">
          <span role="cell">{{ r.k }}</span
          ><span role="cell" class="v">{{ r.v }}</span>
        </div>
      </div>
    </section>

    <section v-if="d.notes.length" class="pd-notes">
      <h2>{{ d.notesTitle }}</h2>
      <ul>
        <li v-for="(n, i) in d.notes" :key="i">{{ n }}</li>
      </ul>
    </section>

    <div v-if="d.btn" class="pd-cta">
      <a href="#" class="pd-btn" @click.prevent>{{ d.btn }}</a>
    </div>
  </article>
</template>

<style scoped>
.pd {
  display: flex;
  flex-direction: column;
  gap: 22px;
  width: 100%;
  max-width: 1000px;
  box-sizing: border-box;
  margin: 0 auto;
  padding: 18px 22px 28px;
  border-radius: 12px;
  background: var(--s-surface);
  container-type: inline-size;
}

.pd-back {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--s-heading);
  font-size: 15px;
  font-weight: 700;
}

.pd-back-btn {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 6px;
  background: var(--s-surface-2);
  color: var(--s-heading);
}

.pd-banner {
  position: relative;
  height: 250px;
  overflow: hidden;
  border-radius: 12px;
}

.pd-art {
  position: absolute;
  inset: 0 0 0 auto;
  width: 54%;
  height: 100%;
  object-fit: cover;
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 35%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 35%);
}

.pd-banner h1 {
  position: absolute;
  top: 26px;
  left: 26px;
  max-width: 48%;
  margin: 0;
  color: #fff;
  font-size: 32px;
  font-weight: 800;
  line-height: 1.15;
  text-shadow: 0 2px 12px rgb(0 0 0 / 35%);
}

.pd-sub {
  position: absolute;
  bottom: 22px;
  left: 26px;
  max-width: 70%;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-shadow: 0 1px 8px rgb(0 0 0 / 40%);
  text-transform: uppercase;
}

/* The artwork alone, full width at the theme files' 1216 × 300, its corners rounded. */
.pd-banner.has-art {
  height: auto;
  aspect-ratio: 1216 / 300;
  min-height: 150px;
  background: var(--s-surface-2);
}

.pd-banner.has-art .pd-art {
  inset: 0;
  width: 100%;
  -webkit-mask-image: none;
  mask-image: none;
}

.pd-head {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: -6px;
}

.pd-title {
  margin: 0;
  color: var(--s-heading);
  font-size: 32px;
  font-weight: 800;
  line-height: 1.2;
}

/* The theme's display title: its font, a gradient fill and an outline drawn outside the
   letters. */
.pd-head.themed .pd-title {
  align-self: flex-start;
  font-family: var(--pd-title-font, inherit);
  font-weight: var(--pd-title-weight, 800);
  font-size: 34px;
  line-height: 40px;
  background: var(--pd-title-fill, var(--s-heading));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: var(--pd-title-filter, none);
}

.pd-lead {
  margin: 0;
  color: var(--s-text);
  font-size: 15px;
  font-weight: 600;
  line-height: 24px;
}

.pd h2 {
  margin: 0;
  color: var(--s-heading);
  font-size: 15px;
  font-weight: 700;
}

.pd-table {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pd-table [role='table'] {
  overflow: hidden;
  border-radius: 8px;
}

.pd-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  padding: 12px 16px;
  background: var(--s-surface-2);
  color: var(--s-text);
  font-size: 13px;
}

.pd-row:nth-child(even) {
  background: color-mix(in srgb, var(--s-surface-2) 70%, var(--s-surface));
}

.pd-row.head {
  background: color-mix(in srgb, var(--s-surface-2) 80%, var(--s-text));
  color: var(--s-heading);
  font-weight: 700;
}

.pd-row .v {
  color: var(--s-heading);
}

.pd-notes ul {
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
}

.pd-notes li {
  padding: 12px 2px;
  border-bottom: 1px solid var(--s-border);
  color: var(--s-text);
  font-size: 13px;
}

.pd-notes li::before {
  content: '•';
  margin-right: 4px;
}

.pd-cta {
  display: flex;
  justify-content: center;
  padding-top: 4px;
}

.pd-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 260px;
  max-width: 100%;
  height: 44px;
  border-radius: var(--s-radius, 8px);
  background: linear-gradient(180deg, var(--s-green-1), var(--s-green-2));
  color: var(--s-green-text);
  font-size: 15px;
  font-weight: 700;
  text-decoration: none;
}

/* Phones: a shorter banner with the title across it, tables stay two columns. */
@container (max-width: 480px) {
  .pd {
    padding: 14px 14px 22px;
  }

  .pd-banner {
    height: 200px;
  }

  .pd-banner h1 {
    top: 18px;
    left: 18px;
    max-width: 80%;
    font-size: 24px;
  }

  .pd-sub {
    left: 18px;
    max-width: 85%;
  }

  .pd-art {
    width: 100%;
    opacity: 0.55;
  }

  .pd-banner.has-art {
    height: auto;
  }

  .pd-banner.has-art .pd-art {
    opacity: 1;
  }

  .pd-head.themed .pd-title,
  .pd-title {
    font-size: 26px;
    line-height: 32px;
  }
}
</style>

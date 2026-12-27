<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import SportsSample from '@/components/preview/SportsSample.vue'
import { SPORTSBOOKS, sportsbookById, sportsbooksLabel } from '@/lib/sports'
import { usePageDraftStore } from '@/stores/pageDraft'

// Sports tab of Providers & Sports: Sports on/off and which sportsbooks. Each chosen
// sportsbook becomes a sub-item of Sports in the site's left navigation.
const draft = usePageDraftStore()
const sports = computed(() => draft.sports)
const noBooks = computed(() => sports.value.on && !sports.value.books.length)

/** Tabs for the Sports page preview: one per chosen sportsbook (none = Demo Sports). */
const previewBooks = computed(() =>
  sports.value.books.flatMap((id) => {
    const b = sportsbookById(id)
    return b ? [{ id: b.id, label: b.menuLabel, mark: b.mark, tile: b.tile }] : []
  }),
)

/** Preview: the site's first menu card (with Sports) and the card after it, as players see them. */
const previewGroups = computed(() =>
  draft.siteMenu
    .map((g) => ({
      id: g.id,
      items: g.items
        .filter((i) => !i.hidden || draft.isSportsItem(i))
        .map((i) => ({ ...i, kids: i.children.filter((c) => !c.hidden) })),
    }))
    .filter((g) => g.items.length)
    .slice(0, 2),
)
const sportsOpen = ref(true)

function toggleBook(id: string, on: boolean) {
  // Choosing one makes its page (see the store). Unchoosing asks whether to delete it.
  const page = on ? undefined : draft.sportsbookPage(id)
  if (page) {
    if (window.confirm(`Also delete the “${page.name}” page (${page.slug})?`)) {
      draft.removePage(page.id)
    } else {
      page.sportsbook = undefined // keep it as an ordinary page
    }
  }
  const rest = sports.value.books.filter((x) => x !== id)
  // Keep the list in SPORTSBOOKS order.
  draft.sports.books = SPORTSBOOKS.map((b) => b.id).filter(
    (x) => rest.includes(x) || (on && x === id),
  )
}
</script>

<template>
  <div class="sports-view">
    <section class="settings" aria-label="Sports settings">
      <div class="master">
        <span class="master-text">
          <strong>Sports on your site</strong>
          <span
            >Shows the Sports section in your menu and lets players bet. Switch off to hide it
            everywhere.</span
          >
        </span>
        <label class="switch" :class="{ on: sports.on }">
          {{ sports.on ? 'On' : 'Off' }}
          <input
            v-model="draft.sports.on"
            type="checkbox"
            role="switch"
            aria-label="Show Sports on your site"
          />
          <span class="track" aria-hidden="true"><span class="knob" /></span>
        </label>
      </div>

      <fieldset class="books" :class="{ dim: !sports.on }" :disabled="!sports.on">
        <legend>Choose your sportsbooks</legend>
        <p class="muted">
          Pick one or more. Their odds, markets and bet slips power your Sports pages.
          <strong class="chosen">{{ sports.books.length }} chosen</strong>
        </p>
        <div class="book-grid">
          <label
            v-for="b in SPORTSBOOKS"
            :key="b.id"
            class="book"
            :class="{ selected: sports.books.includes(b.id) }"
          >
            <input
              type="checkbox"
              :checked="sports.books.includes(b.id)"
              :aria-label="`Use ${b.name}`"
              @change="toggleBook(b.id, ($event.target as HTMLInputElement).checked)"
            />
            <span class="book-top">
              <span class="mark" :style="{ background: b.tile }" aria-hidden="true">{{
                b.mark
              }}</span>
              <span class="tickbox" aria-hidden="true"
                ><AppIcon name="check" :size="14" :stroke-width="3"
              /></span>
            </span>
            <span class="book-text">
              <strong>{{ b.name }}</strong>
              <small>Sportsbook provider</small>
            </span>
            <span class="status">{{ sports.books.includes(b.id) ? 'Selected' : 'Select' }}</span>
            <span v-if="draft.sportsbookPage(b.id)" class="page-note"
              >Page: {{ draft.sportsbookPage(b.id)!.slug }}</span
            >
          </label>
        </div>
        <p v-if="noBooks" class="warn">
          No sportsbook chosen yet. Players see Demo Sports with sample matches until you pick one,
          so the page is never blank.
        </p>
      </fieldset>

      <section v-if="sports.on" class="page-preview" aria-label="Sports page preview">
        <div class="preview-head">
          <h3>Sports page preview</h3>
          <span class="muted small">Sample matches and odds, for layout only</span>
        </div>
        <SportsSample :books="previewBooks" />
      </section>
    </section>

    <aside class="preview" aria-label="Sports preview">
      <div>
        <p class="eyebrow">On your site</p>
        <h2>Sidebar menu preview</h2>
        <p class="muted">
          How your site's left navigation looks. Click Sports to open it: each sportsbook you pick
          becomes a sub-item.
        </p>
      </div>
      <div class="side">
        <div v-for="g in previewGroups" :key="g.id" class="side-card">
          <template v-for="i in g.items" :key="i.id">
            <template v-if="draft.isSportsItem(i)">
              <button
                v-if="sports.on"
                type="button"
                class="side-item sports"
                :class="{ open: sportsOpen }"
                :aria-expanded="sportsOpen"
                @click="sportsOpen = !sportsOpen"
              >
                <AppIcon v-if="i.icon" :name="i.icon" :size="16" class="side-icon" />
                <span class="side-label">{{ i.label }}</span>
                <AppIcon
                  name="chevronDown"
                  :size="13"
                  class="side-chev"
                  :class="{ turned: sportsOpen }"
                />
              </button>
              <template v-if="sports.on && sportsOpen">
                <span v-for="k in i.kids" :key="k.id" class="side-kid">
                  <i class="kid-mark" :style="{ background: k.tile }" aria-hidden="true">{{
                    k.mark
                  }}</i>
                  {{ k.label }}
                  <em v-if="k.id.endsWith('-demo')" class="sample-tag">Sample</em>
                </span>
              </template>
            </template>
            <span v-else class="side-item">
              <AppIcon v-if="i.icon" :name="i.icon" :size="16" class="side-icon" />
              <span class="side-label">{{ i.label }}</span>
              <AppIcon v-if="i.kids.length" name="chevronDown" :size="13" class="side-chev" />
            </span>
          </template>
        </div>
        <p v-if="!sports.on" class="off-note">Sports is hidden, so it's left out of the menu.</p>
      </div>
      <dl class="summary">
        <div>
          <dt>Sportsbooks</dt>
          <dd>{{ sports.books.length ? sportsbooksLabel(sports.books) : 'None' }}</dd>
        </div>
      </dl>
      <p class="muted small">Sportsbook changes take effect for players after you save.</p>
    </aside>
  </div>
</template>

<style scoped>
.sports-view {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  min-height: 0;
  background: var(--ed-canvas);
}

.settings {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
  min-height: 0;
  padding: 20px 24px 28px;
  overflow-y: auto;
}

.settings > *,
.preview > * {
  flex-shrink: 0;
}

.master {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
}

.master-text {
  display: grid;
  flex: 1;
  gap: 3px;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.master-text strong {
  color: var(--ed-text);
  font-size: 15px;
}

.muted {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.small {
  font-size: 12px;
}

.switch {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ed-text-soft);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.switch.on {
  color: var(--ed-primary);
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

.books {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.books.dim {
  opacity: 0.45;
}

legend {
  padding: 0 0 4px;
  font-size: 15px;
  font-weight: 600;
}

.chosen {
  margin-left: 6px;
  color: var(--ed-primary);
  font-weight: 600;
}

.book-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
}

.book {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
  cursor: pointer;
}

.book.selected {
  padding: 17px;
  border: 2px solid var(--ed-primary);
  background: var(--ed-primary-soft);
}

.book input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.book:focus-within {
  outline: 2px solid var(--ed-primary);
  outline-offset: 2px;
}

.book-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.mark {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border-radius: 12px;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
}

.tickbox {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border: 2px solid var(--ed-border-strong);
  border-radius: 6px;
  color: transparent;
}

.selected .tickbox {
  border-color: var(--ed-primary);
  background: var(--ed-primary);
  color: #fff;
}

.book-text {
  display: grid;
  gap: 4px;
}

.book-text strong {
  font-size: 16px;
  font-weight: 600;
}

.book-text small {
  color: var(--ed-text-soft);
  font-size: 12px;
}

.status {
  color: var(--ed-muted);
  font-size: 12px;
  font-weight: 600;
}

.page-note {
  margin-top: -8px;
  color: var(--ed-text-soft);
  font-size: 12px;
}

.selected .status {
  color: var(--ed-primary);
}

.warn {
  margin: 0;
  color: var(--ed-warn-text);
  font-size: 13px;
}

/* ---- Preview: the site's own dark sidebar ---- */
.preview {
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

.preview h2 {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 600;
}

.side {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  border: 1px solid #334155;
  border-radius: 14px;
  background: #0f172a;
}

.side-card {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 6px;
  border-radius: 12px;
  background: #131c2e;
}

.side-item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 38px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: #fff;
  font: inherit;
  font-size: 13px;
  text-align: left;
}

.side-item.sports {
  font-weight: 600;
  cursor: pointer;
}

.side-item.sports.open,
.side-item.sports:hover {
  background: #1e293b;
}

.side-label {
  flex: 1;
}

.side-icon {
  color: #4ade80;
}

.side-chev {
  color: #94a3b8;
}

.side-chev.turned {
  transform: rotate(180deg);
}

.side-kid {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 34px;
  padding: 0 10px 0 36px;
  color: #cbd5e1;
  font-size: 12px;
}

.kid-mark {
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 5px;
  color: #fff;
  font-size: 8px;
  font-style: normal;
  font-weight: 700;
}

.page-preview {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.preview-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.preview-head h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.sample-tag {
  padding: 1px 6px;
  border-radius: 999px;
  background: #334155;
  color: #e2e8f0;
  font-size: 10px;
  font-style: normal;
  font-weight: 700;
  text-transform: uppercase;
}

.kid-warn {
  padding: 6px 10px 8px 36px;
  color: #fcd34d;
  font-size: 12px;
}

.off-note {
  margin: 0;
  padding: 2px 6px;
  color: #94a3b8;
  font-size: 12px;
}

.summary {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 12px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-sidebar);
  font-size: 13px;
}

.summary div {
  display: flex;
  justify-content: space-between;
}

.summary dt {
  color: var(--ed-text-soft);
}

.summary dd {
  margin: 0;
}

@media (max-width: 900px) {
  .sports-view {
    grid-template-columns: minmax(0, 1fr);
    overflow-y: auto;
  }

  .settings,
  .preview {
    overflow: visible;
  }

  .preview {
    border-top: 1px solid var(--ed-border);
    border-left: 0;
  }
}
</style>

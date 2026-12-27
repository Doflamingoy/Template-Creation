<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import ImageField from './ImageField.vue'
import { moveItem, slugify, type Block } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

type DetailBlock = Extract<Block, { type: 'promoDetail' }>

// A promotion's detail page: its address, the banner, the condition tables, the notes and
// the button. The page belongs to a card on the Promotions page; renaming the card renames
// it, and deleting the card deletes it.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
const block = computed(() => draft.blockById(props.blockId) as DetailBlock)
const d = computed(() => block.value.detail)
const page = computed(() => draft.pages.find((p) => p.blocks.some((b) => b.id === props.blockId))!)

/** The card this page belongs to, and the Promotions page it's on. */
const owner = computed(() => {
  for (const p of draft.pages) {
    for (const b of p.blocks) {
      if (b.type !== 'promotions') continue
      const promo = b.promotions.content.promos.find((x) => x.id === block.value.promoId)
      if (promo) return { promo, page: p, blockId: b.id }
    }
  }
  return null
})

/** A new address moves the page, and every link to it with it. */
function setAddress(value: string) {
  const to = slugify(value.replace(/^\/+/, '')) || page.value.slug
  if (to !== page.value.slug && !draft.isSlugTaken(to)) draft.renameSlug(page.value.slug, to)
}

function openCard() {
  const o = owner.value
  if (!o) return
  draft.openPage(o.page.id)
  draft.select(o.blockId)
  draft.promoFocus = 'list'
  draft.promoOpenId = o.promo.id
}

function addTable() {
  d.value.tables.push({ title: 'New table', head: 'Details', rows: [{ k: 'Item', v: 'Value' }] })
}
</script>

<template>
  <div class="cms-form">
    <div class="panel fields">
      <h3>Page</h3>
      <FieldInput v-model="page.name" label="Page title" />
      <FieldInput
        :model-value="page.slug"
        label="Address"
        hint="Under /promotions/, so it's in the Promotions page category."
        @change="setAddress(($event.target as HTMLInputElement).value)"
      />
      <p v-if="owner" class="note">
        For the <strong>{{ owner.promo.title }}</strong> card on {{ owner.page.name }}. Its button
        opens this page.
        <button type="button" class="link-btn" @click="openCard">Edit the card</button>
      </p>
      <p v-else class="note warn">This page's card was deleted, so nothing links here.</p>
    </div>

    <div class="panel fields">
      <h3>Banner</h3>
      <FieldInput v-model="d.title" label="Title" />
      <FieldInput v-model="d.subtitle" label="Subtitle" multiline />
      <ImageField
        v-model="d.image"
        label="Artwork"
        picker-title="Choose the promotion artwork"
        :min-width="800"
      />
      <div class="color-row">
        <label class="swatch" :style="{ background: d.color }">
          <span class="visually-hidden">Banner color</span>
          <input v-model="d.color" type="color" />
        </label>
        <span class="note">Banner color behind the artwork</span>
      </div>
      <FieldInput v-model="d.back" label="Back link" />
    </div>

    <div class="panel fields">
      <h3>Conditions</h3>
      <div v-for="(t, ti) in d.tables" :key="ti" class="card">
        <div class="card-head">
          <label class="grow">
            <span class="visually-hidden">Table title</span>
            <input v-model="t.title" type="text" class="name-input" />
          </label>
          <button
            type="button"
            class="icon-btn"
            :aria-label="`Move ${t.title} up`"
            :disabled="ti === 0"
            @click="moveItem(d.tables, ti, -1)"
          >
            <AppIcon name="arrowUp" :size="14" />
          </button>
          <button
            type="button"
            class="remove"
            :aria-label="`Remove ${t.title}`"
            @click="d.tables.splice(ti, 1)"
          >
            <AppIcon name="close" :size="14" />
          </button>
        </div>
        <FieldInput v-model="t.head" label="Value column heading" />
        <div v-for="(r, ri) in t.rows" :key="ri" class="row">
          <label class="grow">
            <span class="visually-hidden">Category</span>
            <input v-model="r.k" type="text" />
          </label>
          <label class="grow">
            <span class="visually-hidden">{{ t.head }}</span>
            <input v-model="r.v" type="text" />
          </label>
          <button
            type="button"
            class="remove"
            :aria-label="`Remove ${r.k}`"
            @click="t.rows.splice(ri, 1)"
          >
            <AppIcon name="close" :size="14" />
          </button>
        </div>
        <button type="button" class="add" @click="t.rows.push({ k: 'New row', v: '' })">
          + Add row
        </button>
      </div>
      <button type="button" class="add" @click="addTable">+ Add table</button>
    </div>

    <div class="panel fields">
      <h3>Notes &amp; button</h3>
      <FieldInput v-model="d.notesTitle" label="Notes title" />
      <div v-for="(n, i) in d.notes" :key="i" class="row">
        <label class="grow">
          <span class="visually-hidden">Note {{ i + 1 }}</span>
          <input v-model="d.notes[i]" type="text" />
        </label>
        <button
          type="button"
          class="remove"
          :aria-label="`Remove note ${i + 1}`"
          @click="d.notes.splice(i, 1)"
        >
          <AppIcon name="close" :size="14" />
        </button>
      </div>
      <button type="button" class="add" @click="d.notes.push('New note')">+ Add note</button>
      <FieldInput v-model="d.btn" label="Button" hint="Leave empty to hide the button." />
    </div>
  </div>
</template>

<style scoped>
h3 {
  margin: 0;
}

.note {
  margin: 0;
  color: var(--ed-muted);
  font-size: 12px;
}

.note strong {
  color: var(--ed-text);
}

.note.warn {
  color: #b45309;
}

.link-btn {
  display: inline;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.card {
  display: grid;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
}

.card-head,
.row {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Positioned, so the visually-hidden labels inside stay with their row. */
.grow,
.swatch {
  position: relative;
}

.grow {
  flex: 1;
  min-width: 0;
}

.grow input {
  width: 100%;
  height: 36px;
  box-sizing: border-box;
  padding: 0 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
}

.name-input {
  font-weight: 600;
}

.remove,
.icon-btn {
  display: grid;
  width: 30px;
  height: 34px;
  flex-shrink: 0;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.remove {
  color: var(--ed-danger);
}

.remove:hover,
.icon-btn:hover:not(:disabled) {
  background: var(--ed-hover);
}

.icon-btn:disabled {
  color: var(--ed-border-strong);
  cursor: default;
}

.color-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.swatch {
  display: block;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border: 2px solid var(--ed-border-strong);
  border-radius: 8px;
  cursor: pointer;
}

.swatch input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.add {
  height: 38px;
  border: 1px dashed var(--ed-border-strong);
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>

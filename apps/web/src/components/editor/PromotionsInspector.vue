<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import ImageField from './ImageField.vue'
import { moveItem, slugify, type Block } from '@/lib/pageDraft'
import {
  PROMO_CATEGORIES,
  PROMO_SECTION_NAMES,
  PROMO_STATUS,
  makePromotion,
  type PromoSection,
  type PromoStatus,
} from '@/lib/promotions'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

type PromotionsBlock = Extract<Block, { type: 'promotions' }>

// Promotions page settings: Page settings (title, address, menu link, Archived tab), then
// its sections: hide or reorder them, and pick one (here or in the preview) to edit it.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
const block = computed(() => draft.blockById(props.blockId) as PromotionsBlock)
const settings = computed(() => block.value.promotions)
const c = computed(() => settings.value.content)
const page = computed(() => draft.pages.find((p) => p.blocks.some((b) => b.id === props.blockId))!)

/** The section being edited; none = Page settings. */
const picked = computed(() => draft.promoFocus)

// ---- Page settings ----

/** A new address moves the page, and every link to it with it. */
function setAddress(value: string) {
  const to = slugify(value.replace(/^\/+/, '')) || page.value.slug
  if (to !== page.value.slug && !draft.isSlugTaken(to)) draft.renameSlug(page.value.slug, to)
}

/** The left navigation item opening this page, or the one called Promotions. */
const navItem = computed(() => {
  const items = draft.siteLayout.menu.flatMap((g) => g.items)
  return (
    items.find((i) => i.url === page.value.slug) ??
    items.find((i) => i.label.trim().toLowerCase() === 'promotions')
  )
})

/** Showing the link points it at this page; hiding keeps it, just out of the menu. */
function setInNav(on: boolean) {
  const item = navItem.value
  if (!item) return
  item.hidden = !on
  if (on) item.url = page.value.slug
}

// ---- Sections ----

function toggleSection(id: PromoSection) {
  const h = settings.value.hidden
  settings.value.hidden = h.includes(id) ? h.filter((x) => x !== id) : [...h, id]
}

// ---- Promotions ----

function addPromotion() {
  const p = makePromotion()
  c.value.promos.unshift(p)
  draft.promoOpenId = p.id
}

function removePromotion(i: number) {
  const [gone] = c.value.promos.splice(i, 1)
  if (gone && draft.promoOpenId === gone.id) draft.promoOpenId = null
}

function toggleOpen(id: string) {
  draft.promoOpenId = draft.promoOpenId === id ? null : id
}

const STATUSES = Object.keys(PROMO_STATUS) as PromoStatus[]
const latestCount = computed(() => c.value.promos.filter((p) => p.status !== 'archived').length)
const archivedCount = computed(() => c.value.promos.length - latestCount.value)
</script>

<template>
  <div class="cms-form">
    <div class="panel">
      <button
        type="button"
        class="page-btn"
        :aria-pressed="picked === null"
        @click="draft.promoFocus = null"
      >
        <AppIcon name="file" :size="16" /> Page settings
      </button>

      <h3 class="sections-title">Sections</h3>
      <p class="note">Pick a section to edit its content. Hide or reorder with the buttons.</p>
      <ol class="sections">
        <li
          v-for="(id, i) in settings.order"
          :key="id"
          :class="{ off: settings.hidden.includes(id), picked: picked === id }"
        >
          <button
            type="button"
            class="name"
            :aria-pressed="picked === id"
            @click="draft.promoFocus = id"
          >
            <span class="num">{{ i + 1 }}</span
            >{{ PROMO_SECTION_NAMES[id] }}
          </button>
          <button
            type="button"
            :class="{ warn: settings.hidden.includes(id) }"
            :aria-label="`${settings.hidden.includes(id) ? 'Show' : 'Hide'} ${PROMO_SECTION_NAMES[id]}`"
            @click="toggleSection(id)"
          >
            <AppIcon :name="settings.hidden.includes(id) ? 'eyeOff' : 'eye'" :size="15" />
          </button>
          <button
            type="button"
            :aria-label="`Move ${PROMO_SECTION_NAMES[id]} up`"
            :disabled="i === 0"
            @click="moveItem(settings.order, i, -1)"
          >
            <AppIcon name="arrowUp" :size="14" />
          </button>
          <button
            type="button"
            :aria-label="`Move ${PROMO_SECTION_NAMES[id]} down`"
            :disabled="i === settings.order.length - 1"
            @click="moveItem(settings.order, i, 1)"
          >
            <AppIcon name="arrowDown" :size="14" />
          </button>
        </li>
      </ol>
      <p class="count">{{ latestCount }} latest · {{ archivedCount }} archived</p>
    </div>

    <!-- Edit content -->
    <div class="panel fields edit">
      <span class="eyebrow">Edit content</span>
      <h3>{{ picked ? PROMO_SECTION_NAMES[picked] : 'Page settings' }}</h3>
      <p class="note">
        Changes show in the preview as you type. Text in [brackets] is a placeholder for your own
        offers.
      </p>

      <template v-if="picked === null">
        <FieldInput v-model="page.name" label="Page title" />
        <FieldInput
          :model-value="page.slug"
          label="Address"
          hint="Links to this page move with it."
          @change="setAddress(($event.target as HTMLInputElement).value)"
        />
        <label class="check">
          <input
            type="checkbox"
            :checked="!!navItem && !navItem.hidden"
            :disabled="!navItem"
            @change="setInNav(($event.target as HTMLInputElement).checked)"
          />
          Show in left navigation
        </label>
        <label class="check">
          <input v-model="settings.showArchived" type="checkbox" />
          Show the Archived tab
        </label>
      </template>

      <template v-else-if="picked === 'list'">
        <div
          v-for="(p, i) in c.promos"
          :key="p.id"
          class="promo"
          :class="{ open: draft.promoOpenId === p.id }"
        >
          <div class="promo-head">
            <button
              type="button"
              class="promo-name"
              :aria-expanded="draft.promoOpenId === p.id"
              @click="toggleOpen(p.id)"
            >
              <span class="dot" :style="{ background: p.color }" aria-hidden="true" />
              <span class="title">{{ p.title }}</span>
              <span class="status" :class="p.status">{{ PROMO_STATUS[p.status].label }}</span>
            </button>
            <button
              type="button"
              class="icon-btn"
              :aria-label="`Move ${p.title} up`"
              :disabled="i === 0"
              @click="moveItem(c.promos, i, -1)"
            >
              <AppIcon name="arrowUp" :size="14" />
            </button>
            <button
              type="button"
              class="icon-btn"
              :aria-label="`Move ${p.title} down`"
              :disabled="i === c.promos.length - 1"
              @click="moveItem(c.promos, i, 1)"
            >
              <AppIcon name="arrowDown" :size="14" />
            </button>
          </div>
          <div v-if="draft.promoOpenId === p.id" class="promo-fields">
            <FieldInput v-model="p.title" label="Title" />
            <FieldInput v-model="p.text" label="Short description" multiline />
            <div class="two">
              <label class="select-field">
                <span>Status</span>
                <select v-model="p.status">
                  <option v-for="st in STATUSES" :key="st" :value="st">
                    {{ PROMO_STATUS[st].label }}
                  </option>
                </select>
              </label>
              <label class="select-field">
                <span>Type</span>
                <select v-model="p.cat">
                  <option v-for="k in PROMO_CATEGORIES" :key="k" :value="k">{{ k }}</option>
                </select>
              </label>
            </div>
            <FieldInput v-if="p.status === 'available'" v-model="p.btn" label="Button" />
            <template v-else-if="p.status === 'progress'">
              <div class="two">
                <label class="select-field">
                  <span>Sample %</span>
                  <input v-model.number="p.progress" type="number" min="0" max="100" />
                </label>
                <FieldInput v-model="p.progressLabel" label="Progress label" />
              </div>
              <FieldInput v-model="p.progressBtn" label="Button" />
            </template>
            <FieldInput v-else v-model="p.ends" label="Ended note" />
            <ImageField
              v-model="p.image"
              label="Card image"
              picker-title="Choose the card image"
              :min-width="400"
            />
            <div class="color-row">
              <label class="swatch" :style="{ background: p.color }">
                <span class="visually-hidden">Card color</span>
                <input v-model="p.color" type="color" />
              </label>
              <span class="note">Card color until you choose an image</span>
            </div>
            <button type="button" class="delete" @click="removePromotion(i)">
              Delete promotion
            </button>
          </div>
        </div>
        <button type="button" class="add" @click="addPromotion">+ Add promotion</button>
      </template>

      <template v-else-if="picked === 'how'">
        <FieldInput v-model="c.howTitle" label="Section title" />
        <div v-for="(st, i) in c.steps" :key="i" class="card">
          <div class="card-head">
            <span class="step-n" aria-hidden="true">{{ i + 1 }}</span>
            <label class="grow">
              <span class="visually-hidden">Step title</span>
              <input v-model="st.title" type="text" class="name-input" />
            </label>
            <button
              type="button"
              class="remove"
              :aria-label="`Remove step ${i + 1}`"
              @click="c.steps.splice(i, 1)"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </div>
          <FieldInput v-model="st.body" label="Step text" multiline />
        </div>
        <button
          type="button"
          class="add"
          @click="c.steps.push({ title: 'New step', body: 'Describe this step.' })"
        >
          + Add step
        </button>
      </template>

      <template v-else-if="picked === 'terms'">
        <FieldInput v-model="c.terms.title" label="Title" />
        <FieldInput v-model="c.terms.body" label="Text" multiline />
        <FieldInput v-model="c.terms.link" label="Link text" />
      </template>
    </div>
  </div>
</template>

<style scoped>
.page-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 42px;
  margin-bottom: 14px;
  padding: 0 12px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.page-btn[aria-pressed='true'] {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
}

.sections-title {
  margin-bottom: 4px;
}

.eyebrow {
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.edit h3 {
  margin: 0;
}

.check {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 36px;
  color: var(--ed-text);
  font-size: 13px;
  cursor: pointer;
}

.check input {
  width: 18px;
  height: 18px;
  accent-color: var(--ed-primary);
}

.note {
  margin: 0 0 10px;
  color: var(--ed-muted);
  font-size: 12px;
}

.edit .note,
.color-row .note {
  margin: 0;
}

.count {
  margin: 10px 0 0;
  padding: 10px 12px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  color: var(--ed-muted);
  font-size: 12px;
}

.sections {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sections li {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 44px;
  padding: 0 4px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
}

.sections li.off {
  opacity: 0.5;
}

.sections li.picked {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
}

.sections button,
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

.icon-btn {
  width: 26px;
}

.sections button:hover:not(:disabled),
.remove:hover:not(:disabled),
.icon-btn:hover:not(:disabled) {
  background: var(--ed-hover);
}

.sections button:disabled,
.remove:disabled,
.icon-btn:disabled {
  color: var(--ed-border-strong);
  cursor: default;
}

.sections button.warn {
  color: #d97706;
}

.remove {
  color: var(--ed-danger);
}

.sections .name {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  width: auto;
  min-width: 0;
  padding: 0 6px;
  overflow: hidden;
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
}

.num {
  width: 16px;
  color: var(--ed-muted);
  font-size: 11px;
}

/* ---- Promotions ---- */
.promo {
  border: 1px solid var(--ed-border);
  border-radius: 12px;
}

.promo.open {
  border-color: var(--ed-primary);
}

.promo-head {
  display: flex;
  align-items: center;
  gap: 2px;
  min-height: 46px;
  padding: 0 4px 0 6px;
}

.promo-name {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  min-width: 0;
  height: 44px;
  padding: 0 4px;
  border: 0;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.dot {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  border-radius: 6px;
}

.promo-name .title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status {
  flex-shrink: 0;
  padding: 2px 6px;
  border-radius: 5px;
  background: #ccfbf1;
  color: #115e59;
  font-size: 10px;
  font-weight: 700;
}

.status.progress {
  background: #ffedd5;
  color: #9a3412;
}

.status.archived {
  background: #e2e8f0;
  color: #334155;
}

.promo-fields {
  display: grid;
  gap: 10px;
  padding: 4px 12px 12px;
}

.two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  align-items: end;
}

.select-field {
  display: grid;
  gap: 6px;
  color: var(--ed-text-soft);
  font-size: 13px;
  font-weight: 500;
}

.select-field select,
.select-field input {
  height: 38px;
  box-sizing: border-box;
  padding: 0 8px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
}

.color-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.delete {
  justify-self: start;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--ed-danger);
  border-radius: 8px;
  background: none;
  color: var(--ed-danger);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

/* ---- Steps ---- */
.card {
  display: grid;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
}

.card-head {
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

.card input[type='text'] {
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

.step-n {
  display: grid;
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  place-items: center;
  border-radius: 50%;
  background: #4ade80;
  color: #052e16;
  font-size: 12px;
  font-weight: 800;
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

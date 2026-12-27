<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import { moveItem, slugify, type Block } from '@/lib/pageDraft'
import { MAX_TIERS, MIN_TIERS, VIP_SECTION_NAMES, type VipSection } from '@/lib/vip'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

type VipBlock = Extract<Block, { type: 'vip' }>

// VIP Club page settings: Page settings (title, address, where it's linked from), then its
// sections: hide or reorder them, and pick one (here or in the preview) to edit its content.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
const block = computed(() => draft.blockById(props.blockId) as VipBlock)
const vip = computed(() => block.value.vip)
const c = computed(() => vip.value.content)
const page = computed(() => draft.pages.find((p) => p.blocks.some((b) => b.id === props.blockId))!)

/** The section being edited; none = Page settings. */
const picked = computed(() => draft.vipFocus)

// ---- Page settings ----

/** A new address moves the page, and every link to it with it. */
function setAddress(value: string) {
  const to = slugify(value.replace(/^\/+/, '')) || page.value.slug
  if (to !== page.value.slug && !draft.isSlugTaken(to)) draft.renameSlug(page.value.slug, to)
}

/** The item linking to this page in a menu, or the one called VIP Club. */
function linkIn<T extends { url: string; label: string; hidden?: boolean }>(items: T[]) {
  return (
    items.find((i) => i.url === page.value.slug) ??
    items.find((i) => i.label.trim().toLowerCase() === 'vip club')
  )
}
const navItem = computed(() => linkIn(draft.siteLayout.menu.flatMap((g) => g.items)))
const userItem = computed(() => linkIn(draft.siteLayout.userMenu.items))
const isLinked = (item: { url: string; hidden?: boolean } | undefined) =>
  !!item && !item.hidden && item.url === page.value.slug

/** Showing a link points it at this page; hiding keeps it, just out of the menu. */
function setLinked(item: { url: string; hidden?: boolean } | undefined, on: boolean) {
  if (!item) return
  item.hidden = !on
  if (on) item.url = page.value.slug
}

// ---- Sections ----

function toggleSection(id: VipSection) {
  const h = vip.value.hidden
  vip.value.hidden = h.includes(id) ? h.filter((x) => x !== id) : [...h, id]
}

// ---- Levels: at least two, at most six; benefits and the sample level stay in range ----

function addTier() {
  if (c.value.tiers.length >= MAX_TIERS) return
  c.value.tiers.push({
    name: 'New level',
    color: '#94a3b8',
    from: 'From [points] points',
    perks: 'Everything in the level before',
  })
}

function removeTier(i: number) {
  if (c.value.tiers.length <= MIN_TIERS) return
  c.value.tiers.splice(i, 1)
  const last = c.value.tiers.length - 1
  for (const b of c.value.benefits) if (b.from > last) b.from = last
  if (c.value.level.idx > last) c.value.level.idx = last
}
</script>

<template>
  <div class="cms-form">
    <div class="panel">
      <button
        type="button"
        class="page-btn"
        :aria-pressed="picked === null"
        @click="draft.vipFocus = null"
      >
        <AppIcon name="file" :size="16" /> Page settings
      </button>

      <h3 class="sections-title">Sections</h3>
      <p class="note">Pick a section to edit its content. Hide or reorder with the buttons.</p>
      <ol class="sections">
        <li
          v-for="(id, i) in vip.order"
          :key="id"
          :class="{ off: vip.hidden.includes(id), picked: picked === id }"
        >
          <button
            type="button"
            class="name"
            :aria-pressed="picked === id"
            @click="draft.vipFocus = id"
          >
            <span class="num">{{ i + 1 }}</span
            >{{ VIP_SECTION_NAMES[id] }}
          </button>
          <button
            type="button"
            :class="{ warn: vip.hidden.includes(id) }"
            :aria-label="`${vip.hidden.includes(id) ? 'Show' : 'Hide'} ${VIP_SECTION_NAMES[id]}`"
            @click="toggleSection(id)"
          >
            <AppIcon :name="vip.hidden.includes(id) ? 'eyeOff' : 'eye'" :size="15" />
          </button>
          <button
            type="button"
            :aria-label="`Move ${VIP_SECTION_NAMES[id]} up`"
            :disabled="i === 0"
            @click="moveItem(vip.order, i, -1)"
          >
            <AppIcon name="arrowUp" :size="14" />
          </button>
          <button
            type="button"
            :aria-label="`Move ${VIP_SECTION_NAMES[id]} down`"
            :disabled="i === vip.order.length - 1"
            @click="moveItem(vip.order, i, 1)"
          >
            <AppIcon name="arrowDown" :size="14" />
          </button>
        </li>
      </ol>
    </div>

    <!-- Edit content -->
    <div class="panel fields edit">
      <span class="eyebrow">Edit content</span>
      <h3>{{ picked ? VIP_SECTION_NAMES[picked] : 'Page settings' }}</h3>
      <p class="note">
        Changes show in the preview as you type. Text in [brackets] is a placeholder for your own
        rewards and rules.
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
            :checked="isLinked(navItem)"
            :disabled="!navItem"
            @change="setLinked(navItem, ($event.target as HTMLInputElement).checked)"
          />
          Show in left navigation
        </label>
        <label class="check">
          <input
            type="checkbox"
            :checked="isLinked(userItem)"
            :disabled="!userItem"
            @change="setLinked(userItem, ($event.target as HTMLInputElement).checked)"
          />
          Show in User Menu
        </label>
      </template>

      <template v-else-if="picked === 'hero'">
        <FieldInput v-model="c.hero.eyebrow" label="Small label" />
        <FieldInput v-model="c.hero.title" label="Headline" />
        <FieldInput v-model="c.hero.sub" label="Text" multiline />
        <FieldInput v-model="c.hero.btn1" label="Main button" />
        <FieldInput v-model="c.hero.btn2" label="Second button" />
      </template>

      <template v-else-if="picked === 'level'">
        <FieldInput v-model="c.level.title" label="Level line" />
        <FieldInput v-model="c.level.next" label="Progress line" />
        <FieldInput v-model="c.level.note" label="Small note" multiline />
        <label class="select-field">
          <span>Sample level shown in the preview</span>
          <select v-model.number="c.level.idx">
            <option v-for="(t, i) in c.tiers" :key="i" :value="i">{{ t.name }}</option>
          </select>
        </label>
      </template>

      <template v-else-if="picked === 'tiers'">
        <FieldInput v-model="c.tiersTitle" label="Section title" />
        <div v-for="(t, i) in c.tiers" :key="i" class="card">
          <div class="card-head">
            <label class="swatch" :style="{ background: t.color }">
              <span class="visually-hidden">{{ t.name }} color</span>
              <input v-model="t.color" type="color" />
            </label>
            <label class="grow">
              <span class="visually-hidden">Level name</span>
              <input v-model="t.name" type="text" class="name-input" />
            </label>
            <button
              type="button"
              class="remove"
              :aria-label="`Remove ${t.name}`"
              :disabled="c.tiers.length <= MIN_TIERS"
              @click="removeTier(i)"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </div>
          <FieldInput v-model="t.from" label="How to reach it" />
          <FieldInput v-model="t.perks" label="Rewards, one per line" multiline />
        </div>
        <button type="button" class="add" :disabled="c.tiers.length >= MAX_TIERS" @click="addTier">
          + Add level
        </button>
      </template>

      <template v-else-if="picked === 'benefits'">
        <FieldInput v-model="c.benefitsTitle" label="Section title" />
        <p class="note">Each benefit is ticked from the level you pick and every level above it.</p>
        <div v-for="(b, i) in c.benefits" :key="i" class="benefit">
          <label class="grow">
            <span class="visually-hidden">Benefit</span>
            <input v-model="b.label" type="text" />
          </label>
          <label class="from">
            <span class="visually-hidden">From level</span>
            <select v-model.number="b.from">
              <option v-for="(t, ti) in c.tiers" :key="ti" :value="ti">From {{ t.name }}</option>
            </select>
          </label>
          <button
            type="button"
            class="remove"
            :aria-label="`Remove ${b.label}`"
            @click="c.benefits.splice(i, 1)"
          >
            <AppIcon name="close" :size="14" />
          </button>
        </div>
        <button
          type="button"
          class="add"
          @click="c.benefits.push({ label: 'New benefit', from: 0 })"
        >
          + Add benefit
        </button>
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

      <template v-else-if="picked === 'faq'">
        <FieldInput v-model="c.faqTitle" label="Section title" />
        <div v-for="(f, i) in c.faqs" :key="i" class="card">
          <div class="card-head">
            <label class="grow">
              <span class="visually-hidden">Question</span>
              <input v-model="f.q" type="text" class="name-input" />
            </label>
            <button
              type="button"
              class="remove"
              aria-label="Remove question"
              @click="c.faqs.splice(i, 1)"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </div>
          <FieldInput v-model="f.a" label="Answer" multiline />
        </div>
        <button
          type="button"
          class="add"
          @click="c.faqs.push({ q: 'New question', a: 'Write the answer here.' })"
        >
          + Add question
        </button>
      </template>

      <template v-else-if="picked === 'cta'">
        <FieldInput v-model="c.cta.title" label="Headline" />
        <FieldInput v-model="c.cta.sub" label="Text" multiline />
        <FieldInput v-model="c.cta.btn" label="Button" />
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

.edit .note {
  margin: 0;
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
.remove {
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

.sections button:hover:not(:disabled),
.remove:hover:not(:disabled) {
  background: var(--ed-hover);
}

.sections button:disabled,
.remove:disabled {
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

/* ---- Lists of things: levels, steps, questions ---- */
.card {
  display: grid;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
}

.card-head,
.benefit {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Positioned, so the visually-hidden labels inside stay with their row. */
.grow,
.from {
  position: relative;
}

.grow {
  flex: 1;
  min-width: 0;
}

.card input[type='text'],
.benefit input,
.benefit select {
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

.from {
  flex-shrink: 0;
  width: 108px;
}

.benefit select {
  padding: 0 6px;
  font-size: 12px;
}

.swatch {
  position: relative;
  display: block;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border: 2px solid var(--ed-border-strong);
  border-radius: 50%;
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

.add:disabled {
  color: var(--ed-muted);
  cursor: default;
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

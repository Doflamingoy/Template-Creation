<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import ImageField from './ImageField.vue'
import { moveItem, slugify, type Block } from '@/lib/pageDraft'
import { AFF_AUDIENCE, AFF_SECTION_NAMES, type AffSection } from '@/lib/affiliate'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

type AffiliateBlock = Extract<Block, { type: 'affiliate' }>

// Affiliate page settings: Page settings (title, address, menu link, which view the preview
// shows), then its sections: hide or reorder them, and pick one to edit its content.
// Picking a section only signed-in players see switches the preview to that view.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
const block = computed(() => draft.blockById(props.blockId) as AffiliateBlock)
const settings = computed(() => block.value.affiliate)
const c = computed(() => settings.value.content)
const page = computed(() => draft.pages.find((p) => p.blocks.some((b) => b.id === props.blockId))!)

/** The section being edited; none = Page settings. */
const picked = computed(() => draft.affFocus)

const AUDIENCE_LABEL = { in: 'Signed in', out: 'Signed out' } as const

function pick(id: AffSection) {
  draft.affFocus = id
  const audience = AFF_AUDIENCE[id]
  if (audience !== 'all') draft.affSignedIn = audience === 'in'
}

// ---- Page settings ----

/** A new address moves the page, and every link to it with it. */
function setAddress(value: string) {
  const to = slugify(value.replace(/^\/+/, '')) || page.value.slug
  if (to !== page.value.slug && !draft.isSlugTaken(to)) draft.renameSlug(page.value.slug, to)
}

/** The left navigation item opening this page, or the one called Affiliate. */
const navItem = computed(() => {
  const items = draft.siteLayout.menu.flatMap((g) => g.items)
  return (
    items.find((i) => i.url === page.value.slug) ??
    items.find((i) => i.label.trim().toLowerCase() === 'affiliate')
  )
})

function setInNav(on: boolean) {
  const item = navItem.value
  if (!item) return
  item.hidden = !on
  if (on) item.url = page.value.slug
}

// ---- Sections ----

function toggleSection(id: AffSection) {
  const h = settings.value.hidden
  settings.value.hidden = h.includes(id) ? h.filter((x) => x !== id) : [...h, id]
}

const MAX_OFFERS = 4
function addOffer() {
  if (c.value.offers.length >= MAX_OFFERS) return
  c.value.offers.push({
    title: 'New offer',
    text: 'Describe the offer in one line.',
    btn: 'Learn More',
    image: '',
  })
}
</script>

<template>
  <div class="cms-form">
    <div class="panel">
      <button
        type="button"
        class="page-btn"
        :aria-pressed="picked === null"
        @click="draft.affFocus = null"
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
          <button type="button" class="name" :aria-pressed="picked === id" @click="pick(id)">
            <span class="num">{{ i + 1 }}</span>
            <span class="label">{{ AFF_SECTION_NAMES[id] }}</span>
            <span v-if="AFF_AUDIENCE[id] !== 'all'" class="aud" :class="AFF_AUDIENCE[id]">{{
              AUDIENCE_LABEL[AFF_AUDIENCE[id] as 'in' | 'out']
            }}</span>
          </button>
          <button
            type="button"
            :class="{ warn: settings.hidden.includes(id) }"
            :aria-label="`${settings.hidden.includes(id) ? 'Show' : 'Hide'} ${AFF_SECTION_NAMES[id]}`"
            @click="toggleSection(id)"
          >
            <AppIcon :name="settings.hidden.includes(id) ? 'eyeOff' : 'eye'" :size="15" />
          </button>
          <button
            type="button"
            :aria-label="`Move ${AFF_SECTION_NAMES[id]} up`"
            :disabled="i === 0"
            @click="moveItem(settings.order, i, -1)"
          >
            <AppIcon name="arrowUp" :size="14" />
          </button>
          <button
            type="button"
            :aria-label="`Move ${AFF_SECTION_NAMES[id]} down`"
            :disabled="i === settings.order.length - 1"
            @click="moveItem(settings.order, i, 1)"
          >
            <AppIcon name="arrowDown" :size="14" />
          </button>
        </li>
      </ol>
      <label class="check view">
        <input v-model="draft.affSignedIn" type="checkbox" />
        Preview as a signed-in player
      </label>
    </div>

    <!-- Edit content -->
    <div class="panel fields edit">
      <span class="eyebrow">Edit content</span>
      <h3>{{ picked ? AFF_SECTION_NAMES[picked] : 'Page settings' }}</h3>
      <p class="note">
        Changes show in the preview as you type. Sections marked Signed in only show to players who
        are signed in; their numbers are samples the platform replaces with each player's own.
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
      </template>

      <template v-else-if="picked === 'offers'">
        <div v-for="(o, i) in c.offers" :key="i" class="card">
          <div class="card-head">
            <strong class="grow">Card {{ i + 1 }}</strong>
            <button
              type="button"
              class="icon-btn"
              :aria-label="`Move card ${i + 1} up`"
              :disabled="i === 0"
              @click="moveItem(c.offers, i, -1)"
            >
              <AppIcon name="arrowUp" :size="14" />
            </button>
            <button
              type="button"
              class="remove"
              :aria-label="`Remove card ${i + 1}`"
              :disabled="c.offers.length <= 1"
              @click="c.offers.splice(i, 1)"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </div>
          <FieldInput v-model="o.title" label="Title" />
          <FieldInput v-model="o.text" label="Text" multiline />
          <FieldInput v-model="o.btn" label="Button" />
          <ImageField
            v-model="o.image"
            label="Card art"
            picker-title="Choose the card art"
            :min-width="300"
          />
        </div>
        <button
          type="button"
          class="add"
          :disabled="c.offers.length >= MAX_OFFERS"
          @click="addOffer"
        >
          + Add card
        </button>
      </template>

      <template v-else-if="picked === 'how'">
        <FieldInput v-model="c.how.title" label="Title" />
        <FieldInput v-model="c.how.body" label="Text" multiline />
        <FieldInput v-model="c.how.btn" label="Button" />
        <ImageField
          v-model="c.how.image"
          label="Art"
          picker-title="Choose the art"
          :min-width="300"
        />
      </template>

      <template v-else-if="picked === 'cta'">
        <FieldInput v-model="c.cta.title" label="Headline" />
        <FieldInput v-model="c.cta.sub" label="Text" multiline />
        <FieldInput v-model="c.cta.btn" label="Button" />
      </template>

      <template v-else-if="picked === 'stats'">
        <div v-for="(st, i) in c.stats" :key="i" class="two">
          <FieldInput v-model="st.label" :label="`Tile ${i + 1} label`" />
          <FieldInput v-model="st.value" label="Sample value" />
        </div>
      </template>

      <template v-else-if="picked === 'link'">
        <FieldInput v-model="c.link.label" label="Label" />
        <FieldInput v-model="c.link.url" label="Sample link" hint="Each player sees their own." />
        <FieldInput v-model="c.link.btn" label="Button" />
        <FieldInput v-model="c.link.note" label="Small note" />
      </template>

      <template v-else-if="picked === 'history'">
        <FieldInput v-model="c.historyTitle" label="Section title" />
        <p class="note">Sample rows: each player sees their own referrals.</p>
        <div v-for="(r, i) in c.history" :key="i" class="card">
          <div class="card-head">
            <strong class="grow">Row {{ i + 1 }}</strong>
            <button
              type="button"
              class="remove"
              :aria-label="`Remove row ${i + 1}`"
              @click="c.history.splice(i, 1)"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </div>
          <div class="two">
            <FieldInput v-model="r.player" label="Player" />
            <FieldInput v-model="r.status" label="Status" />
            <FieldInput v-model="r.deposits" label="Deposits" />
            <FieldInput v-model="r.commission" label="Commission" />
            <FieldInput v-model="r.joined" label="Joined" />
          </div>
        </div>
        <button
          type="button"
          class="add"
          @click="
            c.history.push({
              player: 'New player',
              status: 'Active',
              deposits: '0',
              commission: '+0',
              joined: '[date]',
            })
          "
        >
          + Add row
        </button>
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

.check.view {
  margin-top: 10px;
  padding: 6px 12px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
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

.sections .label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.aud {
  flex-shrink: 0;
  padding: 2px 6px;
  border-radius: 5px;
  background: #dbeafe;
  color: #1e40af;
  font-size: 10px;
  font-weight: 700;
}

.aud.out {
  background: #fef3c7;
  color: #92400e;
}

.num {
  width: 16px;
  color: var(--ed-muted);
  font-size: 11px;
}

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
  gap: 4px;
}

.grow {
  flex: 1;
  min-width: 0;
  color: var(--ed-text);
  font-size: 13px;
}

.two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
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
</style>

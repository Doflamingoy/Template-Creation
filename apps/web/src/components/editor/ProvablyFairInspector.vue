<script setup lang="ts">
import { computed } from 'vue'
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import { moveItem, slugify, type Block } from '@/lib/pageDraft'
import { PF_FOLDER } from '@/lib/provablyFair'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

type PfBlock = Extract<Block, { type: 'provablyFair' }>

// A Provably Fair page's settings: the page (title, address, its menu icon, the category's
// name), then its content: the FAQ's groups of questions, or a policy's heading and text.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
const block = computed(() => draft.blockById(props.blockId) as PfBlock)
const pf = computed(() => block.value.pf)
const page = computed(() => draft.pages.find((p) => p.blocks.some((b) => b.id === props.blockId))!)

/** Icons a page or a group of questions can use (names from AppIcon). */
const ICONS: [IconName, string][] = [
  ['message', 'Speech bubble'],
  ['shield', 'Shield'],
  ['file', 'Page'],
  ['ball', 'Ball'],
  ['user', 'Person'],
  ['users', 'People'],
  ['gear', 'Gear'],
  ['heart', 'Heart'],
  ['bank', 'Bank'],
  ['scale', 'Scale'],
  ['wallet', 'Wallet'],
  ['book', 'Book'],
  ['star', 'Star'],
  ['globe', 'Globe'],
  ['bell', 'Bell'],
]

/** Every Provably Fair widget: the category's name is the same on each of its pages. */
const pfBlocks = computed(() =>
  draft.pages.flatMap((p) => p.blocks.filter((b): b is PfBlock => b.type === 'provablyFair')),
)

function setGroupTitle(value: string) {
  for (const b of pfBlocks.value) b.pf.groupTitle = value
}

/** A new address moves the page, and every link to it with it; it stays in the category. */
function setAddress(value: string) {
  const name = slugify(value.replace(/^\/+/, '').replace(/^provably-fair\/?/, ''))
  const to = name && name !== '/' ? `${PF_FOLDER}${name}` : page.value.slug
  if (to !== page.value.slug && !draft.isSlugTaken(to)) draft.renameSlug(page.value.slug, to)
}

function addSection() {
  pf.value.sections.push({
    title: 'New group',
    icon: 'message',
    questions: [{ q: 'New question', a: 'Write the answer here.' }],
  })
}
</script>

<template>
  <div class="cms-form">
    <div class="panel fields">
      <span class="eyebrow">Page settings</span>
      <FieldInput v-model="page.name" label="Page title" hint="Its name in the category's menu." />
      <FieldInput
        :model-value="page.slug"
        label="Address"
        hint="Every page of the category lives under /provably-fair/."
        @change="setAddress(($event.target as HTMLInputElement).value)"
      />
      <label class="select-field">
        <span>Menu icon</span>
        <select v-model="pf.menuIcon">
          <option v-for="[value, label] in ICONS" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
      <FieldInput
        :model-value="pf.groupTitle"
        label="Category name"
        hint="Shown above the menu on every Provably Fair page."
        @update:model-value="setGroupTitle"
      />
    </div>

    <div class="panel fields edit">
      <span class="eyebrow">Edit content</span>
      <h3>{{ pf.kind === 'faq' ? 'Questions' : 'Text' }}</h3>

      <template v-if="pf.kind === 'faq'">
        <p class="note">Players open a question to read its answer. Leave a blank line between paragraphs.</p>
        <div v-for="(s, si) in pf.sections" :key="si" class="card">
          <div class="card-head">
            <label class="grow">
              <span class="visually-hidden">Group title</span>
              <input v-model="s.title" type="text" class="name-input" />
            </label>
            <button
              type="button"
              class="remove plain"
              :aria-label="`Move ${s.title} up`"
              :disabled="si === 0"
              @click="moveItem(pf.sections, si, -1)"
            >
              <AppIcon name="arrowUp" :size="14" />
            </button>
            <button
              type="button"
              class="remove plain"
              :aria-label="`Move ${s.title} down`"
              :disabled="si === pf.sections.length - 1"
              @click="moveItem(pf.sections, si, 1)"
            >
              <AppIcon name="arrowDown" :size="14" />
            </button>
            <button
              type="button"
              class="remove"
              :aria-label="`Remove ${s.title}`"
              @click="pf.sections.splice(si, 1)"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </div>
          <label class="select-field">
            <span>Icon</span>
            <select v-model="s.icon">
              <option value="">None</option>
              <option v-for="[value, label] in ICONS" :key="value" :value="value">{{ label }}</option>
            </select>
          </label>
          <div v-for="(f, qi) in s.questions" :key="qi" class="question">
            <div class="card-head">
              <label class="grow">
                <span class="visually-hidden">Question</span>
                <input v-model="f.q" type="text" />
              </label>
              <button
                type="button"
                class="remove"
                aria-label="Remove question"
                @click="s.questions.splice(qi, 1)"
              >
                <AppIcon name="close" :size="14" />
              </button>
            </div>
            <FieldInput v-model="f.a" label="Answer" multiline />
          </div>
          <button
            type="button"
            class="add"
            @click="s.questions.push({ q: 'New question', a: 'Write the answer here.' })"
          >
            + Add question
          </button>
        </div>
        <button type="button" class="add" @click="addSection">+ Add group</button>
      </template>

      <template v-else>
        <FieldInput v-model="pf.heading" label="Heading" />
        <FieldInput
          v-model="pf.body"
          label="Text"
          multiline
          hint="Leave a blank line between blocks. Start a line with ## for a subheading, - for a list item, | for a table row. {site} is the site's name; replace the [brackets]."
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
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

.note {
  margin: 0;
  color: var(--ed-muted);
  font-size: 12px;
}

.card {
  display: grid;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
}

.question {
  display: grid;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--ed-border);
}

.card-head {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Positioned, so the visually-hidden labels inside stay with their row. */
.grow {
  position: relative;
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

.remove {
  display: grid;
  width: 30px;
  height: 34px;
  flex-shrink: 0;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-danger);
  cursor: pointer;
}

.remove.plain {
  color: var(--ed-text-soft);
}

.remove:hover:not(:disabled) {
  background: var(--ed-hover);
}

.remove:disabled {
  color: var(--ed-border-strong);
  cursor: default;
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

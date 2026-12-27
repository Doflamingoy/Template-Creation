<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import ImageField from './ImageField.vue'
import PageLinkSelect from './PageLinkSelect.vue'
import LayoutThumb from './LayoutThumb.vue'
import {
  CONTAINER_BACKGROUNDS,
  CONTAINER_GAPS,
  CONTAINER_LAYOUTS,
  CONTAINER_WIDTHS,
  LAYOUT_GROUPS,
  isSwitched,
} from '@/lib/container'
import { blockLabel, moveItem, type Block } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

type ContainerBlock = Extract<Block, { type: 'container' }>

// Inspector for the Container widget: its layout and look, then each area's content
// (text and images), edited right here.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
/** The store's block, edited in place like the rest of the inspector. */
const block = computed(() => draft.blockById(props.blockId) as ContainerBlock)

const switched = computed(() => isSwitched(block.value.layout))
const areaName = (i: number) =>
  block.value.layout === 'carousel'
    ? `Slide ${i + 1}`
    : switched.value
      ? `Tab ${i + 1}`
      : `Area ${i + 1}`
</script>

<template>
  <div class="cms-form">
    <div class="panel fields">
      <FieldInput v-model="block.title" label="Title" hint="Names the widget in the CMS." />
    </div>

    <!-- Layout -->
    <div class="panel">
      <h3>Layout</h3>
      <div v-for="g in LAYOUT_GROUPS" :key="g.id" class="layout-group">
        <span class="group-label">{{ g.label }}</span>
        <div class="layouts" role="radiogroup" :aria-label="g.label">
          <button
            v-for="o in CONTAINER_LAYOUTS.filter((l) => l.group === g.id)"
            :key="o.id"
            type="button"
            role="radio"
            class="layout"
            :aria-checked="block.layout === o.id"
            :title="o.desc"
            @click="draft.setContainerLayout(blockId, o.id)"
          >
            <LayoutThumb :option="o" :on="block.layout === o.id" />
            <span>{{ o.name }}</span>
          </button>
        </div>
      </div>
      <p class="note">Fewer areas? Widgets in the removed areas move into the last one.</p>
    </div>

    <!-- Look -->
    <div class="panel">
      <h3>Look</h3>
      <div class="seg-field">
        <span>Width</span>
        <div class="seg" role="group" aria-label="Width">
          <button
            v-for="o in CONTAINER_WIDTHS"
            :key="o.value"
            type="button"
            :aria-pressed="block.width === o.value"
            @click="block.width = o.value"
          >
            {{ o.label }}
          </button>
        </div>
      </div>
      <div class="seg-field">
        <span>Space between areas</span>
        <div class="seg" role="group" aria-label="Space between areas">
          <button
            v-for="o in CONTAINER_GAPS"
            :key="o.value"
            type="button"
            :aria-pressed="block.gap === o.value"
            @click="block.gap = o.value"
          >
            {{ o.label }}
          </button>
        </div>
      </div>
      <div class="seg-field">
        <span>Background</span>
        <div class="seg" role="group" aria-label="Background">
          <button
            v-for="o in CONTAINER_BACKGROUNDS"
            :key="o.value"
            type="button"
            :aria-pressed="block.background === o.value"
            @click="block.background = o.value"
          >
            {{ o.label }}
          </button>
        </div>
      </div>
      <label class="toggle-row">
        <span>Stack areas on phones</span>
        <input v-model="block.stackOnPhones" type="checkbox" role="switch" />
      </label>
    </div>

    <!-- Areas and their content -->
    <div v-for="(area, ai) in block.areas" :key="area.id" class="panel area">
      <h3>{{ areaName(ai) }}</h3>
      <FieldInput
        v-if="switched"
        v-model="area.title"
        :label="block.layout === 'carousel' ? 'Slide name' : 'Tab title'"
      />
      <div v-for="(item, i) in area.items" :key="item.id" class="item">
        <div class="item-head">
          <span class="item-kind">
            <AppIcon :name="item.kind === 'text' ? 'file' : 'image'" :size="14" />
            {{ item.kind === 'text' ? 'Text' : 'Image' }}
          </span>
          <button
            type="button"
            :aria-label="`Move ${item.kind} up`"
            :disabled="i === 0"
            @click="moveItem(area.items, i, -1)"
          >
            <AppIcon name="arrowUp" :size="14" />
          </button>
          <button
            type="button"
            :aria-label="`Move ${item.kind} down`"
            :disabled="i === area.items.length - 1"
            @click="moveItem(area.items, i, 1)"
          >
            <AppIcon name="arrowDown" :size="14" />
          </button>
          <button
            type="button"
            class="danger"
            :aria-label="`Remove ${item.kind}`"
            @click="area.items.splice(i, 1)"
          >
            <AppIcon name="trash" :size="14" />
          </button>
        </div>
        <template v-if="item.kind === 'text'">
          <FieldInput v-model="item.heading" label="Heading" />
          <FieldInput v-model="item.body" label="Text" multiline />
        </template>
        <template v-else>
          <ImageField
            v-model="item.image"
            label="Image"
            picker-title="Choose an image"
            :picker-subtitle="`${blockLabel(block)} · ${areaName(ai)}`"
          />
          <FieldInput
            v-model="item.alt"
            label="Alt text"
            hint="Describes the image for screen readers."
          />
          <div class="select-field">
            <span>Link</span>
            <PageLinkSelect v-model="item.link" label="Page the image opens" />
          </div>
        </template>
      </div>
      <p v-if="!area.items.length" class="note">Nothing here yet.</p>
      <div class="add-row">
        <button type="button" class="add-btn" @click="draft.addContainerItem(blockId, ai, 'text')">
          <AppIcon name="plus" :size="14" /> Text
        </button>
        <button type="button" class="add-btn" @click="draft.addContainerItem(blockId, ai, 'image')">
          <AppIcon name="plus" :size="14" /> Image
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.layout-group + .layout-group {
  margin-top: 12px;
}

.group-label {
  display: block;
  margin-bottom: 6px;
  color: var(--ed-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.layouts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.layout {
  display: grid;
  gap: 6px;
  padding: 6px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.layout[aria-checked='true'] {
  border-color: var(--ed-primary);
  box-shadow: 0 0 0 1px var(--ed-primary);
  font-weight: 600;
}

.note {
  margin: 8px 0 0;
  color: var(--ed-muted);
  font-size: 11.5px;
}

.seg-field {
  display: grid;
  gap: 6px;
  margin-bottom: 12px;
}

.seg-field > span {
  color: var(--ed-muted);
  font-size: 12px;
}

.seg {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
}

.seg button {
  height: 34px;
  border: 0;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}

.seg button + button {
  border-left: 1px solid var(--ed-border);
}

.seg button[aria-pressed='true'] {
  background: var(--ed-primary);
  color: #fff;
  font-weight: 600;
}

.area {
  display: grid;
  gap: 10px;
}

.area h3 {
  margin: 0;
}

.item {
  display: grid;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
}

.item-head {
  display: flex;
  align-items: center;
  gap: 2px;
}

.item-kind {
  display: inline-flex;
  flex: 1;
  align-items: center;
  gap: 6px;
  color: var(--ed-text-soft);
  font-size: 12px;
  font-weight: 600;
}

.item-head button {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.item-head button:hover:not(:disabled) {
  background: var(--ed-hover);
}

.item-head button:disabled {
  color: var(--ed-border-strong);
  cursor: default;
}

.item-head button.danger {
  color: var(--ed-danger);
}

.add-row {
  display: flex;
  gap: 6px;
}

.add-btn {
  display: inline-flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border: 1px solid var(--ed-primary);
  border-radius: 6px;
  background: var(--ed-primary);
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
</style>

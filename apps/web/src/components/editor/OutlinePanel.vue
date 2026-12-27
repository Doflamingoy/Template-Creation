<script setup lang="ts">
import { nextTick, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import RowMenu from './RowMenu.vue'
import { layoutOption } from '@/lib/container'
import { blockLabel, type MenuAction } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

const draft = usePageDraftStore()
const tab = ref<'outline' | 'seo'>('outline')

/** Row text: the widget name, plus the grid/cards heading as a second line. */
function rowName(block: (typeof draft.blocks)[number]) {
  if (block.type === 'gameGrid') return { title: 'Game Slider', sub: block.title }
  if (block.type === 'casinoLobby') {
    const kind = block.lobby.lobbyType === 'main' ? 'Main Lobby' : 'Game Lobby'
    return { title: `Casino Lobby · ${kind}`, sub: block.title }
  }
  if (block.type === 'cards') return { title: 'Cards', sub: block.title }
  if (block.type === 'container')
    return { title: 'Container', sub: layoutOption(block.layout).name }
  return { title: blockLabel(block), sub: '' }
}

function addWidget() {
  draft.editing = true
  draft.showWidgets = true
}

function blockActions(index: number): MenuAction[] {
  return [
    { label: 'Duplicate', run: () => draft.duplicateBlock(index) },
    { label: 'Delete', danger: true, run: () => draft.removeBlock(index) },
  ]
}

// ---- Drag and drop -------------------------------------------------------
// `dropIndex` is the insertion point in the block list, counted before the
// dragged block is removed (0 = top, blocks.length = bottom).

const draggingId = ref<string | null>(null)
const dropIndex = ref<number | null>(null)

function onDragStart(event: DragEvent, id: string) {
  draggingId.value = id
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    // Firefox only starts a drag when some data is set.
    event.dataTransfer.setData('text/plain', id)
  }
}

function onDragEnd() {
  draggingId.value = null
  dropIndex.value = null
}

function onDragOver(event: DragEvent, index: number) {
  if (!draggingId.value) return
  event.preventDefault()
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  dropIndex.value = index + (event.clientY > rect.top + rect.height / 2 ? 1 : 0)
}

function onDrop() {
  if (draggingId.value && dropIndex.value !== null) {
    draft.moveBlock(draggingId.value, dropIndex.value)
  }
  onDragEnd()
}

function onListDragLeave(event: DragEvent) {
  const list = event.currentTarget as HTMLElement
  if (!list.contains(event.relatedTarget as Node | null)) dropIndex.value = null
}

/** Insertion line for a row: above it, or below it for the last row. */
function indicator(index: number) {
  if (dropIndex.value === index) return 'drop-before'
  if (dropIndex.value === index + 1 && index === draft.blocks.length - 1) return 'drop-after'
  return null
}

// Keyboard alternative to dragging: Alt+Arrow Up/Down on a focused row.
async function keyMove(id: string, delta: -1 | 1) {
  const index = draft.blocks.findIndex((b) => b.id === id)
  if (index + delta < 0 || index + delta >= draft.blocks.length) return
  draft.moveBlock(id, delta < 0 ? index - 1 : index + 2)
  await nextTick()
  document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)?.focus()
}
</script>

<template>
  <aside class="outline">
    <div class="tabs" role="tablist">
      <button type="button" role="tab" :aria-selected="tab === 'outline'" @click="tab = 'outline'">
        Outline
      </button>
      <button type="button" role="tab" :aria-selected="tab === 'seo'" @click="tab = 'seo'">
        Page &amp; SEO
      </button>
    </div>

    <template v-if="tab === 'outline'">
      <div class="list-head">
        <span>Page blocks</span>
        <span class="count"
          >{{ draft.blocks.length }} {{ draft.blocks.length === 1 ? 'widget' : 'widgets' }}</span
        >
      </div>
      <p class="hint">Drag to reorder · or Alt + ↑/↓</p>
      <div
        class="list"
        :class="{ 'is-dragging': draggingId }"
        @drop.prevent="onDrop"
        @dragleave="onListDragLeave"
      >
        <div
          v-for="(block, i) in draft.blocks"
          :key="block.id"
          class="row"
          :class="[
            indicator(i),
            { selected: block.id === draft.selectedBlockId, dragging: block.id === draggingId },
          ]"
          draggable="true"
          @dragstart="onDragStart($event, block.id)"
          @dragend="onDragEnd"
          @dragover="onDragOver($event, i)"
        >
          <AppIcon name="grip" class="grip" :size="16" :stroke-width="3" />
          <button
            type="button"
            class="row-label"
            :data-row-id="block.id"
            @click="draft.select(block.id)"
            @keydown.alt.up.prevent="keyMove(block.id, -1)"
            @keydown.alt.down.prevent="keyMove(block.id, 1)"
          >
            <span class="row-title">{{ rowName(block).title }}</span>
            <span v-if="rowName(block).sub" class="row-sub">{{ rowName(block).sub }}</span>
          </button>
          <RowMenu :label="`${blockLabel(block)} actions`" :actions="blockActions(i)" />
        </div>
        <p v-if="!draft.blocks.length" class="empty">
          This page is empty. Add something from Widgets.
        </p>
      </div>
      <button type="button" class="add-widget" @click="addWidget">
        <AppIcon name="plus" :size="15" /> Add widget
      </button>
    </template>

    <form v-else class="seo" @submit.prevent>
      <FieldInput v-model="draft.page.name" label="Page name" />
      <FieldInput
        v-model="draft.page.slug"
        label="Slug"
        :readonly="draft.page.isHome"
        :hint="draft.page.isHome ? 'The home page always lives at /.' : undefined"
      />
      <FieldInput v-model="draft.page.seoTitle" label="SEO title" />
      <FieldInput v-model="draft.page.seoDescription" label="Meta description" multiline />
    </form>
  </aside>
</template>

<style scoped>
.outline {
  overflow-y: auto;
  padding: 8px 20px 24px;
  border-right: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.tabs {
  display: flex;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--ed-border);
}

.tabs button {
  padding: 12px 20px 10px;
  white-space: nowrap;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}

.tabs button[aria-selected='true'] {
  border-bottom-color: var(--ed-primary);
  color: var(--ed-primary);
  font-weight: 500;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  color: var(--ed-text);
  font-size: 13px;
  font-weight: 600;
}

.list-head .count {
  color: var(--ed-muted);
  font-size: 11.5px;
  font-weight: 500;
}

.row-title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Grid / cards heading under the widget name, like "Game Slider / ALL CASINO". */
.row-sub {
  display: block;
  overflow: hidden;
  color: var(--ed-muted);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.03em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.add-widget {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  margin-top: 12px;
  padding: 9px;
  border: 1px dashed var(--ed-border-strong);
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.add-widget:hover {
  background: var(--ed-primary-soft);
}

.hint {
  margin: -8px 0 12px;
  color: var(--ed-muted);
  font-size: 11px;
}

.list {
  display: grid;
  gap: 4px;
}

.row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 6px 8px 6px 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  cursor: grab;
}

.row:hover {
  background: var(--ed-hover);
}

/* While dragging, suppress hover styling so only the drop indicator stands out. */
.is-dragging .row:hover {
  background: none;
}

.row.selected {
  border-color: var(--ed-primary-border);
  background: var(--ed-primary-soft);
}

.grip {
  flex-shrink: 0;
  color: var(--ed-muted);
}

.row-label {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 13.5px;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}

.selected .row-label {
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.dragging {
  opacity: 0.4;
}

.drop-before::before,
.drop-after::after {
  content: '';
  position: absolute;
  right: 4px;
  left: 4px;
  z-index: 1;
  height: 2px;
  border-radius: 2px;
  background: var(--ed-primary);
  pointer-events: none;
}

.drop-before::before {
  top: -4px;
}

.drop-after::after {
  bottom: -4px;
}

.empty {
  padding: 6px 12px;
  color: var(--ed-muted);
  font-size: 12px;
}

.seo {
  display: grid;
  gap: 18px;
  padding-top: 6px;
}
</style>

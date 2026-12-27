<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import {
  formatBytes,
  formatDate,
  formatDims,
  formatType,
  mediaCategory,
  mediaRef,
  type MediaCategory,
  type MediaFile,
} from '@/lib/media'
import type { useMediaUpload } from '@/lib/useMediaUpload'
import { usePageDraftStore, type MediaUse } from '@/stores/pageDraft'

// Media page: every photo uploaded to the site, where each one is used, and its details.
// The upload state comes from the editor so the header's "Upload photos" shares it.
const props = defineProps<{ uploader: ReturnType<typeof useMediaUpload> }>()

const draft = usePageDraftStore()

type Filter = 'all' | MediaCategory | 'unused'
type Sort = 'newest' | 'oldest' | 'name' | 'largest'

const query = ref('')
const filter = ref<Filter>('all')
const sort = ref<Sort>('newest')
const layout = ref<'grid' | 'list'>('grid')
const selectedId = ref<string | null>(draft.media[0]?.id ?? null)
const dragging = ref(false)
const copied = ref(false)

const uses = computed(() => new Map(draft.media.map((f) => [f.id, draft.mediaUses(f.id)])))
const usesOf = (f: MediaFile) => uses.value.get(f.id) ?? []

function matches(f: MediaFile, k: Filter) {
  if (k === 'all') return true
  if (k === 'unused') return usesOf(f).length === 0
  return mediaCategory(f) === k
}

const filters = computed(() =>
  (
    [
      ['all', 'All'],
      ['banners', 'Banners'],
      ['games', 'Game art'],
      ['logos', 'Logos & icons'],
      ['unused', 'Unused'],
    ] as [Filter, string][]
  ).map(([id, label]) => ({
    id,
    label,
    count: draft.media.filter((f) => matches(f, id)).length,
  })),
)

const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  const list = draft.media.filter(
    (f) => matches(f, filter.value) && (!q || f.name.toLowerCase().includes(q)),
  )
  const by: Record<Sort, (a: MediaFile, b: MediaFile) => number> = {
    newest: (a, b) => b.uploadedAt.localeCompare(a.uploadedAt),
    oldest: (a, b) => a.uploadedAt.localeCompare(b.uploadedAt),
    name: (a, b) => a.name.localeCompare(b.name),
    largest: (a, b) => b.size - a.size,
  }
  return [...list].sort(by[sort.value])
})

const selected = computed(() => draft.mediaById(selectedId.value))
const selectedUses = computed(() => (selected.value ? usesOf(selected.value) : []))

// A new upload becomes the selected photo; a deleted one hands selection to the next.
watch(
  () => draft.media.map((f) => f.id),
  (ids, before) => {
    const added = ids.find((id) => !before?.includes(id))
    if (added) selectedId.value = added
    else if (selectedId.value && !ids.includes(selectedId.value)) selectedId.value = ids[0] ?? null
  },
)

function onDrop(event: DragEvent) {
  dragging.value = false
  void props.uploader.upload([...(event.dataTransfer?.files ?? [])])
}

function clearFilters() {
  query.value = ''
  filter.value = 'all'
}

async function copyRef() {
  if (!selected.value) return
  try {
    await navigator.clipboard.writeText(mediaRef(selected.value.id))
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {
    // Clipboard blocked: the field is selectable, so it can still be copied by hand.
  }
}

function download(f: MediaFile) {
  const link = document.createElement('a')
  link.href = f.dataUrl
  link.download = f.name
  link.click()
}

function remove(f: MediaFile) {
  const n = usesOf(f).length
  const warning = n
    ? `${f.name} is used in ${n} ${n === 1 ? 'spot' : 'spots'}. Delete it and leave ${n === 1 ? 'that spot' : 'those spots'} without a photo?`
    : `Delete ${f.name}?`
  if (window.confirm(warning)) draft.deleteMedia(f.id)
}

/** "Used on" link: back to the editor, on that page and block (or the header settings). */
function openUse(use: MediaUse) {
  draft.view = 'editor'
  draft.editing = true
  if (use.pageId === null) {
    draft.layoutSection = 'header'
    draft.showLayout = true
    return
  }
  draft.showLayout = false
  draft.openPage(use.pageId)
  if (use.blockId) draft.select(use.blockId)
}
</script>

<template>
  <div class="media">
    <section class="photos" aria-label="Photos">
      <label
        class="drop"
        :class="{ over: dragging }"
        @dragover.prevent="dragging = true"
        @dragleave="dragging = false"
        @drop.prevent="onDrop"
      >
        <span class="drop-icon" aria-hidden="true"><AppIcon name="image" :size="22" /></span>
        <span class="drop-text">
          <strong>Drop photos here, or <u>browse your computer</u></strong>
          <span
            >JPG, PNG, WebP, GIF or SVG, up to 10 MB each. Every photo you upload is listed below
            and can be used in any image field.</span
          >
        </span>
        <input
          type="file"
          accept="image/*"
          multiple
          class="visually-hidden"
          @change="uploader.upload(uploader.fromInput($event))"
        />
      </label>
      <p v-for="e in uploader.errors.value" :key="e" class="error" role="alert">{{ e }}</p>

      <div v-if="draft.media.length" class="toolbar">
        <label class="search">
          <AppIcon name="search" :size="16" />
          <span class="visually-hidden">Search photos</span>
          <input v-model="query" type="search" placeholder="Search by file name" />
        </label>
        <div class="chips" role="group" aria-label="Filter">
          <button
            v-for="c in filters"
            :key="c.id"
            type="button"
            class="chip"
            :aria-pressed="filter === c.id"
            @click="filter = c.id"
          >
            {{ c.label }} <span class="count">{{ c.count }}</span>
          </button>
        </div>
        <span class="spacer" />
        <label class="sort">
          Sort
          <select v-model="sort">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A–Z</option>
            <option value="largest">Largest first</option>
          </select>
        </label>
        <div class="view-toggle" role="group" aria-label="View">
          <button
            type="button"
            aria-label="Grid view"
            :aria-pressed="layout === 'grid'"
            @click="layout = 'grid'"
          >
            <AppIcon name="layoutGrid" :size="18" />
          </button>
          <button
            type="button"
            aria-label="List view"
            :aria-pressed="layout === 'list'"
            @click="layout = 'list'"
          >
            <AppIcon name="menu" :size="18" />
          </button>
        </div>
      </div>

      <!-- Grid -->
      <ul v-if="layout === 'grid' && (shown.length || uploader.pending.value.length)" class="grid">
        <li v-for="p in uploader.pending.value" :key="`p${p.key}`" class="tile pending">
          <span class="well"><AppIcon name="arrowUp" :size="26" /></span>
          <span class="meta">
            <span class="name">{{ p.name }}</span>
            <span class="sub">Processing…</span>
          </span>
        </li>
        <li v-for="f in shown" :key="f.id">
          <button
            type="button"
            class="tile"
            :aria-pressed="f.id === selectedId"
            @click="selectedId = f.id"
          >
            <span class="well">
              <img :src="f.dataUrl" :alt="f.alt" />
              <span class="badge" :class="{ 'is-used': usesOf(f).length }">
                {{ usesOf(f).length ? `Used · ${usesOf(f).length}` : 'Unused' }}
              </span>
            </span>
            <span class="meta">
              <span class="name">{{ f.name }}</span>
              <span class="sub">{{ formatDims(f) }} · {{ formatBytes(f.size) }}</span>
            </span>
          </button>
        </li>
      </ul>

      <!-- List -->
      <div
        v-else-if="layout === 'list' && shown.length"
        class="table"
        role="table"
        aria-label="Photos"
      >
        <div class="tr th" role="row">
          <span role="columnheader">Preview</span>
          <span role="columnheader">Name</span>
          <span role="columnheader">Dimensions</span>
          <span role="columnheader">Size</span>
          <span role="columnheader">Used on</span>
          <span role="columnheader">Uploaded</span>
        </div>
        <button
          v-for="f in shown"
          :key="f.id"
          type="button"
          class="tr"
          role="row"
          :aria-pressed="f.id === selectedId"
          @click="selectedId = f.id"
        >
          <span class="mini" aria-hidden="true"><img :src="f.dataUrl" alt="" /></span>
          <span role="cell" class="cell-name">
            <strong>{{ f.name }}</strong>
            <small>{{ formatType(f.type) }}</small>
          </span>
          <span role="cell">{{ formatDims(f) }}</span>
          <span role="cell">{{ formatBytes(f.size) }}</span>
          <span role="cell" class="ellipsis" :class="{ dim: !usesOf(f).length }">
            {{
              usesOf(f).length ? [...new Set(usesOf(f).map((u) => u.page))].join(', ') : 'Not used'
            }}
          </span>
          <span role="cell">{{ formatDate(f.uploadedAt) }}</span>
        </button>
      </div>

      <div v-else-if="draft.media.length" class="empty">
        <strong>No photos match</strong>
        <span>Try another name, or clear the filter to see all your photos.</span>
        <button type="button" class="btn" @click="clearFilters">Show all photos</button>
      </div>
      <div v-else-if="!uploader.pending.value.length" class="empty">
        <strong>No photos yet</strong>
        <span>Upload banners, game art and logos once, then pick them from any image field.</span>
      </div>
    </section>

    <aside class="details" aria-label="Photo details">
      <template v-if="selected">
        <div class="details-head">
          <div>
            <p class="eyebrow">Photo</p>
            <h2>{{ selected.name }}</h2>
          </div>
          <button
            type="button"
            class="icon-btn"
            aria-label="Close details"
            @click="selectedId = null"
          >
            <AppIcon name="close" :size="18" />
          </button>
        </div>
        <div class="big-well"><img :src="selected.dataUrl" :alt="selected.alt" /></div>
        <dl class="facts">
          <div>
            <dt>Dimensions</dt>
            <dd>{{ formatDims(selected) }}</dd>
          </div>
          <div>
            <dt>File size</dt>
            <dd>{{ formatBytes(selected.size) }}</dd>
          </div>
          <div>
            <dt>Type</dt>
            <dd>{{ formatType(selected.type) }}</dd>
          </div>
          <div>
            <dt>Uploaded</dt>
            <dd>{{ formatDate(selected.uploadedAt) }}</dd>
          </div>
        </dl>
        <label class="field">
          <span>Alt text</span>
          <textarea v-model="selected.alt" rows="2" placeholder="Describe the photo" />
          <small>Read aloud by screen readers when this photo is shown.</small>
        </label>
        <label class="field">
          <span>Photo reference</span>
          <span class="copy-row">
            <input
              readonly
              :value="mediaRef(selected.id)"
              @focus="($event.target as HTMLInputElement).select()"
            />
            <button type="button" class="btn small" @click="copyRef">
              {{ copied ? 'Copied' : 'Copy' }}
            </button>
          </span>
          <small>Paste into any image field, or pick the photo there with Choose.</small>
        </label>
        <div class="used">
          <strong>{{
            selectedUses.length
              ? `Used in ${selectedUses.length} ${selectedUses.length === 1 ? 'spot' : 'spots'}`
              : 'Not used yet'
          }}</strong>
          <button
            v-for="(u, i) in selectedUses"
            :key="i"
            type="button"
            class="use"
            @click="openUse(u)"
          >
            <span>{{ u.page }}</span>
            <small>{{ u.spot }}</small>
          </button>
          <small v-if="!selectedUses.length"
            >Not on any page yet. Pick it from any image field, or delete it to free up
            space.</small
          >
        </div>
        <div class="actions">
          <label class="btn grow">
            Replace
            <input
              type="file"
              accept="image/*"
              class="visually-hidden"
              @change="
                (e) => {
                  const [file] = uploader.fromInput(e)
                  if (file && selected) uploader.replace(selected.id, file)
                }
              "
            />
          </label>
          <button type="button" class="btn grow" @click="download(selected)">Download</button>
          <button
            type="button"
            class="btn danger"
            aria-label="Delete photo"
            @click="remove(selected)"
          >
            <AppIcon name="trash" :size="18" />
          </button>
        </div>
        <small class="note"
          >Replace keeps the same reference, so every page using this photo updates at once.</small
        >
      </template>
      <div v-else class="no-sel">
        <AppIcon name="image" :size="32" />
        <strong>Select a photo</strong>
        <span>Its size, alt text, reference and the pages using it show here.</span>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.media {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  min-height: 0;
  background: var(--ed-canvas);
}

.photos {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;
  padding: 20px 24px 28px;
  overflow-y: auto;
}

.drop {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  border: 1.5px dashed var(--ed-border-strong);
  border-radius: 12px;
  background: var(--ed-surface);
  cursor: pointer;
}

.drop.over,
.drop:hover {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
}

.drop-icon {
  display: grid;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 10px;
  background: var(--ed-hover);
  color: var(--ed-primary);
}

.drop-text {
  display: grid;
  gap: 3px;
  color: var(--ed-text-soft);
  font-size: 12px;
}

.drop-text strong {
  color: var(--ed-text);
  font-size: 14px;
}

.drop u {
  color: var(--ed-primary);
}

.error {
  margin: -6px 0 0;
  color: var(--ed-danger);
  font-size: 12px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 240px;
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-muted);
}

.search:focus-within {
  border-color: var(--ed-primary);
}

.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.chip[aria-pressed='true'] {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.count {
  color: var(--ed-muted);
  font-size: 12px;
}

.spacer {
  flex: 1;
}

.sort {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ed-muted);
  font-size: 13px;
}

.sort select {
  height: 44px;
  padding: 0 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.view-toggle {
  display: flex;
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
}

.view-toggle button {
  display: grid;
  width: 44px;
  height: 42px;
  place-items: center;
  border: 0;
  background: var(--ed-surface);
  color: var(--ed-text-soft);
  cursor: pointer;
}

.view-toggle button[aria-pressed='true'] {
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tile {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.tile:hover {
  border-color: var(--ed-border-strong);
}

.tile[aria-pressed='true'] {
  border-color: var(--ed-primary);
  box-shadow: 0 0 0 1px var(--ed-primary);
}

.tile.pending {
  cursor: default;
}

.well {
  position: relative;
  display: grid;
  height: 132px;
  place-items: center;
  padding: 10px;
  background: var(--ed-hover);
  color: var(--ed-muted);
}

.well img {
  max-width: 100%;
  max-height: 112px;
  object-fit: contain;
}

.badge {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--ed-border-strong);
  color: var(--ed-text);
  font-size: 11px;
  font-weight: 600;
}

.badge.is-used {
  background: var(--ed-ok-bg);
  color: var(--ed-ok);
}

.meta {
  display: grid;
  gap: 3px;
  padding: 10px 12px 12px;
}

.name {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sub {
  color: var(--ed-muted);
  font-size: 12px;
}

.table {
  overflow: hidden;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
}

.tr {
  display: grid;
  grid-template-columns:
    72px minmax(0, 2.4fr) minmax(0, 1fr) minmax(0, 0.8fr) minmax(0, 1.8fr)
    minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 8px 16px;
  border: 0;
  border-bottom: 1px solid var(--ed-border);
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.tr:last-child {
  border-bottom: 0;
}

.tr[aria-pressed='true'] {
  background: var(--ed-primary-soft);
}

.th {
  padding: 10px 16px;
  background: var(--ed-sidebar);
  color: var(--ed-muted);
  font-size: 12px;
  font-weight: 600;
  cursor: default;
}

.mini {
  display: grid;
  width: 72px;
  height: 48px;
  place-items: center;
  border-radius: 6px;
  background: var(--ed-hover);
}

.mini img {
  max-width: 64px;
  max-height: 40px;
  object-fit: contain;
}

.cell-name {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.cell-name strong {
  overflow: hidden;
  color: var(--ed-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cell-name small {
  color: var(--ed-muted);
  font-size: 12px;
}

.ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dim {
  color: var(--ed-muted);
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 48px 20px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
  color: var(--ed-text-soft);
  font-size: 13px;
  text-align: center;
}

.empty strong {
  color: var(--ed-text);
  font-size: 15px;
}

/* ---- Details ---- */
.details {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  padding: 18px 20px 24px;
  overflow-y: auto;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.details-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.eyebrow {
  margin: 0 0 4px;
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.details h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  word-break: break-all;
}

.icon-btn {
  display: grid;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.icon-btn:hover {
  background: var(--ed-hover);
}

.big-well {
  display: grid;
  height: 170px;
  place-items: center;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-hover);
}

.big-well img {
  max-width: 100%;
  max-height: 150px;
  object-fit: contain;
}

.facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 12px;
  margin: 0;
  font-size: 13px;
}

.facts div {
  display: grid;
  gap: 2px;
}

.facts dt {
  color: var(--ed-muted);
  font-size: 12px;
}

.facts dd {
  margin: 0;
}

.field {
  display: grid;
  gap: 6px;
}

.field > span:first-child {
  color: var(--ed-text-soft);
  font-size: 13px;
  font-weight: 500;
}

.field textarea,
.field input {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  resize: none;
}

.field input {
  flex: 1;
  height: 40px;
  padding: 0 10px;
  color: var(--ed-text-soft);
  font-family: ui-monospace, Menlo, monospace;
  font-size: 12.5px;
}

.field textarea:focus,
.field input:focus {
  border-color: var(--ed-primary);
  outline: none;
}

.field small,
.note,
.used small {
  color: var(--ed-muted);
  font-size: 12px;
}

.copy-row {
  display: flex;
  gap: 6px;
}

.used {
  display: grid;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-sidebar);
  font-size: 13px;
}

.use {
  display: grid;
  gap: 1px;
  padding: 4px 6px;
  margin: 0 -6px;
  border: 0;
  border-radius: 6px;
  background: none;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.use:hover {
  background: var(--ed-hover);
}

.use span {
  color: var(--ed-primary);
  font-weight: 500;
}

.actions {
  display: flex;
  gap: 8px;
}

.btn {
  display: inline-grid;
  height: 44px;
  padding: 0 14px;
  place-items: center;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn:hover {
  background: var(--ed-hover);
}

.btn.small {
  height: 40px;
  padding: 0 12px;
  color: var(--ed-primary);
  font-size: 13px;
}

.btn.grow {
  flex: 1;
}

.btn.danger {
  width: 44px;
  padding: 0;
  color: var(--ed-danger);
}

.no-sel {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--ed-muted);
  font-size: 13px;
  text-align: center;
}

.no-sel strong {
  color: var(--ed-text);
  font-size: 14px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 900px) {
  .media {
    grid-template-columns: minmax(0, 1fr);
    overflow-y: auto;
  }

  .photos,
  .details {
    overflow: visible;
  }

  .details {
    border-top: 1px solid var(--ed-border);
    border-left: 0;
  }

  .tr {
    grid-template-columns: 72px minmax(0, 1fr) minmax(0, 0.8fr);
  }

  .tr > :nth-child(n + 4) {
    display: none;
  }
}
</style>

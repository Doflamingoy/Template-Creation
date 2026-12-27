<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { formatDims, mediaCategory, mediaIdOf, mediaRef, type MediaCategory } from '@/lib/media'
import { useMediaUpload } from '@/lib/useMediaUpload'
import { usePageDraftStore } from '@/stores/pageDraft'

// "Choose image" dialog opened from an image field: pick from the Media library,
// upload a new photo (it joins the library), or paste a link.
const props = defineProps<{
  open: boolean
  title: string
  /** Where the photo goes and the size that works best. */
  subtitle?: string
  /** Narrower photos get a "may look blurry" warning. */
  minWidth?: number
  /** The field's current value, so it starts selected. */
  current?: string
}>()
const emit = defineEmits<{ close: []; pick: [url: string] }>()

const draft = usePageDraftStore()
const { pending, errors, upload, fromInput } = useMediaUpload()

type Tab = 'library' | 'upload' | 'link'
const tab = ref<Tab>('library')
const query = ref('')
const filter = ref<'all' | MediaCategory>('all')
const selectedId = ref<string | null>(null)
const link = ref('')
const dialog = ref<HTMLElement | null>(null)
const dragging = ref(false)

const FILTERS: { id: 'all' | MediaCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'banners', label: 'Banners' },
  { id: 'games', label: 'Game art' },
  { id: 'logos', label: 'Logos & icons' },
]

watch(
  () => props.open,
  async (open) => {
    if (!open) return
    const id = mediaIdOf(props.current ?? '')
    const isLink = !!props.current && id === null && !props.current.startsWith('data:')
    selectedId.value = id
    link.value = isLink ? props.current! : ''
    query.value = ''
    filter.value = 'all'
    errors.value = []
    tab.value = isLink ? 'link' : draft.media.length ? 'library' : 'upload'
    await nextTick()
    dialog.value?.focus()
  },
)

const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return draft.media.filter(
    (f) =>
      (filter.value === 'all' || mediaCategory(f) === filter.value) &&
      (!q || f.name.toLowerCase().includes(q)),
  )
})

const selected = computed(() => draft.mediaById(selectedId.value))
const linkOk = computed(() => /^(https?:)?\/\//i.test(link.value.trim()))

const fitNote = computed(() => {
  const f = selected.value
  if (!f || !props.minWidth) return null
  return f.width < props.minWidth
    ? {
        ok: false,
        text: `Narrower than ${props.minWidth} px, so it may look blurry on large screens.`,
      }
    : { ok: true, text: 'Good fit for this spot.' }
})

const canUse = computed(() => (tab.value === 'link' ? linkOk.value : !!selected.value))

async function onFiles(files: File[]) {
  const added = await upload(files)
  if (added.length) {
    selectedId.value = added[0]!.id
    filter.value = 'all'
    query.value = ''
    tab.value = 'library'
  }
}

function onDrop(event: DragEvent) {
  dragging.value = false
  void onFiles([...(event.dataTransfer?.files ?? [])])
}

function use() {
  if (!canUse.value) return
  emit('pick', tab.value === 'link' ? link.value.trim() : mediaRef(selected.value!.id))
  emit('close')
}
</script>

<template>
  <div v-if="open" class="picker-root" @keydown.esc="emit('close')">
    <div class="backdrop" @click="emit('close')" />
    <div
      ref="dialog"
      class="dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="picker-title"
      tabindex="-1"
    >
      <div class="head">
        <div>
          <h2 id="picker-title">{{ title }}</h2>
          <p v-if="subtitle" class="sub">{{ subtitle }}</p>
        </div>
        <button type="button" class="icon-btn" aria-label="Close" @click="emit('close')">
          <AppIcon name="close" :size="20" />
        </button>
      </div>

      <div class="tabs" role="tablist" aria-label="Source">
        <button
          v-for="t in [
            { id: 'library', label: 'Media library' },
            { id: 'upload', label: 'Upload new' },
            { id: 'link', label: 'Paste a link' },
          ] as const"
          :key="t.id"
          type="button"
          role="tab"
          :aria-selected="tab === t.id"
          @click="tab = t.id"
        >
          {{ t.label }}
        </button>
      </div>

      <!-- Media library -->
      <template v-if="tab === 'library'">
        <div class="toolbar">
          <label class="search">
            <AppIcon name="search" :size="16" />
            <span class="visually-hidden">Search photos</span>
            <input v-model="query" type="search" placeholder="Search by file name" />
          </label>
          <div class="chips" role="group" aria-label="Filter">
            <button
              v-for="c in FILTERS"
              :key="c.id"
              type="button"
              class="chip"
              :aria-pressed="filter === c.id"
              @click="filter = c.id"
            >
              {{ c.label }}
            </button>
          </div>
        </div>
        <ul v-if="shown.length" class="grid">
          <li v-for="f in shown" :key="f.id">
            <button
              type="button"
              class="tile"
              :aria-pressed="f.id === selectedId"
              :aria-label="`${f.name}, ${formatDims(f)}`"
              @click="selectedId = f.id"
              @dblclick="use"
            >
              <span class="well">
                <img :src="f.dataUrl" alt="" />
                <span v-if="f.id === selectedId" class="tick" aria-hidden="true">
                  <AppIcon name="check" :size="14" :stroke-width="3" />
                </span>
              </span>
              <span class="meta">
                <span class="name">{{ f.name }}</span>
                <span class="dims">{{ formatDims(f) }}</span>
              </span>
            </button>
          </li>
        </ul>
        <div v-else class="empty">
          <template v-if="draft.media.length">
            <strong>No photos match</strong>
            <span>Try another name, or show all photos.</span>
            <button type="button" class="btn" @click="((query = ''), (filter = 'all'))">
              Show all photos
            </button>
          </template>
          <template v-else>
            <strong>Your Media library is empty</strong>
            <span>Upload a photo and it’s kept here for every image field.</span>
            <button type="button" class="btn" @click="tab = 'upload'">Upload new</button>
          </template>
        </div>
      </template>

      <!-- Upload new -->
      <div v-else-if="tab === 'upload'" class="pane">
        <label
          class="drop"
          :class="{ over: dragging }"
          @dragover.prevent="dragging = true"
          @dragleave="dragging = false"
          @drop.prevent="onDrop"
        >
          <span class="drop-icon" aria-hidden="true"><AppIcon name="image" :size="22" /></span>
          <strong>Drop a photo here, or <u>browse your computer</u></strong>
          <span>JPG, PNG, WebP, GIF or SVG, up to 10 MB. It’s added to your Media library.</span>
          <input
            type="file"
            accept="image/*"
            multiple
            class="visually-hidden"
            @change="onFiles(fromInput($event))"
          />
        </label>
        <p v-for="p in pending" :key="p.key" class="status">Processing {{ p.name }}…</p>
      </div>

      <!-- Paste a link -->
      <div v-else class="pane">
        <label class="link-field">
          <span>Image link</span>
          <input
            v-model="link"
            type="url"
            placeholder="https://…/banner.jpg"
            @keydown.enter.prevent="use"
          />
        </label>
        <p class="hint">
          Linked photos aren’t stored with the site; if the link stops working, so does the photo.
        </p>
        <div v-if="linkOk" class="link-preview"><img :src="link.trim()" alt="" /></div>
      </div>

      <p v-for="e in errors" :key="e" class="error" role="alert">{{ e }}</p>

      <div class="foot">
        <span class="sel">
          <template v-if="tab === 'link'">
            <strong>{{ linkOk ? link.trim() : 'Paste a link to an image' }}</strong>
          </template>
          <template v-else-if="selected">
            <strong>{{ selected.name }} · {{ formatDims(selected) }}</strong>
            <span v-if="fitNote" :class="fitNote.ok ? 'ok' : 'warn'">{{ fitNote.text }}</span>
          </template>
          <strong v-else class="none">No photo selected</strong>
        </span>
        <button type="button" class="btn" @click="emit('close')">Cancel</button>
        <button type="button" class="btn primary" :disabled="!canUse" @click="use">
          Use this photo
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.picker-root {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
}

.backdrop {
  position: absolute;
  inset: 0;
  background: rgb(3 7 18 / 60%);
}

.dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(980px, 100%);
  height: min(760px, calc(100vh - 32px));
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 16px;
  background: var(--ed-surface);
  box-shadow: 0 24px 64px rgb(0 0 0 / 45%);
  color: var(--ed-text);
}

.dialog:focus {
  outline: none;
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px 14px;
}

h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.sub {
  margin: 4px 0 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.icon-btn {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.icon-btn:hover {
  background: var(--ed-hover);
}

.tabs {
  display: flex;
  gap: 4px;
  padding: 0 24px;
  border-bottom: 1px solid var(--ed-border);
}

.tabs button {
  height: 44px;
  padding: 0 14px;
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
  color: var(--ed-text);
  font-weight: 600;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 16px 24px 0;
}

.search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: min(280px, 100%);
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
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
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.chip[aria-pressed='true'] {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  align-content: start;
  gap: 12px;
  min-height: 0;
  margin: 0;
  padding: 16px 24px;
  overflow: auto;
  list-style: none;
}

.tile {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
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

.well {
  position: relative;
  display: grid;
  height: 112px;
  place-items: center;
  padding: 8px;
  background: var(--ed-canvas);
}

.well img {
  max-width: 100%;
  max-height: 96px;
  object-fit: contain;
}

.tick {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 50%;
  background: var(--ed-primary);
  color: #fff;
}

.meta {
  display: grid;
  gap: 2px;
  padding: 8px 10px 10px;
}

.name {
  overflow: hidden;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dims {
  color: var(--ed-muted);
  font-size: 11px;
}

.empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px;
  color: var(--ed-text-soft);
  font-size: 13px;
  text-align: center;
}

.empty strong {
  color: var(--ed-text);
  font-size: 15px;
}

.pane {
  display: grid;
  flex: 1;
  align-content: start;
  gap: 12px;
  min-height: 0;
  padding: 20px 24px;
  overflow: auto;
}

.drop {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 48px 20px;
  border: 1.5px dashed var(--ed-border-strong);
  border-radius: 12px;
  color: var(--ed-text-soft);
  font-size: 13px;
  text-align: center;
  cursor: pointer;
}

.drop.over,
.drop:hover {
  border-color: var(--ed-primary);
  background: var(--ed-primary-soft);
}

.drop strong {
  color: var(--ed-text);
  font-size: 14px;
}

.drop u {
  color: var(--ed-primary);
}

.drop-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 10px;
  background: var(--ed-hover);
  color: var(--ed-primary);
}

.status {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.link-field {
  display: grid;
  gap: 6px;
  font-size: 13px;
  font-weight: 500;
}

.link-field input {
  height: 44px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.link-field input:focus {
  border-color: var(--ed-primary);
  outline: none;
}

.hint {
  margin: 0;
  color: var(--ed-muted);
  font-size: 12px;
}

.link-preview {
  display: grid;
  height: 220px;
  place-items: center;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-canvas);
}

.link-preview img {
  max-width: 100%;
  max-height: 200px;
  object-fit: contain;
}

.error {
  margin: 0 24px 8px;
  color: var(--ed-danger);
  font-size: 12px;
}

.foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 14px 24px;
  border-top: 1px solid var(--ed-border);
  background: var(--ed-sidebar);
}

.sel {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
  font-size: 12px;
}

.sel strong {
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sel .none {
  color: var(--ed-muted);
  font-weight: 500;
}

.sel .ok {
  color: var(--ed-ok);
}

.sel .warn {
  color: var(--ed-warn-text);
}

.btn {
  height: 44px;
  padding: 0 18px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn:hover {
  background: var(--ed-hover);
}

.btn.primary {
  border-color: var(--ed-primary);
  background: var(--ed-primary);
  color: #fff;
}

.btn.primary:hover {
  background: var(--ed-primary-hover);
}

.btn:disabled {
  border-color: var(--ed-border-strong);
  background: var(--ed-hover);
  color: var(--ed-muted);
  cursor: default;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>

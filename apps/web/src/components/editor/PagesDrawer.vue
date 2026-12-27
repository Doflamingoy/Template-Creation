<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { BLOCK_ICON } from '@/lib/blockIcons'
import FieldInput from './FieldInput.vue'
import { blockLabel, slugify } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const draft = usePageDraftStore()
const panel = ref<HTMLElement | null>(null)

const adding = ref(false)
const newName = ref('')
const newSlug = ref('')
/** Once the user types a slug themselves, stop deriving it from the name. */
const slugEdited = ref(false)
const submitted = ref(false)

watch(newName, (name) => {
  if (!slugEdited.value) newSlug.value = name.trim() ? slugify(name) : ''
})

const slugModel = computed({
  get: () => newSlug.value,
  set: (value: string) => {
    slugEdited.value = true
    newSlug.value = value
  },
})

const error = computed(() => {
  const slug = newSlug.value.trim()
  if (!newName.value.trim()) return 'Give the page a name.'
  if (!/^\/[a-z0-9-/]*$/.test(slug))
    return 'Slug must start with / and use lowercase letters, numbers and dashes.'
  if (draft.isSlugTaken(slug)) return `A page already uses ${slug}.`
  return ''
})

function resetForm() {
  adding.value = false
  newName.value = ''
  newSlug.value = ''
  slugEdited.value = false
  submitted.value = false
}

function startAdding() {
  adding.value = true
  void nextTick(() => panel.value?.querySelector<HTMLInputElement>('.add-form input')?.focus())
}

function createPage() {
  submitted.value = true
  if (error.value) return
  draft.addPage(newName.value.trim(), newSlug.value.trim())
  resetForm()
  emit('close')
}

function openPage(id: string) {
  draft.openPage(id)
  emit('close')
}

// ---- Search (Ctrl/⌘+K opens the drawer here): filters pages, and finds blocks on the open page ----
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)
const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform)

const q = computed(() => query.value.trim().toLowerCase())
const shownPages = computed(() =>
  q.value
    ? draft.pages.filter((p) => p.name.toLowerCase().includes(q.value) || p.slug.includes(q.value))
    : draft.pages,
)
const blockHits = computed(() =>
  q.value
    ? draft.blocks.filter((b) => blockLabel(b).toLowerCase().includes(q.value)).slice(0, 6)
    : [],
)

function openBlock(id: string) {
  draft.editing = true
  draft.select(id)
  emit('close')
}

/** Enter in the search box: first matching page, else first matching block. */
function chooseFirst() {
  const page = shownPages.value[0]
  const block = blockHits.value[0]
  if (q.value && page) openPage(page.id)
  else if (block) openBlock(block.id)
}

watch(
  () => props.open,
  (open) => {
    if (open) void nextTick(() => (searchInput.value ?? panel.value)?.focus())
    else {
      resetForm()
      query.value = ''
    }
  },
)
</script>

<template>
  <Transition name="drawer">
    <div v-if="open" class="drawer-root" @keydown.esc="emit('close')">
      <div class="backdrop" @click="emit('close')" />
      <aside
        ref="panel"
        class="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pages-drawer-title"
        tabindex="-1"
      >
        <header class="drawer-head">
          <div>
            <p class="site">{{ draft.siteLabel }}</p>
            <h2 id="pages-drawer-title">Pages</h2>
          </div>
          <button type="button" class="icon-btn" aria-label="Close pages" @click="emit('close')">
            <AppIcon name="close" />
          </button>
        </header>

        <label class="search-box">
          <AppIcon name="search" :size="16" />
          <input
            ref="searchInput"
            v-model="query"
            type="search"
            placeholder="Search or jump to"
            aria-label="Search pages and blocks"
            @keydown.enter.prevent="chooseFirst"
            @keydown.esc.stop="query ? (query = '') : emit('close')"
          />
          <kbd>{{ isMac ? '⌘K' : 'Ctrl K' }}</kbd>
        </label>

        <ul class="page-list">
          <li v-for="p in shownPages" :key="p.id">
            <button
              type="button"
              class="page-item"
              :class="{ active: p.id === draft.activePageId }"
              :aria-current="p.id === draft.activePageId ? 'page' : undefined"
              @click="openPage(p.id)"
            >
              <AppIcon name="file" :size="18" class="page-icon" />
              <span class="page-text">
                <span class="page-name">
                  {{ p.name }}
                  <span v-if="p.isHome" class="default-tag">Default</span>
                </span>
                <span class="page-slug">{{ p.slug }}</span>
              </span>
              <span
                class="status"
                :class="draft.isUnpublished(p.id) ? 'draft' : 'live'"
                :title="draft.isUnpublished(p.id) ? 'Has unsaved changes' : 'All changes saved'"
              >
                {{ draft.isUnpublished(p.id) ? 'Unsaved' : 'Saved' }}
              </span>
            </button>
          </li>
          <li v-if="q && !shownPages.length" class="no-results">No pages match.</li>
        </ul>

        <template v-if="blockHits.length">
          <p class="hits-title">On this page</p>
          <ul class="page-list hits">
            <li v-for="b in blockHits" :key="b.id">
              <button type="button" class="page-item" @click="openBlock(b.id)">
                <AppIcon :name="BLOCK_ICON[b.type]" :size="16" class="page-icon" />
                <span class="page-text"
                  ><span class="page-name">{{ blockLabel(b) }}</span></span
                >
              </button>
            </li>
          </ul>
        </template>

        <form v-if="adding" class="add-form" novalidate @submit.prevent="createPage">
          <FieldInput v-model="newName" label="Page name" placeholder="e.g. Sports" />
          <FieldInput v-model="slugModel" label="Slug" placeholder="/sports" />
          <p v-if="submitted && error" class="error" role="alert">{{ error }}</p>
          <div class="form-actions">
            <button type="button" class="btn" @click="resetForm">Cancel</button>
            <button type="submit" class="btn primary">Create page</button>
          </div>
        </form>
        <button v-else type="button" class="add-btn" @click="startAdding">
          <AppIcon name="plus" :size="16" /> Add page
        </button>

        <RouterLink to="/" class="templates-link">
          <AppIcon name="arrowLeft" :size="16" /> All templates
        </RouterLink>
      </aside>
    </div>
  </Transition>
</template>

<style scoped>
.drawer-root {
  position: fixed;
  inset: 0;
  z-index: 50;
}

.backdrop {
  position: absolute;
  inset: 0;
  background: rgb(15 23 42 / 35%);
}

.drawer {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  width: min(320px, 100vw);
  overflow-y: auto;
  padding: 16px;
  background: var(--ed-surface);
  box-shadow: var(--ed-shadow);
}

.drawer:focus {
  outline: none;
}

.templates-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: auto;
  padding: 16px 4px 4px;
  border-top: 1px solid var(--ed-border);
  color: var(--ed-text-soft);
  font-size: 13px;
  text-decoration: none;
}

.templates-link:hover {
  color: var(--ed-primary);
}

.drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 4px 4px 14px;
  border-bottom: 1px solid var(--ed-border);
}

.site {
  color: var(--ed-text-soft);
  font-size: 12px;
}

h2 {
  margin: 2px 0 0;
  font-size: 18px;
  font-weight: 600;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.icon-btn:hover {
  background: var(--ed-hover);
}

.btn {
  height: 36px;
  padding: 0 16px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 999px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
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

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  margin-top: 14px;
  padding: 0 8px 0 10px;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-muted);
}

.search-box:focus-within {
  border-color: var(--ed-primary);
}

.search-box input {
  flex: 1;
  width: 0;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
}

kbd {
  padding: 1px 6px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 4px;
  color: var(--ed-muted);
  font-family: inherit;
  font-size: 10.5px;
  white-space: nowrap;
}

.no-results {
  padding: 8px 10px;
  color: var(--ed-muted);
  font-size: 12px;
}

.hits-title {
  margin: 4px 4px 0;
  color: var(--ed-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.hits {
  margin-top: 4px;
}

.page-list {
  display: grid;
  gap: 4px;
  margin: 12px 0;
  padding: 0;
  list-style: none;
}

.page-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: none;
  color: var(--ed-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.page-item:hover {
  background: var(--ed-hover);
}

.page-item.active {
  border-color: var(--ed-primary-border);
  background: var(--ed-primary-soft);
}

.page-icon {
  flex-shrink: 0;
  color: var(--ed-muted);
}

.page-text {
  display: grid;
  flex: 1;
  min-width: 0;
}

.page-name {
  font-size: 14px;
  font-weight: 500;
}

.active .page-name {
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.default-tag {
  margin-left: 4px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--ed-hover);
  color: var(--ed-text-soft);
  font-size: 10.5px;
  font-weight: 500;
  vertical-align: 1px;
}

.page-slug {
  overflow: hidden;
  color: var(--ed-text-soft);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status {
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
}

.status.draft {
  background: var(--ed-warn-bg);
  color: var(--ed-warn-text);
}

.status.live {
  background: var(--ed-ok-bg);
  color: var(--ed-ok);
}

.add-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px;
  border: 1px dashed var(--ed-border-strong);
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}

.add-btn:hover {
  background: var(--ed-primary-soft);
}

.add-form {
  display: grid;
  gap: 16px;
  padding: 18px 12px 12px;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-surface);
}

.error {
  margin-top: -6px;
  color: var(--ed-danger);
  font-size: 12px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.2s ease;
}

.drawer-enter-active .drawer,
.drawer-leave-active .drawer {
  transition: transform 0.2s ease;
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .drawer,
.drawer-leave-to .drawer {
  transform: translateX(-100%);
}
</style>

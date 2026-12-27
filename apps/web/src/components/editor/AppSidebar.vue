<script setup lang="ts">
import { computed, reactive } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { LIBRARY_LIMIT_BYTES, formatBytes } from '@/lib/media'
import { usePageDraftStore, type EditorView } from '@/stores/pageDraft'

const emit = defineEmits<{ 'open-pages': [] }>()

const draft = usePageDraftStore()
/** Icons-only mode; toggled from the burger button in the page header. */
const collapsed = defineModel<boolean>('collapsed', { default: false })

const openGroups = reactive(new Set<string>(['content']))

function toggleGroup(key: string) {
  if (openGroups.has(key)) openGroups.delete(key)
  else openGroups.add(key)
}

/** Which Content entry is highlighted, from what the editor is showing. */
const active = computed(() =>
  draft.view !== 'editor'
    ? draft.view
    : draft.editing && draft.showLayout
      ? draft.layoutSection
      : draft.editing && draft.showWidgets
        ? 'widgets'
        : 'pages',
)

/** Header / Footer open the site settings panel on that part. */
function openSettings(section: 'header' | 'footer') {
  draft.view = 'editor'
  draft.editing = true
  draft.layoutSection = section
  draft.showLayout = true
}

function openWidgets() {
  draft.view = 'editor'
  draft.editing = true
  draft.showWidgets = true
}

function openPagesView() {
  draft.view = 'editor'
  draft.showLayout = false
  draft.showWidgets = false
  emit('open-pages')
}

/** Media and Appearance replace the page editor until another entry is picked. */
function openView(view: EditorView) {
  draft.view = view
}

const storageShare = computed(() =>
  Math.min(100, Math.round((draft.mediaBytes / LIBRARY_LIMIT_BYTES) * 100)),
)

const initials = computed(() =>
  draft.siteLabel
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase(),
)
</script>

<template>
  <aside class="app-sidebar" :class="{ collapsed }" aria-label="Main navigation">
    <div class="brand-row">
      <RouterLink to="/" class="brand" title="Template Creation home">
        <span class="brand-mark">S</span>
        <span class="brand-name">Template Creation</span>
      </RouterLink>
    </div>

    <button type="button" class="site-card" title="Pages" @click="openPagesView">
      <span class="avatar">{{ initials }}</span>
      <span class="site-text">
        <strong>{{ draft.siteLabel }}</strong>
        <small>{{ draft.pages.length }} {{ draft.pages.length === 1 ? 'page' : 'pages' }}</small>
      </span>
    </button>

    <nav class="nav">
      <button
        type="button"
        class="section toggle"
        :aria-expanded="openGroups.has('content')"
        @click="toggleGroup('content')"
      >
        <span>Content</span>
        <AppIcon name="chevronRight" :size="12" class="chev" />
      </button>
      <template v-if="openGroups.has('content')">
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'header' }"
          title="Header"
          @click="openSettings('header')"
        >
          <AppIcon name="menu" :size="18" /><span class="label">Header</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'footer' }"
          title="Footer"
          @click="openSettings('footer')"
        >
          <AppIcon name="layoutGrid" :size="18" /><span class="label">Footer</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'leftnav' }"
          title="Left Navigation"
          @click="openView('leftnav')"
        >
          <AppIcon name="leftNav" :size="18" /><span class="label">Left Navigation</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'usermenu' }"
          title="User Menu"
          @click="openView('usermenu')"
        >
          <AppIcon name="user" :size="18" /><span class="label">User Menu</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'pages' }"
          title="Pages"
          @click="openPagesView"
        >
          <AppIcon name="file" :size="18" /><span class="label">Pages</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'widgets' }"
          title="Widgets"
          @click="openWidgets"
        >
          <AppIcon name="apps" :size="18" /><span class="label">Widgets</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'appearance' }"
          title="Appearance"
          @click="openView('appearance')"
        >
          <AppIcon name="palette" :size="18" /><span class="label">Appearance</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'preloader' }"
          title="Preloader"
          @click="openView('preloader')"
        >
          <AppIcon name="loader" :size="18" /><span class="label">Preloader</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'language' }"
          title="Language"
          @click="openView('language')"
        >
          <AppIcon name="globe" :size="18" /><span class="label">Language</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'auth' }"
          title="Register / Sign Up"
          @click="openView('auth')"
        >
          <AppIcon name="userPlus" :size="18" /><span class="label">Register / Sign Up</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'media' }"
          title="Media"
          @click="openView('media')"
        >
          <AppIcon name="image" :size="18" /><span class="label">Media</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: active === 'providers' }"
          title="Providers & Sports"
          @click="openView('providers')"
        >
          <AppIcon name="providers" :size="18" /><span class="label">Providers &amp; Sports</span>
        </button>
      </template>
    </nav>

    <div v-if="draft.view === 'media'" class="storage">
      <span class="storage-label">Storage</span>
      <span
        class="meter"
        role="progressbar"
        aria-label="Media storage used"
        :aria-valuenow="storageShare"
        aria-valuemin="0"
        aria-valuemax="100"
        ><span :style="{ width: `${storageShare}%` }"
      /></span>
      <span class="storage-text"
        >{{ formatBytes(draft.mediaBytes) }} of {{ formatBytes(LIBRARY_LIMIT_BYTES) }} used</span
      >
    </div>
  </aside>
</template>

<style scoped>
.app-sidebar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 232px;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 12px;
  border-right: 1px solid var(--ed-border);
  background: var(--ed-sidebar);
  transition: width 0.2s ease;
}

.app-sidebar.collapsed {
  width: 64px;
  padding-inline: 10px;
}

/* ---- Brand ---- */
.brand-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: var(--ed-text);
  text-decoration: none;
}

.brand-mark {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--ed-primary);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
}

.brand-name {
  overflow: hidden;
  font-size: 15px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ---- Site card ---- */
.site-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.site-card:hover {
  border-color: var(--ed-primary-border);
}

.avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--ed-hover);
  color: var(--ed-text);
  font-size: 12px;
  font-weight: 700;
}

.site-text {
  display: grid;
  min-width: 0;
  line-height: 1.3;
}

.site-text strong {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.site-text small {
  color: var(--ed-muted);
  font-size: 11.5px;
}

/* ---- Nav ---- */
.nav {
  display: grid;
  gap: 2px;
}

.section {
  margin: 10px 0 4px;
  padding: 0 8px;
  color: var(--ed-muted);
  font-size: 11.5px;
  font-weight: 600;
}

.section.toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  border: 0;
  background: none;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}

.section.toggle span:first-child {
  flex: 1;
}

.chev {
  transition: transform 0.15s;
}

.toggle[aria-expanded='true'] .chev {
  transform: rotate(90deg);
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 13.5px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.nav-item:hover {
  background: var(--ed-hover);
}

.nav-item.active {
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.nav-item svg {
  flex-shrink: 0;
  color: var(--ed-text-soft);
}

.nav-item.active svg {
  color: var(--ed-primary);
}

.label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ---- Storage (Media page) ---- */
.storage {
  display: grid;
  gap: 8px;
  margin-top: auto;
  padding: 12px 4px 0;
  border-top: 1px solid var(--ed-border);
  font-size: 12px;
}

.storage-label {
  color: var(--ed-muted);
}

.meter {
  display: block;
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--ed-hover);
}

.meter span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--ed-primary);
}

.storage-text {
  color: var(--ed-text-soft);
}

.collapsed .storage {
  display: none;
}

/* ---- Collapsed: icons only ---- */
.collapsed .brand-name,
.collapsed .site-text,
.collapsed .label,
.collapsed .section {
  display: none;
}

.collapsed .brand-row {
  justify-content: center;
}

.collapsed .site-card {
  justify-content: center;
  padding-inline: 0;
}

.collapsed .nav-item {
  justify-content: center;
  padding-inline: 0;
}
</style>

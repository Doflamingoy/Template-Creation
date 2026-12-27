<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTheme } from '@/lib/theme'
import AppIcon from '@/components/AppIcon.vue'
import AppSidebar from '@/components/editor/AppSidebar.vue'
import AppearancePanel from '@/components/editor/AppearancePanel.vue'
import MediaLibrary from '@/components/editor/MediaLibrary.vue'
import ProvidersPanel from '@/components/editor/ProvidersPanel.vue'
import LeftNavPanel from '@/components/editor/LeftNavPanel.vue'
import UserMenuPanel from '@/components/editor/UserMenuPanel.vue'
import LanguagePanel from '@/components/editor/LanguagePanel.vue'
import AuthPanel from '@/components/editor/AuthPanel.vue'
import PreloaderPanel from '@/components/editor/PreloaderPanel.vue'
import SportsPanel from '@/components/editor/SportsPanel.vue'
import { sportsbooksLabel } from '@/lib/sports'
import InspectorPanel from '@/components/editor/InspectorPanel.vue'
import LayoutPanel from '@/components/editor/LayoutPanel.vue'
import WidgetPanel from '@/components/editor/WidgetPanel.vue'
import OutlinePanel from '@/components/editor/OutlinePanel.vue'
import PagesDrawer from '@/components/editor/PagesDrawer.vue'
import SitePreview from '@/components/preview/SitePreview.vue'
import ShareLinkDialog from '@/components/editor/ShareLinkDialog.vue'
import ExportCheckDialog from '@/components/editor/ExportCheckDialog.vue'
import { loadSite, ownsSite, saveSite } from '@/lib/savedDrafts'
import { buildTemplateExport, downloadPublish, folderName, scssFiles } from '@/lib/templateExport'
import { checkExport, checkedFiles } from '@/lib/exportCheck'
import { defaultAppearance } from '@/lib/appearance'
import { useMediaUpload } from '@/lib/useMediaUpload'
import { SITE_PLACEHOLDER, usePageDraftStore } from '@/stores/pageDraft'

const draft = usePageDraftStore()
const pagesOpen = ref(false)
/** Providers & Sports: which tab is open. */
const providersTab = ref<'casino' | 'sports'>('casino')
// Shared by the header's "Upload photos" and the Media page, so both show progress.
const mediaUpload = useMediaUpload()

function resetAppearance() {
  Object.assign(draft.appearance, defaultAppearance())
  delete draft.appearance.light
  // The default look has no theme art: a theme's logo, banners and icons come out.
  draft.applyThemeArt('classic')
}
const navCollapsed = ref(false)

/** Burger: collapses the main navigation; where that nav is hidden (narrow screens) it opens Pages. */
function onBurger() {
  if (window.matchMedia('(max-width: 1100px)').matches) pagesOpen.value = true
  else navCollapsed.value = !navCollapsed.value
}

// ---- Save: stores the whole site under a short code kept in the URL (?ref=…) ----
// The code is saved on the server, so the editor link can be shared; see savedDrafts.ts.
const route = useRoute()
const router = useRouter()
const saveRef = ref<string | null>(null)
const saving = ref(false)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const share = ref({ open: false, url: '', shared: true, copied: false })

function showToast(text: string) {
  toast.value = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 4000)
}

/** The link to share: opens the saved site view only, for everyone (see /site in the router). */
function linkFor(code: string) {
  const href = router.resolve({ name: 'site', query: { ref: code } }).href
  return new URL(href, window.location.origin).toString()
}

async function save() {
  // Nothing new since the last save: just show the link again.
  if (!draft.hasUnpublishedChanges && saveRef.value) {
    share.value.open = true
    return
  }
  saving.value = true
  try {
    const result = await saveSite(saveRef.value, draft.toSaved())
    draft.publish()
    if (saveRef.value !== result.ref) {
      saveRef.value = result.ref
      await router.replace({ query: { ...route.query, ref: result.ref } })
    }
    share.value = {
      open: true,
      url: linkFor(result.ref),
      shared: result.where === 'server',
      copied: result.where === 'server' && result.copied,
    }
  } catch {
    showToast("Couldn't save — the server is unreachable and this browser's storage is full.")
  } finally {
    saving.value = false
  }
}

// ---- Publish: downloads a zip with the site's SCSS (layout/, variable/) and template JSON ----
const publishing = ref(false)
/** The export check's findings, when Publish found any (the zip waits for "Download anyway"). */
const exportCheck = ref<{ open: boolean; findings: string[]; download: () => void }>({
  open: false,
  findings: [],
  download: () => {},
})

async function publish() {
  publishing.value = true
  // The export reads the live site preview, which the Media page doesn't show.
  const view = draft.view
  try {
    if (view !== 'editor' && view !== 'appearance') {
      draft.view = 'editor'
      await nextTick()
    }
    const templateId = typeof route.query.template === 'string' ? route.query.template : 'left-nav'
    const { template, styles, files, problems } = await buildTemplateExport(draft, templateId)
    const download = () => {
      const file = downloadPublish(draft, template, styles, files)
      showToast(`Published · downloaded ${file} (SCSS + template JSON)`)
    }
    // The export goes to the platform as it is: anything the check finds would show there.
    const folder = folderName(draft.siteLabel)
    const scss = scssFiles(draft, styles, folder).map((f) => f.path.slice(folder.length + 1))
    const findings = [...problems, ...checkExport(template, checkedFiles(files), scss)]
    if (findings.length) exportCheck.value = { open: true, findings, download }
    else download()
  } catch {
    showToast("Couldn't build the template files.")
  } finally {
    draft.view = view
    publishing.value = false
  }
}

// Opening a saved site. The shared link (/site?ref=…) is always view only. The editor
// link (/editor?…&ref=…) opens the editor for whoever saved it, and view only for anyone else.
const viewOnlyLink = route.name === 'site'
/** The live demo (/demo?template=…): the untouched template, view only, no saved site. */
const isDemo = route.name === 'demo'
const viewer = ref(isDemo)
const opening = ref(!isDemo && typeof route.query.ref === 'string' && !!route.query.ref)
/** A view-only link whose code matches no saved site. */
const notFound = ref(viewOnlyLink && !opening.value)

if (isDemo) {
  draft.editing = false
  document.title = 'Live demo · Template Creation'
}

// A full page load, not a router push: the editor starts from a fresh draft.
const customizeHref = router.resolve({
  name: 'page-editor',
  query: { template: typeof route.query.template === 'string' ? route.query.template : 'left-nav' },
}).href

onMounted(async () => {
  if (isDemo) return
  const code = route.query.ref
  if (typeof code !== 'string' || !code) return
  const saved = await loadSite(code)
  opening.value = false
  if (saved) {
    await draft.loadSaved(saved)
    saveRef.value = code
    share.value.url = linkFor(code)
    if (viewOnlyLink || !ownsSite(code)) {
      viewer.value = true
      draft.editing = false
      document.title = draft.siteLabel
    }
  } else if (viewOnlyLink) {
    notFound.value = true
  } else {
    showToast(`No saved site with code “${code}” — starting fresh.`)
    const query = { ...route.query }
    delete query.ref
    void router.replace({ query })
  }
})

// Inline rename of the site name in the breadcrumb. Enter or blur saves, Esc cancels,
// and clearing it brings back the "Casino's Name" placeholder.
const editingSite = ref(false)
const siteDraft = ref('')
const siteInput = ref<HTMLInputElement | null>(null)

async function startEditSite() {
  siteDraft.value = draft.site
  editingSite.value = true
  await nextTick()
  siteInput.value?.select()
}

function commitSite() {
  if (!editingSite.value) return
  draft.site = siteDraft.value.trim()
  editingSite.value = false
}

const { dark } = useTheme()

// ---- More ▾ menu: edit mode, theme, fullscreen, share link ----
const moreOpen = ref(false)
const moreRoot = ref<HTMLElement | null>(null)

function onDocumentPointer(event: MouseEvent) {
  if (moreRoot.value && !moreRoot.value.contains(event.target as Node)) moreOpen.value = false
}

function moreAction(run: () => void) {
  moreOpen.value = false
  run()
}

// Ctrl/⌘+K opens Pages with its search box focused.
function onKey(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !viewer.value) {
    event.preventDefault()
    pagesOpen.value = true
  }
}

onMounted(() => {
  document.addEventListener('mousedown', onDocumentPointer)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocumentPointer)
  document.removeEventListener('keydown', onKey)
})

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen()
}
</script>

<template>
  <!-- Someone else's shared link: only the site, no editor. -->
  <div v-if="opening" class="opening ed-theme dark">Opening…</div>
  <div v-else-if="notFound" class="opening ed-theme dark">
    This link doesn’t open a saved site. Check the link, or ask for a new one.
  </div>
  <template v-else-if="viewer">
    <SitePreview standalone />
    <a v-if="isDemo" class="demo-cta" :href="customizeHref">
      <AppIcon name="palette" :size="16" /> Customize template
    </a>
  </template>

  <div v-else class="editor ed-theme" :class="{ dark }">
    <AppSidebar v-model:collapsed="navCollapsed" class="app-nav" @open-pages="pagesOpen = true" />

    <div class="editor-main">
      <header class="page-header">
        <button
          type="button"
          class="icon-btn back"
          :aria-label="navCollapsed ? 'Expand navigation' : 'Collapse navigation'"
          :title="navCollapsed ? 'Expand navigation' : 'Collapse navigation'"
          :aria-expanded="!navCollapsed"
          @click="onBurger"
        >
          <AppIcon name="menu" :size="20" />
        </button>
        <div class="page-title">
          <p class="crumbs">
            <input
              v-if="editingSite"
              ref="siteInput"
              v-model="siteDraft"
              class="site-input"
              aria-label="Site name"
              :placeholder="SITE_PLACEHOLDER"
              :size="Math.max(siteDraft.length, SITE_PLACEHOLDER.length)"
              @keydown.enter.prevent="commitSite"
              @keydown.esc.prevent="editingSite = false"
              @blur="commitSite"
            />
            <button
              v-else
              type="button"
              class="site-name"
              :class="{ placeholder: !draft.site }"
              title="Rename site"
              @click="startEditSite"
            >
              {{ draft.siteLabel }}
              <AppIcon name="pencil" :size="12" class="site-pencil" />
            </button>
            · {{ draft.view === 'editor' ? 'Pages' : 'Content' }}
          </p>
          <div class="title-row">
            <template v-if="draft.view === 'media'">
              <h1>Media</h1>
              <span class="chip-count"
                >{{ draft.media.length }} {{ draft.media.length === 1 ? 'photo' : 'photos' }}</span
              >
            </template>
            <h1 v-else-if="draft.view === 'appearance'">Appearance</h1>
            <h1 v-else-if="draft.view === 'leftnav'">Left Navigation</h1>
            <h1 v-else-if="draft.view === 'usermenu'">User Menu</h1>
            <h1 v-else-if="draft.view === 'language'">Language</h1>
            <h1 v-else-if="draft.view === 'auth'">Register / Sign Up</h1>
            <h1 v-else-if="draft.view === 'preloader'">Preloader</h1>
            <template v-else-if="draft.view === 'providers'">
              <h1>Providers &amp; Sports</h1>
            </template>
            <template v-else>
              <h1>{{ draft.page.name }}</h1>
              <code class="slug">{{ draft.page.slug }}</code>
            </template>
            <code
              v-if="saveRef"
              class="slug ref"
              title="Saved under this code (in the URL as ?ref=…)"
              >ref · {{ saveRef }}</code
            >
            <span v-if="draft.hasUnpublishedChanges" class="pill warn">Unsaved changes</span>
            <span v-else class="pill ok">Saved</span>
          </div>
        </div>

        <div class="header-actions">
          <div class="view-actions">
            <button
              v-if="draft.view === 'editor'"
              type="button"
              class="icon-btn edit-toggle"
              :aria-pressed="draft.editing"
              :title="
                draft.editing
                  ? 'Edit mode on: click to see just the site'
                  : 'Edit mode off: click to edit'
              "
              aria-label="Edit mode"
              @click="draft.editing = !draft.editing"
            >
              <AppIcon name="pencil" />
            </button>
            <button
              type="button"
              class="icon-btn"
              :aria-label="dark ? 'Switch to light mode' : 'Switch to dark mode'"
              :title="dark ? 'Light mode' : 'Dark mode'"
              @click="dark = !dark"
            >
              <AppIcon :name="dark ? 'sun' : 'moon'" />
            </button>
            <button
              type="button"
              class="icon-btn"
              aria-label="Toggle fullscreen"
              title="Fullscreen"
              @click="toggleFullscreen"
            >
              <AppIcon name="maximize" />
            </button>
          </div>
          <label v-if="draft.view === 'media'" class="btn upload">
            <AppIcon name="arrowUp" :size="16" /> Upload photos
            <input
              type="file"
              accept="image/*"
              multiple
              class="visually-hidden"
              @change="mediaUpload.upload(mediaUpload.fromInput($event))"
            />
          </label>
          <button
            v-if="draft.view === 'appearance'"
            type="button"
            class="btn"
            title="Back to the template's own colors, font and buttons"
            @click="resetAppearance"
          >
            Reset to default
          </button>
          <div
            v-if="draft.view === 'editor' || draft.view === 'appearance'"
            class="device-toggle"
            role="group"
            aria-label="Preview device"
          >
            <button
              type="button"
              aria-label="Desktop preview"
              :aria-pressed="draft.device === 'desktop'"
              @click="draft.device = 'desktop'"
            >
              <AppIcon name="monitor" />
            </button>
            <button
              type="button"
              aria-label="Mobile preview"
              :aria-pressed="draft.device === 'mobile'"
              @click="draft.device = 'mobile'"
            >
              <AppIcon name="phone" />
            </button>
          </div>
          <div ref="moreRoot" class="more" :class="{ 'narrow-only': !saveRef }">
            <button
              type="button"
              class="btn"
              aria-haspopup="menu"
              :aria-expanded="moreOpen"
              @click="moreOpen = !moreOpen"
              @keydown.esc="moreOpen = false"
            >
              More <AppIcon name="chevronDown" :size="14" :stroke-width="2.25" />
            </button>
            <div v-if="moreOpen" class="more-menu" role="menu" @keydown.esc="moreOpen = false">
              <button
                v-for="v in [
                  { id: 'editor', label: 'Page editor', icon: 'file' },
                  { id: 'leftnav', label: 'Left Navigation', icon: 'leftNav' },
                  { id: 'usermenu', label: 'User Menu', icon: 'user' },
                  { id: 'appearance', label: 'Appearance', icon: 'palette' },
                  { id: 'preloader', label: 'Preloader', icon: 'loader' },
                  { id: 'language', label: 'Language', icon: 'globe' },
                  { id: 'auth', label: 'Register / Sign Up', icon: 'userPlus' },
                  { id: 'media', label: 'Media', icon: 'image' },
                  { id: 'providers', label: 'Providers & Sports', icon: 'providers' },
                ] as const"
                :key="v.id"
                type="button"
                role="menuitem"
                class="narrow-only"
                @click="moreAction(() => (draft.view = v.id))"
              >
                <AppIcon :name="v.icon" :size="16" /> {{ v.label }}
              </button>
              <button
                v-if="saveRef"
                type="button"
                role="menuitem"
                @click="moreAction(() => (share.open = true))"
              >
                <AppIcon name="globe" :size="16" /> Share link
              </button>
            </div>
          </div>
          <button
            type="button"
            class="btn primary"
            :class="{ done: !draft.hasUnpublishedChanges }"
            :disabled="saving || (!draft.hasUnpublishedChanges && !saveRef)"
            :title="
              draft.hasUnpublishedChanges ? 'Save and get a share link' : 'Show the share link'
            "
            @click="save"
          >
            {{ saving ? 'Saving…' : draft.hasUnpublishedChanges ? 'Save' : 'Saved · Share' }}
          </button>
          <button
            type="button"
            class="btn"
            :disabled="publishing"
            title="Download the site as SCSS files and a template JSON, in a zip"
            @click="publish"
          >
            {{ publishing ? 'Publishing…' : 'Publish' }}
          </button>
        </div>
      </header>

      <main v-if="draft.view === 'media'" class="workspace media-view">
        <MediaLibrary :uploader="mediaUpload" />
      </main>
      <main v-else-if="draft.view === 'leftnav'" class="workspace media-view">
        <LeftNavPanel />
      </main>
      <main v-else-if="draft.view === 'usermenu'" class="workspace media-view">
        <UserMenuPanel />
      </main>
      <main v-else-if="draft.view === 'language'" class="workspace media-view">
        <LanguagePanel />
      </main>
      <main v-else-if="draft.view === 'auth'" class="workspace media-view">
        <AuthPanel />
      </main>
      <main v-else-if="draft.view === 'preloader'" class="workspace media-view">
        <PreloaderPanel />
      </main>
      <main v-else-if="draft.view === 'providers'" class="workspace providers-view">
        <div class="section-tabs" role="tablist" aria-label="Section">
          <button
            type="button"
            role="tab"
            :aria-selected="providersTab === 'casino'"
            @click="providersTab = 'casino'"
          >
            Game providers <span>{{ draft.providers.length }} on</span>
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="providersTab === 'sports'"
            @click="providersTab = 'sports'"
          >
            Sports <span>{{ draft.sports.on ? sportsbooksLabel(draft.sports.books) : 'Off' }}</span>
          </button>
        </div>
        <ProvidersPanel v-if="providersTab === 'casino'" />
        <SportsPanel v-else />
      </main>
      <main v-else-if="draft.view === 'appearance'" class="workspace appearance-view">
        <AppearancePanel @notify="showToast" />
        <SitePreview />
      </main>
      <main v-else class="workspace" :class="{ 'view-only': !draft.editing }">
        <template v-if="draft.editing">
          <LayoutPanel v-if="draft.showLayout" />
          <OutlinePanel v-else />
        </template>
        <SitePreview />
        <template v-if="draft.editing">
          <WidgetPanel v-if="draft.showWidgets" />
          <InspectorPanel v-else />
        </template>
      </main>
    </div>

    <PagesDrawer :open="pagesOpen" @close="pagesOpen = false" />
    <p v-if="toast" class="toast" role="status">{{ toast }}</p>
    <ShareLinkDialog
      :open="share.open"
      :url="share.url"
      :shared="share.shared"
      :copied="share.copied"
      @close="share.open = false"
    />
    <ExportCheckDialog
      :open="exportCheck.open"
      :findings="exportCheck.findings"
      @close="exportCheck.open = false"
      @download="(exportCheck.open = false), exportCheck.download()"
    />
  </div>
</template>

<style scoped>
.demo-cta {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 1000;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 18px;
  border-radius: 999px;
  background: #2563eb;
  box-shadow: 0 6px 24px rgb(0 0 0 / 40%);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}

/* Clear of the template’s bottom menu on phones and small tablets. */
@media (max-width: 1023px) {
  .demo-cta {
    right: 12px;
    bottom: 76px;
  }
}

.demo-cta:hover {
  background: #1d4ed8;
}

.demo-cta:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.opening {
  display: grid;
  height: 100vh;
  place-items: center;
  background: #1b1c21;
  color: var(--ed-text-soft);
  font-size: 14px;
}

.editor {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  height: 100vh;
  background: var(--ed-surface);
  color: var(--ed-text);
  font-family:
    Inter,
    system-ui,
    -apple-system,
    'Segoe UI',
    sans-serif;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.icon-btn:hover {
  background: var(--ed-hover);
}

/* Header + workspace, right of the app sidebar. */
.editor-main {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
}

.more {
  position: relative;
}

.more-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 40;
  display: grid;
  min-width: 200px;
  padding: 4px;
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-surface);
  box-shadow: var(--ed-shadow);
}

.more-menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 13.5px;
  text-align: left;
  cursor: pointer;
}

.more-menu button:hover {
  background: var(--ed-hover);
}

.view-actions {
  display: flex;
  gap: 2px;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 16px 10px 20px;
  border-bottom: 1px solid var(--ed-border);
}

.page-title {
  flex: 1;
  min-width: 0;
}

.crumbs {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--ed-text-soft);
  font-size: 12px;
}

.site-name {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin: -2px -4px;
  padding: 2px 4px;
  border: 0;
  border-radius: 4px;
  background: none;
  color: inherit;
  font: inherit;
  cursor: text;
}

.site-name:hover,
.site-name:focus-visible {
  background: var(--ed-hover);
  color: var(--ed-text);
}

.site-name.placeholder {
  color: var(--ed-muted);
  font-style: italic;
}

.site-pencil {
  opacity: 0;
  transition: opacity 0.15s;
}

.site-name:hover .site-pencil,
.site-name:focus-visible .site-pencil {
  opacity: 1;
}

.site-input {
  margin: -3px -5px;
  padding: 2px 4px;
  border: 1px solid var(--ed-primary);
  border-radius: 4px;
  outline: none;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 2px;
}

h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.slug {
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--ed-hover);
  color: var(--ed-text-soft);
  font-family: inherit;
  font-size: 12px;
}

.slug.ref {
  color: var(--ed-primary-strong);
  background: var(--ed-primary-soft);
}

.toast {
  position: fixed;
  bottom: 72px;
  left: 50%;
  z-index: 70;
  max-width: calc(100vw - 32px);
  margin: 0;
  padding: 10px 16px;
  border-radius: 8px;
  background: #111216;
  box-shadow: var(--ed-shadow);
  color: #fff;
  font-size: 13px;
  transform: translateX(-50%);
}

.pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
}

.pill.warn {
  background: var(--ed-warn-bg);
  color: var(--ed-warn-text);
}

.pill.ok {
  background: var(--ed-ok-bg);
  color: var(--ed-ok);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.device-toggle {
  display: flex;
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
}

.device-toggle button {
  display: grid;
  place-items: center;
  width: 40px;
  height: 38px;
  border: 0;
  background: var(--ed-surface);
  color: var(--ed-text-soft);
  cursor: pointer;
}

.device-toggle button + button {
  border-left: 1px solid var(--ed-border-strong);
}

.btn[aria-pressed='true'] {
  border-color: var(--ed-primary-border);
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
}

.device-toggle button[aria-pressed='true'] {
  background: var(--ed-hover);
  color: var(--ed-text);
}

.btn {
  height: 40px;
  padding: 0 18px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 999px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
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

.btn.primary.done:not(:disabled) {
  border-color: var(--ed-border-strong);
  background: var(--ed-surface);
  color: var(--ed-text);
}

.btn.primary.done:not(:disabled):hover {
  background: var(--ed-hover);
}

.btn.primary:disabled {
  border-color: var(--ed-border-strong);
  background: var(--ed-hover);
  color: var(--ed-muted);
  cursor: default;
}

.workspace {
  display: grid;
  grid-template-columns: 256px minmax(0, 1fr) 300px;
  min-height: 0;
}

/* Edit mode off: only the site preview, full width. */
.workspace.view-only,
.workspace.media-view {
  grid-template-columns: minmax(0, 1fr);
}

/* Providers & Sports: tabs on top, the open tab below. */
.workspace.providers-view {
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
}

.section-tabs {
  display: flex;
  gap: 4px;
  padding: 0 24px;
  border-bottom: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.section-tabs button {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 48px;
  padding: 0 14px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}

.section-tabs button[aria-selected='true'] {
  border-bottom-color: var(--ed-primary);
  color: var(--ed-text);
  font-weight: 600;
}

.section-tabs span {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--ed-hover);
  color: var(--ed-text-soft);
  font-size: 12px;
  font-weight: 500;
}

/* Appearance: settings on the left, the live site on the right. */
.workspace.appearance-view {
  grid-template-columns: 420px minmax(0, 1fr);
}

.chip-count {
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--ed-hover);
  color: var(--ed-text-soft);
  font-size: 12px;
}

.btn.upload {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.btn.upload:focus-within {
  outline: 2px solid var(--ed-primary);
  outline-offset: 2px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Media / Appearance / Page editor in the More menu: only when the app sidebar is hidden.
   Without a share link that's all the menu holds, so More itself hides on wide screens. */
.more-menu .narrow-only,
.more.narrow-only {
  display: none;
}

.edit-toggle[aria-pressed='true'] {
  background: var(--ed-primary-soft);
  color: var(--ed-primary);
}

.workspace > :deep(*) {
  min-height: 0;
}

/* Phones: burger + app name on one line, the page title on its own line below. */
@media (max-width: 600px) {
  .page-title {
    flex-basis: 100%;
  }
}

@media (max-width: 1100px) {
  .editor {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
    min-height: 100vh;
  }

  /* Narrow screens: the header's Pages button and More menu cover the app sidebar. */
  .app-nav {
    display: none;
  }

  .page-header {
    flex-wrap: wrap;
  }

  .header-actions {
    flex-wrap: wrap;
    width: 100%;
  }

  .workspace,
  .workspace.appearance-view {
    grid-template-columns: minmax(0, 1fr);
  }

  .more-menu .narrow-only {
    display: flex;
  }

  .more.narrow-only {
    display: block;
  }
}
</style>

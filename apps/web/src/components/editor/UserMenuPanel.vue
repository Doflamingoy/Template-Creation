<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import ImageField from './ImageField.vue'
import MediaPicker from './MediaPicker.vue'
import { moveItem } from '@/lib/pageDraft'
import { ACCOUNT_PAGES, USER_MENU_ICONS, makeUserMenuItem, type UserMenuIcon } from '@/lib/userMenu'
import { usePageDraftStore } from '@/stores/pageDraft'

// User Menu: the menu a signed-in player opens from their profile icon. Items are renamed,
// given an icon and a page, hidden or reordered; Logout always comes last.
const draft = usePageDraftStore()
const menu = computed(() => draft.siteLayout.userMenu)

/** The item whose icon picker is open ('logout' for Logout). */
const picking = ref<string | null>(null)
/** The preview's dropdown, opened from the profile icon. */
const previewOpen = ref(true)

/** The item (or Logout) by id: what its icon picker edits. */
function target(id: string) {
  return id === 'logout' ? menu.value.logout : menu.value.items.find((x) => x.id === id)
}

/** A built-in icon replaces an uploaded one. */
function pickIcon(id: string, icon: UserMenuIcon) {
  const t = target(id)
  if (t) Object.assign(t, { icon, iconUrl: '' })
  picking.value = null
}

/** "From Media…": an icon image from the Media library, for the item being picked. */
const mediaFor = ref<string | null>(null)

function pickMedia(ref: string) {
  const t = mediaFor.value ? target(mediaFor.value) : undefined
  if (t) t.iconUrl = ref
  mediaFor.value = null
  picking.value = null
}

/** "wallet/balance" -> "/wallet/balance": paths start with a slash (full links stay as they are). */
function asPath(value: string) {
  const v = value.trim()
  return !v || v.startsWith('/') || /^[a-z]+:/i.test(v) ? v : `/${v}`
}

function add() {
  menu.value.items.push(makeUserMenuItem())
}
</script>

<template>
  <div class="usermenu">
    <section class="items" aria-label="Menu items">
      <p class="muted">
        The menu players see when they tap their profile icon after signing in. Rename items, pick
        an icon and the path they open (like /wallet/balance), hide them, or reorder with the
        arrows.
      </p>

      <div class="avatar-field">
        <ImageField
          v-model="menu.avatarUrl"
          label="Profile avatar"
          picker-title="Choose the profile avatar"
          picker-subtitle="Shown on the profile button for every player. A small square image works best."
          placeholder="Default avatar"
          hint="Leave empty to use the default avatar."
        />
      </div>

      <div class="group">
        <div class="group-head">
          <span class="group-title">Menu items · {{ menu.items.length + 1 }}</span>
        </div>
        <ul class="rows">
          <li v-for="(item, i) in menu.items" :key="item.id" :class="{ off: item.hidden }">
            <div class="row">
              <button
                type="button"
                class="icon-pick"
                :class="{ open: picking === item.id }"
                :aria-label="`Change icon for ${item.label}`"
                :aria-expanded="picking === item.id"
                @click="picking = picking === item.id ? null : item.id"
              >
                <img
                  v-if="item.iconUrl"
                  :src="draft.resolveImage(item.iconUrl)"
                  alt=""
                  class="icon-img"
                />
                <AppIcon v-else :name="item.icon" :size="18" />
              </button>
              <label class="label-field">
                <span class="visually-hidden">Menu label</span>
                <input v-model="item.label" type="text" />
              </label>
              <label class="link-field">
                <span class="visually-hidden">Path {{ item.label }} opens</span>
                <input
                  v-model.trim="item.url"
                  type="text"
                  list="user-menu-paths"
                  placeholder="/wallet/balance"
                  spellcheck="false"
                  @change="item.url = asPath(item.url)"
                />
              </label>
              <button
                type="button"
                class="icon-btn"
                :class="{ warn: item.hidden }"
                :aria-label="`${item.hidden ? 'Show' : 'Hide'} ${item.label}`"
                :aria-pressed="!!item.hidden"
                @click="item.hidden = !item.hidden"
              >
                <AppIcon :name="item.hidden ? 'eyeOff' : 'eye'" :size="16" />
              </button>
              <button
                type="button"
                class="icon-btn"
                :aria-label="`Move ${item.label} up`"
                :disabled="i === 0"
                @click="moveItem(menu.items, i, -1)"
              >
                <AppIcon name="arrowUp" :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn"
                :aria-label="`Move ${item.label} down`"
                :disabled="i === menu.items.length - 1"
                @click="moveItem(menu.items, i, 1)"
              >
                <AppIcon name="arrowDown" :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn danger"
                :aria-label="`Delete ${item.label}`"
                @click="menu.items.splice(i, 1)"
              >
                <AppIcon name="close" :size="15" />
              </button>
            </div>
            <div v-if="picking === item.id" class="icons" role="group" aria-label="Choose an icon">
              <button
                v-for="name in USER_MENU_ICONS"
                :key="name"
                type="button"
                :aria-label="name"
                :aria-pressed="!item.iconUrl && item.icon === name"
                @click="pickIcon(item.id, name)"
              >
                <AppIcon :name="name" :size="18" />
              </button>
              <button type="button" class="from-media" @click="mediaFor = item.id">
                <AppIcon name="image" :size="16" /> From Media…
              </button>
            </div>
          </li>

          <!-- Logout: always last; only its label and icon change. -->
          <li>
            <div class="row">
              <button
                type="button"
                class="icon-pick"
                :class="{ open: picking === 'logout' }"
                :aria-label="`Change icon for ${menu.logout.label}`"
                :aria-expanded="picking === 'logout'"
                @click="picking = picking === 'logout' ? null : 'logout'"
              >
                <img
                  v-if="menu.logout.iconUrl"
                  :src="draft.resolveImage(menu.logout.iconUrl)"
                  alt=""
                  class="icon-img"
                />
                <AppIcon v-else :name="menu.logout.icon" :size="18" />
              </button>
              <label class="label-field">
                <span class="visually-hidden">Logout label</span>
                <input v-model="menu.logout.label" type="text" />
              </label>
              <span class="link-field fixed-link">Signs the player out</span>
              <span class="fixed">Always last</span>
            </div>
            <div v-if="picking === 'logout'" class="icons" role="group" aria-label="Choose an icon">
              <button
                v-for="name in USER_MENU_ICONS"
                :key="name"
                type="button"
                :aria-label="name"
                :aria-pressed="!menu.logout.iconUrl && menu.logout.icon === name"
                @click="pickIcon('logout', name)"
              >
                <AppIcon :name="name" :size="18" />
              </button>
              <button type="button" class="from-media" @click="mediaFor = 'logout'">
                <AppIcon name="image" :size="16" /> From Media…
              </button>
            </div>
          </li>
        </ul>
        <div class="group-foot">
          <button type="button" class="add" @click="add">
            <AppIcon name="plus" :size="15" /> Add item
          </button>
        </div>
      </div>
    </section>

    <aside class="preview" aria-label="User menu preview">
      <div class="preview-head">
        <span class="eyebrow">Preview</span>
        <h2>What a signed-in player sees</h2>
        <p>Click the profile icon to open or close the menu. Sample player shown.</p>
      </div>
      <div class="phone">
        <div class="bar">
          <span class="deposit">Deposit</span>
          <span class="bell" aria-hidden="true"><AppIcon name="bell" :size="18" /></span>
          <button
            type="button"
            class="avatar"
            :class="{ open: previewOpen }"
            aria-label="Open player menu"
            :aria-expanded="previewOpen"
            @click="previewOpen = !previewOpen"
          >
            <img
              v-if="menu.avatarUrl"
              :src="draft.resolveImage(menu.avatarUrl)"
              alt=""
              class="avatar-img"
            />
            <AppIcon v-else name="user" :size="20" />
          </button>
        </div>
        <div v-if="previewOpen" class="dropdown">
          <div class="player">
            <strong>PLAYER123</strong>
            <span>ID: 0000001</span>
          </div>
          <span v-for="item in menu.items.filter((x) => !x.hidden)" :key="item.id" class="entry">
            <img
              v-if="item.iconUrl"
              :src="draft.resolveImage(item.iconUrl)"
              alt=""
              class="entry-img"
            />
            <AppIcon v-else :name="item.icon" :size="19" class="entry-icon" />{{ item.label }}
          </span>
          <span class="entry logout">
            <img
              v-if="menu.logout.iconUrl"
              :src="draft.resolveImage(menu.logout.iconUrl)"
              alt=""
              class="entry-img"
            />
            <AppIcon v-else :name="menu.logout.icon" :size="19" class="entry-icon" />{{
              menu.logout.label
            }}
          </span>
        </div>
      </div>
      <p class="muted small">Hidden items are left out. Changes reach players after you save.</p>
    </aside>

    <!-- Suggestions for the path boxes: the platform's account paths, then the site's pages. -->
    <datalist id="user-menu-paths">
      <option v-for="p in ACCOUNT_PAGES" :key="p.url" :value="p.url">{{ p.label }}</option>
      <option v-for="p in draft.pages" :key="p.id" :value="p.slug">{{ p.name }} (site page)</option>
    </datalist>

    <MediaPicker
      :open="mediaFor !== null"
      title="Choose an icon"
      subtitle="A small square PNG or SVG with a see-through background works best."
      :current="mediaFor ? (target(mediaFor)?.iconUrl ?? '') : ''"
      @close="mediaFor = null"
      @pick="pickMedia"
    />
  </div>
</template>

<style scoped>
.usermenu {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  min-height: 0;
  background: var(--ed-canvas);
}

.items,
.preview {
  /* Anchors the visually-hidden labels inside, so they scroll with the column. */
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
}

.items {
  padding: 20px 24px 32px;
}

.items > *,
.preview > * {
  flex-shrink: 0;
}

.muted {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.muted.small {
  font-size: 12px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ---- Items ---- */
.group {
  overflow: hidden;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
}

.group-head {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 16px;
  border-bottom: 1px solid var(--ed-border);
  background: var(--ed-canvas);
}

.group-title {
  color: var(--ed-text-soft);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.rows {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 6px 8px;
  list-style: none;
}

.rows li.off .row {
  opacity: 0.5;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 0 4px;
}

.icon-pick {
  display: grid;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  place-items: center;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-canvas);
  color: var(--ed-primary);
  cursor: pointer;
}

.icon-pick.open {
  border-color: var(--ed-primary);
  box-shadow: 0 0 0 1px var(--ed-primary);
}

.label-field {
  flex: 1;
  min-width: 0;
}

.label-field input,
.link-field input {
  width: 100%;
  height: 40px;
  box-sizing: border-box;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
}

.link-field {
  flex-shrink: 0;
  width: 210px;
}

.link-field input {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
}

.fixed-link {
  color: var(--ed-muted);
  font-size: 12px;
}

.fixed {
  width: 136px;
  color: var(--ed-muted);
  font-size: 12px;
  text-align: center;
}

.icon-btn {
  display: grid;
  width: 34px;
  height: 36px;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.icon-btn:hover:not(:disabled) {
  background: var(--ed-hover);
}

.icon-btn:disabled {
  color: var(--ed-border-strong);
  cursor: default;
}

.icon-btn.warn {
  color: #d97706;
}

.icon-btn.danger {
  color: var(--ed-danger);
}

.icons {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 6px;
  margin: 0 0 6px 48px;
  padding: 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-canvas);
}

.icons button {
  display: grid;
  height: 40px;
  place-items: center;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-primary);
  cursor: pointer;
}

.icons button[aria-pressed='true'] {
  border-color: var(--ed-primary);
  box-shadow: 0 0 0 1px var(--ed-primary);
}

.group-foot {
  padding: 4px 12px 12px;
}

.add {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 12px;
  border: 1px dashed var(--ed-border-strong);
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.avatar-field {
  max-width: 480px;
}

.icon-img,
.entry-img {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.avatar-img {
  width: 100%;
  height: 100%;
  border-radius: 9px;
  object-fit: cover;
}

.icons .from-media {
  display: inline-flex;
  grid-column: 1 / -1;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  border: 1px dashed var(--ed-border-strong);
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

/* ---- Preview ---- */
.preview {
  gap: 14px;
  padding: 20px 20px 24px;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.preview-head {
  display: grid;
  gap: 4px;
}

.eyebrow {
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.preview-head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.preview-head p {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

/* The player's view: dark, like the site. */
.phone {
  display: grid;
  gap: 8px;
  padding: 12px;
  border: 1px solid #334155;
  border-radius: 14px;
  background: #111827;
}

.bar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
}

.deposit {
  display: flex;
  align-items: center;
  height: 40px;
  padding: 0 16px;
  border-radius: 10px;
  background: #4ade80;
  color: #052e16;
  font-size: 14px;
  font-weight: 700;
}

.bell,
.avatar {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 10px;
  background: #2b2d35;
  color: #4ade80;
}

.avatar {
  overflow: hidden;
  padding: 0;
  border: 1px solid #3a3d47;
  color: #fff;
  cursor: pointer;
}

.avatar.open {
  border: 2px solid #4ade80;
}

.dropdown {
  display: flex;
  flex-direction: column;
  padding: 8px 6px;
  border-radius: 12px;
  background: #2b2d35;
  box-shadow: 0 12px 28px rgb(0 0 0 / 45%);
}

.player {
  display: grid;
  gap: 2px;
  margin-bottom: 4px;
  padding: 8px 12px 10px;
  border-bottom: 1px solid #3a3d47;
}

.player strong {
  color: #fff;
  font-size: 15px;
}

.player span {
  color: #a1a1aa;
  font-size: 11px;
}

.entry {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 40px;
  padding: 0 12px;
  color: #fff;
  font-size: 14px;
}

.entry-icon {
  color: #4ade80;
}

.entry.logout {
  color: #d4d4d8;
}

.entry.logout .entry-icon {
  color: #a1a1aa;
}
</style>

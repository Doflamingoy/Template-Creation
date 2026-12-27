<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import ImageField from './ImageField.vue'
import MediaPicker from './MediaPicker.vue'
import PageLinkSelect from './PageLinkSelect.vue'
import {
  makeMenuGroup,
  makeMenuItem,
  makeMenuLink,
  moveItem,
  type MenuGroup,
  type MenuItem,
  type MenuLink,
} from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

// Left Navigation: the sidebar menu on every page. Groups are the cards in the sidebar;
// items can have sub-items (a dropdown on the site), an icon, a page, and can be hidden.
const draft = usePageDraftStore()
const layout = draft.siteLayout

/** The install card's picture (a theme brings one; '' for none). */
const installArt = computed({
  get: () => layout.installLook.art ?? '',
  set: (art: string) => {
    layout.installLook = { ...layout.installLook, art }
  },
})

/** Items whose sub-items are expanded here (editor only). Starts with every parent open. */
const open = reactive(
  new Set(
    layout.menu
      .flatMap((g) => g.items)
      .filter((i) => i.children.length || draft.isSportsItem(i))
      .map((i) => i.id),
  ),
)

function toggleOpen(id: string) {
  if (open.has(id)) open.delete(id)
  else open.add(id)
}

// ---- Icons: clicking an icon opens the Media library ----
/** Item or sub-item whose icon is being chosen in the Media picker. */
const mediaFor = ref<MenuItem | MenuLink | null>(null)

function iconSrc(target: MenuItem | MenuLink) {
  return target.iconUrl ? draft.resolveImage(target.iconUrl) : ''
}

// ---- Structure ----
function removeGroup(index: number, group: MenuGroup) {
  if (group.items.length && !window.confirm(`Delete group ${index + 1} and its items?`)) return
  layout.menu.splice(index, 1)
}

function addSub(item: MenuItem) {
  item.children.push(makeMenuLink('New sub-item', ''))
  open.add(item.id)
}

function addItem(group: MenuGroup) {
  group.items.push(makeMenuItem('New item', ''))
}

// ---- Preview (what players see): hidden items left out ----
const preview = computed(() =>
  draft.siteMenu
    .map((g) => ({
      id: g.id,
      items: g.items
        .filter((i) => !i.hidden)
        .map((i) => ({ ...i, kids: i.children.filter((c) => !c.hidden) })),
    }))
    .filter((g) => g.items.length),
)
</script>

<template>
  <div class="leftnav">
    <section class="items" aria-label="Menu items">
      <div class="switches">
        <label class="switch-card">
          <span class="switch-text">
            <strong>Show left navigation</strong>
            <small>The sidebar menu on every page</small>
          </span>
          <input v-model="layout.showSidebar" type="checkbox" role="switch" />
          <span class="track" aria-hidden="true"><span class="knob" /></span>
        </label>
        <label class="switch-card">
          <span class="switch-text">
            <strong>Install app card</strong>
            <small>“Add to Home Screen” box at the bottom</small>
          </span>
          <input v-model="layout.showInstall" type="checkbox" role="switch" />
          <span class="track" aria-hidden="true"><span class="knob" /></span>
        </label>
        <ImageField
          v-if="layout.showInstall"
          v-model="installArt"
          label="Install card picture"
          picker-title="Choose install card picture"
          picker-subtitle="Stands out above the card's right side. A cut-out, about 240 × 340."
          placeholder="None"
        />
      </div>

      <p class="muted">
        Each group is a card in the sidebar. Rename items, pick an icon and the page they open, hide
        them, or reorder with the arrows. Items with sub-items open as a dropdown.
      </p>

      <div v-for="(group, gi) in layout.menu" :key="group.id" class="group">
        <div class="group-head">
          <label class="group-name">
            <span class="visually-hidden">Group {{ gi + 1 }} name</span>
            <input
              v-model="group.name"
              type="text"
              :placeholder="`Group ${gi + 1} name, e.g. Feature`"
            />
          </label>
          <span class="group-title"
            >{{ group.items.length }} {{ group.items.length === 1 ? 'item' : 'items' }}</span
          >
          <button
            type="button"
            class="icon-btn"
            :aria-label="`Move group ${gi + 1} up`"
            :disabled="gi === 0"
            @click="moveItem(layout.menu, gi, -1)"
          >
            <AppIcon name="arrowUp" :size="16" />
          </button>
          <button
            type="button"
            class="icon-btn"
            :aria-label="`Move group ${gi + 1} down`"
            :disabled="gi === layout.menu.length - 1"
            @click="moveItem(layout.menu, gi, 1)"
          >
            <AppIcon name="arrowDown" :size="16" />
          </button>
          <button
            type="button"
            class="icon-btn danger"
            :aria-label="`Delete group ${gi + 1}`"
            @click="removeGroup(gi, group)"
          >
            <AppIcon name="trash" :size="16" />
          </button>
        </div>

        <ul class="item-list">
          <li v-for="(item, ii) in group.items" :key="item.id">
            <div class="row" :class="{ dim: item.hidden }">
              <button
                type="button"
                class="chev-btn"
                :aria-label="`${open.has(item.id) ? 'Collapse' : 'Expand'} ${item.label} sub-items`"
                :aria-expanded="open.has(item.id)"
                @click="toggleOpen(item.id)"
              >
                <AppIcon
                  name="chevronRight"
                  :size="14"
                  :stroke-width="2.2"
                  :class="{
                    turned: open.has(item.id),
                    faint: !item.children.length && !draft.isSportsItem(item),
                  }"
                />
              </button>
              <button
                type="button"
                class="icon-pick"
                :class="{ active: mediaFor === item }"
                :aria-label="`Choose icon for ${item.label} from Media`"
                title="Choose icon from Media"
                @click="mediaFor = item"
              >
                <img v-if="iconSrc(item)" :src="iconSrc(item)" alt="" />
                <AppIcon v-else-if="item.icon" :name="item.icon" :size="18" />
                <span v-else class="initial">{{ item.label.charAt(0) }}</span>
              </button>
              <input v-model="item.label" type="text" class="text" aria-label="Menu label" />
              <button
                v-if="draft.isSportsItem(item)"
                type="button"
                class="page dropdown-note to-sports"
                title="Sub-items are the sportsbooks chosen in Providers & Sports"
                @click="draft.view = 'providers'"
              >
                Sportsbooks →
              </button>
              <PageLinkSelect
                v-else
                v-model="item.url"
                :label="
                  item.children.length
                    ? `Page ${item.label} opens, with its dropdown`
                    : `Page ${item.label} opens`
                "
                class="page"
              />
              <button
                type="button"
                class="icon-btn"
                :class="{ warn: item.hidden }"
                :aria-label="`${item.hidden ? 'Show' : 'Hide'} ${item.label}`"
                :aria-pressed="!!item.hidden"
                @click="item.hidden = !item.hidden"
              >
                <AppIcon :name="item.hidden ? 'eyeOff' : 'eye'" :size="17" />
              </button>
              <button
                type="button"
                class="icon-btn"
                :aria-label="`Move ${item.label} up`"
                :disabled="ii === 0"
                @click="moveItem(group.items, ii, -1)"
              >
                <AppIcon name="arrowUp" :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn"
                :aria-label="`Move ${item.label} down`"
                :disabled="ii === group.items.length - 1"
                @click="moveItem(group.items, ii, 1)"
              >
                <AppIcon name="arrowDown" :size="15" />
              </button>
              <button
                type="button"
                class="icon-btn danger"
                :aria-label="`Delete ${item.label}`"
                @click="group.items.splice(ii, 1)"
              >
                <AppIcon name="close" :size="15" />
              </button>
            </div>

            <p v-if="draft.isSportsItem(item) && open.has(item.id)" class="kids sports-note">
              Sports' sub-items are the sportsbooks you pick in Providers &amp; Sports ({{
                draft.sports.books.length
              }}
              chosen{{ draft.sports.on ? '' : ', Sports is off' }}).
            </p>
            <ul v-else-if="open.has(item.id)" class="kids">
              <li v-for="(child, ci) in item.children" :key="child.id">
                <div class="row small" :class="{ dim: child.hidden }">
                  <button
                    type="button"
                    class="icon-pick"
                    :class="{ active: mediaFor === child }"
                    :aria-label="`Choose icon for ${child.label} from Media`"
                    title="Choose icon from Media"
                    @click="mediaFor = child"
                  >
                    <img v-if="iconSrc(child)" :src="iconSrc(child)" alt="" />
                    <AppIcon v-else-if="child.icon" :name="child.icon" :size="16" />
                    <span v-else class="initial">{{ child.label.charAt(0) }}</span>
                  </button>
                  <input
                    v-model="child.label"
                    type="text"
                    class="text"
                    :aria-label="`Sub-item ${ci + 1} of ${item.label}`"
                  />
                  <PageLinkSelect
                    v-model="child.url"
                    :label="`Page ${child.label} opens`"
                    class="page"
                  />
                  <button
                    type="button"
                    class="icon-btn"
                    :class="{ warn: child.hidden }"
                    :aria-label="`${child.hidden ? 'Show' : 'Hide'} ${child.label}`"
                    :aria-pressed="!!child.hidden"
                    @click="child.hidden = !child.hidden"
                  >
                    <AppIcon :name="child.hidden ? 'eyeOff' : 'eye'" :size="17" />
                  </button>
                  <button
                    type="button"
                    class="icon-btn"
                    :aria-label="`Move ${child.label} up`"
                    :disabled="ci === 0"
                    @click="moveItem(item.children, ci, -1)"
                  >
                    <AppIcon name="arrowUp" :size="15" />
                  </button>
                  <button
                    type="button"
                    class="icon-btn"
                    :aria-label="`Move ${child.label} down`"
                    :disabled="ci === item.children.length - 1"
                    @click="moveItem(item.children, ci, 1)"
                  >
                    <AppIcon name="arrowDown" :size="15" />
                  </button>
                  <button
                    type="button"
                    class="icon-btn danger"
                    :aria-label="`Delete ${child.label}`"
                    @click="item.children.splice(ci, 1)"
                  >
                    <AppIcon name="close" :size="15" />
                  </button>
                </div>
              </li>
              <li>
                <button type="button" class="add-link" @click="addSub(item)">
                  <AppIcon name="plus" :size="15" /> Add sub-item
                </button>
              </li>
            </ul>
          </li>
        </ul>
        <div class="group-foot">
          <button type="button" class="add-item" @click="addItem(group)">
            <AppIcon name="plus" :size="15" /> Add item
          </button>
        </div>
      </div>

      <button type="button" class="add-group" @click="layout.menu.push(makeMenuGroup())">
        <AppIcon name="plus" :size="17" /> Add group
      </button>
    </section>

    <aside class="preview" aria-label="Sidebar preview">
      <div>
        <p class="eyebrow">Preview</p>
        <h2>What players see</h2>
        <p class="muted">Hidden items are left out. Updates as you edit.</p>
      </div>
      <div v-if="layout.showSidebar" class="side">
        <div v-for="g in preview" :key="g.id" class="side-card">
          <span v-for="i in g.items" :key="i.id" class="side-item-wrap">
            <span class="side-item">
              <img v-if="iconSrc(i)" :src="iconSrc(i)" alt="" class="side-img" />
              <AppIcon v-else-if="i.icon" :name="i.icon" :size="16" class="side-icon" />
              <span v-else class="side-icon initial">{{ i.label.charAt(0) }}</span>
              <span class="side-label">{{ i.label }}</span>
              <AppIcon
                v-if="i.kids.length"
                name="chevronDown"
                :size="13"
                class="side-chev"
                :class="{ turned: open.has(i.id) }"
              />
            </span>
            <template v-if="i.kids.length && open.has(i.id)">
              <span v-for="k in i.kids" :key="k.id" class="side-kid">
                <img v-if="iconSrc(k)" :src="iconSrc(k)" alt="" class="side-img small" />
                <AppIcon v-else-if="k.icon" :name="k.icon" :size="13" class="side-icon" />
                <i v-else-if="k.mark" class="kid-mark" :style="{ background: k.tile }">{{
                  k.mark
                }}</i>
                {{ k.label }}
              </span>
            </template>
          </span>
        </div>
        <div v-if="layout.showInstall" class="side-install">
          <strong>Get the app</strong>
          <span>Add it to your phone for quick access.</span>
        </div>
      </div>
      <p v-else class="off-note">
        Left navigation is off. Players use the top bar menu button only.
      </p>
    </aside>

    <MediaPicker
      :open="!!mediaFor"
      :title="`Choose icon for ${mediaFor?.label ?? ''}`"
      subtitle="Sidebar menu. A small square PNG or SVG with a see-through background works best."
      :current="mediaFor?.iconUrl"
      @close="mediaFor = null"
      @pick="mediaFor && (mediaFor.iconUrl = $event)"
    />
  </div>
</template>

<style scoped>
.leftnav {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  min-height: 0;
  background: var(--ed-canvas);
}

.items {
  /* Anchors the visually-hidden labels inside, so they scroll with it instead of stretching
     the whole window (an empty strip below the editor). */
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;
  padding: 20px 24px 32px;
  overflow-y: auto;
}

/* Groups keep their full height; the column scrolls instead of squashing them. */
.items > *,
.preview > * {
  flex-shrink: 0;
}

.muted {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

/* ---- Switches ---- */
.switches {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
}

.switch-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
  cursor: pointer;
}

.switch-text {
  display: grid;
  flex: 1;
  gap: 2px;
}

.switch-text strong {
  font-size: 14px;
  font-weight: 600;
}

.switch-text small {
  color: var(--ed-text-soft);
  font-size: 12px;
}

.switch-card input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.track {
  position: relative;
  display: block;
  flex-shrink: 0;
  width: 42px;
  height: 24px;
  border-radius: 999px;
  background: var(--ed-border-strong);
}

.knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  transition: left 0.15s;
}

.switch-card input:checked + .track {
  background: var(--ed-primary);
}

.switch-card input:checked + .track .knob {
  left: 21px;
}

.switch-card input:focus-visible + .track {
  outline: 2px solid var(--ed-primary);
  outline-offset: 2px;
}

/* ---- Groups ---- */
.group {
  overflow: hidden;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
}

.group-head {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 48px;
  padding: 0 8px 0 16px;
  border-bottom: 1px solid var(--ed-border);
  background: var(--ed-sidebar);
}

.group-name {
  flex: 1;
  min-width: 0;
}

.group-name input {
  width: 100%;
  max-width: 280px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
}

.group-name input:focus {
  border-color: var(--ed-primary);
  outline: none;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.group-title {
  margin-right: 6px;
  color: var(--ed-text-soft);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.item-list,
.kids {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  list-style: none;
}

.item-list {
  padding: 6px 8px;
}

.kids {
  margin: 0 0 6px 36px;
  padding: 0 0 0 14px;
  border-left: 2px solid var(--ed-border);
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 0 4px;
  border-radius: 8px;
}

.row.small {
  min-height: 48px;
}

.row.dim {
  opacity: 0.5;
}

.chev-btn {
  display: grid;
  flex-shrink: 0;
  width: 28px;
  height: 36px;
  place-items: center;
  border: 0;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.turned {
  transform: rotate(90deg);
}

.faint {
  color: var(--ed-border-strong);
}

.icon-pick {
  display: grid;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  place-items: center;
  padding: 0;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-text);
  cursor: pointer;
}

.small .icon-pick {
  width: 36px;
  height: 36px;
}

.icon-pick:hover,
.icon-pick.active {
  border-color: var(--ed-primary);
}

.icon-pick img {
  width: 70%;
  height: 70%;
  object-fit: contain;
}

.initial {
  font-size: 13px;
  font-weight: 700;
}

.text {
  flex: 1;
  width: 0;
  min-width: 0;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
}

.small .text {
  height: 38px;
  font-size: 13px;
  font-weight: 400;
}

.text:focus {
  border-color: var(--ed-primary);
  outline: none;
}

.page {
  flex-shrink: 0;
  width: 176px;
}

.page :deep(select) {
  height: 40px;
  font-size: 13px;
}

.to-sports {
  height: 40px;
  border: 1px dashed var(--ed-border-strong);
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.sports-note {
  padding: 8px 0 8px 14px;
  color: var(--ed-text-soft);
  font-size: 12px;
}

.kid-mark {
  display: grid;
  width: 16px;
  height: 16px;
  place-items: center;
  border-radius: 4px;
  color: #fff;
  font-size: 7px;
  font-style: normal;
  font-weight: 700;
}

.dropdown-note {
  color: var(--ed-muted);
  font-size: 12px;
}

.icon-btn {
  display: grid;
  flex-shrink: 0;
  width: 32px;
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

.icon-btn.danger {
  color: var(--ed-danger);
}

.icon-btn.warn {
  color: var(--ed-warn-text);
}

.add-link,
.add-item,
.add-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.group-foot {
  display: flex;
  gap: 6px;
  padding: 4px 12px 10px;
}

.add-item {
  padding: 0 12px;
  border: 1px dashed var(--ed-border-strong);
}

.add-group {
  justify-content: center;
  height: 48px;
  border: 1.5px dashed var(--ed-border-strong);
  border-radius: 12px;
  font-size: 14px;
}

.add-link:hover,
.add-item:hover,
.add-group:hover {
  background: var(--ed-primary-soft);
}

/* ---- Preview: the site's own dark sidebar ---- */
.preview {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  padding: 20px 20px 24px;
  overflow-y: auto;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.eyebrow {
  margin: 0 0 4px;
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.preview h2 {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 600;
}

.side {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  border: 1px solid #334155;
  border-radius: 14px;
  background: #0f172a;
}

.side-card {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 6px;
  border-radius: 12px;
  background: #131c2e;
}

.side-item-wrap {
  display: flex;
  flex-direction: column;
}

.side-item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 38px;
  padding: 0 10px;
  color: #fff;
  font-size: 13px;
}

.side-label {
  flex: 1;
}

.side-icon {
  color: #4ade80;
}

.side-img {
  width: 16px;
  height: 16px;
  object-fit: contain;
}

.side-img.small {
  width: 13px;
  height: 13px;
}

.side-chev {
  color: #94a3b8;
}

.side-chev.turned {
  transform: rotate(180deg);
}

.side-kid {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 32px;
  padding: 0 10px 0 30px;
  color: #cbd5e1;
  font-size: 12px;
}

.side-install {
  display: grid;
  gap: 3px;
  padding: 12px;
  border-radius: 12px;
  background: #166534;
}

.side-install strong {
  color: #fff;
  font-size: 13px;
}

.side-install span {
  color: #dcfce7;
  font-size: 11px;
}

.off-note {
  margin: 0;
  padding: 14px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  color: var(--ed-text-soft);
  font-size: 13px;
}

@media (max-width: 900px) {
  .leftnav {
    grid-template-columns: minmax(0, 1fr);
    overflow-y: auto;
  }

  .items,
  .preview {
    overflow: visible;
  }

  .preview {
    border-top: 1px solid var(--ed-border);
    border-left: 0;
  }

  .page {
    width: 120px;
  }
}
</style>

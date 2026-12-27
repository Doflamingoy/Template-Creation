<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import PageLinkSelect from './PageLinkSelect.vue'
import { makeFooterGroup, makeFooterLink, moveItem, type FooterGroup } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

// Footer link groups: a title and its links, each optionally opening a page.
const draft = usePageDraftStore()

function removeGroup(index: number, group: FooterGroup) {
  if (group.links.length && !window.confirm(`Delete “${group.title}” and its links?`)) return
  draft.siteLayout.footerGroups.splice(index, 1)
}
</script>

<template>
  <div class="footer-editor">
    <div v-for="(group, gi) in draft.siteLayout.footerGroups" :key="group.id" class="group-card">
      <div class="group-head">
        <input
          v-model="group.title"
          type="text"
          class="text title"
          :aria-label="`Group ${gi + 1} title`"
        />
        <div class="actions">
          <button
            type="button"
            aria-label="Move group left"
            :disabled="gi === 0"
            @click="moveItem(draft.siteLayout.footerGroups, gi, -1)"
          >
            <AppIcon name="arrowUp" :size="14" />
          </button>
          <button
            type="button"
            aria-label="Move group right"
            :disabled="gi === draft.siteLayout.footerGroups.length - 1"
            @click="moveItem(draft.siteLayout.footerGroups, gi, 1)"
          >
            <AppIcon name="arrowDown" :size="14" />
          </button>
          <button
            type="button"
            class="danger"
            :aria-label="`Delete group ${group.title}`"
            @click="removeGroup(gi, group)"
          >
            <AppIcon name="trash" :size="14" />
          </button>
        </div>
      </div>

      <div v-for="(link, li) in group.links" :key="link.id" class="link">
        <input
          v-model="link.label"
          type="text"
          class="text"
          :aria-label="`Link ${li + 1} in ${group.title}`"
        />
        <div class="link-row">
          <PageLinkSelect
            v-model="link.url"
            :label="`Page ${link.label} opens`"
            class="link-page"
          />
          <div class="actions">
            <button
              type="button"
              aria-label="Move link up"
              :disabled="li === 0"
              @click="moveItem(group.links, li, -1)"
            >
              <AppIcon name="arrowUp" :size="14" />
            </button>
            <button
              type="button"
              aria-label="Move link down"
              :disabled="li === group.links.length - 1"
              @click="moveItem(group.links, li, 1)"
            >
              <AppIcon name="arrowDown" :size="14" />
            </button>
            <button
              type="button"
              class="danger"
              :aria-label="`Delete link ${link.label}`"
              @click="group.links.splice(li, 1)"
            >
              <AppIcon name="close" :size="14" />
            </button>
          </div>
        </div>
      </div>

      <button type="button" class="link-add" @click="group.links.push(makeFooterLink())">
        <AppIcon name="plus" :size="12" /> Add link
      </button>
    </div>

    <button
      type="button"
      class="add-group"
      @click="draft.siteLayout.footerGroups.push(makeFooterGroup())"
    >
      <AppIcon name="plus" :size="14" /> Add group
    </button>
  </div>
</template>

<style scoped>
/* minmax(0, …) + width: 0 on inputs: an input's built-in width would otherwise
   stretch these grids past the panel's edge. */
.footer-editor,
.group-card,
.link {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.footer-editor {
  gap: 10px;
}

.group-card {
  gap: 8px;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-canvas);
}

.group-head,
.link-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.link {
  gap: 4px;
  padding: 8px;
  border: 1px solid var(--ed-border);
  border-radius: 6px;
  background: var(--ed-surface);
}

.text {
  flex: 1;
  width: 0;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 4px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
}

/* A link's name gets the full row; its page picker and buttons share the next one. */
.link > .text {
  width: 100%;
}

.link-page {
  flex: 1;
}

.text.title {
  height: 32px;
  font-weight: 600;
}

.text:focus {
  outline: none;
  border-color: var(--ed-primary);
  box-shadow: 0 0 0 1px var(--ed-primary);
}

.actions {
  display: flex;
  gap: 2px;
}

.actions button {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 4px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.actions button:hover:not(:disabled) {
  background: var(--ed-hover);
}

.actions button:disabled {
  color: var(--ed-border-strong);
  cursor: default;
}

.danger {
  color: var(--ed-danger) !important;
}

.link-add {
  display: inline-flex;
  align-items: center;
  justify-self: start;
  gap: 4px;
  padding: 2px 4px;
  border: 0;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.add-group {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  border: 1px dashed var(--ed-border-strong);
  border-radius: 8px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.add-group:hover {
  background: var(--ed-primary-soft);
}
</style>

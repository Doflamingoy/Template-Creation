<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import type { MenuAction } from '@/lib/pageDraft'

defineProps<{ actions: MenuAction[]; label: string }>()

const open = ref(false)
const root = ref<HTMLElement | null>(null)

function onDocumentPointer(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}

function choose(action: MenuAction) {
  open.value = false
  action.run()
}

onMounted(() => document.addEventListener('mousedown', onDocumentPointer))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocumentPointer))
</script>

<template>
  <div ref="root" class="row-menu" @keydown.esc="open = false">
    <button
      type="button"
      class="trigger"
      :aria-label="label"
      :aria-expanded="open"
      aria-haspopup="menu"
      @click.stop="open = !open"
    >
      <AppIcon name="kebab" :size="18" :stroke-width="3" />
    </button>
    <ul v-if="open" class="menu" role="menu">
      <li v-for="action in actions" :key="action.label" role="none">
        <button
          type="button"
          role="menuitem"
          :disabled="action.disabled"
          :class="{ danger: action.danger }"
          @click.stop="choose(action)"
        >
          {{ action.label }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.row-menu {
  position: relative;
  flex-shrink: 0;
}

.trigger {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.trigger:hover,
.trigger[aria-expanded='true'] {
  background: var(--ed-hover);
}

.menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 20;
  min-width: 150px;
  margin: 0;
  padding: 4px;
  list-style: none;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-surface);
  box-shadow: var(--ed-shadow);
}

.menu button {
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: 5px;
  background: none;
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.menu button:hover:not(:disabled) {
  background: var(--ed-hover);
}

.menu button:disabled {
  color: var(--ed-muted);
  cursor: default;
}

.menu button.danger {
  color: var(--ed-danger);
}
</style>

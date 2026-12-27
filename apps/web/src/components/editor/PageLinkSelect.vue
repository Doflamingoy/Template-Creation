<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { usePageDraftStore } from '@/stores/pageDraft'

/** Page slug the link opens (a Casino Lobby tab: "/casino-lobby?tab=slots"); '' for none. */
const model = defineModel<string>({ required: true })
defineProps<{ label: string }>()

const draft = usePageDraftStore()
// Keep an address that no page uses (e.g. a renamed page) visible instead of dropping it.
const orphan = computed(() =>
  model.value &&
  !draft.pages.some((p) => p.slug === model.value) &&
  !draft.casinoLobbyTabs.some((t) => t.url === model.value)
    ? model.value
    : '',
)
</script>

<template>
  <label class="link-select" :class="{ off: !model }">
    <AppIcon name="arrowLeft" :size="12" class="link-icon" />
    <select v-model="model" :aria-label="label">
      <option value="">No link</option>
      <option v-for="p in draft.pages" :key="p.id" :value="p.slug" :title="p.slug">
        {{ p.name }}
      </option>
      <optgroup v-if="draft.casinoLobbyTabs.length" label="Casino Lobby tabs">
        <option v-for="t in draft.casinoLobbyTabs" :key="t.url" :value="t.url" :title="t.url">
          {{ draft.casinoLobbyPage?.name }} › {{ t.label }}
        </option>
      </optgroup>
      <option v-if="orphan" :value="orphan">{{ orphan }} (no page)</option>
    </select>
  </label>
</template>

<style scoped>
.link-select {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  color: var(--ed-primary);
}

.link-select.off {
  color: var(--ed-muted);
}

/* Arrow pointing right = "goes to". */
.link-icon {
  flex-shrink: 0;
  transform: rotate(180deg);
}

select {
  flex: 1;
  width: 0;
  min-width: 0;
  height: 24px;
  padding: 0 4px;
  border: 1px solid var(--ed-border);
  border-radius: 4px;
  background: var(--ed-surface);
  color: inherit;
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
}

select:focus {
  outline: none;
  border-color: var(--ed-primary);
}
</style>

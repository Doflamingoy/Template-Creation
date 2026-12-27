<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import MediaPicker from './MediaPicker.vue'
import { formatDims, mediaIdOf } from '@/lib/media'
import { usePageDraftStore } from '@/stores/pageDraft'

// An image field: a Media library photo (shown as a thumbnail) or a pasted link.
// "Choose" opens the picker; the value is `media:<id>` or the link itself.
const model = defineModel<string>({ required: true })
const props = defineProps<{
  label: string
  pickerTitle: string
  pickerSubtitle?: string
  minWidth?: number
  placeholder?: string
  hint?: string
}>()

const draft = usePageDraftStore()
const open = ref(false)

const file = computed(() => draft.mediaById(mediaIdOf(model.value)))
const missing = computed(() => mediaIdOf(model.value) !== null && !file.value)
/** Logos uploaded before the Media library existed are kept inline. */
const inline = computed(() => model.value.startsWith('data:'))
</script>

<template>
  <div class="image-field">
    <div v-if="file || inline || missing" class="chip">
      <span class="thumb" aria-hidden="true">
        <img v-if="file || inline" :src="file ? file.dataUrl : model" alt="" />
        <AppIcon v-else name="image" :size="16" />
      </span>
      <span class="text">
        <span class="label">{{ props.label }}</span>
        <strong>{{ file ? file.name : inline ? 'Uploaded image' : 'Photo was deleted' }}</strong>
        <small v-if="file">{{ formatDims(file) }}</small>
      </span>
      <span class="actions">
        <button type="button" class="link-btn" @click="open = true">Change</button>
        <button
          type="button"
          class="link-btn danger"
          :aria-label="`Remove ${props.label.toLowerCase()}`"
          @click="model = ''"
        >
          Remove
        </button>
      </span>
    </div>
    <FieldInput
      v-else
      v-model="model"
      :label="props.label"
      :placeholder="props.placeholder ?? 'https://…'"
      :hint="props.hint"
    >
      <template #trailing>
        <button
          type="button"
          class="choose"
          :aria-label="`Choose ${props.label.toLowerCase()} from Media`"
          title="Choose from Media"
          @click="open = true"
        >
          <AppIcon name="image" :size="18" />
        </button>
      </template>
    </FieldInput>

    <MediaPicker
      :open="open"
      :title="props.pickerTitle"
      :subtitle="props.pickerSubtitle"
      :min-width="props.minWidth"
      :current="model"
      @close="open = false"
      @pick="model = $event"
    />
  </div>
</template>

<style scoped>
.image-field {
  min-width: 0;
}

/* In narrow spots (a slide card in the inspector) the buttons wrap below the name instead
   of widening the card past the panel. */
.chip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  padding: 8px 10px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 6px;
}

.thumb {
  display: grid;
  flex-shrink: 0;
  width: 56px;
  height: 40px;
  place-items: center;
  overflow: hidden;
  border-radius: 4px;
  background: var(--ed-canvas);
  color: var(--ed-muted);
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.text {
  display: grid;
  flex: 1 1 110px;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  line-height: 1.3;
}

.label {
  color: var(--ed-muted);
  font-size: 11px;
}

.text strong {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.text small {
  color: var(--ed-muted);
  font-size: 11px;
}

.actions {
  display: flex;
  margin-left: auto;
}

.link-btn {
  flex-shrink: 0;
  min-height: 32px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--ed-primary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.link-btn:hover {
  background: var(--ed-hover);
}

.link-btn.danger {
  color: var(--ed-danger);
}

.choose {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.choose:hover {
  background: var(--ed-hover);
  color: var(--ed-primary);
}
</style>

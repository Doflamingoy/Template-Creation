<script setup lang="ts">
import { useId } from 'vue'

const model = defineModel<string>({ required: true })
defineProps<{
  label: string
  multiline?: boolean
  placeholder?: string
  readonly?: boolean
  hint?: string
}>()
const id = useId()
</script>

<template>
  <div class="field" :class="{ 'has-trailing': $slots.trailing }">
    <label :for="id">{{ label }}</label>
    <textarea
      v-if="multiline"
      :id="id"
      v-model="model"
      rows="3"
      :placeholder="placeholder"
      :readonly="readonly"
    />
    <input
      v-else
      :id="id"
      v-model="model"
      type="text"
      :placeholder="placeholder"
      :readonly="readonly"
    />
    <span v-if="$slots.trailing" class="trailing"><slot name="trailing" /></span>
    <p v-if="hint" class="hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.field {
  position: relative;
}

label {
  position: absolute;
  top: -7px;
  left: 9px;
  padding: 0 4px;
  background: var(--ed-surface);
  color: var(--ed-muted);
  font-size: 11px;
  line-height: 14px;
}

input,
textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 4px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  resize: vertical;
}

.has-trailing input {
  padding-right: 40px;
}

input:read-only,
textarea:read-only {
  background: var(--ed-hover);
  color: var(--ed-text-soft);
}

.hint {
  margin-top: 4px;
  color: var(--ed-muted);
  font-size: 11px;
}

input:focus,
textarea:focus {
  outline: none;
  border-color: var(--ed-primary);
  box-shadow: 0 0 0 1px var(--ed-primary);
}

.trailing {
  position: absolute;
  /* Centre on the input itself, not the whole field (which may include a hint). */
  top: 21px;
  right: 10px;
  display: flex;
  transform: translateY(-50%);
  color: var(--ed-muted);
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import FieldInput from './FieldInput.vue'
import ImageField from './ImageField.vue'
import { SIGN_UP_URL, type Block } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

// The Hero Banner's settings: its headline, button (the Sign Up form or a page) and
// background image.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
const block = computed(() => draft.blockById(props.blockId) as Extract<Block, { type: 'hero' }>)
</script>

<template>
  <div class="panel fields cms-form">
    <FieldInput v-model="block.title" label="Headline" />
    <FieldInput v-model="block.ctaText" label="Button" hint="Leave empty for no button." />
    <label class="select-field">
      <span>Button opens</span>
      <select v-model="block.ctaUrl">
        <option :value="SIGN_UP_URL">Sign Up form</option>
        <option v-for="p in draft.pages" :key="p.id" :value="p.slug">{{ p.name }}</option>
      </select>
    </label>
    <ImageField
      v-model="block.image"
      label="Background image"
      picker-title="Choose background image"
      :picker-subtitle="`${block.label}. Art sits on the right; best at 1120 × 265 or wider.`"
    />
  </div>
</template>

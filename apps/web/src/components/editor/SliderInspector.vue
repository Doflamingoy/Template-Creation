<script setup lang="ts">
import { computed } from 'vue'
import FieldInput from './FieldInput.vue'
import type { Block } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

type SliderBlock = Extract<Block, { type: 'gameGrid' }>

// Inspector for the Game Slider widget ({{csnlb}}), laid out like the CMS's Game Slider form.
// The title isn't typed: it's the Game Type picked below (a Casino sub-item, e.g. "Slots"),
// which also sets where "See all" goes. Display and sorting keep their defaults.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
/** The store's block, edited in place like the rest of the inspector. */
const block = computed(() => draft.blockById(props.blockId) as SliderBlock)
const slider = computed(() => block.value.slider)

/** Casino sub-items, plus this slider's own type if it's no longer in the menu. */
const gameTypes = computed(() => {
  const own = slider.value.gameType
  const list = draft.casinoGameTypes
  return own && !list.includes(own) ? [own, ...list] : list
})
</script>

<template>
  <div class="cms-form">
    <!-- General -->
    <div class="panel fields">
      <div class="alias">
        <span>Title</span>
        <strong class="title">{{ block.title }}</strong>
        <small>Set by Game Type.</small>
      </div>
    </div>

    <!-- Games -->
    <div class="panel fields">
      <h3>Games</h3>
      <label class="select-field">
        <span>Game Type</span>
        <select
          :value="slider.gameType"
          @change="draft.setSliderGameType(blockId, ($event.target as HTMLSelectElement).value)"
        >
          <option v-for="t in gameTypes" :key="t" :value="t">{{ t }}</option>
        </select>
      </label>
      <FieldInput
        v-model="block.slider.gameLobbyTitle"
        label="Game Lobby Title"
        :placeholder="block.title"
      />
    </div>
  </div>
</template>

<style scoped>
.title {
  color: var(--ed-text);
  font-size: 14px;
  font-weight: 600;
}
</style>

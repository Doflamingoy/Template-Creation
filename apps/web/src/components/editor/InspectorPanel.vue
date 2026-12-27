<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import LobbyInspector from './LobbyInspector.vue'
import SliderInspector from './SliderInspector.vue'
import BannerFields from './BannerFields.vue'
import ContainerInspector from './ContainerInspector.vue'
import VipInspector from './VipInspector.vue'
import PromotionsInspector from './PromotionsInspector.vue'
import AffiliateInspector from './AffiliateInspector.vue'
import PromoDetailInspector from './PromoDetailInspector.vue'
import ProvablyFairInspector from './ProvablyFairInspector.vue'
import HeroInspector from './HeroInspector.vue'
import {
  BLOCK_CATEGORY,
  BLOCK_DESCRIPTIONS,
  PLACEHOLDER,
  blockLabel,
  makeCard,
  makeSlide,
  moveItem,
  type CardColumns,
} from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

const CARD_COLUMNS: CardColumns[] = [2, 3, 4]

const draft = usePageDraftStore()
const block = computed(() => draft.selectedBlock)

function onSlideFocusOut(event: FocusEvent) {
  const card = event.currentTarget as HTMLElement
  if (!card.contains(event.relatedTarget as Node | null)) draft.focusedSlide = null
}
</script>

<template>
  <aside class="inspector">
    <template v-if="block">
      <p class="eyebrow">{{ BLOCK_CATEGORY[block.type] }}</p>
      <h2>{{ blockLabel(block) }}</h2>
      <p class="description">{{ BLOCK_DESCRIPTIONS[block.type] }}</p>

      <!-- Banner Rotator -->
      <div v-if="block.type === 'carousel'" class="panel">
        <div class="panel-head">
          <h3>Banners</h3>
          <button type="button" class="btn-add" @click="block.slides.push(makeSlide())">
            <AppIcon name="plus" :size="16" /> Add item
          </button>
        </div>
        <div
          v-for="(slide, i) in block.slides"
          :key="slide.id"
          class="item-card"
          @focusin="draft.focusedSlide = i"
          @focusout="onSlideFocusOut"
        >
          <BannerFields
            :block-id="block.id"
            :index="i"
            :where="`${blockLabel(block)} · banner ${i + 1}`"
          />
          <div class="item-actions">
            <button
              type="button"
              aria-label="Move banner up"
              :disabled="i === 0"
              @click="moveItem(block.slides, i, -1)"
            >
              <AppIcon name="arrowUp" :size="18" />
            </button>
            <button
              type="button"
              aria-label="Move banner down"
              :disabled="i === block.slides.length - 1"
              @click="moveItem(block.slides, i, 1)"
            >
              <AppIcon name="arrowDown" :size="18" />
            </button>
            <button
              type="button"
              class="danger"
              aria-label="Delete banner"
              @click="block.slides.splice(i, 1)"
            >
              <AppIcon name="trash" :size="18" />
            </button>
          </div>
        </div>
      </div>

      <!-- Hero Banner -->
      <HeroInspector v-else-if="block.type === 'hero'" :block-id="block.id" />

      <!-- Marquee -->
      <div v-else-if="block.type === 'marquee'" class="panel">
        <div class="panel-head">
          <h3>Messages</h3>
          <button type="button" class="btn-add" @click="block.items.push(PLACEHOLDER)">
            <AppIcon name="plus" :size="16" /> Add item
          </button>
        </div>
        <div v-for="(item, i) in block.items" :key="i" class="item-card">
          <FieldInput
            :model-value="item"
            :label="`Message ${i + 1}`"
            @update:model-value="block.items[i] = $event"
          />
          <div class="item-actions">
            <button
              type="button"
              aria-label="Move message up"
              :disabled="i === 0"
              @click="moveItem(block.items, i, -1)"
            >
              <AppIcon name="arrowUp" :size="18" />
            </button>
            <button
              type="button"
              aria-label="Move message down"
              :disabled="i === block.items.length - 1"
              @click="moveItem(block.items, i, 1)"
            >
              <AppIcon name="arrowDown" :size="18" />
            </button>
            <button
              type="button"
              class="danger"
              aria-label="Delete message"
              @click="block.items.splice(i, 1)"
            >
              <AppIcon name="trash" :size="18" />
            </button>
          </div>
        </div>
      </div>

      <!-- Recent big wins: the wins themselves come from the site once it's live. -->
      <template v-else-if="block.type === 'bigWins'">
        <div class="panel fields">
          <FieldInput
            v-model="block.title"
            label="Title"
            hint="Wins shown here are samples; the live site shows real recent wins."
          />
        </div>
      </template>

      <!-- Game slider -->
      <template v-else-if="block.type === 'gameGrid'">
        <SliderInspector :block-id="block.id" />
      </template>

      <template v-else-if="block.type === 'casinoLobby'">
        <LobbyInspector :block-id="block.id" />
      </template>

      <!-- Cards -->
      <template v-else-if="block.type === 'cards'">
        <div class="panel fields">
          <FieldInput v-model="block.title" label="Title" />
          <div class="columns">
            <span id="cards-columns">Cards per row</span>
            <div class="segmented" role="radiogroup" aria-labelledby="cards-columns">
              <label v-for="n in CARD_COLUMNS" :key="n">
                <input v-model="block.columns" type="radio" name="cards-columns" :value="n" />
                <span>{{ n }}</span>
              </label>
            </div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head">
            <h3>Cards</h3>
            <button type="button" class="btn-add" @click="block.cards.push(makeCard())">
              <AppIcon name="plus" :size="16" /> Add item
            </button>
          </div>
          <div v-for="(card, i) in block.cards" :key="card.id" class="item-card">
            <FieldInput v-model="card.title" label="Title" />
            <FieldInput v-model="card.body" label="Text" multiline />
            <FieldInput v-model="card.ctaText" label="Cta text" />
            <FieldInput v-model="card.ctaUrl" label="Cta url" />
            <div class="item-actions">
              <button
                type="button"
                aria-label="Move card up"
                :disabled="i === 0"
                @click="moveItem(block.cards, i, -1)"
              >
                <AppIcon name="arrowUp" :size="18" />
              </button>
              <button
                type="button"
                aria-label="Move card down"
                :disabled="i === block.cards.length - 1"
                @click="moveItem(block.cards, i, 1)"
              >
                <AppIcon name="arrowDown" :size="18" />
              </button>
              <button
                type="button"
                class="danger"
                aria-label="Delete card"
                @click="block.cards.splice(i, 1)"
              >
                <AppIcon name="trash" :size="18" />
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- Container -->
      <ContainerInspector v-else-if="block.type === 'container'" :block-id="block.id" />

      <!-- VIP Club page -->
      <VipInspector v-else-if="block.type === 'vip'" :block-id="block.id" />
      <!-- Promotions page -->
      <PromotionsInspector v-else-if="block.type === 'promotions'" :block-id="block.id" />
      <!-- Affiliate page -->
      <AffiliateInspector v-else-if="block.type === 'affiliate'" :block-id="block.id" />
      <!-- A promotion's detail page -->
      <PromoDetailInspector v-else-if="block.type === 'promoDetail'" :block-id="block.id" />
      <!-- A Provably Fair page -->
      <ProvablyFairInspector v-else-if="block.type === 'provablyFair'" :block-id="block.id" />

      <!-- Feature -->
      <div v-else-if="block.type === 'feature'" class="panel fields">
        <FieldInput v-model="block.label" label="Outline label" />
        <FieldInput v-model="block.title" label="Title" />
        <FieldInput v-model="block.body" label="Body" multiline />
        <FieldInput v-model="block.ctaText" label="Cta text" />
        <FieldInput v-model="block.ctaUrl" label="Cta url" />
      </div>
    </template>

    <div v-else class="empty">
      <h2>No block selected</h2>
      <p>Pick a block in the outline or click one in the preview to edit it.</p>
    </div>
  </aside>
</template>

<style scoped>
.inspector {
  overflow-y: auto;
  padding: 18px 16px 32px;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.eyebrow {
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

h2 {
  margin-top: 8px;
  color: var(--ed-text);
  font-size: 17px;
  font-weight: 600;
}

.description {
  margin-top: 6px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--ed-border);
  color: var(--ed-text-soft);
  font-size: 12.5px;
  line-height: 1.5;
}

.panel {
  margin-top: 18px;
  padding: 12px;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-canvas);
}

.panel.fields,
.item-card {
  display: grid;
  gap: 16px;
}

.panel.fields {
  padding-top: 20px;
  background: var(--ed-surface);
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

h3 {
  margin: 0;
  color: var(--ed-text);
  font-size: 13px;
  font-weight: 600;
}

.btn-add {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 999px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.btn-add:hover {
  background: var(--ed-hover);
}

.item-card {
  padding: 18px 12px 8px;
  border: 1px solid var(--ed-border);
  border-radius: 6px;
  background: var(--ed-surface);
}

.item-card + .item-card {
  margin-top: 12px;
}

.item-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--ed-border);
}

.item-actions button {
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

.item-actions button:hover:not(:disabled) {
  background: var(--ed-hover);
}

.item-actions button:disabled {
  color: var(--ed-border-strong);
  cursor: default;
}

.item-actions .danger {
  color: var(--ed-danger);
}

.columns {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--ed-text);
  font-size: 13px;
}

.segmented {
  display: flex;
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 8px;
}

.segmented label + label {
  border-left: 1px solid var(--ed-border-strong);
}

.segmented input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.segmented span {
  display: block;
  min-width: 36px;
  padding: 6px 0;
  color: var(--ed-text-soft);
  font-size: 12.5px;
  text-align: center;
  cursor: pointer;
}

.segmented input:checked + span {
  background: var(--ed-primary-soft);
  color: var(--ed-primary-strong);
  font-weight: 600;
}

.segmented input:focus-visible + span {
  outline: 2px solid var(--ed-primary);
  outline-offset: -2px;
}

.empty {
  padding-top: 40px;
  text-align: center;
}

.empty p {
  margin-top: 8px;
  color: var(--ed-text-soft);
  font-size: 13px;
}
</style>

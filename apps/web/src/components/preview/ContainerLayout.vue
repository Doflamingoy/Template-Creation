<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { GAP_PX, layoutOption } from '@/lib/container'
import type { Block } from '@/lib/pageDraft'
import ContainerItems from './ContainerItems.vue'

type ContainerBlock = Extract<Block, { type: 'container' }>

// Container widget on the site: its areas (text and images) laid out as columns or a grid, or switched with
// tabs, a carousel or an accordion. Every area is in the markup (inactive ones `hidden`),
// so Publish exports all of them; the site script switches them on the live site.
const props = defineProps<{ block: ContainerBlock; editing: boolean }>()

const active = ref(0)
watch(
  () => props.block.areas.length,
  (n) => {
    if (active.value >= n) active.value = Math.max(0, n - 1)
  },
)

/** Grid columns per layout; Hero + 2 spans its first area across both columns. */
const columns = computed(() => {
  switch (props.block.layout) {
    case 'two':
    case 'grid4':
    case 'hero2':
      return 'repeat(2, minmax(0, 1fr))'
    case 'three':
      return 'repeat(3, minmax(0, 1fr))'
    case 'four':
      return 'repeat(4, minmax(0, 1fr))'
    default:
      return 'minmax(0, 1fr)'
  }
})

const style = computed(() => ({
  '--ct-gap': `${GAP_PX[props.block.gap]}px`,
  '--ct-cols': columns.value,
}))

function go(delta: -1 | 1) {
  const n = props.block.areas.length
  active.value = (active.value + delta + n) % n
}

function toggle(i: number) {
  active.value = active.value === i ? -1 : i
}
</script>

<template>
  <section
    class="ct"
    :class="[
      `ct-layout-${block.layout}`,
      `ct-bg-${block.background}`,
      { 'ct-boxed': block.width === 'boxed', 'ct-stack': block.stackOnPhones },
    ]"
    :data-layout="block.layout"
    :style="style"
    :aria-label="layoutOption(block.layout).name"
  >
    <!-- Tabs: a tab per area, one area shown. -->
    <template v-if="block.layout === 'tabs'">
      <div class="ct-tabs" role="tablist">
        <button
          v-for="(area, i) in block.areas"
          :key="area.id"
          type="button"
          role="tab"
          class="ct-tab"
          :data-ct-tab="i"
          :aria-selected="i === active"
          @click.stop="active = i"
        >
          {{ area.title || `Tab ${i + 1}` }}
        </button>
      </div>
      <div
        v-for="(area, i) in block.areas"
        :key="area.id"
        class="ct-area"
        role="tabpanel"
        :data-ct-panel="i"
        :hidden="i !== active"
      >
        <ContainerItems :items="area.items" />
        <p v-if="editing && !area.items.length" class="ct-empty">
          {{ area.title || `Tab ${i + 1}` }} is empty. Add text or an image in the container's
          settings.
        </p>
      </div>
    </template>

    <!-- Carousel: one area at a time, with arrows and dots. -->
    <template v-else-if="block.layout === 'carousel'">
      <div class="ct-slides">
        <div
          v-for="(area, i) in block.areas"
          :key="area.id"
          class="ct-area"
          :data-ct-panel="i"
          :hidden="i !== active"
        >
          <ContainerItems :items="area.items" />
          <p v-if="editing && !area.items.length" class="ct-empty">
            Slide {{ i + 1 }} is empty. Add text or an image in the container's settings.
          </p>
        </div>
        <button
          type="button"
          class="ct-arrow prev"
          data-ct-prev
          aria-label="Previous"
          @click.stop="go(-1)"
        >
          <AppIcon name="chevronLeft" :size="16" :stroke-width="2.5" />
        </button>
        <button
          type="button"
          class="ct-arrow next"
          data-ct-next
          aria-label="Next"
          @click.stop="go(1)"
        >
          <AppIcon name="chevronRight" :size="16" :stroke-width="2.5" />
        </button>
      </div>
      <div class="ct-dots">
        <button
          v-for="(area, i) in block.areas"
          :key="area.id"
          type="button"
          :data-ct-tab="i"
          :aria-label="`Slide ${i + 1}`"
          :aria-current="i === active"
          @click.stop="active = i"
        />
      </div>
    </template>

    <!-- Accordion: a header per area; one open at a time. -->
    <template v-else-if="block.layout === 'accordion'">
      <div v-for="(area, i) in block.areas" :key="area.id" class="ct-fold">
        <button
          type="button"
          class="ct-fold-head"
          :data-ct-toggle="i"
          :aria-expanded="i === active"
          @click.stop="toggle(i)"
        >
          <span>{{ area.title || `Section ${i + 1}` }}</span>
          <AppIcon name="chevronDown" :size="16" class="ct-chevron" />
        </button>
        <div class="ct-area" :data-ct-panel="i" :hidden="i !== active">
          <ContainerItems :items="area.items" />
          <p v-if="editing && !area.items.length" class="ct-empty">
            {{ area.title || `Section ${i + 1}` }} is empty. Add widgets in the container's
            settings.
          </p>
        </div>
      </div>
    </template>

    <!-- Columns, grids and the card box: every area shown. -->
    <div v-else class="ct-grid">
      <div v-for="(area, i) in block.areas" :key="area.id" class="ct-area">
        <ContainerItems :items="area.items" />
        <p v-if="editing && !area.items.length" class="ct-empty">
          Area {{ i + 1 }} is empty. Add text or an image in the container's settings.
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ct {
  container-type: inline-size;
}

.ct-boxed {
  max-width: 960px;
  margin-inline: auto;
}

.ct-bg-card,
.ct-layout-card {
  padding: 20px;
  border: 1px solid var(--s-border);
  border-radius: 14px;
  background: var(--s-surface);
}

.ct-bg-color {
  padding: 20px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--s-accent) 14%, var(--s-surface));
}

.ct-grid {
  display: grid;
  grid-template-columns: var(--ct-cols);
  gap: var(--ct-gap);
}

.ct-layout-hero2 .ct-grid > :first-child {
  grid-column: 1 / -1;
}

.ct-area {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ct-gap);
  min-width: 0;
  padding: 8px;
}

.ct-area[hidden] {
  display: none;
}

.ct-empty {
  margin: 0;
  padding: 22px 14px;
  border: 1px dashed var(--s-border);
  border-radius: 10px;
  color: var(--s-muted);
  font-size: 12px;
  text-align: center;
}

/* ---- Tabs ---- */
.ct-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 14px;
  overflow-x: auto;
  border-bottom: 1px solid var(--s-border);
}

.ct-tab {
  flex-shrink: 0;
  padding: 10px 14px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--s-muted);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.ct-tab[aria-selected='true'] {
  border-bottom-color: var(--s-accent);
  color: var(--s-heading);
}

/* ---- Carousel ---- */
.ct-slides {
  position: relative;
  padding-inline: 44px;
}

.ct-arrow {
  position: absolute;
  top: 50%;
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--s-surface-2);
  color: var(--s-heading);
  transform: translateY(-50%);
  cursor: pointer;
}

.ct-arrow.prev {
  left: 0;
}

.ct-arrow.next {
  right: 0;
}

.ct-dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 12px;
}

.ct-dots button {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--s-border);
  cursor: pointer;
}

.ct-dots button[aria-current='true'] {
  width: 22px;
  background: var(--s-accent);
}

/* ---- Accordion ---- */
.ct-fold + .ct-fold {
  margin-top: 8px;
}

.ct-fold-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--s-border);
  border-radius: 10px;
  background: var(--s-surface);
  color: var(--s-heading);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.ct-fold-head[aria-expanded='true'] .ct-chevron {
  transform: rotate(180deg);
}

/* Stack areas on phones: one column at phone width (the editor's desktop preview is
   narrower than a real desktop, so this waits for phone-sized widths). */
@container (max-width: 420px) {
  .ct-stack .ct-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .ct-stack.ct-layout-hero2 .ct-grid > :first-child {
    grid-column: auto;
  }
}
</style>

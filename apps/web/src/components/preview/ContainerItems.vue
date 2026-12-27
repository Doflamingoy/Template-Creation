<script setup lang="ts">
import type { ContainerItem } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

// One container area's content: text (a heading and a paragraph) and images. Images carry
// their field value in data-media, so Publish can point them at the exported image files.
defineProps<{ items: ContainerItem[] }>()
const draft = usePageDraftStore()
</script>

<template>
  <template v-for="item in items" :key="item.id">
    <div v-if="item.kind === 'text'" class="ct-text">
      <h3 v-if="item.heading.trim()">{{ item.heading }}</h3>
      <p v-if="item.body.trim()">{{ item.body }}</p>
    </div>
    <template v-else-if="item.image">
      <a v-if="item.link" class="ct-image" :href="item.link" @click.prevent>
        <img :src="draft.resolveImage(item.image)" :alt="item.alt" :data-media="item.image" />
      </a>
      <figure v-else class="ct-image">
        <img :src="draft.resolveImage(item.image)" :alt="item.alt" :data-media="item.image" />
      </figure>
    </template>
    <div v-else-if="draft.editing" class="ct-image ct-image-empty">No image chosen yet</div>
  </template>
</template>

<style scoped>
.ct-text h3 {
  margin: 0 0 6px;
  color: var(--s-heading);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.25;
}

.ct-text p {
  margin: 0;
  color: var(--s-text);
  font-size: 14px;
  line-height: 1.55;
  white-space: pre-line;
}

.ct-image {
  display: block;
  margin: 0;
  overflow: hidden;
  border-radius: 10px;
}

.ct-image img {
  display: block;
  width: 100%;
  height: auto;
}

.ct-image-empty {
  display: grid;
  min-height: 120px;
  place-items: center;
  border: 1px dashed var(--s-border);
  color: var(--s-muted);
  font-size: 12px;
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import FieldInput from './FieldInput.vue'
import ImageField from './ImageField.vue'
import PageLinkSelect from './PageLinkSelect.vue'
import type { Block } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

// One Banner Rotator banner: the CMS's Edit Banner fields that are set here. Order is the
// banner's place in the list (the arrows); Access, Link Type, Url Params, Target Window and
// Link Title keep their defaults (Public, internal, none, Parent, none). Order is the
// banner's place in the list (the arrows); Access, Link Type, Url Params, Target Window and
// Link Title keep their defaults (Public, internal, none, Parent, none).
const props = defineProps<{ blockId: string; index: number; where: string }>()
const draft = usePageDraftStore()
/** The store's banner, edited in place like the rest of the inspector. */
const slide = computed(
  () =>
    (draft.blockById(props.blockId) as Extract<Block, { type: 'carousel' }>).slides[props.index]!,
)

/** Banners link to a page of the site; an older external link becomes internal once a page is picked. */
function setPage(slug: string) {
  slide.value.ctaUrl = slug
  slide.value.linkType = 'internal'
}
</script>

<template>
  <div class="cms-form banner-fields">
    <FieldInput v-model="slide.title" label="Title" />

    <ImageField
      v-model="slide.backgroundImage"
      label="Desktop image"
      picker-title="Choose desktop image"
      :picker-subtitle="`${where}. Best at 1920 × 600 or wider.`"
      :min-width="1600"
    />
    <ImageField
      v-model="slide.mobileImage"
      label="Mobile image"
      picker-title="Choose mobile image"
      :picker-subtitle="`${where}. Shown on phones; empty uses the desktop image.`"
      placeholder="Same as desktop image"
    />

    <div class="select-field">
      <span>Page</span>
      <PageLinkSelect
        :model-value="slide.ctaUrl"
        label="Page the banner opens"
        @update:model-value="setPage"
      />
    </div>

    <div class="dates">
      <label class="select-field">
        <span>Publishing Start</span>
        <input v-model="slide.publishStart" type="datetime-local" />
      </label>
      <label class="select-field">
        <span>Publishing End</span>
        <input v-model="slide.publishEnd" type="datetime-local" :min="slide.publishStart" />
      </label>
    </div>
  </div>
</template>

<style scoped>
.banner-fields {
  display: grid;
  gap: 12px;
  min-width: 0;
}

.dates {
  display: grid;
  gap: 12px;
}

.dates input {
  min-width: 0;
}
</style>

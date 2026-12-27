<script setup lang="ts">
import { computed } from 'vue'
import type { Block } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

// The Hero Banner, in ufo.game's home page markup (home-page-container): a headline and a
// button on a background image. Publish sends it as a Container widget's HTML; the platform
// theme (pages/home/home-hero) styles the same classes, and hides it for signed-in players.
const props = defineProps<{ block: Extract<Block, { type: 'hero' }> }>()
const draft = usePageDraftStore()

const image = computed(() => props.block.image.trim())
const background = computed(() => {
  const url = draft.resolveImage(image.value)
  return url ? { backgroundImage: `url("${url.replace(/"/g, '%22')}")` } : undefined
})
</script>

<template>
  <div class="home-page-container">
    <div
      class="home-page-hero-container"
      :class="{ 'has-image': background }"
      :style="background"
      :data-media-bg="image || undefined"
    >
      <div class="home-page-hero-details">
        <h2>{{ block.title }}</h2>
        <a v-if="block.ctaText" :href="block.ctaUrl || '#'" @click.prevent>{{ block.ctaText }}</a>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* As ufo.game's (and the platform theme's home-hero rules, which come before these on the
   site), 265px tall: the art on the right, the headline and button on the left. */
.home-page-container {
  container-type: inline-size;
}

.home-page-container .home-page-hero-container {
  display: block;
  height: 265px;
  overflow: hidden;
  border-radius: 12px;
  background:
    radial-gradient(circle at 82% 40%, rgb(124 244 90 / 35%) 0, transparent 38%),
    radial-gradient(circle at 70% 70%, rgb(139 47 214 / 45%) 0, transparent 45%),
    linear-gradient(100deg, var(--s-surface, #26272d) 35%, var(--s-surface-2, #33343b));
  /* Cropped from the bottom, not the middle: art is mostly characters whose heads are near the
     top. */
  background-position: 90% top;
  background-size: cover;
}

.home-page-container .home-page-hero-container.has-image {
  background-color: var(--s-surface, #26272d);
}

.home-page-container .home-page-hero-container .home-page-hero-details {
  display: flex;
  flex-direction: column;
  justify-content: space-evenly;
  height: 100%;
  margin: 0;
  padding: 10px 0;
  color: #fff;
  text-align: left;
}

.home-page-container .home-page-hero-container .home-page-hero-details h2 {
  width: 250px;
  max-width: calc(100% - 30px);
  margin: 0 0 0 15px;
  color: #fff !important;
  font-size: 24px;
  font-weight: 600;
  line-height: 1.2;
  text-shadow: 2px 2px 5px rgb(0 0 0 / 50%);
}

.home-page-container .home-page-hero-container .home-page-hero-details a {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 30px;
  margin: 0 0 0 15px;
  border-top: 2px solid var(--s-green-1);
  border-bottom: 2px solid color-mix(in srgb, var(--s-green-1) 60%, #fff);
  border-radius: var(--s-radius, 8px);
  background: linear-gradient(
    33.25deg,
    color-mix(in srgb, var(--s-green-1) 60%, #000) -48.91%,
    color-mix(in srgb, var(--s-green-1) 60%, #fff) 3.39%,
    var(--s-green-1) 55.69%
  );
  box-shadow: 0 0 12px 0 color-mix(in srgb, var(--s-green-1) 30%, transparent);
  color: var(--s-green-text, #000);
  font-size: 12px;
  font-weight: 800;
  text-decoration: none;
  text-transform: capitalize;
}

/* Wide: the headline and a wider button centred in a column a sixth of the way in. */
@container (min-width: 600px) {
  .home-page-container .home-page-hero-container {
    background-position: 100% top;
  }

  .home-page-container .home-page-hero-container .home-page-hero-details {
    width: 300px;
    margin-left: 15% !important;
    text-align: center;
  }

  .home-page-container .home-page-hero-container .home-page-hero-details h2 {
    width: 500px;
    max-width: none;
    font-size: 28px;
    transform: translateX(-22%);
  }

  .home-page-container .home-page-hero-container .home-page-hero-details a {
    width: 240px;
    height: 40px;
    margin: 0 auto;
  }
}
</style>

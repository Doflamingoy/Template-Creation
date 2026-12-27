<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { BANNER_AUTOPLAY_MS, splitUrl, type Slide } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'

// The Banner Rotator's look-alike: its banners side by side, slid along to the current one,
// with autoplay, arrows and dots. On the site the platform draws its own (from the banners'
// settings Publish sends).
const props = defineProps<{ slides: Slide[]; focusIndex: number | null }>()

const index = ref(0)
let timer: number | undefined

const draft = usePageDraftStore()

/** Where a banner goes: a page of the site (with its params) or another site's address. */
function href(s: Slide) {
  if (s.linkType === 'external') return s.ctaUrl || '#'
  const { path, params } = splitUrl(s.ctaUrl || '/')
  const extra = new URLSearchParams(s.urlParams.trim().replace(/^[?&]+/, ''))
  const query = new URLSearchParams({ ...params, ...Object.fromEntries(extra) }).toString()
  return query ? `${path}?${query}` : path
}

const image = (ref: string) => ref.trim()

function go(target: number) {
  const count = props.slides.length
  if (count) index.value = (target + count) % count
}

function stop() {
  window.clearInterval(timer)
}

// Autoplay pauses while the inspector is editing a specific slide.
function start() {
  stop()
  if (props.focusIndex === null && props.slides.length > 1) {
    timer = window.setInterval(() => go(index.value + 1), BANNER_AUTOPLAY_MS)
  }
}

function manual(target: number) {
  go(target)
  start()
}

watch(
  () => props.focusIndex,
  (focus) => {
    if (focus !== null) go(focus)
    start()
  },
  { immediate: true },
)

watch(
  () => props.slides.length,
  (count) => {
    if (index.value >= count) index.value = Math.max(0, count - 1)
    start()
  },
)

onBeforeUnmount(stop)
</script>

<template>
  <section class="hero-banner" :data-autoplay="BANNER_AUTOPLAY_MS">
    <div class="hero-slides" :style="{ '--hero-i': index }">
      <a
        v-for="(s, i) in slides"
        :key="s.id"
        class="hero-slide"
        :class="{ active: i === index, 'has-image': image(s.backgroundImage) }"
        :href="href(s)"
        :target="s.targetWindow === 'new' ? '_blank' : undefined"
        :rel="s.targetWindow === 'new' ? 'noopener' : undefined"
        :title="s.linkTitle || undefined"
        :data-from="s.publishStart || undefined"
        :data-until="s.publishEnd || undefined"
        @click.prevent
      >
        <img
          v-if="image(s.backgroundImage)"
          class="hero-img"
          :class="{ 'has-mobile': image(s.mobileImage) }"
          :src="draft.resolveImage(image(s.backgroundImage))"
          :data-media="image(s.backgroundImage)"
          alt=""
        />
        <img
          v-if="image(s.backgroundImage) && image(s.mobileImage)"
          class="hero-img hero-img-mobile"
          :src="draft.resolveImage(image(s.mobileImage))"
          :data-media="image(s.mobileImage)"
          alt=""
        />
        <div class="hero-content">
          <h2>{{ s.title }}</h2>
        </div>
      </a>
    </div>
    <p v-if="!slides.length" class="hero-empty">Add a slide to show the banner.</p>

    <template v-if="slides.length > 1">
      <button
        type="button"
        class="hero-arrow prev"
        data-hero-step="-1"
        aria-label="Previous slide"
        @click="manual(index - 1)"
      >
        <AppIcon name="chevronLeft" :size="16" :stroke-width="2.5" />
      </button>
      <button
        type="button"
        class="hero-arrow next"
        data-hero-step="1"
        aria-label="Next slide"
        @click="manual(index + 1)"
      >
        <AppIcon name="chevronRight" :size="16" :stroke-width="2.5" />
      </button>
      <div class="hero-dots">
        <button
          v-for="(slide, i) in slides"
          :key="slide.id"
          type="button"
          :data-hero-dot="i"
          :aria-label="`Go to slide ${i + 1}`"
          :aria-current="i === index"
          :class="{ active: i === index }"
          @click="manual(i)"
        />
      </div>
    </template>
  </section>
</template>

<style scoped>
/* Rounded banner, 265px tall: the banners stacked, the current one shown; a colour glow stands
   in for art until a banner has an image. */
.hero-banner {
  position: relative;
  height: 265px;
  overflow: hidden;
  border-radius: 12px;
  background:
    radial-gradient(circle at 82% 40%, rgb(124 244 90 / 35%) 0, transparent 38%),
    radial-gradient(circle at 70% 70%, rgb(139 47 214 / 45%) 0, transparent 45%),
    linear-gradient(100deg, var(--s-surface, #26272d) 35%, var(--s-surface-2, #33343b));
}

/* The banners side by side, slid along to the current one (--hero-i). */
.hero-slides {
  position: absolute;
  inset: 0;
  display: flex;
  transform: translateX(calc(var(--hero-i, 0) * -100%));
  transition: transform 0.5s ease;
}

.hero-slide {
  position: relative;
  display: flex;
  flex: 0 0 100%;
  align-items: center;
  height: 100%;
  padding: 36px 56px 44px;
  color: inherit;
  text-decoration: none;
}

.hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.hero-img-mobile {
  display: none;
}

/* A photo is darkened behind the title. */
.hero-slide.has-image::after {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 55%);
  content: '';
}

.hero-content {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: start;
  gap: 10px;
  max-width: 58%;
}

.hero-content h2 {
  margin: 0;
  color: var(--s-heading, #fff);
  font-size: clamp(22px, 3.2cqi, 32px);
  font-weight: 700;
  line-height: 1.15;
}

/* On a photo the title is white in light themes too. */
.hero-slide.has-image .hero-content h2 {
  color: #fff;
}

.hero-empty {
  position: relative;
  display: grid;
  height: 100%;
  margin: 0;
  place-items: center;
  color: var(--s-muted, #9ca3af);
  font-size: 14px;
}

.hero-arrow {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 8px;
  background: rgb(0 0 0 / 35%);
  color: #fff;
  transform: translateY(-50%);
  cursor: pointer;
}

.hero-arrow:hover {
  background: rgb(0 0 0 / 55%);
}

.hero-arrow.prev {
  left: 12px;
}

.hero-arrow.next {
  right: 12px;
}

.hero-dots {
  position: absolute;
  bottom: 14px;
  left: 56px;
  z-index: 2;
  display: flex;
  gap: 6px;
}

.hero-dots button {
  width: 18px;
  height: 4px;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background: rgb(255 255 255 / 30%);
  cursor: pointer;
}

.hero-dots button.active {
  width: 28px;
  background: var(--s-accent, #7cf45a);
}

/* Phones: the mobile image when a banner has one. The editor's phone preview is a narrow
   container; the site's phones are a narrow screen. */
@container (max-width: 600px) {
  .hero-slide {
    padding: 28px 20px 36px;
  }

  .hero-content {
    max-width: 100%;
  }

  .hero-arrow {
    display: none;
  }

  .hero-dots {
    left: 20px;
  }

  .hero-img.has-mobile {
    display: none;
  }

  .hero-img-mobile {
    display: block;
  }
}

@media (max-width: 767px) {
  .hero-slide {
    padding: 28px 20px 36px;
  }

  .hero-content {
    max-width: 100%;
  }

  .hero-arrow {
    display: none;
  }

  .hero-dots {
    left: 20px;
  }

  .hero-img.has-mobile {
    display: none;
  }

  .hero-img-mobile {
    display: block;
  }
}
</style>

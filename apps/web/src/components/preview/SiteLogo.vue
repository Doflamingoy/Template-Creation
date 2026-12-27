<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ src: string; alt: string }>()

// A URL that fails to load falls back to the placeholder instead of a broken image.
const failed = ref(false)
watch(
  () => props.src,
  () => (failed.value = false),
)
</script>

<template>
  <a class="logo" href="/" :aria-label="`${alt} home`" @click.prevent>
    <img v-if="src && !failed" class="logo-img" :src="src" :alt="alt" @error="failed = true" />
    <span v-else class="logo-placeholder">Logo Here</span>
  </a>
</template>

<style scoped>
.logo {
  display: flex;
  align-items: center;
  min-width: 0;
  text-decoration: none;
}

.logo-img {
  display: block;
  max-width: 160px;
  height: 30px;
  object-fit: contain;
}

/* Dashed box so it reads as "put your logo here", not as a real logo. */
.logo-placeholder {
  display: grid;
  place-items: center;
  height: 30px;
  padding: 0 14px;
  border: 1.5px dashed var(--s-muted, rgb(255 255 255 / 45%));
  border-radius: 6px;
  color: var(--s-muted, rgb(255 255 255 / 75%));
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

@container (max-width: 600px) {
  .logo-img {
    max-width: 110px;
    height: 24px;
  }

  .logo-placeholder {
    height: 26px;
    padding: 0 10px;
    font-size: 12px;
  }
}
</style>

<script setup lang="ts">
import type { LayoutOption } from '@/lib/container'

// A container layout's small picture: its areas as boxes, as in "Choose a container".
defineProps<{ option: LayoutOption; on?: boolean }>()
</script>

<template>
  <span
    class="thumb"
    aria-hidden="true"
    :style="{ gridTemplateColumns: option.cols, gridTemplateRows: option.rows }"
  >
    <span v-for="(cell, i) in option.cells" :key="i" class="cell" :class="{ on }" :style="cell.s" />
  </span>
</template>

<style scoped>
.thumb {
  display: grid;
  gap: 4px;
  height: 56px;
  padding: 6px;
  box-sizing: border-box;
  border-radius: 8px;
  background: var(--ed-canvas);
}

.cell {
  border-radius: 3px;
  background: color-mix(in srgb, var(--ed-primary) 35%, var(--ed-border));
}

.cell.on {
  background: var(--ed-primary);
}
</style>

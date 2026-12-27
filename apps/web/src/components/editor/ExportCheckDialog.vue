<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'

defineProps<{
  open: boolean
  /** What the export's check found (exportCheck.ts). */
  findings: string[]
}>()
const emit = defineEmits<{ close: []; download: [] }>()
</script>

<template>
  <div v-if="open" class="dialog-root" @keydown.esc="emit('close')">
    <div class="backdrop" @click="emit('close')" />
    <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="check-title">
      <header class="head">
        <div>
          <p class="eyebrow">Not published</p>
          <h2 id="check-title">
            The export breaks {{ findings.length }} platform rule{{ findings.length === 1 ? '' : 's' }}
          </h2>
        </div>
        <button type="button" class="icon-btn" aria-label="Close" @click="emit('close')">
          <AppIcon name="close" :size="18" />
        </button>
      </header>

      <p class="muted">
        DBcloner publishes the export as it is, so each of these would show on the live site. Fix
        them in the editor and publish again.
      </p>

      <ul class="findings">
        <li v-for="(f, i) in findings" :key="i">{{ f }}</li>
      </ul>

      <div class="actions">
        <button type="button" class="btn" @click="emit('download')">Download anyway</button>
        <button type="button" class="btn primary" @click="emit('close')">Close</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.dialog-root {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
}

.backdrop {
  position: absolute;
  inset: 0;
  background: rgb(15 23 42 / 40%);
}

.dialog {
  position: relative;
  display: grid;
  gap: 12px;
  width: min(640px, 100%);
  max-height: calc(100vh - 32px);
  padding: 20px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: var(--ed-surface);
  color: var(--ed-text);
  box-shadow: var(--ed-shadow);
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.eyebrow {
  margin: 0;
  color: var(--ed-warn-text);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

h2 {
  margin: 4px 0 0;
  font-size: 17px;
  font-weight: 600;
}

.icon-btn {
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

.icon-btn:hover {
  background: var(--ed-hover);
}

.muted {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
  line-height: 1.5;
}

.findings {
  display: grid;
  gap: 6px;
  min-height: 0;
  max-height: 50vh;
  margin: 0;
  padding: 10px 12px 10px 28px;
  overflow-y: auto;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-canvas);
  font-size: 12.5px;
  line-height: 1.45;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 16px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 999px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn.primary {
  border-color: var(--ed-primary);
  background: var(--ed-primary);
  color: var(--ed-on-primary, #fff);
}
</style>

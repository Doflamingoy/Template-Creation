<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import LayoutThumb from './LayoutThumb.vue'
import {
  CONTAINER_BACKGROUNDS,
  CONTAINER_GAPS,
  CONTAINER_LAYOUTS,
  CONTAINER_WIDTHS,
  GAP_PX,
  LAYOUT_GROUPS,
  defaultContainerSettings,
  layoutOption,
  type ContainerSettings,
} from '@/lib/container'

// "Choose a container": pick a layout and its look, then Add container. Widgets go into its
// areas afterwards, from the container's settings.
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; add: [settings: ContainerSettings] }>()

const settings = ref<ContainerSettings>(defaultContainerSettings())
const dialog = ref<HTMLElement | null>(null)

// Each opening starts from the defaults, with focus in the dialog.
watch(
  () => props.open,
  async (open) => {
    if (!open) return
    settings.value = defaultContainerSettings()
    await nextTick()
    dialog.value?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
  },
)

const selected = computed(() => layoutOption(settings.value.layout))
const previewBg = computed(
  () =>
    ({
      none: 'var(--ed-canvas)',
      card: 'var(--ed-surface)',
      color: 'color-mix(in srgb, var(--ed-primary) 22%, var(--ed-surface))',
    })[settings.value.background],
)

function add() {
  emit('add', { ...settings.value })
}
</script>

<template>
  <div v-if="open" class="overlay" @keydown.esc="emit('close')">
    <div class="scrim" aria-hidden="true" @click="emit('close')" />
    <div ref="dialog" class="dialog" role="dialog" aria-modal="true" aria-labelledby="ct-title">
      <header class="head">
        <span class="badge" aria-hidden="true"><AppIcon name="leftNav" :size="20" /></span>
        <div class="head-text">
          <h2 id="ct-title">Choose a container</h2>
          <p>
            A container holds other widgets side by side or stacked. Pick a layout, then add widgets
            into each area from the container's settings.
          </p>
        </div>
        <button type="button" class="icon-btn" aria-label="Close" @click="emit('close')">
          <AppIcon name="close" :size="18" />
        </button>
      </header>

      <div class="body">
        <div class="options">
          <div
            v-for="g in LAYOUT_GROUPS"
            :key="g.id"
            role="radiogroup"
            :aria-label="g.label"
            class="group"
          >
            <span class="group-label">{{ g.label }}</span>
            <div class="grid">
              <button
                v-for="o in CONTAINER_LAYOUTS.filter((l) => l.group === g.id)"
                :key="o.id"
                type="button"
                role="radio"
                class="option"
                :aria-checked="settings.layout === o.id"
                @click="settings.layout = o.id"
              >
                <LayoutThumb :option="o" :on="settings.layout === o.id" />
                <span class="option-name">{{ o.name }}</span>
                <span class="option-desc">{{ o.desc }}</span>
              </button>
            </div>
          </div>
        </div>

        <aside class="side" aria-label="Container settings">
          <div>
            <span class="eyebrow">Selected</span>
            <strong class="sel-name">{{ selected.name }}</strong>
          </div>
          <div class="preview" aria-hidden="true" :style="{ background: previewBg }">
            <span
              class="preview-grid"
              :style="{
                gridTemplateColumns: selected.cols,
                gridTemplateRows: selected.rows,
                gap: `${GAP_PX[settings.gap] / 2 + 2}px`,
                width: settings.width === 'full' ? '100%' : '78%',
              }"
            >
              <span v-for="(c, i) in selected.cells" :key="i" :style="c.s" />
            </span>
          </div>

          <div class="seg-field">
            <span>Width</span>
            <div class="seg" role="group" aria-label="Width">
              <button
                v-for="o in CONTAINER_WIDTHS"
                :key="o.value"
                type="button"
                :aria-pressed="settings.width === o.value"
                @click="settings.width = o.value"
              >
                {{ o.label }}
              </button>
            </div>
          </div>
          <div class="seg-field">
            <span>Space between areas</span>
            <div class="seg" role="group" aria-label="Space between areas">
              <button
                v-for="o in CONTAINER_GAPS"
                :key="o.value"
                type="button"
                :aria-pressed="settings.gap === o.value"
                @click="settings.gap = o.value"
              >
                {{ o.label }}
              </button>
            </div>
          </div>
          <div class="seg-field">
            <span>Background</span>
            <div class="seg" role="group" aria-label="Background">
              <button
                v-for="o in CONTAINER_BACKGROUNDS"
                :key="o.value"
                type="button"
                :aria-pressed="settings.background === o.value"
                @click="settings.background = o.value"
              >
                {{ o.label }}
              </button>
            </div>
          </div>
          <label class="check">
            <input v-model="settings.stackOnPhones" type="checkbox" />
            Stack areas on phones
          </label>
        </aside>
      </div>

      <footer class="foot">
        <span>You can change the layout later from the container's settings.</span>
        <button type="button" class="btn" @click="emit('close')">Cancel</button>
        <button type="button" class="btn primary" @click="add">Add container</button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: start center;
  padding: 48px 24px;
  overflow-y: auto;
}

.scrim {
  position: fixed;
  inset: 0;
  background: rgb(3 7 18 / 60%);
}

.dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(1040px, 100%);
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 16px;
  background: var(--ed-surface);
  box-shadow: 0 24px 64px rgb(0 0 0 / 45%);
  color: var(--ed-text);
}

.head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 20px 24px 16px;
  border-bottom: 1px solid var(--ed-border);
}

.badge {
  display: grid;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 10px;
  background: var(--ed-primary-soft);
  color: var(--ed-primary);
}

.head-text {
  flex: 1;
}

.head h2 {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 600;
}

.head p {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 13px;
}

.icon-btn {
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--ed-text-soft);
  cursor: pointer;
}

.icon-btn:hover {
  background: var(--ed-hover);
}

.body {
  display: flex;
  min-height: 0;
}

.options {
  display: grid;
  flex: 1;
  gap: 18px;
  min-width: 0;
  padding: 18px 24px;
}

.group-label,
.eyebrow {
  display: block;
  margin-bottom: 10px;
  color: var(--ed-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.option {
  display: grid;
  gap: 6px;
  padding: 10px;
  border: 1px solid var(--ed-border);
  border-radius: 12px;
  background: none;
  color: var(--ed-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.option:hover {
  background: var(--ed-hover);
}

.option[aria-checked='true'] {
  border-color: var(--ed-primary);
  box-shadow: 0 0 0 1px var(--ed-primary);
  background: var(--ed-primary-soft);
}

.option-name {
  font-size: 13px;
  font-weight: 600;
}

.option-desc {
  color: var(--ed-muted);
  font-size: 11px;
}

.side {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 16px;
  width: 300px;
  padding: 18px 20px;
  box-sizing: border-box;
  border-left: 1px solid var(--ed-border);
  background: var(--ed-canvas);
}

.eyebrow {
  margin-bottom: 4px;
  color: var(--ed-primary);
}

.sel-name {
  font-size: 16px;
}

.preview {
  padding: 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
}

.preview-grid {
  display: grid;
  height: 110px;
  margin: 0 auto;
}

.preview-grid span {
  border: 1px dashed var(--ed-primary);
  border-radius: 4px;
  background: color-mix(in srgb, var(--ed-primary) 25%, transparent);
}

.seg-field {
  display: grid;
  gap: 6px;
}

.seg-field > span {
  color: var(--ed-text-soft);
  font-size: 13px;
  font-weight: 500;
}

.seg {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  overflow: hidden;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
}

.seg button {
  height: 38px;
  border: 0;
  background: none;
  color: var(--ed-text-soft);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.seg button + button {
  border-left: 1px solid var(--ed-border);
}

.seg button[aria-pressed='true'] {
  background: var(--ed-primary);
  color: #fff;
  font-weight: 600;
}

.check {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  font-size: 13px;
  cursor: pointer;
}

.check input {
  width: 18px;
  height: 18px;
  accent-color: var(--ed-primary);
}

.foot {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 24px;
  border-top: 1px solid var(--ed-border);
  background: var(--ed-canvas);
}

.foot span {
  flex: 1;
  color: var(--ed-muted);
  font-size: 12px;
}

.btn {
  height: 40px;
  padding: 0 18px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 10px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn.primary {
  border-color: var(--ed-primary);
  background: var(--ed-primary);
  color: #fff;
}

@media (max-width: 900px) {
  .body {
    flex-direction: column;
  }

  .side {
    width: auto;
    border-top: 1px solid var(--ed-border);
    border-left: 0;
  }

  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

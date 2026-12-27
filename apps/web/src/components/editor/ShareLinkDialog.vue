<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps<{
  open: boolean
  url: string
  /** Saved on the server (shareable) or only in this browser. */
  shared: boolean
  /** Started from someone else's link, so this is a new copy with its own code. */
  copied: boolean
}>()
const emit = defineEmits<{ close: [] }>()

const input = ref<HTMLInputElement | null>(null)
const done = ref(false)

watch(
  () => props.open,
  async (open) => {
    done.value = false
    if (!open) return
    await nextTick()
    input.value?.select()
  },
)

async function copy() {
  try {
    await navigator.clipboard.writeText(props.url)
  } catch {
    // Clipboard blocked: select it so Ctrl+C works.
    input.value?.select()
    document.execCommand('copy')
  }
  done.value = true
  setTimeout(() => (done.value = false), 2000)
}
</script>

<template>
  <div v-if="open" class="dialog-root" @keydown.esc="emit('close')">
    <div class="backdrop" @click="emit('close')" />
    <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="share-title">
      <header class="head">
        <div>
          <p class="eyebrow" :class="{ warn: !shared }">
            {{ shared ? 'Saved' : 'Saved in this browser only' }}
          </p>
          <h2 id="share-title">{{ shared ? 'Share link' : 'Link' }}</h2>
        </div>
        <button type="button" class="icon-btn" aria-label="Close" @click="emit('close')">
          <AppIcon name="close" :size="18" />
        </button>
      </header>

      <p class="muted">
        <template v-if="!shared">
          Couldn't reach the server, so this link only works in this browser. Save again later to
          get a link others can open.
        </template>
        <template v-else-if="copied">
          This is your own copy with a new link — the link you opened is unchanged. Anyone with this
          link sees the site only; they can't edit it.
        </template>
        <template v-else>
          Anyone with this link sees the site only; they can't edit it. To keep editing, use this
          page's address in this browser.
        </template>
      </p>

      <input
        ref="input"
        class="link"
        :value="url"
        readonly
        aria-label="Link"
        @focus="($event.target as HTMLInputElement).select()"
      />

      <div class="actions">
        <button type="button" class="btn" @click="copy">
          <AppIcon :name="done ? 'check' : 'file'" :size="16" />
          {{ done ? 'Copied' : 'Copy link' }}
        </button>
        <a class="btn primary" :href="url" target="_blank" rel="noopener">Open in new tab</a>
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
  width: min(520px, 100%);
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
  color: var(--ed-ok);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.eyebrow.warn {
  color: var(--ed-warn-text);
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

.link {
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 6px;
  background: var(--ed-canvas);
  color: var(--ed-text);
  font: inherit;
  font-size: 13px;
}

.link:focus {
  outline: none;
  border-color: var(--ed-primary);
  box-shadow: 0 0 0 1px var(--ed-primary);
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
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
}

.btn:hover {
  background: var(--ed-hover);
}

.btn.primary {
  border-color: var(--ed-primary);
  background: var(--ed-primary);
  color: #fff;
}

.btn.primary:hover {
  background: var(--ed-primary-hover);
}
</style>

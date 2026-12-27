<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import FieldInput from './FieldInput.vue'
import FooterEditor from './FooterEditor.vue'
import ImageField from './ImageField.vue'
import { SOCIAL_MARKS } from '@/lib/socials'
import { usePageDraftStore } from '@/stores/pageDraft'

const draft = usePageDraftStore()
</script>

<template>
  <aside class="layout" aria-labelledby="layout-title">
    <div class="head">
      <div>
        <p class="eyebrow">All pages</p>
        <h2 id="layout-title">{{ draft.layoutSection === 'header' ? 'Header' : 'Footer' }}</h2>
      </div>
      <button
        type="button"
        class="icon-btn"
        :aria-label="`Close ${draft.layoutSection} settings`"
        @click="draft.showLayout = false"
      >
        <AppIcon name="close" :size="18" />
      </button>
    </div>
    <p class="description">
      {{
        draft.layoutSection === 'header'
          ? 'Top bar and logo, shared by every page.'
          : 'The bottom of every page.'
      }}
    </p>

    <template v-if="draft.layoutSection === 'header'">
      <section class="group">
        <h3>Logo image</h3>
        <ImageField
          v-model="draft.siteLayout.logoUrl"
          label="Logo image"
          placeholder="https://…/logo.png"
          hint="Leave empty to show the “Logo Here” placeholder."
          picker-title="Choose logo"
          picker-subtitle="Top bar and footer, every page. A wide PNG or SVG with a see-through background works best."
          :min-width="240"
        />
      </section>
    </template>

    <section v-else class="group">
      <h3>Footer</h3>
      <label class="switch-row">
        <span>Show footer</span>
        <input v-model="draft.siteLayout.showFooter" type="checkbox" role="switch" />
      </label>
      <template v-if="draft.siteLayout.showFooter">
        <FieldInput
          v-model="draft.siteLayout.footerText"
          label="About text"
          multiline
          hint="Under the logo. Leave a blank line between paragraphs; {site} is the site's name."
        />
        <FieldInput
          v-model="draft.siteLayout.footerLegal"
          label="Operator and licence"
          multiline
          hint="Beside it. Replace the [brackets] with the operator's own details."
        />
        <ImageField
          v-model="draft.siteLayout.licenseLogo"
          label="Licence seal"
          picker-title="Choose licence seal"
          picker-subtitle="Footer, above the operator and licence text. Square, at least 96 × 96."
          placeholder="None"
        />
      </template>
    </section>

    <section v-if="draft.layoutSection === 'footer' && draft.siteLayout.showFooter" class="group">
      <h3>Join Our Community</h3>
      <p class="hint">The footer's social buttons. Switch one on and give it your page's address.</p>
      <div v-for="s in draft.siteLayout.socials" :key="s.name" class="social-row">
        <label class="switch-row">
          <span>{{ SOCIAL_MARKS[s.name].label }}</span>
          <input v-model="s.show" type="checkbox" role="switch" />
        </label>
        <FieldInput
          v-if="s.show"
          v-model="s.url"
          :label="`${SOCIAL_MARKS[s.name].label} address`"
          placeholder="https://"
        />
      </div>
    </section>

    <section v-if="draft.layoutSection === 'footer' && draft.siteLayout.showFooter" class="group">
      <h3>Link groups</h3>
      <p class="hint">Columns of links, left to right. Each link can open one of your pages.</p>
      <FooterEditor />
    </section>
  </aside>
</template>

<style scoped>
.layout {
  overflow-y: auto;
  padding: 18px 20px 24px;
  border-right: 1px solid var(--ed-border);
  background: var(--ed-surface);
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.eyebrow {
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

h2 {
  margin-top: 8px;
  color: var(--ed-text);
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

.description {
  margin-top: 6px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--ed-border);
  color: var(--ed-text-soft);
  font-size: 12.5px;
}

.group {
  display: grid;
  gap: 14px;
  padding: 16px 0;
  border-bottom: 1px solid var(--ed-border);
}

h3 {
  margin: 0;
  color: var(--ed-text);
  font-size: 13px;
  font-weight: 600;
}

.social-row {
  display: grid;
  gap: 8px;
}

.hint {
  margin-top: -6px;
  color: var(--ed-muted);
  font-size: 11.5px;
  line-height: 1.4;
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--ed-text);
  font-size: 13px;
  cursor: pointer;
}

/* Checkbox styled as a toggle switch. */
.switch-row input {
  position: relative;
  flex-shrink: 0;
  width: 36px;
  height: 20px;
  margin: 0;
  border-radius: 999px;
  background: var(--ed-border-strong);
  appearance: none;
  cursor: pointer;
  transition: background 0.15s;
}

.switch-row input::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 20%);
  transition: transform 0.15s;
}

.switch-row input:checked {
  background: var(--ed-primary);
}

.switch-row input:checked::after {
  transform: translateX(16px);
}

.switch-row input:focus-visible {
  outline: 2px solid var(--ed-primary);
  outline-offset: 2px;
}
</style>

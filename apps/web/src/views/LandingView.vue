<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import { useTheme } from '@/lib/theme'

interface Template {
  id: string
  name: string
  description: string
  /** Short feature tags shown under the description. */
  tags: string[]
}

const TEMPLATES: Template[] = [
  {
    id: 'left-nav',
    name: 'Left Nav Menu',
    description:
      'All menu content lives in a left sidebar — casino, sports, promotions and support links stay one click away while banners and games fill the main area.',
    tags: ['Sidebar menu', 'Top bar', 'Hero banner', 'Game rows'],
  },
]

/** Game tile colours in the sketch (same gradients the editor preview uses). */
const MOCK_TILES: [string, string][] = [
  ['#7a2e0e', '#e8a33a'],
  ['#3a1a78', '#b04cd8'],
  ['#f4b23c', '#f7e27a'],
  ['#1d2b64', '#c0392b'],
  ['#5b2bd1', '#f06bd0'],
  ['#0f5132', '#e0b33a'],
]

const STEPS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'layoutGrid',
    title: 'Browse',
    body: 'Explore our collection of professionally designed iGaming templates',
  },
  {
    icon: 'palette',
    title: 'Customize',
    body: 'Personalize colors, layouts, and branding in real-time',
  },
  {
    icon: 'rocket',
    title: 'Launch',
    body: 'Contact us to get your customized platform live in days',
  },
]

const router = useRouter()
const { dark } = useTheme()

function customize(template: Template) {
  void router.push({ name: 'page-editor', query: { template: template.id } })
}
</script>

<template>
  <div class="landing ed-theme" :class="{ dark }">
    <main class="page">
      <!-- ======== Intro ======== -->
      <section class="intro">
        <p class="eyebrow">Templates</p>
        <h1>Template Creation</h1>
        <p class="lead">
          Select a template, explore the live demo, and personalize the color scheme to suit your
          preferences.
        </p>
      </section>

      <!-- ======== How it works ======== -->
      <section class="panel how" aria-labelledby="how-title">
        <h2 id="how-title">How It Works</h2>
        <ol class="steps">
          <li v-for="(step, i) in STEPS" :key="step.title" class="step">
            <span class="step-icon"><AppIcon :name="step.icon" :size="20" /></span>
            <div>
              <h3>
                <span class="step-num">Step {{ i + 1 }}</span> {{ step.title }}
              </h3>
              <p>{{ step.body }}</p>
            </div>
          </li>
        </ol>
      </section>

      <!-- ======== Templates ======== -->
      <section aria-labelledby="templates-title">
        <div class="section-head">
          <h2 id="templates-title">Templates</h2>
          <span class="count">{{ TEMPLATES.length }}</span>
        </div>

        <article v-for="t in TEMPLATES" :key="t.id" class="panel template">
          <!-- Preview area styled like the editor's stage -->
          <button
            type="button"
            class="stage"
            :aria-label="`Customize ${t.name}`"
            @click="customize(t)"
          >
            <span class="stage-bar">
              <span>Live preview · {{ t.name }}</span>
              <span>Desktop</span>
            </span>
            <span class="frame">
              <span class="mock" aria-hidden="true">
                <span class="m-top">
                  <i class="m-sq" />
                  <i class="m-logo" />
                  <span class="m-top-right">
                    <i class="m-sq" />
                    <i class="m-btn m-outline" />
                    <i class="m-btn m-green" />
                  </span>
                </span>
                <span class="m-body">
                  <span class="m-side">
                    <span v-for="n in 2" :key="n" class="m-card">
                      <span v-for="r in n === 1 ? 3 : 5" :key="r" class="m-item"><i /><b /></span>
                    </span>
                  </span>
                  <span class="m-main">
                    <span class="m-hero">
                      <b class="m-line m-title" />
                      <b class="m-line m-sub" />
                      <b class="m-cta" />
                    </span>
                    <span class="m-cats">
                      <span v-for="n in 2" :key="n" class="m-cat">
                        <b class="m-line m-cat-title" />
                        <b class="m-cta m-cat-cta" />
                      </span>
                    </span>
                    <b class="m-line m-row-title" />
                    <span class="m-tiles">
                      <i
                        v-for="([from, to], i) in MOCK_TILES"
                        :key="i"
                        :style="{ background: `linear-gradient(160deg, ${from}, ${to})` }"
                      />
                    </span>
                  </span>
                </span>
              </span>
            </span>
          </button>

          <div class="template-body">
            <p class="eyebrow">Template</p>
            <h3>{{ t.name }}</h3>
            <p class="description">{{ t.description }}</p>
            <ul class="tags">
              <li v-for="tag in t.tags" :key="tag">{{ tag }}</li>
            </ul>
            <div class="actions">
              <button type="button" class="btn primary" @click="customize(t)">
                Customize template
              </button>
              <!-- New tab: the demo never touches unsaved work in this one. -->
              <RouterLink
                class="btn"
                :to="{ name: 'demo', query: { template: t.id } }"
                target="_blank"
                rel="noopener"
              >
                <AppIcon name="eye" :size="16" /> Live demo
              </RouterLink>
            </div>
          </div>
        </article>
      </section>
    </main>
  </div>
</template>

<style scoped>
.landing {
  min-height: 100vh;
  background: var(--ed-canvas);
  color: var(--ed-text);
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 40px;
  padding: 0 18px;
  border: 1px solid var(--ed-border-strong);
  border-radius: 999px;
  background: var(--ed-surface);
  color: var(--ed-text);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}

a.btn {
  text-decoration: none;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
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

.btn:focus-visible,
.stage:focus-visible {
  outline: 2px solid var(--ed-primary);
  outline-offset: 2px;
}

/* ================= Page ================= */
.page {
  display: grid;
  gap: 28px;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px 64px;
}

.eyebrow {
  margin: 0;
  color: var(--ed-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.intro h1 {
  margin: 8px 0 0;
  font-size: clamp(28px, 3.4vw, 36px);
  font-weight: 600;
  letter-spacing: -0.01em;
}

.lead {
  max-width: 720px;
  margin: 10px 0 0;
  color: var(--ed-text-soft);
  font-size: 16px;
  line-height: 1.55;
}

/* Editor-style panel: white card, hairline border, soft radius. */
.panel {
  border: 1px solid var(--ed-border);
  border-radius: 10px;
  background: var(--ed-surface);
}

h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
}

.how {
  padding: 20px;
}

.steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

.step {
  display: flex;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--ed-border);
  border-radius: 8px;
  background: var(--ed-canvas);
}

.step-icon {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--ed-primary-border);
  border-radius: 8px;
  background: var(--ed-primary-soft);
  color: var(--ed-primary);
}

.step h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.step-num {
  margin-right: 4px;
  color: var(--ed-muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.step p {
  margin: 4px 0 0;
  color: var(--ed-text-soft);
  font-size: 13px;
  line-height: 1.5;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.count {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--ed-hover);
  color: var(--ed-text-soft);
  font-size: 12px;
  font-weight: 600;
}

/* ================= Template card ================= */
.template {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  overflow: hidden;
}

/* The editor's grey stage with a framed preview in it. */
.stage {
  display: grid;
  align-content: start;
  gap: 10px;
  padding: 16px 20px 20px;
  border: 0;
  border-right: 1px solid var(--ed-border);
  background: var(--ed-canvas);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.stage-bar {
  display: flex;
  justify-content: space-between;
  color: var(--ed-text-soft);
  font-size: 12px;
}

.frame {
  display: block;
  overflow: hidden;
  border-radius: 8px;
  box-shadow: 0 6px 24px rgb(15 23 42 / 18%);
  container-type: inline-size;
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease;
}

.stage:hover .frame {
  transform: translateY(-3px);
  box-shadow: 0 12px 32px rgb(15 23 42 / 24%);
}

.template-body {
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 10px;
  padding: 28px;
}

.template-body h3 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
}

.description {
  margin: 0;
  color: var(--ed-text-soft);
  font-size: 14px;
  line-height: 1.55;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 2px 0 8px;
  padding: 0;
  list-style: none;
}

.tags li {
  padding: 3px 10px;
  border: 1px solid var(--ed-border);
  border-radius: 999px;
  background: var(--ed-canvas);
  color: var(--ed-text-soft);
  font-size: 12px;
}

/* ================= Site sketch =================
   A miniature of the editor's desktop preview. Sizes are in em and 1em is
   1/40 of the frame width, so the sketch scales with whatever space it gets. */
.mock {
  --m-bg: #1b1c21;
  --m-bar: #202127;
  --m-surface: #26272d;
  --m-surface-2: #33343b;
  --m-line: #2f3037;
  --m-green: linear-gradient(180deg, #7cf45a, #23c21d);

  display: grid;
  background: var(--m-bg);
  font-size: calc(100cqi / 40);
}

.mock i,
.mock b {
  display: block;
}

.m-top {
  display: flex;
  align-items: center;
  gap: 0.5em;
  height: 2.2em;
  padding: 0 0.7em;
  border-bottom: 1px solid var(--m-line);
  background: var(--m-bar);
}

.m-sq {
  width: 1.1em;
  height: 1.1em;
  border-radius: 0.25em;
  background: var(--m-surface-2);
}

/* Dashed "Logo Here" box. */
.m-logo {
  width: 3.6em;
  height: 1.1em;
  border: 1px dashed rgb(255 255 255 / 40%);
  border-radius: 0.25em;
}

.m-top-right {
  display: flex;
  align-items: center;
  gap: 0.4em;
  margin-left: auto;
}

.m-btn {
  width: 2.3em;
  height: 1.1em;
  border-radius: 0.25em;
}

.m-outline {
  border: 1px solid var(--m-surface-2);
}

.m-green {
  background: var(--m-green);
}

.m-body {
  display: grid;
  grid-template-columns: 21% minmax(0, 1fr);
}

.m-side {
  display: grid;
  align-content: start;
  gap: 0.5em;
  padding: 0.7em 0.55em;
  border-right: 1px solid var(--m-line);
  background: var(--m-bar);
}

.m-card {
  display: grid;
  gap: 0.45em;
  padding: 0.45em;
  border-radius: 0.4em;
  background: var(--m-surface);
}

.m-item {
  display: flex;
  align-items: center;
  gap: 0.4em;
}

.m-item i {
  flex-shrink: 0;
  width: 0.55em;
  height: 0.55em;
  border-radius: 0.15em;
  background: #7cf45a;
}

.m-item b {
  flex: 1;
  height: 0.4em;
  border-radius: 0.2em;
  background: rgb(255 255 255 / 30%);
}

.m-main {
  display: grid;
  gap: 0.7em;
  min-width: 0;
  padding: 0.8em 1em 1em;
}

.m-line {
  height: 0.4em;
  border-radius: 0.2em;
  background: rgb(255 255 255 / 55%);
}

.m-hero {
  display: grid;
  align-content: center;
  gap: 0.55em;
  height: 6em;
  padding: 0 1.1em;
  border-radius: 0.6em;
  background:
    radial-gradient(circle at 82% 40%, rgb(124 244 90 / 40%) 0, transparent 40%),
    radial-gradient(circle at 70% 75%, rgb(139 47 214 / 55%) 0, transparent 45%),
    linear-gradient(100deg, var(--m-surface) 35%, var(--m-surface-2));
}

.m-title {
  width: 45%;
  height: 0.6em;
  background: #fff;
}

.m-sub {
  width: 30%;
}

.m-cta {
  width: 24%;
  height: 1em;
  margin-top: 0.25em;
  border-radius: 0.3em;
  background: var(--m-green);
}

.m-cats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.55em;
}

.m-cat {
  display: grid;
  align-content: center;
  gap: 0.7em;
  height: 3.6em;
  padding: 0 0.7em;
  border-radius: 0.6em;
  background:
    radial-gradient(circle at 90% 30%, rgb(232 163 58 / 45%) 0, transparent 45%), var(--m-surface);
}

.m-cat + .m-cat {
  background:
    radial-gradient(circle at 90% 30%, rgb(196 58 47 / 45%) 0, transparent 45%), var(--m-surface);
}

.m-cat-title {
  width: 50%;
  height: 0.55em;
  background: #fff;
}

.m-cat-cta {
  width: 60%;
  height: 0.7em;
  margin-top: 0;
}

.m-row-title {
  width: 22%;
  margin-top: 0.15em;
}

.m-tiles {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.4em;
}

.m-tiles i {
  aspect-ratio: 3 / 4;
  border-radius: 0.3em;
}

/* ================= Narrow screens ================= */
@media (max-width: 900px) {
  .template {
    grid-template-columns: minmax(0, 1fr);
  }

  .stage {
    border-right: 0;
    border-bottom: 1px solid var(--ed-border);
  }

  .template-body {
    padding: 20px;
  }
}

@media (max-width: 720px) {
  .steps {
    grid-template-columns: minmax(0, 1fr);
  }

  .page {
    padding-top: 28px;
  }
}
</style>

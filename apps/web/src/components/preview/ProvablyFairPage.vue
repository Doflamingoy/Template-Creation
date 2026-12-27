<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import type { Block } from '@/lib/pageDraft'
import { PF_FOLDER, pfBlocks } from '@/lib/provablyFair'
import { usePageDraftStore } from '@/stores/pageDraft'

// A Provably Fair page, in ufo.game's markup (.article-page): the category's name, its menu
// (every page of the category; the platform's Menu widget on the site, its phone dropdown
// below it), then the FAQ's groups of questions or a policy's heading and text. Publish puts
// the platform's Menu widget where the menu is.
const props = defineProps<{ block: Extract<Block, { type: 'provablyFair' }> }>()
const draft = usePageDraftStore()

const pf = computed(() => props.block.pf)
const page = computed(() => draft.pages.find((p) => p.blocks.some((b) => b.id === props.block.id)))

/** The category's pages, in the order of the Pages list, each with its menu icon. */
const menu = computed(() =>
  draft.pages.flatMap((p) => {
    const b = p.blocks.find((x) => x.type === 'provablyFair')
    if (!b || b.type !== 'provablyFair' || !p.slug.startsWith(`${PF_FOLDER}/`)) return []
    return [{ id: p.id, name: p.name, slug: p.slug, icon: b.pf.menuIcon }]
  }),
)

/** The open question, as "<section>-<question>"; none at first, as on ufo.game. */
const openKey = ref('')
const dropdownOpen = ref(false)

function go(slug: string) {
  dropdownOpen.value = false
  draft.openUrl(slug)
}
</script>

<template>
  <div class="scroll-wrapper article-page">
    <h3 class="article-page-group-title">{{ pf.groupTitle }}</h3>
    <div class="article-page-content article-page-content-with-menu">
      <div class="article-page-content-menu-container">
        <div class="nm-widget w-menu-container menuw provably-fair">
          <ul>
            <li v-for="m in menu" :key="m.id" class="nav-item">
              <a
                :href="m.slug"
                target="_self"
                :class="{ active: m.id === page?.id }"
                @click.prevent.stop="go(m.slug)"
                ><i><AppIcon v-if="m.icon" :name="m.icon" :size="20" /></i>
                <span>{{ m.name }}</span></a
              >
            </li>
          </ul>
        </div>
      </div>
      <div class="dropdown policies-menu-dropdown" :class="{ show: dropdownOpen }">
        <button
          type="button"
          class="btn btn-secondary dropdown-toggle"
          aria-haspopup="true"
          :aria-expanded="dropdownOpen"
          @click.stop="dropdownOpen = !dropdownOpen"
        >
          {{ page?.name }}
        </button>
        <div class="dropdown-menu" :class="{ show: dropdownOpen }">
          <a
            v-for="m in menu"
            :key="m.id"
            class="dropdown-item"
            :class="{ active: m.id === page?.id }"
            :href="m.slug"
            data-link-router-push=""
            @click.prevent.stop="go(m.slug)"
            >{{ m.name }}</a
          >
        </div>
      </div>

      <div v-if="pf.kind === 'faq'" class="faq-article-page-content-container">
        <div v-for="(s, si) in pf.sections" :key="si" class="article-page-content-wrapper">
          <div class="article-page-content-title">
            <span v-if="s.icon" class="title-icon"><AppIcon :name="s.icon" :size="18" /></span>
            <span>{{ s.title }}</span>
          </div>
          <div class="faq-accordion">
            <div v-for="(f, qi) in s.questions" :key="qi" class="accordion-container">
              <button
                type="button"
                class="accordion"
                :class="{ active: openKey === `${si}-${qi}` }"
                @click.stop="openKey = openKey === `${si}-${qi}` ? '' : `${si}-${qi}`"
              >
                <p>{{ f.q }}</p>
                <div class="accordion-icon"><AppIcon name="chevronDown" :size="16" /></div>
              </button>
              <div class="panel" :style="openKey === `${si}-${qi}` ? undefined : 'display: none'">
                <p v-for="(para, pi) in pfBlocks(f.a, draft.siteLabel)" :key="pi">
                  {{ 'text' in para ? para.text : '' }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="article-page-content-container">
        <h1>
          <span>{{ pf.heading.replaceAll('{site}', draft.siteLabel) }}</span>
        </h1>
        <template v-for="(x, i) in pfBlocks(pf.body, draft.siteLabel)" :key="i">
          <h2 v-if="x.kind === 'h2'">
            <span>{{ x.text }}</span>
          </h2>
          <h3 v-else-if="x.kind === 'h3'">
            <span>{{ x.text }}</span>
          </h3>
          <ul v-else-if="x.kind === 'ul'">
            <li v-for="(item, li) in x.items" :key="li">{{ item }}</li>
          </ul>
          <div v-else-if="x.kind === 'table'" class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th v-for="(c, ci) in x.head" :key="ci">{{ c }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(r, ri) in x.rows" :key="ri">
                  <td v-for="(c, ci) in r" :key="ci">{{ c }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else>{{ x.text }}</p>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* As specific as the platform theme's rules for this page (pages/provably-fair), which come
   before these on the site: the page looks the same in the editor and on the platform. */
.article-page {
  container-type: inline-size;
  color: var(--s-text);
}

.article-page .article-page-group-title {
  margin: 0 0 20px;
  color: var(--s-heading);
  font-size: 28px;
  font-weight: 700;
}

.article-page .article-page-content {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 16px;
  padding: 0;
}

.article-page .article-page-content .article-page-content-menu-container {
  display: none;
}

/* ---- The category's menu (wide screens) ---- */
.article-page .article-page-content .article-page-content-menu-container ul {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.article-page .article-page-content .article-page-content-menu-container .nm-widget .nav-item a {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 10px 12px;
  border-radius: var(--s-radius);
  color: var(--s-heading) !important;
  /* The platform's menu links have their own size and weight (more specific than this). */
  font-size: 15px !important;
  font-weight: 700 !important;
  line-height: 1.25;
  text-decoration: none;
  cursor: pointer;
}

.article-page .article-page-content .article-page-content-menu-container .nm-widget .nav-item a:hover,
.article-page .article-page-content .article-page-content-menu-container .nm-widget .nav-item a.active {
  background: var(--s-surface-2);
}

.article-page .article-page-content .article-page-content-menu-container .nm-widget .nav-item a > i {
  display: grid;
  flex: 0 0 24px;
  width: 24px;
  height: 24px;
  place-items: center;
  color: var(--s-accent);
}

.article-page .article-page-content .article-page-content-menu-container .nm-widget .nav-item a span {
  display: block;
  padding: 0;
}

/* ---- The category's menu (phones): a dropdown ---- */
.article-page .article-page-content .policies-menu-dropdown {
  position: relative;
  display: block;
}

.article-page .article-page-content .policies-menu-dropdown .dropdown-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border: 1px solid var(--s-border);
  border-radius: var(--s-radius);
  background: var(--s-surface) !important;
  color: var(--s-heading);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.article-page .article-page-content .policies-menu-dropdown .dropdown-toggle::after {
  width: 8px;
  height: 8px;
  border: solid currentcolor;
  border-width: 0 2px 2px 0;
  content: '';
  transform: rotate(45deg) translateY(-3px);
}

.article-page .article-page-content .policies-menu-dropdown .dropdown-menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  left: 0;
  z-index: 5;
  display: none;
  padding: 6px;
  border: 1px solid var(--s-border);
  border-radius: var(--s-radius);
  background: var(--s-surface) !important;
}

.article-page .article-page-content .policies-menu-dropdown .dropdown-menu.show {
  display: grid;
}

.article-page .article-page-content .policies-menu-dropdown .dropdown-menu .dropdown-item {
  margin: 0 !important;
  padding: 10px 12px;
  border-radius: var(--s-radius);
  color: var(--s-heading) !important;
  font-weight: 600;
  text-decoration: none;
  white-space: normal;
}

.article-page .article-page-content .policies-menu-dropdown .dropdown-menu .dropdown-item.active,
.article-page .article-page-content .policies-menu-dropdown .dropdown-menu .dropdown-item:hover {
  background-color: var(--s-surface-2) !important;
}

/* ---- A policy's text ---- */
.article-page .article-page-content .article-page-content-container {
  min-width: 0;
  padding: 20px;
  overflow: hidden;
  border-radius: var(--s-radius);
  background: var(--s-surface);
  text-align: left;
}

.article-page .article-page-content .article-page-content-container h1 {
  margin: 0 0 15px;
  color: var(--s-heading);
  font-size: 22px !important;
  font-weight: 700;
}

.article-page .article-page-content .article-page-content-container h2 {
  margin: 20px 0 10px;
  color: var(--s-heading);
  font-size: 18px !important;
  font-weight: 700;
}

.article-page .article-page-content .article-page-content-container h3 {
  margin: 16px 0 8px;
  color: var(--s-heading);
  font-size: 16px !important;
  font-weight: 700;
}

.article-page .article-page-content .article-page-content-container ul {
  margin: 10px 0;
  padding-left: 22px;
  list-style: disc;
}

.article-page .article-page-content .article-page-content-container li {
  margin: 4px 0;
  color: var(--s-muted);
  font-weight: 500;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.article-page .article-page-content .article-page-content-container .table-wrapper {
  margin: 10px 0;
  overflow-x: auto;
}

.article-page .article-page-content .article-page-content-container table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.article-page .article-page-content .article-page-content-container th,
.article-page .article-page-content .article-page-content-container td {
  padding: 8px 10px;
  border: 1px solid var(--s-border);
  color: var(--s-muted);
  text-align: left;
  vertical-align: top;
  overflow-wrap: break-word;
}

.article-page .article-page-content .article-page-content-container th {
  color: var(--s-heading);
  font-weight: 700;
}

.article-page .article-page-content p {
  margin: 10px 0;
  color: var(--s-muted);
  font-weight: 500;
  line-height: 1.55;
  text-align: left;
}

/* ---- The FAQ ---- */
.article-page .article-page-content .faq-article-page-content-container {
  display: grid;
  gap: 28px;
  min-width: 0;
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .article-page-content-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--s-heading);
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .article-page-content-title
  span {
  font-size: 16px;
  font-weight: 800;
}

.article-page .title-icon {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 8px;
  background: color-mix(in srgb, var(--s-accent) 18%, transparent);
  color: var(--s-accent);
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .faq-accordion {
  display: grid;
  gap: 10px;
  margin-top: 12px;
  padding: 12px !important;
  border: 0;
  border-radius: var(--s-radius);
  background: var(--s-surface);
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .faq-accordion
  .accordion-container:nth-of-type(n) {
  margin: 0;
  border: 0;
  border-radius: var(--s-radius);
  background: var(--s-surface-2);
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .faq-accordion
  .accordion-container
  .accordion {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  height: auto !important;
  min-height: 50px;
  padding: 0 16px;
  border: 0;
  background: none;
  color: var(--s-heading);
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .faq-accordion
  .accordion-container
  .accordion
  p {
  flex: 1;
  min-width: 0;
  margin: 12px 0;
  color: var(--s-heading);
  font-weight: 600;
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .faq-accordion
  .accordion-container
  .accordion
  .accordion-icon {
  display: grid;
  flex: 0 0 24px;
  width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 6px;
  background: var(--s-surface);
  color: var(--s-muted);
  transform: rotate(-90deg);
  transition: transform 0.2s ease;
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .faq-accordion
  .accordion-container
  .accordion.active
  .accordion-icon {
  transform: none;
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .faq-accordion
  .accordion-container
  .panel {
  padding: 0 16px 12px;
}

.article-page
  .article-page-content
  .faq-article-page-content-container
  .article-page-content-wrapper
  .faq-accordion
  .accordion-container
  .panel
  p {
  margin: 0 0 8px;
}

/* ---- Wide: the menu beside the content, the dropdown hidden ---- */
@container (min-width: 700px) {
  .article-page .article-page-content {
    display: grid;
    grid-template-columns: 250px minmax(0, 1fr);
    grid-auto-flow: row;
    align-items: start;
    gap: 30px;
  }

  .article-page .article-page-content .article-page-content-menu-container {
    position: sticky;
    top: 16px;
    display: block;
    width: auto;
    min-width: 0;
    padding: 10px;
    border: 0;
    border-radius: var(--s-radius);
    background: var(--s-surface);
  }

  .article-page .article-page-content .policies-menu-dropdown {
    display: none;
  }

  .article-page
    .article-page-content
    .faq-article-page-content-container
    .article-page-content-wrapper
    .faq-accordion {
    padding: 24px !important;
  }
}
</style>

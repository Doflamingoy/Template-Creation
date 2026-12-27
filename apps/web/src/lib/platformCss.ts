// The platform layer: styles for the CMS's own markup. On the live site the CMS renders the
// page inside #app (#modernSkin) and draws some widgets itself (menus, Recent Big Wins, Game
// Sliders, the language switcher), with its own class names. These rules give that markup
// the site's look, from the same theme variables (--s-*) the rest of the stylesheet uses.
//
// The CMS publishes this CSS as it is. Its own skin styles the same elements with selectors
// like "#modernSkin.main-wrapper .layout-wrapper …", so every rule here starts
// "#app #modernSkin" (see onSkin) to outrank them.

import { appearanceVars, type Appearance } from '@/lib/appearance'

/** A left-navigation icon, on the menu item's class_name (the platform puts it on the link). */
export interface MenuIconRule {
  className: string
  /** A coloured image (an uploaded icon, a theme's icon), or a one-colour shape tinted by the theme. */
  kind: 'image' | 'mask'
  /** The icon's file in the export, e.g. "images/icons/casino.svg". */
  url: string
  /** Its light-mode file, when the theme has one (drawn while the site is in light mode). */
  lightUrl?: string
  /** The menu it's in, as a selector; the left navigation by default. */
  scope?: string
  /**
   * For an item with sub-items: its first sub-item's class. The platform's dropdown and list
   * menus give a parent's link no class of its own, so its icon is found by that sub-item.
   */
  firstChild?: string
}

/** The theme on the CMS's root element, and the page colour behind it. */
function themeOnRoot(a: Appearance) {
  const vars = Object.entries(appearanceVars(a))
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')
  return `#app {
${vars}
}

html,
body {
  background: ${a.colors.page};
}

body.light-theme {
  background: ${a.light?.page ?? '#f2f3f5'};
}
`
}

/** One-colour icons, drawn as CSS masks in the element's colour (files in the export's images/ui/). */
const GLOBE = 'url("images/ui/globe.svg")'
const CHEVRON = 'url("images/ui/chevronDown.svg")'

/** The left navigation's menus as the editor's sidebar cards (through the menu list's id: the
 * platform theme's own rules for its menus carry it too). */
const NAV = '#app #app_left_navigation #leftNavMenuListId .w-menu-container'

const LAYER = `#app {
  --base-color-background-page: var(--s-bg);
  --base-color-background-page-content: var(--s-bg);
  --base-color-background-header: var(--s-bar);
  --base-color-background-layout: var(--s-surface);
  --base-color-background-surface: var(--s-surface-2);
  --base-color-background-panel: var(--s-surface-2);
  --base-color-background-chip: var(--s-surface-2);
  --base-color-border: var(--s-border);
  --base-color-primary: var(--s-green-1);
  --base-color-text-primary: var(--s-heading);
  --base-color-text-secondary: var(--s-muted);
  --base-color-secondary: var(--s-muted);
  --base-color-icon: var(--s-muted);
  --base-color-overlay: rgb(0 0 0 / 55%);
  --base-border-radius: 8px;
  --base-button-border-radius: var(--s-radius);
  --base-button-height: 36px;
  --base-button-padding: 8px;
  --base-input-height: 36px;
  --base-input-padding: 8px;
  --base-input-border-radius: 8px;
  --base-card-border-radius: 8px;
  --base-gap: 10px;
  --base-padding: 12px;
  --base-font-family: var(--a-font, inherit);
  --base-font-size: 13px;
  --base-font-size-xs: 11px;
  --base-font-size-sm: 12px;
  --base-font-size-md: 15px;
  --base-font-size-lg: 18px;
  --base-font-size-xl: 22px;
  --base-font-weight: 400;
  --base-font-weight-bold: 600;
  --base-font-weight-bolder: 700;
  --main-content-width: 1180px;
  --game-list-items-per-row: 3;
}

@media (min-width: 768px) {
  #app {
    --game-list-items-per-row: 5;
  }
}

@media (min-width: 1024px) {
  #app {
    --game-list-items-per-row: 6;
  }
}

@media (min-width: 1200px) {
  #app {
    --game-list-items-per-row: 8;
  }
}

#app .layout-wrapper,
#app .layout-wrapper .content-wrapper,
#app .layout-wrapper .body-wrapper,
#app .layout-wrapper #main-scroll-container {
  background: var(--s-bg);
  color: var(--s-text);
}

#app .layout-wrapper .content-wrapper > .header-section {
  background: var(--s-bar);
}

/* The platform's Wallet pages (balance, deposit, withdraw…), as ufo.game's: its sizes, cards a
   shade lighter than their panel and the switch's track lighter again, and the page inset from
   the bars (the page has no padding of its own here). */
#app .player-wallet-page-wrapper {
  --base-font-size: 14px;
  --base-font-size-xs: 10px;
  --base-font-size-md: 16px;
  --base-button-height: 40px;
  --base-input-height: 40px;
  --base-card-border-radius: 12px;
  --base-gap: 8px;
  --base-color-background-panel: color-mix(in srgb, var(--s-surface-2) 92%, var(--s-heading));
  --base-color-background-chip: color-mix(in srgb, var(--s-surface-2) 85%, var(--s-heading));
  margin: 0 0 40px !important;
  padding: 40px 40px 0;
}

@media (max-width: 767.98px) {
  #app .player-wallet-page-wrapper {
    padding: 20px 16px 0;
  }
}

#app .site-body > .nm-widget,
#app .site-body > article,
#app .sidebar > .nm-widget {
  justify-self: stretch;
  width: auto !important;
  max-width: none;
  /* The theme centres some widgets with margin: … auto !important, which shrinks them to their
     content (a lobby search with few results narrows). */
  margin-right: 0 !important;
  margin-left: 0 !important;
}

#app #app_header {
  width: 100%;
  height: 60px;
  border-bottom: 1px solid var(--s-border);
  background: var(--s-bar);
}

#app #app_header .header-container {
  display: flex;
  flex: 1 1 auto;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  height: 100%;
  padding: 0 16px;
  background: transparent;
}

#app #app_header .logo-wrapper {
  display: flex;
  flex: 0 0 auto;
  order: 0;
  align-items: center;
  gap: 8px;
  width: auto;
  margin: 0 auto 0 0;
  /* The platform pads the logo (0 10px, or 0 16px) with !important; on a phone, where the menu
     button beside it is hidden, that left a gap before the logo. */
  padding: 0 !important;
}

#app #app_header .header-content-wrapper {
  display: flex;
  flex: 1 1 auto;
  order: 1;
  justify-content: flex-end;
  min-width: 0;
  margin: 0;
  padding: 0 !important;
}

#app #app_header .logo-img {
  max-width: 160px;
  height: 30px;
  object-fit: contain;
}

@media (min-width: 768px) {
  #app .layout-wrapper .content-wrapper > .header-section {
    position: absolute !important;
    top: 0;
    right: 0;
    left: 0;
    z-index: 10001;
    height: 60px;
  }

  #app .layout-wrapper .content-wrapper {
    padding-top: 60px;
  }

  #app .layout-wrapper #app_left_navigation {
    padding-top: 60px;
  }

  #app .layout-wrapper #main-scroll-container {
    margin: 0 !important;
    padding: 0 !important;
  }

  /* The sign-in buttons end 40px from the edge, as ufo.game, in line with the page. */
  #app #app_header .header-content-wrapper {
    padding-right: 24px !important;
  }

  #app .layout-wrapper #app_left_navigation.menu-nav {
    position: relative !important;
    left: auto !important;
    z-index: auto;
    height: auto;
  }

  #app .layout-wrapper .content-wrapper {
    margin-left: 0;
  }
}

@media (max-width: 767px) {
  #app .layout-wrapper .content-wrapper > .header-section {
    height: 60px;
  }

  /* The header's edges line up with the page's (12px) on phones. */
  #app #app_header .header-container {
    padding: 0 12px;
  }

  #app .layout-wrapper #main-scroll-container {
    margin: 0 !important;
    padding: 60px 0 !important;
  }

  #app #app_header .logo-img {
    max-width: 110px;
    height: 24px;
  }
}

#app .layout-wrapper #app_left_navigation {
  width: 240px;
  /* The platform theme's header offset; ours is the padding above. */
  margin-top: 0;
  border-right: 1px solid var(--s-border);
  background: var(--s-sidebar) !important;
}

#app #app_left_navigation .header-section {
  display: none;
}

/* The platform pads the menu list (.side-menu) by --main-navigation-padding(-lg), !important,
   on top of the sidebar's own padding; the sidebar's is the only one, as in the editor. */
#app #app_left_navigation .menu-container,
#app #app_left_navigation #leftNavMenuListId {
  padding: 0 !important;
}

#app #app_left_navigation #leftNavMenuListId .sidebar {
  position: static;
  min-height: 0;
  border-right: 0;
  background: transparent;
}

${NAV} {
  margin: 0;
  padding: 4px;
  border-radius: 10px;
  background: var(--s-surface);
}

${NAV} ul {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

${NAV} li.card,
${NAV} li.nav-item {
  display: block;
  position: static;
  height: auto;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
  list-style: none;
}

${NAV} li.card > a,
${NAV} li.nav-item > a {
  display: flex;
  align-items: center;
  justify-content: flex-start !important;
  gap: 10px;
  width: 100%;
  height: 38px !important;
  margin: 0;
  padding: 0 10px !important;
  border-radius: 8px;
  background: none;
  color: var(--s-text);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  text-align: left;
  text-decoration: none;
  text-transform: none;
}

${NAV} li.card > a:hover,
${NAV} li.nav-item > a:hover {
  background: var(--s-surface-2);
}

${NAV} li.card > a > span,
${NAV} li.nav-item > a > span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

${NAV} li.card > a::before,
${NAV} li.nav-item > a:not(:has(> i))::before,
${NAV} li.nav-item > a > i,
${NAV} ul ul li > a::before {
  content: '';
  display: block;
  position: static !important;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  margin: 0 !important;
  border: 0;
  background: none;
}

${NAV} li.card:has(> ul) > a::after,
${NAV} li.dropdown > a.dropdown-toggle::after {
  content: '';
  display: block;
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  margin-left: auto;
  border: 0;
  vertical-align: initial;
  background-color: var(--s-muted);
  -webkit-mask: ${CHEVRON} center / contain no-repeat;
  mask: ${CHEVRON} center / contain no-repeat;
  transition: transform 0.15s;
}

${NAV} li.card:has(> ul.show) > a::after,
${NAV} li.dropdown:has(> ul.show) > a::after {
  transform: rotate(180deg);
}

${NAV} ul ul {
  position: static !important;
  inset: auto !important;
  float: none;
  width: auto;
  min-width: 0;
  margin: 0;
  /* Not indented: sub-items' icons line up under their parent's, as on ufo.game. */
  padding: 2px 0 4px !important;
  border: 0 !important;
  border-radius: 0;
  background: none !important;
  box-shadow: none !important;
  transform: none !important;
  gap: 0;
}

${NAV} ul ul.collapse:not(.show),
${NAV} ul ul.dropdown-menu:not(.show) {
  display: none;
}

${NAV} ul ul.show {
  display: grid !important;
  width: 100% !important;
}

${NAV} ul ul li {
  margin: 0;
  padding: 0;
  list-style: none;
}

${NAV} ul ul li > a {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  height: 36px !important;
  padding: 0 10px !important;
  border-radius: 8px;
  background: none;
  color: var(--s-muted);
  font-size: 12.5px !important;
  font-weight: 400;
  line-height: 1.4;
  white-space: nowrap;
  text-decoration: none;
  text-transform: none;
}

${NAV} ul ul li > a::before {
  width: 18px;
  height: 18px;
}

${NAV} ul ul li > a:hover,
${NAV} ul ul li > a:focus {
  background: var(--s-surface-2);
  color: var(--s-text);
}

#app #app_left_navigation #leftNavMenuListId .sidebar > .nm-widget + .nm-widget {
  margin-top: 0;
}

#app #app_footer {
  /* The platform theme's own footer colours (a fixed grey), from the design's instead. */
  --footer-main-container: var(--s-bar);
  --footer-header-text: var(--s-heading);
  --footer-content-text: var(--s-link);
  --footer-divider: var(--s-border);
  padding: 0;
}

#app #app_footer::before {
  display: none;
}

#app #app_footer .w-menu-container ul {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

#app #app_footer .w-menu-container li {
  margin: 0;
  padding: 0;
  list-style: none;
}

#app #app_footer .w-menu-container a {
  color: var(--s-link);
  font-size: 12px;
  text-decoration: none;
  text-transform: none;
}

#app #app_footer .w-menu-container a:hover {
  color: var(--s-heading);
}

#app #app_footer .footer-menu-wrapper > * {
  justify-self: stretch;
  width: auto !important;
  max-width: none;
  margin: 0 !important;
  text-align: left;
}

#app #app_footer .w-menu-container ul,
#app #app_footer .w-menu-container li {
  margin: 0 !important;
  padding: 0 !important;
  text-align: left;
}

#app #app_footer .w-menu-container li > a {
  display: inline-flex;
  justify-content: flex-start;
  margin: 0 !important;
  padding: 0 !important;
}

#app #app_footer .w-menu-container li > a > i {
  display: none !important;
}

#app .w-recent-big-wins-container .w-recent-big-wins-header {
  display: flex;
  align-items: baseline;
  gap: 16px;
  margin-bottom: 12px;
}

#app .w-recent-big-wins-container .w-recent-big-wins-header-title {
  margin: 0;
  color: var(--s-heading);
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

#app .w-recent-big-wins-container .w-recent-big-wins-header-filters {
  display: flex;
  gap: 12px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

#app .w-recent-big-wins-container .w-recent-big-wins-header-filters > * {
  padding: 0 0 3px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--s-muted);
  font: inherit;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}

#app .w-recent-big-wins-container .w-recent-big-wins-header-filters > .active {
  border-bottom-color: var(--s-accent);
  color: var(--s-heading);
  font-weight: 600;
}

#app .w-recent-big-wins-container .w-recent-big-wins-status-container {
  min-height: 96px;
  border-radius: 10px;
  background: var(--s-surface);
  color: var(--s-muted);
  font-size: 13px;
}

#app .w-game-slider .game-slider-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

#app .w-game-slider .game-slider-header h2 {
  margin: 0;
  color: var(--s-heading);
  font-size: 16px;
  font-weight: 600;
  text-transform: none;
}

#app .w-game-slider .game-slider-navigation {
  display: flex;
  align-items: center;
  gap: 8px;
}

#app .w-game-slider .game-slider-navigation a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px 0 10px;
  border-radius: 6px;
  background: var(--s-surface-2);
  color: var(--s-text);
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
  text-transform: none;
}

#app .w-game-slider .game-slider-navigation button {
  display: grid;
  place-items: center;
  width: 26px;
  height: 24px;
  border: 0;
  border-radius: 6px;
  background: var(--s-surface-2);
  color: var(--s-text);
  cursor: pointer;
}

#app .w-game-slider .game-slider-navigation button:disabled {
  color: var(--s-muted);
  opacity: 0.5;
  cursor: default;
}

#app .w-game-slider .game-card-container {
  overflow: hidden;
  border-radius: 8px;
  background: var(--s-surface);
}

#app #app_header .world-icon-wrapper {
  width: auto;
  height: auto;
  margin-left: 0;
  padding: 0;
  background: none;
}

/* The platform draws its own search icon (ui/search.svg) as the link's background; ours is the
   SVG inside it, so the theme's would show behind it as a second icon. */
#app #app_header .search-icon-wrapper a,
#app #app_header .search-icon-wrapper a:hover {
  background-image: none !important;
}

#app #app_header .language-w .language-public:hover {
  background: transparent;
}

#app #app_header .language-w .dropdown-toggle.language {
  display: flex !important;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0 !important;
  border-radius: 8px;
  background: var(--s-surface-2) !important;
  font-size: 0;
}

#app #app_header .language-w .dropdown-toggle.language img,
#app #app_header .language-w .dropdown-toggle.language::after {
  display: none;
}

#app #app_header .language-w .dropdown-toggle.language::before {
  content: '';
  width: 18px;
  height: 18px;
  background-color: var(--s-text);
  -webkit-mask: ${GLOBE} center / contain no-repeat;
  mask: ${GLOBE} center / contain no-repeat;
}

#app .language-w .language-option {
  min-width: 180px;
  padding: 6px;
  border: 1px solid var(--s-border) !important;
  border-radius: 10px;
  background: var(--s-surface) !important;
  box-shadow: 0 8px 20px rgb(0 0 0 / 35%);
}

#app .language-w .language-option > a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px !important;
  border-radius: 6px;
  background: none;
  color: var(--s-text) !important;
  font-size: 13px !important;
}

#app .language-w .language-option > a:hover {
  background: var(--s-surface-2) !important;
  color: var(--s-heading) !important;
}

#app .language-w img.flag {
  width: 20px;
  height: 14px;
  border-radius: 2px;
  object-fit: cover;
}

#app #app_header .login-btn,
#app #app_header .register-btn {
  letter-spacing: normal;
  text-transform: none;
}

#app #app_mobile_navigation {
  border-top: 1px solid var(--s-border);
  background: var(--s-bar);
}

#app #app_mobile_navigation > .tabbar {
  flex: 1;
  width: 100%;
  height: 100%;
  border-top: 0;
}

#app #app_left_navigation #leftNavMenuListId .sidebar-language {
  display: block;
  padding: 0;
  background: none;
}

#app #app_left_navigation #leftNavMenuListId .sidebar-language .language-w,
#app #app_left_navigation #leftNavMenuListId .sidebar-language .language-public {
  display: block !important;
  position: relative;
  width: 100%;
}

#app #app_left_navigation #leftNavMenuListId .sidebar-language .dropdown-toggle.language {
  display: flex !important;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: auto;
  padding: 13px 14px;
  border: 0 !important;
  border-radius: 10px;
  background: var(--s-surface) !important;
  color: var(--s-text) !important;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  text-transform: none;
  box-shadow: none;
}

#app #app_left_navigation #leftNavMenuListId .sidebar-language .dropdown-toggle.language img {
  display: none;
}

#app #app_left_navigation #leftNavMenuListId .sidebar-language .dropdown-toggle.language::before {
  content: '';
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  background-color: var(--s-accent);
  -webkit-mask: ${GLOBE} center / contain no-repeat;
  mask: ${GLOBE} center / contain no-repeat;
}

#app #app_left_navigation #leftNavMenuListId .sidebar-language .dropdown-toggle.language::after {
  content: '';
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  margin-left: auto;
  border: 0;
  background-color: var(--s-muted);
  -webkit-mask: ${CHEVRON} center / contain no-repeat;
  mask: ${CHEVRON} center / contain no-repeat;
  transition: transform 0.15s;
}

#app #app_left_navigation #leftNavMenuListId .sidebar-language .language-public:has(.show) .dropdown-toggle.language::after {
  transform: rotate(180deg);
}

#app #app_left_navigation #leftNavMenuListId .sidebar-language .language-option {
  position: static !important;
  inset: auto !important;
  float: none;
  width: 100%;
  min-width: 0;
  margin: 4px 0 0;
  transform: none !important;
}

#app .casino-lobby .casino-lobby-search .casino-lobby-search-group {
  position: relative;
  margin-bottom: 10px;
}

#app .casino-lobby .casino-lobby-search-input .base-input-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  margin: 0;
  padding: 0 12px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-surface);
  color: var(--s-muted);
}

#app .casino-lobby .casino-lobby-search-input .base-input-field {
  flex: 1 1 auto;
  min-width: 0;
  padding: 0;
}

#app .casino-lobby .casino-lobby-search-input input {
  width: 100%;
  height: 34px;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--s-text);
  font: inherit;
  font-size: 12px;
}

#app .casino-lobby .casino-lobby-search-input .casino-lobby-search-input-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--s-surface-2);
}

#app .casino-lobby .casino-lobby-search-suggestions {
  position: absolute;
  z-index: 10;
  width: 100%;
  padding: 12px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-surface);
  box-shadow: 0 8px 20px rgb(0 0 0 / 35%);
}

#app .casino-lobby .casino-lobby-search-categories {
  position: relative;
  display: flex;
  align-items: center;
}

#app .casino-lobby .casino-lobby-search-categories-list {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: nowrap;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}

#app .casino-lobby .casino-lobby-search-categories-list .casino-lobby-search-category-item {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  background: none;
  color: var(--s-text);
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;
}

#app .casino-lobby .casino-lobby-search-categories-list .casino-lobby-search-category-item:hover {
  background: var(--s-surface);
}

#app .casino-lobby .casino-lobby-search-categories-list .casino-lobby-search-category-item.active {
  background: var(--s-surface-2);
  font-weight: 700;
}

#app .casino-lobby .casino-lobby-search-categories-list .casino-lobby-search-category-item img {
  width: 16px;
  height: 16px;
}

#app .casino-lobby .casino-lobby-search-categories-scroll {
  position: absolute;
  z-index: 1;
  display: flex;
  align-items: center;
  height: 32px;
}

#app .casino-lobby .casino-lobby-search-categories-scroll.left {
  left: 0;
}

#app .casino-lobby .casino-lobby-search-categories-scroll.right {
  right: 0;
}

#app .casino-lobby .casino-lobby-search-categories-scroll.hidden {
  display: none;
}

#app .casino-lobby .casino-lobby-search-categories-scroll button {
  width: 28px;
  height: 32px;
  border: 0;
  border-radius: 8px;
  background: var(--s-surface-2);
  color: var(--s-heading);
  box-shadow: 0 0 12px var(--s-bg);
}

#app .casino-lobby .casino-lobby-search-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin: 10px 0;
}

#app .casino-lobby .casino-lobby-search-filters .casino-lobby-search-filter-item {
  position: relative;
  flex: 0 1 220px;
  min-width: 0;
}

@media (max-width: 767px) {
  #app .casino-lobby .casino-lobby-search-filters .casino-lobby-search-filter-item {
    flex: 1 1 140px;
  }
}

#app .casino-lobby section.base-select-container > button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-surface);
  color: var(--s-text);
  font: inherit;
  font-size: 12px;
  text-transform: none;
}

#app .casino-lobby section.base-select-container menu {
  z-index: 20;
  margin: 4px 0 0;
  padding: 6px;
  border: 1px solid var(--s-border);
  border-radius: 8px;
  background: var(--s-surface);
  box-shadow: 0 8px 20px rgb(0 0 0 / 35%);
}

#app .casino-lobby section.base-select-container menu ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

#app .casino-lobby section.base-select-container menu ul > li {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 0 8px;
  border-radius: 6px;
  color: var(--s-text);
  font-size: 12px;
  cursor: pointer;
}

#app .casino-lobby section.base-select-container menu ul > li:hover {
  background: var(--s-surface-2);
}

#app .casino-lobby .casino-lobby-search-blocked-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--s-muted);
  font-size: 12px;
  white-space: nowrap;
}

#app .casino-lobby .casino-lobby-games-list {
  display: grid;
  grid-template-columns: repeat(var(--game-list-items-per-row), minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

#app .casino-lobby .casino-lobby-games-list .game-card-container {
  position: relative;
  aspect-ratio: 3 / 4;
  height: auto;
  margin: 0;
  overflow: hidden;
  border-radius: 8px;
  background: var(--s-surface);
}

#app .casino-lobby .casino-lobby-games-list .game-card-container img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

#app .casino-lobby-pagination {
  display: flex;
  justify-content: center;
  padding: 18px 0 0;
}

#app .casino-lobby-pagination .pagination {
  display: flex;
  gap: 6px;
}

#app .casino-lobby-pagination .pagination button,
#app .casino-lobby-pagination .pagination .pagination-page {
  display: grid;
  place-items: center;
  min-width: 30px;
  height: 30px;
  border: 0;
  border-radius: 8px;
  background: var(--s-surface-2);
  color: var(--s-text);
  font-size: 12px;
  font-weight: 600;
}

#app .casino-lobby-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

#app .casino-lobby-header .casino-lobby-header-title {
  margin: 0;
  color: var(--s-heading);
  font-size: 17px;
  font-weight: 700;
}

#app .casino-lobby-header .casino-lobby-header-navigation {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--s-surface-2);
  color: var(--s-heading);
}

#app #app_left_navigation .close-left-nav {
  display: none !important;
}

#app #app_left_navigation #leftNavMenuListId .sidebar {
  display: grid !important;
  /* A fixed column: content can't widen it (the open language list did, and every card with it). */
  grid-template-columns: minmax(0, 1fr);
  position: static !important;
  width: auto !important;
  min-height: 0;
  box-shadow: none;
}

@media (min-width: 768px) {
  #app .layout-wrapper #app_left_navigation.menu-nav.shrink {
    width: 72px !important;
    min-width: 72px;
  }

  #app #app_left_navigation.shrink #leftNavMenuListId .sidebar {
    padding: 16px 8px 20px;
  }

  #app #app_left_navigation.shrink #leftNavMenuListId .w-menu-container li > a {
    justify-content: center !important;
    gap: 0;
    padding: 0 !important;
    font-size: 0;
  }

  #app #app_left_navigation.shrink #leftNavMenuListId .w-menu-container li > a > span,
  #app #app_left_navigation.shrink #leftNavMenuListId .w-menu-container li > a::after,
  #app #app_left_navigation.shrink #leftNavMenuListId .menu-label-only {
    display: none !important;
  }

  #app #app_left_navigation.shrink #leftNavMenuListId .w-menu-container ul ul {
    padding: 2px 0 6px !important;
  }

  #app #app_left_navigation.shrink #leftNavMenuListId .w-menu-container ul ul li > a {
    justify-content: center !important;
    gap: 0;
    padding: 0 !important;
    font-size: 0 !important;
  }
}

@media (max-width: 767px) {
  #app .layout-wrapper #app_left_navigation.menu-nav {
    top: 60px;
    height: calc(100% - 60px);
    padding-top: 0;
    border-right: 0;
  }

  #app #app_left_navigation .menu-container,
  #app #app_left_navigation #leftNavMenuListId {
    height: 100%;
    overflow-y: auto;
  }

  #app #app_left_navigation #leftNavMenuListId .sidebar {
    padding: 12px 12px 80px;
  }
}

body.light-theme #app {
  --s-bg: var(--l-page, #f2f3f5);
  --s-bar: var(--l-header, #ffffff);
  --s-surface: var(--l-card, #ffffff);
  --s-surface-2: color-mix(in srgb, var(--s-surface) 90%, var(--s-text));
  --s-border: var(--l-border, #e2e3e8);
  --s-text: var(--l-body, #17181c);
  --s-muted: var(--l-muted, #62646e);
  --s-sidebar: var(--l-sidebar, #ffffff);
  --s-heading: var(--l-heading, #17181c);
  --s-link: var(--l-link, #62646e);
  --s-sec: var(--l-sec, #ffffff);
  --s-sec-text: var(--l-sec-text, #17181c);
  --s-accent: var(--l-accent, var(--a-accent, #7cf45a));
  --s-green-1: var(--l-btn, var(--a-btn, #7cf45a));
  --s-green-text: var(--l-btn-text, var(--a-btn-text, #0b2a07));
  --base-color-overlay: rgb(0 0 0 / 35%);
}

body:not(.light-theme) #app .theme-switch button[data-theme='dark'],
body.light-theme #app .theme-switch button[data-theme='light'] {
  background: var(--s-surface-2);
  color: var(--s-text);
}

body:not(.light-theme) #app .theme-switch button[data-theme='light'],
body.light-theme #app .theme-switch button[data-theme='dark'] {
  background: none;
  color: var(--s-muted);
}

/* The Feature Showcase strips' edges in Light mode (the editor's .theme-light rules). */
body.light-theme #app .promo {
  border-color: var(--cta-edge-light, var(--cta-edge, var(--s-border)));
}

body.light-theme #app .promo.has-button .promo-btn {
  border-color: var(--cta-btn-edge-light, var(--cta-btn-edge, transparent));
}

/* The category cards' theme look in Light mode: its Light edge and button edge. */
body.light-theme #app .cards.has-look .card.has-art {
  border-color: var(--card-edge-light, var(--card-edge, transparent));
}

body.light-theme #app .cards.has-look .card.has-art .card-cta {
  border-color: var(--card-btn-edge-light, var(--card-btn-edge, transparent));
}

body.light-theme #app .cards.has-look .card.has-art {
  --card-glow-now: var(--card-glow-light, var(--card-glow, transparent));
}

body.light-theme #app .cards.has-look .card-pattern {
  opacity: var(--card-pattern-opacity-light, var(--card-pattern-opacity, 0.12));
}

/* The install card in Light mode (the editor's .theme-light rule): the theme's light card,
   edge, picture strength and title. */
body.light-theme #app .install.has-pattern-light > .install-pattern:not(.install-pattern-light) {
  display: none;
}

body.light-theme #app .install-pattern-light {
  display: block;
}

body.light-theme #app .install {
  --i-bg: var(--install-bg-light, var(--install-bg, var(--s-surface)));
  --i-edge: var(
    --install-edge-light,
    var(--install-edge, color-mix(in srgb, var(--s-green-1) 60%, transparent))
  );
  --i-pattern-opacity: var(--install-pattern-opacity-light, 0.12);
  --i-title: var(--install-title-light, var(--install-title, none));
  --i-shadows: var(--install-title-shadows-light, var(--install-title-shadows, none));
}

#app .nm-widget.bnnrw .carousel,
#app .nm-widget.bnnrw .carousel-inner,
#app .nm-widget.bnnrw .carousel-item {
  height: 265px;
}

#app .nm-widget.bnnrw .carousel {
  overflow: hidden;
  border-radius: 12px;
}

#app .nm-widget.bnnrw .carousel-item > a {
  display: block;
  height: 100%;
}

#app .nm-widget.bnnrw .carousel-item img {
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  object-fit: cover;
  object-position: center;
}

#app #toggle-sidenav svg,
#app #app_mobile_navigation [aria-label='Toggle menu'] svg {
  transition: transform 0.25s ease;
}

#app #app_left_navigation:not(.shrink) + .content-wrapper #toggle-sidenav svg,
#app #app_left_navigation.shrink ~ #app_mobile_navigation [aria-label='Toggle menu'] svg {
  transform: scaleX(-1);
}

#app #app_left_navigation #leftNavMenuListId .w-menu-container li > a {
  white-space: nowrap;
  transition:
    padding 0.25s ease,
    gap 0.25s ease,
    font-size 0.2s ease,
    background-color 0.15s;
}

#app #app_left_navigation:not(.shrink) #leftNavMenuListId .menu-label-only {
  animation: syt-nav-fade 0.3s ease;
}

@keyframes syt-nav-fade {
  from {
    opacity: 0;
  }
}

@media (min-width: 768px) {
  #app .layout-wrapper #app_left_navigation.menu-nav {
    overflow: hidden;
    transition:
      width 0.25s ease,
      min-width 0.25s ease !important;
  }
}

@media (max-width: 767px) {
  #app .layout-wrapper #app_left_navigation.menu-nav {
    transition: left 0.25s ease !important;
  }
}
`

/**
 * Every "#app X" selector as "#app #modernSkin X" (see the note at the top), in rules and
 * inside @media blocks.
 */
function onSkin(css: string): string {
  let out = ''
  let i = 0
  while (i < css.length) {
    const open = css.indexOf('{', i)
    if (open < 0) {
      out += css.slice(i)
      break
    }
    let depth = 1
    let close = open + 1
    while (depth && close < css.length) {
      if (css[close] === '{') depth++
      else if (css[close] === '}') depth--
      close++
    }
    const prelude = css.slice(i, open)
    const body = css.slice(open + 1, close - 1)
    const head = prelude.trim()
    if (head.startsWith('@media')) {
      out += `${prelude}{${onSkin(body)}}`
    } else if (head.startsWith('@') || !head.includes('#app ')) {
      out += css.slice(i, close)
    } else {
      const lead = prelude.slice(0, prelude.length - prelude.trimStart().length)
      const sels = head
        .split(/,\s*/)
        .map((x) => (x.startsWith('#app ') ? `#app #modernSkin ${x.slice(5)}` : x))
      out += `${lead}${sels.join(',\n')} {${body}}`
    }
    i = close
  }
  return out
}

/** The left navigation's icons, on the items' links (accordion) and icon slots (list). */
function iconRules(icons: MenuIconRule[]) {
  return icons
    .map(({ className, kind, url, lightUrl, firstChild, scope = NAV }) => {
      const c = CSS.escape(className)
      // The class twice: more specific than the empty icon slots above.
      const sels = [`${scope} li > a.${c}.${c}::before`, `${scope} li > a > i.${c}.${c}`]
      if (firstChild) {
        const f = CSS.escape(firstChild)
        sels.push(`${scope} li.dropdown:has(> ul a.${f}.${f}) > a::before`)
      }
      const body =
        kind === 'image'
          ? `  background: url("${url}") center / contain no-repeat;`
          : `  background-color: var(--s-accent);\n  -webkit-mask: url("${url}") center / contain no-repeat;\n  mask: url("${url}") center / contain no-repeat;`
      // Light mode: the theme's light-mode icon, as specific as the rule above (#modernSkin and
      // all), which onSkin doesn't add to a selector starting with body.
      const light =
        kind === 'image' && lightUrl
          ? `${sels.map((x) => `body.light-theme #app #modernSkin ${x.slice('#app '.length)}`).join(',\n')} {\n  background-image: url("${lightUrl}");\n}\n`
          : ''
      return `${sels.join(',\n')} {\n${body}\n}\n${light}`
    })
    .join('\n')
}

/**
 * The platform layer for a site: its theme on #app, then the CMS's markup styled like the
 * editor's, then the left navigation's icons. Goes after the site's own rules in the JSON's
 * css, and in layout/platform.scss.
 */
export function platformCss(a: Appearance, icons: MenuIconRule[] = [], ground: GroundFiles = {}) {
  return (
    themeOnRoot(a) +
    '\n' +
    onSkin(LAYER + (icons.length ? '\n' + iconRules(icons) : '')) +
    groundCss(ground)
  )
}

/** A theme's page background as files of the export: Dark and Light mode's, and its height. */
export interface GroundFiles {
  dark?: string
  light?: string
  height?: number
}

/**
 * The theme's page background (its Figma "First Fold Ground") as ufo.game draws its own: the
 * page content's ::before, fixed behind the top of the page, under everything else. The
 * layout's wrappers let it show through (the page color stays on the body), and the root
 * isolates it so it paints above the root's own color.
 */
function groundCss(g: GroundFiles) {
  const dark = g.dark ?? g.light
  if (!dark) return ''
  return `
#app {
  --ground: url("${dark}");
  --ground-light: url("${g.light ?? dark}");
  isolation: isolate;
}

#app #modernSkin,
#app #modernSkin .layout-wrapper,
#app #modernSkin .layout-wrapper .content-wrapper,
#app #modernSkin .layout-wrapper .body-wrapper,
#app #modernSkin .layout-wrapper #main-scroll-container {
  background: transparent !important;
}

#app #modernSkin .home-page-content::before {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: -1;
  height: ${g.height ?? 1086}px;
  background: var(--ground, none) center top / cover no-repeat;
  content: '';
  pointer-events: none;
}

body.light-theme #app #modernSkin .home-page-content::before {
  background-image: var(--ground-light, var(--ground, none));
}
`
}

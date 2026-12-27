import { ref, watch } from 'vue'

// One light/dark setting shared by every screen, remembered per browser and
// defaulting to the system preference. Storage can be unavailable (private mode,
// blocked site data), so every access is guarded.
const THEME_KEY = 'template-creation:editor-theme'

function initialDark(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved) return saved === 'dark'
  } catch {
    // fall through to the system preference
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const dark = ref(initialDark())

watch(dark, (value) => {
  try {
    localStorage.setItem(THEME_KEY, value ? 'dark' : 'light')
  } catch {
    // not persisted; the toggle still works for this session
  }
})

export function useTheme() {
  return { dark }
}

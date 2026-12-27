// Language: which languages players can use on the site, which one new players see first,
// and the switcher in the top bar ({{langw alias="language-switcher"}}).

export interface Language {
  code: string
  /** Short mark on the switcher, e.g. "EN", "简". */
  short: string
  name: string
  /** The language's own name, e.g. "Español". */
  native: string
  /** Sign In / Sign Up, for the preview. */
  signIn: string
  signUp: string
  /** Tile color in the list. */
  tile: string
  rtl?: boolean
}

/** The languages the platform offers right now, in its order; codes as the CMS uses them. */
export const LANGUAGES: Language[] = [
  {
    code: 'zh',
    short: 'ZH',
    name: 'Chinese',
    native: '中文',
    signIn: '登录',
    signUp: '注册',
    tile: '#b91c1c',
  },
  {
    code: 'ja',
    short: 'JA',
    name: 'Japanese',
    native: '日本語',
    signIn: 'ログイン',
    signUp: '新規登録',
    tile: '#9f1239',
  },
  {
    code: 'id',
    short: 'ID',
    name: 'Indonesian',
    native: 'Bahasa Indonesia',
    signIn: 'Masuk',
    signUp: 'Daftar',
    tile: '#991b1b',
  },
  {
    code: 'vi',
    short: 'VI',
    name: 'Vietnamese',
    native: 'Tiếng Việt',
    signIn: 'Đăng nhập',
    signUp: 'Đăng ký',
    tile: '#a21caf',
  },
  {
    code: 'th',
    short: 'TH',
    name: 'Thai',
    native: 'ไทย',
    signIn: 'เข้าสู่ระบบ',
    signUp: 'สมัครสมาชิก',
    tile: '#6d28d9',
  },
  {
    code: 'bd',
    short: 'BD',
    name: 'Bangla (Bangladesh)',
    native: 'বাংলা (বাংলাদেশ)',
    signIn: 'সাইন ইন',
    signUp: 'সাইন আপ',
    tile: '#047857',
  },
  {
    code: 'bn',
    short: 'BN',
    name: 'Bengali',
    native: 'বাংলা',
    signIn: 'সাইন ইন',
    signUp: 'সাইন আপ',
    tile: '#0f766e',
  },
  {
    code: 'ko',
    short: 'KO',
    name: 'Korean',
    native: '한국어',
    signIn: '로그인',
    signUp: '회원가입',
    tile: '#1e40af',
  },
  {
    code: 'en',
    short: 'EN',
    name: 'English',
    native: 'English',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    tile: '#1d4ed8',
  },
]

export const languageByCode = (code: string) => LANGUAGES.find((l) => l.code === code)

export interface SiteLanguages {
  /** Languages players can pick, in the list's order. */
  enabled: string[]
  /** What new players see first; always one of `enabled`. */
  default: string
  /** Use the player's browser language when it's switched on. */
  detectBrowser: boolean
  /** The globe button in the top bar. */
  showSwitcher: boolean
}

export function defaultLanguages(): SiteLanguages {
  return {
    enabled: ['ko', 'en'],
    default: 'en',
    detectBrowser: true,
    showSwitcher: true,
  }
}

/** Keeps the list's order and the default switched on. */
export function sortedLanguages(codes: string[]) {
  return LANGUAGES.map((l) => l.code).filter((c) => codes.includes(c))
}

/** Codes older saves used for languages still offered. */
const OLD_CODES: Record<string, string> = { 'zh-CN': 'zh', 'zh-TW': 'zh' }

/** A saved language setup with every field (older saves have none). */
export function normalizeLanguages(saved: Partial<SiteLanguages> | undefined): SiteLanguages {
  const base = defaultLanguages()
  if (!saved) return base
  // Older saves used codes like zh-CN; ones the platform doesn't offer are dropped.
  const known = (code: string) => {
    const c = OLD_CODES[code] ?? code
    return languageByCode(c) ? c : undefined
  }
  const kept = Array.isArray(saved.enabled) ? saved.enabled.flatMap((c) => known(c) ?? []) : []
  const enabled = sortedLanguages(kept.length ? kept : base.enabled)
  const def = (saved.default && known(saved.default)) || base.default
  return {
    enabled: enabled.includes(def) ? enabled : sortedLanguages([...enabled, def]),
    default: def,
    detectBrowser: saved.detectBrowser !== false,
    showSwitcher: saved.showSwitcher !== false,
  }
}

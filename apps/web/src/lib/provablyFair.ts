// Provably Fair pages: a page category of its own (/provably-fair/faq, /provably-fair/privacy-
// policy…), as on ufo.game. Each page shows the category's name, its menu (every page of the
// category, the platform's Menu widget on the site) and its content: the FAQ's titled groups of
// questions, or a policy's heading and text.

import type { IconName } from '@/components/AppIcon.vue'
import { PF_POLICIES } from './pfPolicies'

/** The category's folder: its pages live at /provably-fair/<page>. */
export const PF_FOLDER = '/provably-fair'

/** The category's name, above every page's menu. */
export const PF_GROUP_TITLE = 'Provably Fair'

export interface PfQuestion {
  q: string
  /** Paragraphs, separated by a blank line. */
  a: string
}

/** One titled group of questions on the FAQ. */
export interface PfSection {
  title: string
  /** Icon beside the title; '' for none. */
  icon: IconName | ''
  questions: PfQuestion[]
}

export interface PfSettings {
  /** The category's name, shown above the menu. */
  groupTitle: string
  /** The page's icon in the category's menu. */
  menuIcon: IconName
  /** faq: titled groups of questions; article: a heading and text. */
  kind: 'faq' | 'article'
  sections: PfSection[]
  heading: string
  /** Blocks separated by a blank line: paragraphs, "## " / "### " subheadings, "- " lists and
   *  "| a | b |" tables (the first row the header). {site} is the site's name. */
  body: string
}

/** The category's pages on a new site, in menu order, as on ufo.game. */
export const PF_PAGES: { slug: string; name: string; icon: IconName }[] = [
  { slug: 'faq', name: 'FAQ', icon: 'message' },
  { slug: 'privacy-policy', name: 'Privacy Policy', icon: 'shield' },
  { slug: 'terms-of-service', name: 'Terms of Service', icon: 'file' },
  { slug: 'terms-of-sports', name: 'Terms of Sports', icon: 'ball' },
  { slug: 'self-exclusion', name: 'Self Exclusion', icon: 'user' },
  { slug: 'cookies-policy', name: 'Cookies Policy', icon: 'gear' },
  { slug: 'responsible-gambling', name: 'Responsible Gambling', icon: 'heart' },
  { slug: 'anti-money-laundering', name: 'Anti-Money Laundering', icon: 'bank' },
  { slug: 'gamble-aware', name: 'Gamble Aware & Protecting Minors', icon: 'users' },
  { slug: 'responsible-gaming', name: 'Responsible Gaming', icon: 'scale' },
]

/** "faq" -> "/provably-fair/faq" */
export const pfSlug = (page: string) => `${PF_FOLDER}/${page}`

const section = (title: string, icon: IconName, questions: [string, string][]): PfSection => ({
  title,
  icon,
  questions: questions.map(([q, a]) => ({ q, a })),
})

/** The FAQ's questions, as on ufo.game. */
export function defaultFaq(): PfSection[] {
  return [
    section('Frequently Asked Questions', 'message', [
      [
        'Can I register on your website?',
        'Yes, you can register on our website, but you must meet certain eligibility criteria. You need to be at least 18 years old or of the age of majority in your jurisdiction. Additionally, you must be legally allowed to play online games according to the laws applicable to your region. For more information, please refer to our terms and conditions.\n\nGames might be addictive, and players are advised to be self-control.',
      ],
      [
        'What if I forget my password?',
        'If you forget your password, don\'t worry! You can reset it within 15 seconds using our "Forgot Password" link. After initiating the password reset process, follow the instructions in the email we send you to successfully reset your password.',
      ],
      [
        "I've lost my mobile phone. How do I reset my Google Authenticator?",
        "To reset your Google Authenticator 2FA, please contact our support team. For security purposes, you'll need to correctly answer several security questions before we can remove the 2FA from your account.",
      ],
      [
        'Can I change my username or registered email address?',
        'Sorry, We currently do not offer an option to update your username or registered email address. If you wish to make such changes, we recommend closing your current account and registering a new one with the desired information.',
      ],
      [
        'How do I become a VIP?',
        'The exclusive VIP club is by invitation only. After you embark on your journey of the game, you will be notified of your VIP status by email soon.',
      ],
    ]),
    section('My wallet', 'wallet', [
      [
        'What is "My Wallet"?',
        '"My Wallet" is a section of your player account where you can view the balances of all supported cryptocurrencies, make deposits and withdrawals, and access transaction records.',
      ],
      [
        'How do I deposit cryptocurrency?',
        'Depositing cryptocurrency is easy. Navigate to the "My Wallet" page, click on the deposit section, and either copy the wallet address or scan the QR code provided. You can also use the "Buy Crypto" feature to deposit supported currencies. Direct deposits from cooperative wallets are also supported.',
      ],
      [
        'How do I withdraw cryptocurrency?',
        'To withdraw cryptocurrency, go to the "My Wallet" page and access the withdrawal section. Enter the recipient wallet address and the amount you wish to withdraw (taking note of any applicable fees).',
      ],
      [
        'What is the minimum withdrawal amount?',
        "The minimum withdrawal amount varies depending on the cryptocurrency you're withdrawing, as each cryptocurrency has a different value.",
      ],
      [
        'How long does it take to complete deposits and withdrawals?',
        'Cryptocurrency transactions require confirmation cycles on the blockchain to ensure they are recorded accurately. Typically, each transaction takes 5-10 minutes to be confirmed by the blockchain network.',
      ],
      [
        'What if I encounter issues with deposits or withdrawals?',
        'If you experience any problems during deposit or withdrawal, you can reach out to our technical support team via live chat for assistance.',
      ],
      [
        'How many confirmations are needed before withdrawing funds?',
        'Before initiating a withdrawal, a minimum of 3 confirmations of your entire deposit is required. You can track the progress by clicking the deposit link in the cashier page',
      ],
      [
        'Where do transaction confirmations come from?',
        'Transaction confirmations are provided by the wallet supplier, blockchain, and miners involved in the transaction.',
      ],
      [
        'How long does it take to confirm a transaction?',
        'Transaction confirmations are provided by the wallet supplier, blockchain, and miners involved in the transaction.',
      ],
    ]),
    section('Technical Issues', 'gear', [
      [
        'What should I do if my game freezes or encounters problems?',
        "If you face technical issues while playing our games, try refreshing the game first. This often resolves the problem. If the issue persists, please don't hesitate to contact our support team for further assistance.",
      ],
    ]),
  ]
}

/**
 * A page's settings: the FAQ's questions, or a policy's heading and text (ufo.game's, for the
 * category's own pages, by `page`: "cookies-policy"…; placeholder text for others).
 */
export function defaultPf(
  kind: PfSettings['kind'],
  heading: string,
  menuIcon: IconName = 'file',
  page = '',
): PfSettings {
  const policy = kind === 'article' ? PF_POLICIES[page] : undefined
  return {
    groupTitle: PF_GROUP_TITLE,
    menuIcon,
    kind,
    sections: kind === 'faq' ? defaultFaq() : [],
    heading: policy?.heading ?? heading,
    body: policy?.body ?? 'Placeholder Text',
  }
}

export type PfBlock =
  | { kind: 'h2' | 'h3' | 'p'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim())

/** Text as blocks (see PfSettings.body), blank lines between them; {site} is `site`. */
export function pfBlocks(text: string, site = ''): PfBlock[] {
  return text
    .split(/\n\s*\n/)
    .map((x) => (site ? x.replaceAll('{site}', site) : x).trim())
    .filter(Boolean)
    .map((x): PfBlock => {
      const lines = x.split('\n').map((l) => l.trim())
      if (x.startsWith('### ')) return { kind: 'h3', text: x.slice(4).trim() }
      if (x.startsWith('## ')) return { kind: 'h2', text: x.slice(3).trim() }
      if (lines.every((l) => l.startsWith('- ')))
        return { kind: 'ul', items: lines.map((l) => l.slice(2).trim()) }
      if (lines.every((l) => l.startsWith('|'))) {
        const [head = [], ...rows] = lines.map(cells)
        return { kind: 'table', head, rows }
      }
      return { kind: 'p', text: x }
    })
}

/** The category's page for a policy heading (its page name), for older saves: "cookies-policy". */
const pageOfHeading = (heading: string) => PF_PAGES.find((p) => p.name === heading)?.slug ?? ''

/** Every field, for older saves. */
export function normalizePf(saved: Partial<PfSettings> | undefined, heading: string): PfSettings {
  const base = defaultPf(saved?.kind === 'faq' ? 'faq' : 'article', heading)
  const out: PfSettings = { ...base, ...saved }
  // A policy page still showing the stand-in text gets ufo.game's (its heading too).
  const policy = out.kind === 'article' ? PF_POLICIES[pageOfHeading(out.heading)] : undefined
  if (policy && out.body.trim() === 'Placeholder Text') {
    out.heading = policy.heading
    out.body = policy.body
  }
  if (!Array.isArray(out.sections)) out.sections = base.sections
  out.sections = out.sections.map((s) => ({
    title: s.title ?? '',
    icon: s.icon ?? '',
    questions: Array.isArray(s.questions) ? s.questions : [],
  }))
  return out
}

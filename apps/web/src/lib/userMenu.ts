// User Menu ({{usrpr}}): what a signed-in player sees when they tap their profile icon.
// Items open the platform's account pages (wallet, deposit, bet history…) or pages of the
// site; Logout is always last.

import type { IconName } from '@/components/AppIcon.vue'
import { translateText } from '@/lib/siteText'

export interface UserMenuItem {
  id: string
  label: string
  icon: UserMenuIcon
  /** Icon image from the Media library (media:<id>) or a link; '' to use `icon`. */
  iconUrl: string
  /** Where it goes: an account page ("/wallet/balance") or a page of the site ("/vip"). */
  url: string
  /** Left out of the menu (kept in the editor to bring back). */
  hidden?: boolean
}

export interface UserMenu {
  /** Profile picture image (media:<id> or a link); '' for the default avatar. */
  avatarUrl: string
  items: UserMenuItem[]
  /** Always the last item; only its label and icon change. */
  logout: { label: string; icon: UserMenuIcon; iconUrl: string }
}

/** Icons an item can use (AppIcon names), in the picker's order. */
export const USER_MENU_ICONS = [
  'wallet',
  'bankIn',
  'bankOut',
  'bank',
  'swap',
  'history',
  'crown',
  'gear',
  'network',
  'gift',
  'user',
  'shield',
  'headset',
  'star',
  'link',
  'logout',
] as const satisfies readonly IconName[]

export type UserMenuIcon = (typeof USER_MENU_ICONS)[number]

/** The platform's account pages (system pages, not pages built here), for an item's link. */
export const ACCOUNT_PAGES: { url: string; label: string }[] = [
  { url: '/wallet/balance', label: 'Wallets' },
  { url: '/wallet/deposit', label: 'Deposit' },
  { url: '/wallet/withdraw', label: 'Withdraw' },
  { url: '/wallet/transaction', label: 'Transactions' },
  { url: '/wallet/bet-history', label: 'Bet History' },
  { url: '/en/vip', label: 'VIP Club' },
  { url: '/settings/account-info', label: 'Account settings' },
  { url: '/en/affiliates', label: 'Affiliates' },
  { url: '/bonuses', label: 'Bonuses' },
]

/** Links older saves used, before the platform's real account paths. */
const OLD_PATHS: Record<string, string> = {
  '/account/wallets': '/wallet/balance',
  '/deposit': '/wallet/deposit',
  '/withdraw': '/wallet/withdraw',
  '/account/transactions': '/wallet/transaction',
  '/account/bet-history': '/wallet/bet-history',
  '/vip': '/en/vip',
  '/account/settings': '/settings/account-info',
  '/affiliates': '/en/affiliates',
  '/account/bonuses': '/bonuses',
}

let counter = 0
const itemId = () => `umenu-${Date.now().toString(36)}-${++counter}`

export function makeUserMenuItem(
  label = 'New item',
  icon: UserMenuIcon = 'link',
  url = '/wallet/balance',
): UserMenuItem {
  return { id: itemId(), label, icon, iconUrl: '', url }
}

export function defaultUserMenu(): UserMenu {
  return {
    avatarUrl: '',
    items: [
      makeUserMenuItem('Wallets', 'wallet', '/wallet/balance'),
      makeUserMenuItem('Deposit', 'bankIn', '/wallet/deposit'),
      makeUserMenuItem('Withdraw', 'bankOut', '/wallet/withdraw'),
      makeUserMenuItem('Transactions', 'swap', '/wallet/transaction'),
      makeUserMenuItem('Bet History', 'history', '/wallet/bet-history'),
      makeUserMenuItem('VIP Club', 'crown', '/en/vip'),
      makeUserMenuItem('Global Settings', 'gear', '/settings/account-info'),
      makeUserMenuItem('Affiliates', 'network', '/en/affiliates'),
      makeUserMenuItem('Bonuses', 'gift', '/bonuses'),
    ],
    logout: { label: 'Logout', icon: 'logout', iconUrl: '' },
  }
}

/** A saved User Menu with every field (older saves lack some, or have none). */
export function normalizeUserMenu(saved: Partial<UserMenu> | undefined): UserMenu {
  const base = defaultUserMenu()
  if (!saved) return base
  const icon = (i: unknown, fallback: UserMenuIcon) =>
    USER_MENU_ICONS.includes(i as UserMenuIcon) ? (i as UserMenuIcon) : fallback
  return {
    avatarUrl: typeof saved.avatarUrl === 'string' ? saved.avatarUrl : '',
    items: Array.isArray(saved.items)
      ? saved.items.map((x) => {
          const item = { ...makeUserMenuItem(), ...x, icon: icon(x.icon, 'link') }
          item.iconUrl = typeof x.iconUrl === 'string' ? x.iconUrl : ''
          item.url = OLD_PATHS[item.url] ?? item.url
          return item
        })
      : base.items,
    logout: {
      label: saved.logout?.label ?? base.logout.label,
      icon: icon(saved.logout?.icon, 'logout'),
      iconUrl: saved.logout?.iconUrl ?? '',
    },
  }
}

const ICON_BASE = 'https://sgp1.digitaloceanspaces.com/wnkstg/DOSPQR/images/icons/wallet/'

/** The platform's image for each built-in icon, as the CMS stores it (no upload needed). */
export const USER_MENU_ICON_URLS: Partial<Record<UserMenuIcon, string>> = {
  wallet: ICON_BASE + 'bob-wallet.svg',
  bankIn: ICON_BASE + 'bob-deposit.svg',
  bankOut: ICON_BASE + 'bob-withdraw.svg',
  swap: ICON_BASE + 'bob-transaction.svg',
  history: ICON_BASE + 'bob-bet-history.svg',
  crown: ICON_BASE + 'bob-vip.svg',
  gear: ICON_BASE + 'bob-global-settings.svg',
  network: ICON_BASE + 'bob-affiliates.svg',
  gift: ICON_BASE + 'bob-bonus.svg',
  logout: 'https://nmbio.sgp1.cdn.digitaloceanspaces.com/DOSQQQ/v2/assets/images/icons/Logout.svg',
}

/**
 * One language's copy of the User Menu's items: built-in titles in that language ("Wallets"
 * → "지갑" for ko) and language-prefixed paths pointing at it ("/en/vip" → "/ko/vip").
 * Titles typed in the editor that aren't built-in stay as they are.
 */
export function localizeUserMenu<T extends { title: string; path: string }>(
  menus: T[],
  code: string,
  languageCodes: string[],
): T[] {
  const prefix = new RegExp(`^/(${languageCodes.join('|')})(?=/)`)
  return menus.map((m) => ({
    ...m,
    title: translateText(m.title, code),
    path: m.path.replace(prefix, `/${code}`),
  }))
}

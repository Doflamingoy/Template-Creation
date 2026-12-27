import type { IconName } from '@/components/AppIcon.vue'
import type { Block } from '@/lib/pageDraft'

/** Icon shown for each widget type in the outline, search and selection chip. */
export const BLOCK_ICON: Record<Block['type'], IconName> = {
  marquee: 'message',
  carousel: 'image',
  hero: 'image',
  gameGrid: 'layoutGrid',
  feature: 'star',
  cards: 'apps',
  bigWins: 'trophy',
  casinoLobby: 'apps',
  container: 'leftNav',
  vip: 'crown',
  promotions: 'gift',
  affiliate: 'users',
  promoDetail: 'ticket',
  provablyFair: 'scale',
}

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { moveItem, type Block } from '@/lib/pageDraft'
import { usePageDraftStore } from '@/stores/pageDraft'
import '@/assets/cms-form.css'

type LobbyBlock = Extract<Block, { type: 'casinoLobby' }>

// Inspector for the Casino Lobby widget. Casino Lobbies come with Game Sliders and keep the
// settings they were made with: a Main Lobby only lets you reorder its content, and a Game
// Lobby has nothing to change.
const props = defineProps<{ blockId: string }>()
const draft = usePageDraftStore()
/** The store's block, edited in place like the rest of the inspector. */
const block = computed(() => draft.blockById(props.blockId) as LobbyBlock)
const lobby = computed(() => block.value.lobby)
const isMain = computed(() => lobby.value.lobbyType === 'main')

// ---- Main Lobby: its Game Sliders ----
const contents = computed(() =>
  lobby.value.lobbies.map((id) => ({ id, block: draft.sliderBlock(id) })),
)

// ---- Game Lobby: the Game Slider whose "See all" opens this page ----
const slider = computed(() => {
  const page = draft.pages.find((p) => p.blocks.some((b) => b.id === props.blockId))
  return draft.gameSliders.find((g) => g.block.slider.redirectTo === page?.slug)
})
</script>

<template>
  <div class="cms-form">
    <div v-if="isMain" class="panel fields">
      <h3>Main Lobby Content</h3>
      <div class="contents">
        <ol>
          <li v-for="(c, i) in contents" :key="c.id">
            <span class="content-title">{{ c.block?.title ?? 'Deleted Game Slider' }}</span>
            <button
              type="button"
              :aria-label="`Move ${c.block?.title} up`"
              :disabled="i === 0"
              @click="moveItem(block.lobby.lobbies, i, -1)"
            >
              <AppIcon name="arrowUp" :size="14" />
            </button>
            <button
              type="button"
              :aria-label="`Move ${c.block?.title} down`"
              :disabled="i === contents.length - 1"
              @click="moveItem(block.lobby.lobbies, i, 1)"
            >
              <AppIcon name="arrowDown" :size="14" />
            </button>
          </li>
        </ol>
      </div>
    </div>

    <div v-else class="panel">
      <h3>Game Lobby</h3>
      <p class="note">
        <template v-if="slider">
          Made for the <strong>{{ slider.block.title }}</strong> Game Slider: its "See all" opens
          this page.
        </template>
        <template v-else>Made for a Game Slider: its "See all" opens this page.</template>
        It has no settings to change.
      </p>
    </div>
  </div>
</template>

<style scoped>
.note {
  margin: 0;
  color: var(--ed-muted);
  font-size: 12px;
  line-height: 1.5;
}

.note strong {
  color: var(--ed-text);
}
</style>

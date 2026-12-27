// Preloader: the screen that covers the site while it starts up. The platform draws it: an
// animation over the page, which fades out once the site is ready. Its animation comes from the
// back office, as a picture on ufo.game or a video on the staging sites:
//   <div class="preloader"><div class="preloader-backdrop"></div>
//     <div class="preloader-src"><img src="…/images/loaders/preloader.gif"></div></div>
//   … <div class="preloader-src"><video …><source src="…/design-assets/preloader/preloader.webm">
// so a site's own GIF can't replace it by name alone. The editor takes the GIF, Publish puts it
// in the zip as images/loaders/preloader.gif, and the CSS hides the platform's animation and
// shows the GIF in its place, at its size (the play button's GIF works the same way).

/** Where Publish puts the preloader's GIF (next to the play button's). */
export const PRELOADER_PATH = 'images/loaders/preloader.gif'

/** The size's range (px wide); ufo.game's GIF is 300 × 300. */
export const PRELOADER_MIN = 60
export const PRELOADER_MAX = 600

/**
 * The game cards' play button: on hover a card's overlay shows it in the middle of the card
 * (the "Play Now" link's background, its text hidden), as on ufo.game, whose theme points it
 * at images/loaders/play-button.gif. Publish puts the GIF there and the rule in the CSS.
 */
export const PLAY_BUTTON_PATH = 'images/loaders/play-button.gif'
/** The play button's size range (px); ufo.game's is 80. */
export const PLAY_BUTTON_MIN = 32
export const PLAY_BUTTON_MAX = 200
export const PLAY_BUTTON_SIZE = 80

export interface Preloader {
  /** The GIF (media:<id>); empty to keep the site's current one. */
  image: string
  /** How wide the picture shows (px), its height in proportion; 0 for the GIF's own size. */
  size: number
  /** The game cards' play button GIF (media:<id>); empty for none. */
  playButton: string
  /** How wide the play button shows on a card (px). */
  playButtonSize: number
}

export function defaultPreloader(): Preloader {
  return { image: '', size: 0, playButton: '', playButtonSize: PLAY_BUTTON_SIZE }
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** A saved Preloader (older saves had style and timing settings, which no longer exist). */
export function normalizePreloader(saved: Partial<Preloader> | undefined): Preloader {
  const size = typeof saved?.size === 'number' ? Math.round(saved.size) : 0
  const play =
    typeof saved?.playButtonSize === 'number' ? Math.round(saved.playButtonSize) : PLAY_BUTTON_SIZE
  return {
    image: typeof saved?.image === 'string' ? saved.image : '',
    size: size ? clamp(size, PRELOADER_MIN, PRELOADER_MAX) : 0,
    playButton: typeof saved?.playButton === 'string' ? saved.playButton : '',
    playButtonSize: clamp(play, PLAY_BUTTON_MIN, PLAY_BUTTON_MAX),
  }
}

/**
 * The CSS for the GIFs the zip has (their paths there): the preloader's in place of the
 * platform's animation (its picture or video, hidden), at `preloaderSize` (px; the set width,
 * or the GIF's own; on a phone never wider than most of the screen), and the game cards' play
 * button.
 */
export function preloaderCss(
  p: Preloader,
  preloader: string,
  preloaderSize: { w: number; h: number },
  playButton: string,
): string {
  let css = ''
  if (preloader) {
    const { w, h } = preloaderSize
    css += `body .preloader .preloader-src > img,
body .preloader .preloader-src > video {
  display: none !important;
}
body .preloader .preloader-src {
  width: ${w}px !important;
  max-width: 80vw !important;
  aspect-ratio: ${w} / ${h};
  background: url("${preloader}") center / contain no-repeat !important;
}
`
  }
  if (playButton) {
    css += `.game-card-container .game-card-overlay .game-card-link {
  background-image: url("${playButton}") !important;
  background-position: center !important;
  background-size: ${p.playButtonSize}px !important;
  background-repeat: no-repeat !important;
  font-size: 0 !important;
}
`
  }
  return css
}

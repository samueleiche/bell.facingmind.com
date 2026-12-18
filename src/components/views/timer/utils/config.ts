export const TRANSITION_DURATION_MS = 150 // initial arc transition in time
export const WAKE_AUDIO_LEAD_MS = 1000 // Wake audio starts this long before a bell.

export const RING_RADIUS = 100
export const RING_WIDTH = 8

export const ARC_COLOR = 'rgb(249, 249, 249)'
export const PAUSE_ARC_COLOR = 'rgb(187, 191, 189)'
export const RING_TRACK_COLOR = 'rgb(42, 55, 49)'

export const backgroundImage = new Image()
backgroundImage.src = new URL('../../../../assets/timer-background-2.avif', import.meta.url).href

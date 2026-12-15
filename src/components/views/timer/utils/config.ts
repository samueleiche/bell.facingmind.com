export const MIN_VISIBLE_PROGRESS = 0.0005 // min progress that can render on rewind; helps avoid flickering when starting progress from 0
export const TRANSITION_DURATION_MS = 150 // initial arc transition in time
export const REWIND_DURATION_MS = 2000
export const WAKE_AUDIO_LEAD_MS = 1000 // // The audio output gets this long to wake before a bell.

export const ARC_COLOR = 'rgb(249, 249, 249)'
export const PAUSE_ARC_COLOR = 'rgb(187, 191, 189)'
export const RING_TRACK_COLOR = 'rgb(42, 55, 49)'

export const backgroundImage = new Image()
backgroundImage.src = new URL('../../../../assets/timer-background-2.avif', import.meta.url).href

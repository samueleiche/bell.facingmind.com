export const m2PI = Math.PI * 2
export const mPI2 = Math.PI / 2
export const easeInOutQuint = (x: number) => (x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2)
export const toPx = (value: string | number) => value + 'px'
export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
export const noop = () => {
	/* do nothing */
}

export function getRandom(min: number, max: number) {
	return Math.floor(Math.random() * (max - min + 1) + min)
}

export const isDocumentVisible = () => document.visibilityState === 'visible'
export const isMobile = () => window.matchMedia('(max-width: 767px)').matches
export const isReducedMotionPreferred = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const minsToMs = (mins: number) => mins * 60 * 1000
export const msToMins = (ms: number) => ms / (60 * 1000)
export const floorToSecond = (ms: number) => Math.floor(ms / 1000) * 1000

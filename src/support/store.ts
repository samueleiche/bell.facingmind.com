import { reactive, readonly } from 'vue'
import { storage } from './storage'
import { getRandom, isReducedMotionPreferred } from './utils'

const prefersReducedMotion = isReducedMotionPreferred()
const prefersReducedMotionCache = storage.fetch('reducedMotion')
const roundDurationCache = Number(storage.fetch('roundDuration')) || undefined
const backgroundIdCache = Number(storage.fetch('backgroundId')) || undefined
const startWithSoundCache = storage.fetch('startWithSound')
const breathGuideCache = storage.fetch('breathGuide')
const pauseDurationCache = Number(storage.fetch('pauseDuration')) || 0

const state = reactive({
	roundDuration: roundDurationCache || 60000,
	timerElapsed: 0,
	reducedMotion: prefersReducedMotionCache ? prefersReducedMotionCache === 'true' : prefersReducedMotion,
	startWithSound: startWithSoundCache ? startWithSoundCache === 'true' : true,
	breathGuide: breathGuideCache === 'true',
	pauseDuration: pauseDurationCache,
	backgroundId: backgroundIdCache || 1,
})

const actions = {
	setRoundDuration(value: number) {
		state.roundDuration = value
		storage.store('roundDuration', String(value))
	},
	setTimerElapsed(value: number) {
		state.timerElapsed = value
	},
	toggleReducedMotion() {
		state.reducedMotion = !state.reducedMotion
		storage.store('reducedMotion', String(state.reducedMotion))
	},
	toggleStartWithSound() {
		state.startWithSound = !state.startWithSound
		storage.store('startWithSound', String(state.startWithSound))
	},
	toggleBreathGuide() {
		state.breathGuide = !state.breathGuide
		storage.store('breathGuide', String(state.breathGuide))
	},
	setPauseDuration(value: number) {
		state.pauseDuration = value
		storage.store('pauseDuration', String(value))
	},
	shuffleBackground() {
		const backgroundsCount = 4

		if (backgroundIdCache) {
			let id: number

			do {
				id = getRandom(1, backgroundsCount)
			} while (id === state.backgroundId)

			state.backgroundId = id
		}

		storage.store('backgroundId', String(state.backgroundId))
	},
}

export const store = {
	state: readonly(state),
	actions,
}

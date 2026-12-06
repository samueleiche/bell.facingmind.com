import { store } from '@/support/store'

// The pause is the last part of the round. A pause that does not fit in the round is off.
export function getPauseDuration() {
	const { roundDuration, pauseDuration } = store.state

	return pauseDuration < roundDuration ? pauseDuration : 0
}

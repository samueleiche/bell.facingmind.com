export interface TimerSchedule {
	isPause: boolean
	phaseElapsed: number
	phaseDuration: number
	/** The count of phase ends between the session start and `elapsed`. */
	boundaryCount: number
}

/**
 * Finds the phase at `elapsed` ms after the session start. Each round is a round part,
 * then a pause part of `pauseDuration` ms. A `pauseDuration` of 0 means no pause part.
 */
export function getTimerSchedule(elapsed: number, roundDuration: number, pauseDuration: number): TimerSchedule {
	const hasPause = pauseDuration > 0
	const roundPartDuration = roundDuration - pauseDuration
	const roundCount = Math.floor(elapsed / roundDuration)
	const roundElapsed = elapsed - roundCount * roundDuration
	const isPause = hasPause && roundElapsed >= roundPartDuration

	return {
		isPause,
		phaseElapsed: isPause ? roundElapsed - roundPartDuration : roundElapsed,
		phaseDuration: isPause ? pauseDuration : roundPartDuration,
		boundaryCount: roundCount * (hasPause ? 2 : 1) + (isPause ? 1 : 0),
	}
}

// A hidden page can get a tick only once per minute. A longer gap means the device was asleep.
export const MAX_TICK_GAP_MS = 90000

/**
 * A bell is due when a phase ended between the previous tick and this tick.
 * A phase end during sleep gets no bell.
 */
export function isBellDue(prev: TimerSchedule, next: TimerSchedule, deltaTime: number) {
	return next.boundaryCount > prev.boundaryCount && deltaTime <= MAX_TICK_GAP_MS
}

export interface TimerSchedule {
	isPause: boolean
	phaseElapsed: number
	phaseDuration: number
	/** The count of phase ends between the session start and `elapsed`. */
	phaseEndCount: number
}

/**
 * Finds the phase at `elapsed` ms after the session start. Each round is an activity phase,
 * then a pause phase of `pauseDuration` ms. A `pauseDuration` of 0 means no pause phase.
 */
export function getTimerSchedule(elapsed: number, roundDuration: number, pauseDuration: number): TimerSchedule {
	const hasPause = pauseDuration > 0
	const activityDuration = roundDuration - pauseDuration
	const roundCount = Math.floor(elapsed / roundDuration)
	const roundElapsed = elapsed - roundCount * roundDuration
	const isPause = hasPause && roundElapsed >= activityDuration

	return {
		isPause,
		phaseElapsed: isPause ? roundElapsed - activityDuration : roundElapsed,
		phaseDuration: isPause ? pauseDuration : activityDuration,
		phaseEndCount: roundCount * (hasPause ? 2 : 1) + (isPause ? 1 : 0),
	}
}

// A hidden page can get a tick only once per minute. A longer gap means the device was asleep.
export const MAX_DELTA_TIME_MS = 90000

/**
 * A bell is due when a phase ended between the previous tick and this tick.
 * A phase end during sleep gets no bell.
 */
export function isBellDue(elapsed: number, deltaTime: number, roundDuration: number, pauseDuration: number) {
	const prev = getTimerSchedule(elapsed - deltaTime, roundDuration, pauseDuration)
	const next = getTimerSchedule(elapsed, roundDuration, pauseDuration)

	return next.phaseEndCount > prev.phaseEndCount && deltaTime <= MAX_DELTA_TIME_MS
}

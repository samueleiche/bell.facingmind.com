export interface TimerSchedule {
	isPause: boolean
	phaseElapsed: number
	phaseDuration: number
	phaseEndCount: number // Phase ends since the session start.
}

/** A round is an activity phase, then a pause phase. A `pauseDuration` of 0 means no pause phase. */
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

// A hidden page ticks at least once per minute. A longer gap means the device slept.
export const MAX_DELTA_TIME_MS = 90000

/** True when a phase ended since the previous tick. A phase end during sleep gets no bell. */
export function isBellDue(elapsed: number, deltaTime: number, roundDuration: number, pauseDuration: number) {
	const prev = getTimerSchedule(elapsed - deltaTime, roundDuration, pauseDuration)
	const next = getTimerSchedule(elapsed, roundDuration, pauseDuration)

	return next.phaseEndCount > prev.phaseEndCount && deltaTime <= MAX_DELTA_TIME_MS
}

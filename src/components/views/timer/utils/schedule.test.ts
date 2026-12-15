import { describe, expect, it } from 'vitest'
import { getTimerSchedule, isBellDue } from './schedule'

const SECOND = 1000
const MINUTE = 60 * SECOND
const ROUND = 10 * MINUTE
const PAUSE = 2 * MINUTE
const ACTIVITY = ROUND - PAUSE

describe('getTimerSchedule', () => {
	describe('without a pause', () => {
		it('starts in the activity phase with no phase end', () => {
			expect(getTimerSchedule(0, ROUND, 0)).toEqual({
				isPause: false,
				phaseElapsed: 0,
				phaseDuration: ROUND,
				phaseEndCount: 0,
			})
		})

		it('stays in the first round until the round ends', () => {
			expect(getTimerSchedule(ROUND - 1, ROUND, 0)).toEqual({
				isPause: false,
				phaseElapsed: ROUND - 1,
				phaseDuration: ROUND,
				phaseEndCount: 0,
			})
		})

		it('starts the next round exactly at the round end', () => {
			expect(getTimerSchedule(ROUND, ROUND, 0)).toEqual({
				isPause: false,
				phaseElapsed: 0,
				phaseDuration: ROUND,
				phaseEndCount: 1,
			})
		})

		it('counts one phase end for each round', () => {
			const schedule = getTimerSchedule(3 * ROUND + MINUTE, ROUND, 0)

			expect(schedule.phaseEndCount).toBe(3)
			expect(schedule.phaseElapsed).toBe(MINUTE)
		})
	})

	describe('with a pause', () => {
		it('starts in the activity phase, which is the round without the pause', () => {
			expect(getTimerSchedule(0, ROUND, PAUSE)).toEqual({
				isPause: false,
				phaseElapsed: 0,
				phaseDuration: ACTIVITY,
				phaseEndCount: 0,
			})
		})

		it('stays in the activity phase until the activity ends', () => {
			expect(getTimerSchedule(ACTIVITY - 1, ROUND, PAUSE)).toEqual({
				isPause: false,
				phaseElapsed: ACTIVITY - 1,
				phaseDuration: ACTIVITY,
				phaseEndCount: 0,
			})
		})

		it('starts the pause phase exactly at the activity end', () => {
			expect(getTimerSchedule(ACTIVITY, ROUND, PAUSE)).toEqual({
				isPause: true,
				phaseElapsed: 0,
				phaseDuration: PAUSE,
				phaseEndCount: 1,
			})
		})

		it('stays in the pause phase until the round ends', () => {
			expect(getTimerSchedule(ROUND - 1, ROUND, PAUSE)).toEqual({
				isPause: true,
				phaseElapsed: PAUSE - 1,
				phaseDuration: PAUSE,
				phaseEndCount: 1,
			})
		})

		it('starts the next activity phase exactly at the round end', () => {
			expect(getTimerSchedule(ROUND, ROUND, PAUSE)).toEqual({
				isPause: false,
				phaseElapsed: 0,
				phaseDuration: ACTIVITY,
				phaseEndCount: 2,
			})
		})

		it('counts two phase ends for each round', () => {
			expect(getTimerSchedule(3 * ROUND, ROUND, PAUSE).phaseEndCount).toBe(6)
			expect(getTimerSchedule(3 * ROUND + ACTIVITY, ROUND, PAUSE).phaseEndCount).toBe(7)
		})
	})
})

describe('isBellDue', () => {
	const TICK = 16
	const MAX_DELTA_TIME = 90 * SECOND

	function isDueAt(elapsed: number, deltaTime: number, pauseDuration = 0) {
		const prev = getTimerSchedule(elapsed - deltaTime, ROUND, pauseDuration)
		const next = getTimerSchedule(elapsed, ROUND, pauseDuration)

		return isBellDue(prev, next, deltaTime)
	}

	it('is not due when both ticks are in the same phase', () => {
		expect(isDueAt(MINUTE, TICK)).toBe(false)
	})

	it('is not due on the tick before the round end', () => {
		expect(isDueAt(ROUND - 1, TICK)).toBe(false)
	})

	it('is due on the tick that reaches the round end', () => {
		expect(isDueAt(ROUND, TICK)).toBe(true)
	})

	it('is due on the tick that passes the round end', () => {
		expect(isDueAt(ROUND + TICK - 1, TICK)).toBe(true)
	})

	it('is due once for one round end', () => {
		expect(isDueAt(ROUND + TICK, TICK)).toBe(false)
	})

	it('is due at the pause start and at the pause end', () => {
		expect(isDueAt(ACTIVITY, TICK, PAUSE)).toBe(true)
		expect(isDueAt(ACTIVITY + TICK, TICK, PAUSE)).toBe(false)
		expect(isDueAt(ROUND, TICK, PAUSE)).toBe(true)
	})

	it('is due after the longest gap of a hidden page', () => {
		expect(isDueAt(ROUND + MINUTE, MAX_DELTA_TIME)).toBe(true)
	})

	it('is not due after a longer gap, because the device was asleep', () => {
		expect(isDueAt(ROUND + MINUTE, MAX_DELTA_TIME + 1)).toBe(false)
	})

	it('is due once when one tick passes more than one phase end', () => {
		const pauseStart = ROUND - MINUTE
		const prev = getTimerSchedule(pauseStart - SECOND, ROUND, MINUTE)
		const next = getTimerSchedule(pauseStart - SECOND + MAX_DELTA_TIME, ROUND, MINUTE)

		expect(next.phaseEndCount - prev.phaseEndCount).toBe(2)
		expect(isBellDue(prev, next, MAX_DELTA_TIME)).toBe(true)
	})
})

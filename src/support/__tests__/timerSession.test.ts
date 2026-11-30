import { describe, it, expect } from 'vitest'
import { createTimerSession, type TimerFrame } from '../timerSession'
import { createManualScheduler } from '../frameScheduler'

function expectCountdown(frame: TimerFrame) {
	if (frame.phase !== 'countdown') {
		throw new Error(`expected countdown frame, got ${frame.phase}`)
	}
	return frame
}

function expectRunning(frame: TimerFrame) {
	if (frame.phase !== 'running') {
		throw new Error(`expected running frame, got ${frame.phase}`)
	}
	return frame
}

describe('createTimerSession', () => {
	it('steps the countdown by wall clock and enters running with the start bell', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 3 })

		expect(expectCountdown(session.tick(10000)).secondsLeft).toBe(3)
		expect(expectCountdown(session.tick(10999)).secondsLeft).toBe(3)
		expect(expectCountdown(session.tick(11000)).secondsLeft).toBe(2)
		expect(expectCountdown(session.tick(12999)).secondsLeft).toBe(1)

		const first = expectRunning(session.tick(13000))
		expect(first.bell).toBe('start')
		expect(first.totalElapsedMs).toBe(0)
		expect(first.cyclesCompleted).toBe(0)
	})

	it('fires the start bell exactly once', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 0 })

		expect(expectRunning(session.tick(1000)).bell).toBe('start')
		expect(expectRunning(session.tick(1016)).bell).toBe(null)
		expect(expectRunning(session.tick(1032)).bell).toBe(null)
	})

	it('rings the interval bell on the first tick at or past the grid mark', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 0 })
		session.tick(1000)

		const before = expectRunning(session.tick(60999))
		expect(before.bell).toBe(null)
		expect(before.cyclesCompleted).toBe(0)

		const at = expectRunning(session.tick(61000))
		expect(at.bell).toBe('interval')
		expect(at.cyclesCompleted).toBe(1)
		expect(at.progress).toBe(0)
	})

	it('rings exactly one bell per grid mark under frame jitter', () => {
		const session = createTimerSession({ intervalMs: 5000, countdownSeconds: 0 })
		const bells: string[] = []

		let now = 0
		let step = 16
		while (now <= 15200) {
			const frame = expectRunning(session.tick(now))
			if (frame.bell) {
				bells.push(frame.bell)
			}
			now += step
			step = step === 16 ? 17 : 16
		}

		expect(bells).toEqual(['start', 'interval', 'interval', 'interval'])
	})

	it('silently skips marks crossed during a suspension gap, then resumes on the grid', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 0 })
		session.tick(0)
		session.tick(1000)

		// suspended for ~2.5 intervals: both crossed marks stay silent
		const wake = expectRunning(session.tick(150000))
		expect(wake.bell).toBe(null)
		expect(wake.cyclesCompleted).toBe(2)
		expect(wake.totalElapsedMs).toBe(150000)

		// next bell at the next exact grid mark
		expect(expectRunning(session.tick(179999)).bell).toBe(null)
		const next = expectRunning(session.tick(180000))
		expect(next.bell).toBe('interval')
		expect(next.cyclesCompleted).toBe(3)
	})

	it('still rings on a late tick that is not a suspension', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 0 })
		session.tick(0)
		session.tick(59500)

		// a 1.1s gap (throttled background tab) crossing one mark is normal operation
		const frame = expectRunning(session.tick(60600))
		expect(frame.bell).toBe('interval')
		expect(frame.cyclesCompleted).toBe(1)
	})

	it('keeps geometry within invariants and rewinds only in the final window', () => {
		const intervalMs = 10000
		const session = createTimerSession({ intervalMs, countdownSeconds: 0 })

		for (let now = 0; now <= 25000; now += 100) {
			const frame = expectRunning(session.tick(now))
			const cycleElapsed = frame.totalElapsedMs % intervalMs

			expect(frame.progress).toBeGreaterThanOrEqual(0)
			expect(frame.progress).toBeLessThan(1)
			expect(frame.trail).toBeGreaterThanOrEqual(0)
			expect(frame.trail).toBeLessThanOrEqual(frame.progress)

			if (cycleElapsed <= intervalMs - 2000) {
				expect(frame.trail).toBe(0)
			} else {
				expect(frame.trail).toBeGreaterThan(0)
			}
		}
	})

	it('clamps the rewind trail just below the boundary to avoid flicker', () => {
		const session = createTimerSession({ intervalMs: 10000, countdownSeconds: 0 })
		session.tick(0)

		const frame = expectRunning(session.tick(9999))
		expect(frame.trail).toBeCloseTo(0.9995, 10)
		expect(frame.trail).toBeLessThanOrEqual(frame.progress)
	})

	it('ramps opacity once over the first 150ms and never re-ramps per cycle', () => {
		const session = createTimerSession({ intervalMs: 10000, countdownSeconds: 0 })

		expect(expectRunning(session.tick(1000)).opacity).toBe(0)
		expect(expectRunning(session.tick(1075)).opacity).toBe(0.5)
		expect(expectRunning(session.tick(1150)).opacity).toBe(1)

		// just after the second cycle starts, opacity is still 1
		expect(expectRunning(session.tick(11050)).opacity).toBe(1)
	})

	it('reports cumulative wall time and arithmetic cycle count', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 0 })
		session.tick(500)

		const frame = expectRunning(session.tick(150500))
		expect(frame.totalElapsedMs).toBe(150000)
		expect(frame.cyclesCompleted).toBe(2)
	})

	it('locks cancel during the lock window and once running', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 3, cancelLockMs: 1000 })

		expect(session.cancel()).toBe(false) // before the first tick

		expect(expectCountdown(session.tick(0)).cancellable).toBe(false)
		expect(session.cancel()).toBe(false)

		expect(expectCountdown(session.tick(999)).cancellable).toBe(false)
		expect(session.cancel()).toBe(false)

		expect(expectCountdown(session.tick(1000)).cancellable).toBe(true)
		expect(session.cancel()).toBe(true)
		expect(session.tick(1100).phase).toBe('stopped')

		const running = createTimerSession({ intervalMs: 60000, countdownSeconds: 0, cancelLockMs: 1000 })
		running.tick(0)
		expect(running.cancel()).toBe(false)
	})

	it('treats stop as terminal and idempotent from any phase', () => {
		const inCountdown = createTimerSession({ intervalMs: 60000, countdownSeconds: 3 })
		inCountdown.tick(0)
		inCountdown.stop()
		inCountdown.stop()
		expect(inCountdown.tick(100).phase).toBe('stopped')
		expect(inCountdown.cancel()).toBe(false)

		const running = createTimerSession({ intervalMs: 60000, countdownSeconds: 0 })
		running.tick(0)
		running.stop()
		expect(running.tick(100).phase).toBe('stopped')
	})

	it('clamps a backwards clock: elapsed never decreases and no bell fires', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 0 })
		session.tick(1000)

		expect(expectRunning(session.tick(2000)).totalElapsedMs).toBe(1000)

		const backwards = expectRunning(session.tick(1500))
		expect(backwards.totalElapsedMs).toBe(1000)
		expect(backwards.bell).toBe(null)

		expect(expectRunning(session.tick(2500)).totalElapsedMs).toBe(1500)
	})

	it('rejects invalid config with RangeError', () => {
		expect(() => createTimerSession({ intervalMs: 0 })).toThrow(RangeError)
		expect(() => createTimerSession({ intervalMs: -5 })).toThrow(RangeError)
		expect(() => createTimerSession({ intervalMs: NaN })).toThrow(RangeError)
		expect(() => createTimerSession({ intervalMs: Infinity })).toThrow(RangeError)
		expect(() => createTimerSession({ intervalMs: 60000, countdownSeconds: -1 })).toThrow(RangeError)
		expect(() => createTimerSession({ intervalMs: 60000, cancelLockMs: -1 })).toThrow(RangeError)
	})
})

describe('createManualScheduler', () => {
	it('drives a session deterministically through pump', () => {
		const session = createTimerSession({ intervalMs: 60000, countdownSeconds: 3 })
		const scheduler = createManualScheduler()
		const frames: TimerFrame[] = []

		scheduler.start((now) => frames.push(session.tick(now)))
		scheduler.pump(0)
		scheduler.pump(3000)
		scheduler.pump(59000)
		scheduler.pump(63000)

		expect(frames.map((frame) => frame.phase)).toEqual(['countdown', 'running', 'running', 'running'])
		expect(expectRunning(frames[1]).bell).toBe('start')
		expect(expectRunning(frames[2]).bell).toBe(null)
		expect(expectRunning(frames[3]).bell).toBe('interval')
	})

	it('ignores a second start while active and goes quiet after stop', () => {
		const scheduler = createManualScheduler()
		const ticks: number[] = []

		scheduler.start((now) => ticks.push(now))
		scheduler.start((now) => ticks.push(now * -1))
		scheduler.pump(1)
		scheduler.stop()
		scheduler.pump(2)

		expect(ticks).toEqual([1])
	})
})

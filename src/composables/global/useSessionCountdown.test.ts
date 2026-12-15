import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSessionCountdown } from './useSessionCountdown'

const SECOND = 1000

describe('useSessionCountdown', () => {
	const { time, startSessionCountdown, clearSessionCountdown } = useSessionCountdown()

	beforeEach(() => {
		vi.useFakeTimers()
	})

	afterEach(() => {
		clearSessionCountdown()
		vi.useRealTimers()
	})

	it('has no time before it starts', () => {
		expect(time.value).toBe(-1)
	})

	it('shows the start time immediately', () => {
		startSessionCountdown(3)

		expect(time.value).toBe(3)
	})

	it('counts down one step each second', () => {
		startSessionCountdown(3)

		vi.advanceTimersByTime(SECOND)
		expect(time.value).toBe(2)

		vi.advanceTimersByTime(SECOND)
		expect(time.value).toBe(1)
	})

	it('does not call the end callback before the last second ends', () => {
		const onEnd = vi.fn()

		startSessionCountdown(3, onEnd)
		vi.advanceTimersByTime(3 * SECOND - 1)

		expect(onEnd).not.toHaveBeenCalled()
	})

	it('calls the end callback when the last second ends, and resets the time', () => {
		const onEnd = vi.fn()

		startSessionCountdown(3, onEnd)
		vi.advanceTimersByTime(3 * SECOND)

		expect(onEnd).toHaveBeenCalledTimes(1)
		expect(time.value).toBe(-1)
	})

	it('calls the end callback only once', () => {
		const onEnd = vi.fn()

		startSessionCountdown(3, onEnd)
		vi.advanceTimersByTime(10 * SECOND)

		expect(onEnd).toHaveBeenCalledTimes(1)
	})

	it('ends without an end callback', () => {
		startSessionCountdown(3)
		vi.advanceTimersByTime(3 * SECOND)

		expect(time.value).toBe(-1)
	})

	it('stops when it is cleared, and does not call the end callback', () => {
		const onEnd = vi.fn()

		startSessionCountdown(3, onEnd)
		vi.advanceTimersByTime(SECOND)
		clearSessionCountdown()
		vi.advanceTimersByTime(10 * SECOND)

		expect(onEnd).not.toHaveBeenCalled()
		expect(time.value).toBe(-1)
	})

	it('restarts when it starts again, and drops the first end callback', () => {
		const onFirstEnd = vi.fn()
		const onSecondEnd = vi.fn()

		startSessionCountdown(3, onFirstEnd)
		vi.advanceTimersByTime(SECOND)
		startSessionCountdown(3, onSecondEnd)

		expect(time.value).toBe(3)

		vi.advanceTimersByTime(SECOND)
		expect(time.value).toBe(2)

		vi.advanceTimersByTime(2 * SECOND)
		expect(onFirstEnd).not.toHaveBeenCalled()
		expect(onSecondEnd).toHaveBeenCalledTimes(1)
	})

	it('shares the time between callers', () => {
		const other = useSessionCountdown()

		startSessionCountdown(3)

		expect(other.time.value).toBe(3)
	})
})

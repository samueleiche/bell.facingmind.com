import { effectScope, type EffectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTicker } from './useTicker'

const FRAME = 16
const MINUTE = 60_000

describe('useTicker', () => {
	let scope: EffectScope
	let visibility: DocumentVisibilityState

	function setup() {
		const callback = vi.fn<(elapsed: number, deltaTime: number) => void>()
		const ticker = scope.run(() => useTicker(callback))

		if (!ticker) {
			throw new Error('The scope is not active')
		}

		return { callback, start: ticker.start }
	}

	function setVisibility(state: DocumentVisibilityState) {
		visibility = state
		document.dispatchEvent(new Event('visibilitychange'))
	}

	beforeEach(() => {
		vi.useFakeTimers()
		visibility = 'visible'
		vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
		scope = effectScope()
	})

	afterEach(() => {
		scope.stop()
		vi.restoreAllMocks()
		vi.useRealTimers()
	})

	it('does not tick before it starts', () => {
		const { callback } = setup()

		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).not.toHaveBeenCalled()
	})

	it('starts the elapsed time at the first tick', () => {
		const { callback, start } = setup()

		start()
		vi.advanceTimersByTime(FRAME)

		expect(callback).toHaveBeenCalledTimes(1)
		expect(callback).toHaveBeenLastCalledWith(0, 0)
	})

	it('passes the time since the start and the time since the previous tick', () => {
		const { callback, start } = setup()

		start()
		vi.advanceTimersByTime(3 * FRAME)

		expect(callback.mock.calls).toEqual([
			[0, 0],
			[FRAME, FRAME],
			[2 * FRAME, FRAME],
		])
	})

	it('reads the elapsed time from the clock, so a sleep gives one long delta time', () => {
		const { callback, start } = setup()

		start()
		vi.advanceTimersByTime(FRAME)
		vi.setSystemTime(Date.now() + 2 * MINUTE)
		vi.advanceTimersByTime(FRAME)

		expect(callback).toHaveBeenCalledTimes(2)
		expect(callback).toHaveBeenLastCalledWith(2 * MINUTE + FRAME, 2 * MINUTE + FRAME)
	})

	it('ticks once per frame when it starts twice', () => {
		const { callback, start } = setup()

		start()
		start()
		vi.advanceTimersByTime(3 * FRAME)

		expect(callback).toHaveBeenCalledTimes(3)
	})

	it('ticks with a timeout while the page is hidden', () => {
		const { callback, start } = setup()

		start()
		vi.advanceTimersByTime(FRAME)

		const requestAnimationFrame = vi.spyOn(window, 'requestAnimationFrame')

		setVisibility('hidden')
		vi.advanceTimersByTime(3 * FRAME)

		expect(callback).toHaveBeenCalledTimes(4)
		expect(requestAnimationFrame).not.toHaveBeenCalled()
	})

	it('ticks with animation frames again when the page is visible again', () => {
		const { callback, start } = setup()

		start()
		setVisibility('hidden')
		vi.advanceTimersByTime(2 * FRAME)

		const setTimeout = vi.spyOn(window, 'setTimeout')

		setVisibility('visible')
		vi.advanceTimersByTime(2 * FRAME)

		expect(callback).toHaveBeenCalledTimes(4)
		expect(setTimeout).not.toHaveBeenCalled()
	})

	it('does not start on a visibility change', () => {
		const { callback } = setup()

		setVisibility('hidden')
		setVisibility('visible')
		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).not.toHaveBeenCalled()
	})

	it('stops when the scope is disposed', () => {
		const { callback, start } = setup()

		start()
		vi.advanceTimersByTime(2 * FRAME)
		scope.stop()
		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).toHaveBeenCalledTimes(2)
	})

	it('stays stopped on a visibility change after the scope is disposed', () => {
		const { callback, start } = setup()

		start()
		vi.advanceTimersByTime(FRAME)
		scope.stop()
		setVisibility('hidden')
		setVisibility('visible')
		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).toHaveBeenCalledTimes(1)
	})
})

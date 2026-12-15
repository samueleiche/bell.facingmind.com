import type { App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTicker } from './useTicker'
import { withSetup } from '@/testUtils/withSetup'

const FRAME = 16
const MINUTE = 60_000

describe('useTicker', () => {
	let app: App | undefined
	let visibility: DocumentVisibilityState

	function setup() {
		const callback = vi.fn<(elapsed: number, deltaTime: number) => void>()
		const { result, testApp } = withSetup(() => useTicker(callback))

		app = testApp

		return { callback, start: result.start, stop: result.stop }
	}

	function unmount() {
		app?.unmount()
		app = undefined
	}

	function setVisibility(state: DocumentVisibilityState) {
		visibility = state
		document.dispatchEvent(new Event('visibilitychange'))
	}

	beforeEach(() => {
		vi.useFakeTimers()
		visibility = 'visible'
		vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
	})

	afterEach(() => {
		unmount()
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

	it('stops the ticks, and starts the elapsed time again after a restart', () => {
		const { callback, start, stop } = setup()

		start()
		vi.advanceTimersByTime(3 * FRAME)
		stop()
		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).toHaveBeenCalledTimes(3)

		start()
		vi.advanceTimersByTime(2 * FRAME)

		expect(callback.mock.calls.slice(3)).toEqual([
			[0, 0],
			[FRAME, FRAME],
		])
	})

	it('stops when the callback calls stop', () => {
		const { callback, start, stop } = setup()

		callback.mockImplementation(stop)
		start()
		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).toHaveBeenCalledTimes(1)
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

		const frameSpy = vi.spyOn(window, 'requestAnimationFrame')

		setVisibility('hidden')
		vi.advanceTimersByTime(3 * FRAME)

		expect(callback).toHaveBeenCalledTimes(4)
		expect(frameSpy).not.toHaveBeenCalled()
	})

	it('ticks with animation frames again when the page is visible again', () => {
		const { callback, start } = setup()

		start()
		setVisibility('hidden')
		vi.advanceTimersByTime(2 * FRAME)

		const timeoutSpy = vi.spyOn(window, 'setTimeout')

		setVisibility('visible')
		vi.advanceTimersByTime(2 * FRAME)

		expect(callback).toHaveBeenCalledTimes(4)
		expect(timeoutSpy).not.toHaveBeenCalled()
	})

	it('does not start on a visibility change', () => {
		const { callback } = setup()

		setVisibility('hidden')
		setVisibility('visible')
		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).not.toHaveBeenCalled()
	})

	it('stops when the component unmounts', () => {
		const { callback, start } = setup()

		start()
		vi.advanceTimersByTime(2 * FRAME)
		unmount()
		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).toHaveBeenCalledTimes(2)
	})

	it('stays stopped on a visibility change after the component unmounts', () => {
		const { callback, start } = setup()

		start()
		vi.advanceTimersByTime(FRAME)
		unmount()
		setVisibility('hidden')
		setVisibility('visible')
		vi.advanceTimersByTime(10 * FRAME)

		expect(callback).toHaveBeenCalledTimes(1)
	})
})

import { tryOnScopeDispose } from '@/support/vue'
import { isDocumentVisible, noop } from '@/support/utils'
import { useEventListener } from './useEventListener'

/** Calls `callback` on each tick with the time since the start and the time since the previous tick. */
export function useTicker(callback: (elapsed: number, deltaTime: number) => void) {
	let isRunning = false
	let startTime = null as number | null
	let prevElapsed = 0
	let cancelPendingTick = noop

	// The browser pauses rAF in a hidden page, so a hidden page ticks with setTimeout.
	function scheduleTick() {
		if (isDocumentVisible()) {
			const id = window.requestAnimationFrame(tick)
			cancelPendingTick = () => window.cancelAnimationFrame(id)
		} else {
			const id = window.setTimeout(tick, 16)
			cancelPendingTick = () => window.clearTimeout(id)
		}
	}

	useEventListener(document, 'visibilitychange', () => {
		if (!isRunning) {
			return
		}

		cancelPendingTick()
		scheduleTick()
	})

	function tick() {
		if (!isRunning) {
			return
		}

		if (!startTime) {
			startTime = Date.now()
		}

		const elapsed = Date.now() - startTime

		callback(elapsed, elapsed - prevElapsed)
		prevElapsed = elapsed
		scheduleTick()
	}

	function start() {
		if (isRunning) {
			return
		}

		isRunning = true
		scheduleTick()
	}

	function stop() {
		cancelPendingTick()
		startTime = null
		prevElapsed = 0
		isRunning = false
	}

	tryOnScopeDispose(stop)

	return { start }
}

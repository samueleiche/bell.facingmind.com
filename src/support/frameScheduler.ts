import { isDocumentVisible } from './utils'

export interface FrameScheduler {
	start(callback: (now: number) => void): void
	stop(): void
}

/**
 * Drives a callback once per frame with the current wall-clock time.
 * Inactive browser tabs pause rAF, so the pending frame is rescheduled with
 * setTimeout (which the browser *doesn't* pause) whenever the tab loses focus.
 */
export function createBrowserFrameScheduler(): FrameScheduler {
	let callback: ((now: number) => void) | null = null
	let handle = 0
	let usingRaf = false

	function schedule() {
		usingRaf = isDocumentVisible()
		handle = usingRaf ? window.requestAnimationFrame(frame) : window.setTimeout(frame, 16)
	}

	function cancelPending() {
		if (usingRaf) {
			window.cancelAnimationFrame(handle)
		} else {
			window.clearTimeout(handle)
		}
	}

	function frame() {
		const cb = callback

		if (!cb) {
			return
		}

		cb(Date.now())

		// the callback may have called stop(), which clears `callback`
		if (callback !== null) {
			schedule()
		}
	}

	function onVisibilityChange() {
		if (!callback) {
			return
		}

		cancelPending()
		schedule()
	}

	return {
		start(cb) {
			if (callback) {
				return
			}

			callback = cb
			document.addEventListener('visibilitychange', onVisibilityChange)
			schedule()
		},
		stop() {
			if (!callback) {
				return
			}

			callback = null
			cancelPending()
			document.removeEventListener('visibilitychange', onVisibilityChange)
		},
	}
}

/** Test adapter: frames fire only when pump(now) is called. */
export function createManualScheduler(): FrameScheduler & { pump(now: number): void } {
	let callback: ((now: number) => void) | null = null

	return {
		start(cb) {
			if (callback) {
				return
			}

			callback = cb
		},
		stop() {
			callback = null
		},
		pump(now) {
			callback?.(now)
		},
	}
}

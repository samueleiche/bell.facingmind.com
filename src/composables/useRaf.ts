import { ref, readonly } from 'vue'
import { tryOnScopeDispose } from '@/support/vue'
import { isDocumentVisible, noop } from '@/support/utils'
import { useEventListener } from './useEventListener'

export function useRaf(callback: (elapsed: number) => void) {
	const isRunning = ref(false)
	let startTime = null as number | null
	let cancelPendingFrame = noop

	// The browser pauses rAF in a hidden page, so a hidden page ticks with setTimeout.
	function scheduleFrame() {
		if (isDocumentVisible()) {
			const id = window.requestAnimationFrame(frame)
			cancelPendingFrame = () => window.cancelAnimationFrame(id)
		} else {
			const id = window.setTimeout(frame, 16)
			cancelPendingFrame = () => window.clearTimeout(id)
		}
	}

	useEventListener(document, 'visibilitychange', () => {
		if (!isRunning.value) {
			return
		}

		cancelPendingFrame()
		scheduleFrame()
	})

	function frame() {
		if (!isRunning.value) {
			return
		}

		if (!startTime) {
			startTime = Date.now()
		}

		const elapsed = Date.now() - startTime

		callback(elapsed)
		scheduleFrame()
	}

	function start() {
		if (isRunning.value) {
			return
		}

		isRunning.value = true
		scheduleFrame()
	}

	function stop() {
		cancelPendingFrame()
		startTime = null
		isRunning.value = false
	}

	tryOnScopeDispose(stop)

	return {
		isRunning: readonly(isRunning),
		start,
		stop,
	}
}

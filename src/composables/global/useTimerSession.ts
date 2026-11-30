import { ref, readonly } from 'vue'
import { createTimerSession, type TimerFrame, type TimerSession } from '../../support/timerSession'
import { createBrowserFrameScheduler, type FrameScheduler } from '../../support/frameScheduler'
import { store } from '../../support/store'

export type TimerSessionPhase = 'idle' | 'countdown' | 'running'

const phase = ref<TimerSessionPhase>('idle')
const countdownDigit = ref(0)
const totalElapsedMs = ref(0)

let session: TimerSession | null = null
let scheduler: FrameScheduler | null = null

interface BeginOptions {
	intervalMs?: number
	countdownSeconds?: number
	cancelLockMs?: number
	onFrame?: (frame: TimerFrame) => void
}

function begin(options: BeginOptions = {}) {
	end() // supersede any live session

	session = createTimerSession({
		intervalMs: options.intervalMs ?? store.state.timerInterval,
		countdownSeconds: options.countdownSeconds,
		cancelLockMs: options.cancelLockMs,
	})
	scheduler = createBrowserFrameScheduler()

	const activeSession = session
	scheduler.start((now) => {
		const frame = activeSession.tick(now)
		applyFrame(frame)
		options.onFrame?.(frame)
	})
}

function applyFrame(frame: TimerFrame) {
	if (frame.phase === 'countdown') {
		phase.value = 'countdown'
		countdownDigit.value = frame.secondsLeft
	} else if (frame.phase === 'running') {
		phase.value = 'running'

		// throttle the ref to whole seconds; it backs a HH:MM:SS clock
		const wholeSeconds = frame.totalElapsedMs - (frame.totalElapsedMs % 1000)
		if (wholeSeconds !== totalElapsedMs.value) {
			totalElapsedMs.value = wholeSeconds
		}
	} else {
		end()
	}
}

function cancel(): boolean {
	if (!session?.cancel()) {
		return false
	}

	end()
	return true
}

function end() {
	scheduler?.stop()
	scheduler = null
	session?.stop()
	session = null
	phase.value = 'idle'
	countdownDigit.value = 0
	totalElapsedMs.value = 0
}

export function useTimerSession() {
	return {
		phase: readonly(phase),
		countdownDigit: readonly(countdownDigit),
		totalElapsedMs: readonly(totalElapsedMs),
		begin,
		cancel,
		end,
	}
}

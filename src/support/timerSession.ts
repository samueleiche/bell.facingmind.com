import { easeInOutQuint } from './utils'

// Rewind sweep window at the end of each cycle
const REWIND_WINDOW_MS = 2000
// Arc fade-in at the start of the session (cumulative, never re-ramps per cycle)
const OPACITY_RAMP_MS = 150
// Min eased rewind value that can render; avoids flickering when the trail collapses to 0
const MIN_VISIBLE_REWIND = 0.0005
// A tick gap larger than this means the app was suspended (hidden tab throttling
// produces ~1s gaps); bell marks crossed inside a suspension gap stay silent
const SUSPEND_GAP_MS = 5000

export interface TimerSessionConfig {
	/** Interval between bells. Captured at creation, immutable for the session. */
	intervalMs: number
	/** Countdown pre-roll length. 0 skips the countdown. Default 3. */
	countdownSeconds?: number
	/** How long after the first tick cancel() stays locked. Default 0. */
	cancelLockMs?: number
}

export type TimerBell = 'start' | 'interval'

export type TimerFrame =
	| { phase: 'countdown'; secondsLeft: number; cancellable: boolean }
	| {
			phase: 'running'
			/** One-shot: non-null only on the frame that crosses a bell mark */
			bell: TimerBell | null
			/** Arc end as a fraction of the cycle, in [0, 1) */
			progress: number
			/** Arc start fraction; 0 except during the rewind window, always <= progress */
			trail: number
			/** Arc opacity, ramps over the first OPACITY_RAMP_MS of the session */
			opacity: number
			/** Wall time since the running epoch, including suspended time */
			totalElapsedMs: number
			cyclesCompleted: number
	  }
	| { phase: 'stopped' }

export interface TimerSession {
	readonly intervalMs: number
	/** Total function: never throws. The first tick anchors the session epoch. */
	tick(now: number): TimerFrame
	/** Cancels during countdown only; false while the cancel lock holds or once running. */
	cancel(): boolean
	/** Terminal and idempotent. */
	stop(): void
}

export function createTimerSession(config: TimerSessionConfig): TimerSession {
	const intervalMs = config.intervalMs
	const countdownSeconds = config.countdownSeconds ?? 3
	const cancelLockMs = config.cancelLockMs ?? 0

	if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
		throw new RangeError(`intervalMs must be a positive number, got ${intervalMs}`)
	}
	if (!Number.isFinite(countdownSeconds) || countdownSeconds < 0) {
		throw new RangeError(`countdownSeconds must be a non-negative number, got ${countdownSeconds}`)
	}
	if (!Number.isFinite(cancelLockMs) || cancelLockMs < 0) {
		throw new RangeError(`cancelLockMs must be a non-negative number, got ${cancelLockMs}`)
	}

	const countdownMs = countdownSeconds * 1000

	let stopped = false
	let anchored = false
	// Running epoch: the instant the countdown ends. Bell marks sit at exact
	// multiples of intervalMs from here (fixed schedule, drift-free).
	let epoch = 0
	let lastNow = 0
	// Running-elapsed at the previous tick; marks in (lastElapsed, elapsed] ring
	let lastElapsed = -1
	let cancellable = false

	function tick(now: number): TimerFrame {
		if (stopped) {
			return { phase: 'stopped' }
		}

		if (!anchored) {
			anchored = true
			epoch = now + countdownMs
			lastNow = now
		}

		const gapMs = now - lastNow
		if (now < lastNow) {
			now = lastNow // monotonic clamp: a backwards clock never rewinds the session
		}
		lastNow = now

		const elapsed = now - epoch

		if (elapsed < 0) {
			cancellable = now - (epoch - countdownMs) >= cancelLockMs
			return { phase: 'countdown', secondsLeft: Math.ceil(-elapsed / 1000), cancellable }
		}
		cancellable = false

		const prevElapsed = lastElapsed
		lastElapsed = elapsed

		const cyclesCompleted = Math.floor(elapsed / intervalMs)
		const prevMark = prevElapsed < 0 ? -1 : Math.floor(prevElapsed / intervalMs)

		// Silent skip: marks crossed during a suspension gap never ring
		let bell: TimerBell | null = null
		if (cyclesCompleted > prevMark && gapMs <= SUSPEND_GAP_MS) {
			bell = prevMark < 0 && cyclesCompleted === 0 ? 'start' : 'interval'
		}

		const cycleElapsed = elapsed - cyclesCompleted * intervalMs
		const progress = cycleElapsed / intervalMs

		let trail = 0
		const rewindStartMs = intervalMs - REWIND_WINDOW_MS
		if (cycleElapsed > rewindStartMs) {
			const rewindElapsed = Math.min(REWIND_WINDOW_MS, cycleElapsed - rewindStartMs)
			const remaining = 1 - rewindElapsed / REWIND_WINDOW_MS
			const eased = Math.max(easeInOutQuint(remaining), MIN_VISIBLE_REWIND)
			trail = Math.min(1 - eased, progress)
		}

		return {
			phase: 'running',
			bell,
			progress,
			trail,
			opacity: Math.min(elapsed / OPACITY_RAMP_MS, 1),
			totalElapsedMs: elapsed,
			cyclesCompleted,
		}
	}

	function cancel(): boolean {
		if (stopped || !cancellable) {
			return false
		}

		stopped = true
		return true
	}

	function stop(): void {
		stopped = true
	}

	return { intervalMs, tick, cancel, stop }
}

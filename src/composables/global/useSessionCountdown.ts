import { ref, readonly } from 'vue'

const time = ref(-1)
let timerId: number | undefined

function clearSessionCountdown() {
	clearInterval(timerId)
	time.value = -1
}

function startSessionCountdown(startTime: number, onTimerEnd?: () => void) {
	clearSessionCountdown()

	time.value = startTime

	timerId = window.setInterval(() => {
		time.value -= 1

		if (time.value < 1) {
			onTimerEnd?.()
			clearSessionCountdown()
		}
	}, 1000)
}

export function useSessionCountdown() {
	return {
		time: readonly(time),
		startSessionCountdown,
		clearSessionCountdown,
	}
}

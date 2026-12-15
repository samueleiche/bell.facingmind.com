<script lang="ts" setup>
import { onMounted, onBeforeUnmount, watchPostEffect, computed, useTemplateRef } from 'vue'

import { store } from '@/support/store'
import { audio, playAudio, stopAudio, wakeAudioOutput } from '@/support/audio'
import { easeInOutQuint, toPx, m2PI, mPI2, msToMins, floorToSecond } from '@/support/utils'
import { trackEvent, trackView } from '@/support/analytics'
import { requestWakeLock, releaseWakeLock } from '@/support/wakeLock'
import { sendNotification } from '@/support/notification'
import { updateThemeColorMeta } from '@/support/dom'

import { useLayoutSize } from '@/composables/useLayoutSize'
import { useRaf } from '@/composables/useRaf'
import { useOverlay, OverlayName } from '@/composables/global/useOverlay'
import { useEventListener } from '@/composables/useEventListener'
import { useCountDown } from '@/composables/global/useCountDown'

import AppLayout from '@/components/app/AppLayout.vue'
import AppOverlayTransition from '@/components/app/AppOverlayTransition.vue'
import TimerOverlay from './components/TimerOverlay.vue'
import CountDownOverlay from './components/CountDownOverlay.vue'

import { drawCircle, drawPoint, drawBackground } from './utils/canvas'
import { getPauseDuration } from './utils/pause'
import { getTimerSchedule, isBellDue } from './utils/schedule'
import {
	MIN_VISIBLE_PROGRESS,
	TRANSITION_IN_MS,
	REWIND_DURATION_MS,
	BELL_WAKE_LEAD,
	CIRCLE_COLOR,
	PAUSE_CIRCLE_COLOR,
	CIRCLE_BACKGROUND_COLOR,
	backgroundImage,
} from './utils/config'

const circle = {
	baseRadius: 100,
	radius: 0,
	baseWidth: 8,
	width: 0,
	color: CIRCLE_COLOR,
	opacity: 1,
	center: { x: 0, y: 0 },
}

updateThemeColorMeta('#000000')

const { layoutWidth, layoutHeight } = useLayoutSize()
const { addOverlay, removeOverlay, isOverlayActive } = useOverlay()
const { time: countDownTime, startTimer } = useCountDown()

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')

const isOpeningBellEnabled = computed(() => store.state.openingBell)
const roundDuration = computed(() => store.state.roundDuration)
const pauseDuration = computed(() => getPauseDuration())
let prevSchedule = getTimerSchedule(0, roundDuration.value, pauseDuration.value)
let prevElapsedTotal = 0

function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
	const ctx = canvas.getContext('2d')

	if (!ctx) {
		throw new Error('Canvas context error')
	}

	const dpr = window.devicePixelRatio

	circle.center.x = layoutWidth.value / 2
	circle.center.y = layoutHeight.value / 2
	circle.radius = circle.baseRadius
	circle.width = circle.baseWidth

	canvas.width = Math.round(layoutWidth.value * dpr)
	canvas.height = Math.round(layoutHeight.value * dpr)
	canvas.style.width = toPx(layoutWidth.value)
	canvas.style.height = toPx(layoutHeight.value)

	ctx.scale(dpr, dpr)

	return ctx
}

onMounted(() => {
	const canvas = canvasRef.value

	if (!canvas) {
		throw new Error('Canvas error')
	}

	const ctx = setupCanvas(canvas)

	trackView('Timer')

	drawBackground({ ctx, img: backgroundImage })
	drawCircle({
		circle: { ...circle, opacity: 1, color: CIRCLE_BACKGROUND_COLOR },
		startAngle: 0,
		endAngle: m2PI,
		ctx,
	})

	requestWakeLock()

	const { start } = useRaf((elapsedTotal) => {
		const schedule = getTimerSchedule(elapsedTotal, roundDuration.value, pauseDuration.value)
		const isDue = isBellDue(prevSchedule, schedule, elapsedTotal - prevElapsedTotal)
		const { isPause, phaseElapsed, phaseDuration } = schedule

		prevSchedule = schedule
		prevElapsedTotal = elapsedTotal
		// The session clock shows whole seconds, and an equal value triggers no update.
		store.actions.setTimerElapsed(floorToSecond(elapsedTotal))

		if (phaseDuration - phaseElapsed < BELL_WAKE_LEAD) {
			wakeAudioOutput(audio.defaultBowl)
		}

		drawBackground({ ctx, img: backgroundImage })
		drawCircle({
			circle: { ...circle, opacity: 1, color: CIRCLE_BACKGROUND_COLOR },
			startAngle: 0,
			endAngle: m2PI,
			ctx,
		})

		const progress = phaseElapsed / phaseDuration
		// begin arc from top (-Math.PI / 2 = -1.57) and end at the top (Math.PI * 2 - Math.PI / 2 = 4.71)
		let startAngle = -mPI2
		const endAngle = m2PI * progress + -mPI2

		// calc rewinding angle from startAngle
		if (phaseElapsed > phaseDuration - REWIND_DURATION_MS) {
			const elapsedRewind = Math.min(REWIND_DURATION_MS, phaseElapsed - phaseDuration + REWIND_DURATION_MS)
			const reverseProgress = 1 - elapsedRewind / REWIND_DURATION_MS
			const reverseProgressEase = Math.max(easeInOutQuint(reverseProgress), MIN_VISIBLE_PROGRESS)

			startAngle = Math.min(-m2PI * reverseProgressEase - mPI2 + m2PI, endAngle)
		}

		// draw progress circle
		circle.opacity = Math.min(elapsedTotal / TRANSITION_IN_MS, 1)
		circle.color = isPause ? PAUSE_CIRCLE_COLOR : CIRCLE_COLOR
		drawCircle({ circle, startAngle, endAngle, ctx })
		drawPoint({ circle, angle: endAngle, ctx })

		if (isDue) {
			playAudio(audio.defaultBowl)

			const isPauseEnd = !isPause && pauseDuration.value > 0

			const bellLabel = (() => {
				if (isPauseEnd) {
					return 'Bell (pause end)'
				}

				if (isPause) {
					return 'Bell (pause start)'
				}

				return 'Bell (round end)'
			})()

			const notificationTitle = 'Sati Bell'
			const notificationBody = (() => {
				if (isPauseEnd) {
					return 'Carry on, with awareness.'
				}

				if (isPause) {
					const pauseMins = msToMins(pauseDuration.value)

					return `Pause here, ${pauseMins} ${pauseMins === 1 ? 'minute' : 'minutes'}.`
				}

				return 'Let go, begin again.'
			})()

			trackEvent('audio_play', {
				category: 'Timer',
				label: bellLabel,
				value: msToMins(roundDuration.value),
				nonInteraction: true,
			})

			sendNotification(notificationTitle, notificationBody)
		}
	})

	useEventListener(ctx.canvas, 'click', () => {
		addOverlay(OverlayName.Timer)
	})

	async function startRound() {
		if (isOpeningBellEnabled.value) {
			await playAudio(audio.defaultBowl)

			trackEvent('audio_play', {
				category: 'Timer',
				label: 'Bell (opening)',
				value: msToMins(roundDuration.value),
				nonInteraction: true,
			})
		}

		start()
	}

	startTimer(3, () => {
		startRound().catch((err: unknown) => {
			alert(err)
			console.error(err)
		})
	})
})

watchPostEffect(() => {
	if (!canvasRef.value) {
		return
	}

	const ctx = setupCanvas(canvasRef.value)

	drawBackground({ ctx, img: backgroundImage })
	drawCircle({
		circle: { ...circle, opacity: 1, color: CIRCLE_BACKGROUND_COLOR },
		startAngle: 0,
		endAngle: m2PI,
		ctx,
	})
})

watchPostEffect(() => {
	if (countDownTime.value > 0 && !isOverlayActive(OverlayName.CountDown)) {
		addOverlay(OverlayName.CountDown)
	}

	if (countDownTime.value < 0) {
		removeOverlay(OverlayName.CountDown)
	}
})

onBeforeUnmount(() => {
	try {
		stopAudio()
		releaseWakeLock()
		store.actions.setTimerElapsed(0)
	} catch (err) {
		console.error(err)
	}
})
</script>

<template>
	<AppLayout>
		<canvas ref="canvas" class="canvas" />

		<AppOverlayTransition>
			<TimerOverlay v-if="isOverlayActive(OverlayName.Timer)" />
		</AppOverlayTransition>

		<AppOverlayTransition>
			<CountDownOverlay v-if="isOverlayActive(OverlayName.CountDown)" />
		</AppOverlayTransition>
	</AppLayout>
</template>

<style lang="scss" scoped>
.canvas {
	background-color: var(--black);
	cursor: pointer;
	-webkit-tap-highlight-color: transparent;
}
</style>

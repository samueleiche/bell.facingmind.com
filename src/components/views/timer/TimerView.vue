<script lang="ts" setup>
import { ref, onMounted, onBeforeUnmount, watchPostEffect, computed, useTemplateRef } from 'vue'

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

import { drawArc, drawArcTip, drawBackground } from './utils/canvas'
import { getPauseDuration } from './utils/pause'
import { getTimerSchedule, isBellDue } from './utils/schedule'
import {
	MIN_VISIBLE_PROGRESS,
	TRANSITION_IN_MS,
	REWIND_DURATION_MS,
	BELL_WAKE_LEAD,
	ARC_COLOR,
	PAUSE_ARC_COLOR,
	RING_TRACK_COLOR,
	backgroundImage,
} from './utils/config'

const ring = {
	radius: 100,
	width: 8,
	center: { x: 0, y: 0 },
}

updateThemeColorMeta('#000000')

const { layoutWidth, layoutHeight } = useLayoutSize()
const { addOverlay, removeOverlay, isOverlayActive } = useOverlay()
const { time: countDownTime, startTimer } = useCountDown()

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
const sessionElapsed = ref(0)

const isOpeningBellEnabled = computed(() => store.state.openingBell)
const roundDuration = computed(() => store.state.roundDuration)
const pauseDuration = computed(() => getPauseDuration())
let prevSchedule = getTimerSchedule(0, roundDuration.value, pauseDuration.value)
let prevElapsedTotal = 0

function getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
	const ctx = canvas.getContext('2d')

	if (!ctx) {
		throw new Error('Canvas context error')
	}

	return ctx
}

function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
	const ctx = getContext(canvas)
	const dpr = window.devicePixelRatio

	canvas.width = Math.round(layoutWidth.value * dpr)
	canvas.height = Math.round(layoutHeight.value * dpr)
	canvas.style.width = toPx(layoutWidth.value)
	canvas.style.height = toPx(layoutHeight.value)

	ctx.scale(dpr, dpr)

	return ctx
}

// The static layer holds the background and the ring track. Each frame copies it, because it changes only
// with the layout size.
const staticLayer = document.createElement('canvas')

function drawStaticLayer(ctx: CanvasRenderingContext2D) {
	const transform = ctx.getTransform()

	// The two canvases have the same pixel size, so the copy needs no scale.
	ctx.resetTransform()
	ctx.drawImage(staticLayer, 0, 0)
	ctx.setTransform(transform)
}

onMounted(() => {
	const canvas = canvasRef.value

	if (!canvas) {
		throw new Error('Canvas error')
	}

	const ctx = getContext(canvas)

	trackView('Timer')
	requestWakeLock()

	const { start } = useRaf((elapsedTotal) => {
		const schedule = getTimerSchedule(elapsedTotal, roundDuration.value, pauseDuration.value)
		const isDue = isBellDue(prevSchedule, schedule, elapsedTotal - prevElapsedTotal)
		const { isPause, phaseElapsed, phaseDuration } = schedule

		prevSchedule = schedule
		prevElapsedTotal = elapsedTotal
		// The session clock shows whole seconds, and an equal value triggers no update.
		sessionElapsed.value = floorToSecond(elapsedTotal)

		if (phaseDuration - phaseElapsed < BELL_WAKE_LEAD) {
			wakeAudioOutput(audio.defaultBowl)
		}

		drawStaticLayer(ctx)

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

		const arc = {
			...ring,
			opacity: Math.min(elapsedTotal / TRANSITION_IN_MS, 1),
			color: isPause ? PAUSE_ARC_COLOR : ARC_COLOR,
		}

		drawArc({ ring: arc, startAngle, endAngle, ctx })
		drawArcTip({ ring: arc, angle: endAngle, ctx })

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

	useEventListener(canvas, 'click', () => {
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

	const view = { width: layoutWidth.value, height: layoutHeight.value }
	const layerCtx = setupCanvas(staticLayer)

	ring.center = { x: view.width / 2, y: view.height / 2 }

	drawBackground({ ctx: layerCtx, img: backgroundImage, view })
	drawArc({ ring: { ...ring, opacity: 1, color: RING_TRACK_COLOR }, ctx: layerCtx })

	drawStaticLayer(setupCanvas(canvasRef.value))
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
	} catch (err) {
		console.error(err)
	}
})
</script>

<template>
	<AppLayout>
		<canvas ref="canvas" class="canvas" />

		<AppOverlayTransition>
			<TimerOverlay v-if="isOverlayActive(OverlayName.Timer)" :elapsed="sessionElapsed" />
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

<script lang="ts" setup>
import { ref, onMounted, onBeforeUnmount, watchPostEffect, useTemplateRef } from 'vue'

import { store } from '@/support/store'
import { audio, playAudio, stopAudio, playWakeAudio } from '@/support/audio'
import { easeInOutQuint, toPx, m2PI, mPI2, msToMins, floorToSecond } from '@/support/utils'
import { trackEvent, trackView } from '@/support/analytics'
import { requestWakeLock, releaseWakeLock } from '@/support/wakeLock'
import { sendNotification } from '@/support/notification'
import { updateThemeColorMeta } from '@/support/dom'

import { useLayoutSize } from '@/composables/useLayoutSize'
import { useTicker } from '@/composables/useTicker'
import { useOverlay, OverlayName } from '@/composables/global/useOverlay'
import { useEventListener } from '@/composables/useEventListener'
import { useSessionCountdown } from '@/composables/global/useSessionCountdown'

import AppLayout from '@/components/app/AppLayout.vue'
import AppOverlayTransition from '@/components/app/AppOverlayTransition.vue'
import TimerOverlay from './components/TimerOverlay.vue'
import SessionCountdownOverlay from './components/SessionCountdownOverlay.vue'

import { drawArc, drawArcTip, drawBackground } from './utils/canvas'
import { getPauseDuration } from './utils/pause'
import { getTimerSchedule, isBellDue } from './utils/schedule'
import {
	MIN_VISIBLE_PROGRESS,
	TRANSITION_DURATION_MS,
	REWIND_DURATION_MS,
	WAKE_AUDIO_LEAD_MS,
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
const { addOverlay, isOverlayActive } = useOverlay()
const { time: sessionCountdown, startSessionCountdown } = useSessionCountdown()

const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')
const sessionClock = ref(0)

const roundDuration = store.state.roundDuration
const pauseDuration = getPauseDuration()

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

// The static layer holds the background and the ring track. Each tick copies it, because it changes only
// with the layout size.
const staticLayer = document.createElement('canvas')

function drawStaticLayer(ctx: CanvasRenderingContext2D) {
	const transform = ctx.getTransform()

	// The two canvases have the same pixel size, so the copy needs no scale.
	ctx.resetTransform()
	ctx.drawImage(staticLayer, 0, 0)
	ctx.setTransform(transform)
}

async function playBell(label: string) {
	await playAudio(audio.defaultBowl)

	trackEvent('audio_play', {
		category: 'Timer',
		label,
		value: msToMins(roundDuration),
		nonInteraction: true,
	})
}

onMounted(() => {
	const canvas = canvasRef.value

	if (!canvas) {
		throw new Error('Canvas error')
	}

	const ctx = getContext(canvas)

	trackView('Timer')
	requestWakeLock()

	const { start } = useTicker((sessionElapsed, deltaTime) => {
		const schedule = getTimerSchedule(sessionElapsed, roundDuration, pauseDuration)
		const prevSchedule = getTimerSchedule(sessionElapsed - deltaTime, roundDuration, pauseDuration)
		const isDue = isBellDue(prevSchedule, schedule, deltaTime)
		const { isPause, phaseElapsed, phaseDuration } = schedule

		// The session clock shows whole seconds, and an equal value triggers no update.
		sessionClock.value = floorToSecond(sessionElapsed)

		if (phaseDuration - phaseElapsed < WAKE_AUDIO_LEAD_MS) {
			playWakeAudio(audio.defaultBowl)
		}

		drawStaticLayer(ctx)

		const progress = phaseElapsed / phaseDuration
		// begin arc from top (-Math.PI / 2 = -1.57) and end at the top (Math.PI * 2 - Math.PI / 2 = 4.71)
		let startAngle = -mPI2
		const endAngle = m2PI * progress - mPI2

		// calc rewinding angle from startAngle
		if (phaseElapsed > phaseDuration - REWIND_DURATION_MS) {
			const elapsedRewind = phaseElapsed - phaseDuration + REWIND_DURATION_MS
			const reverseProgress = 1 - elapsedRewind / REWIND_DURATION_MS
			const reverseProgressEase = Math.max(easeInOutQuint(reverseProgress), MIN_VISIBLE_PROGRESS)

			startAngle = Math.min(-m2PI * reverseProgressEase - mPI2 + m2PI, endAngle)
		}

		const arc = {
			...ring,
			opacity: Math.min(sessionElapsed / TRANSITION_DURATION_MS, 1),
			color: isPause ? PAUSE_ARC_COLOR : ARC_COLOR,
		}

		drawArc({ ring: arc, startAngle, endAngle, ctx })
		drawArcTip({ ring: arc, angle: endAngle, ctx })

		if (isDue) {
			let label = 'Bell (round end)'
			let message = 'Let go, begin again.'

			if (isPause) {
				const pauseMins = msToMins(pauseDuration)

				label = 'Bell (pause start)'
				message = `Pause here, ${pauseMins} ${pauseMins === 1 ? 'minute' : 'minutes'}.`
			} else if (pauseDuration > 0) {
				label = 'Bell (pause end)'
				message = 'Carry on, with awareness.'
			}

			playBell(label)
			sendNotification('Sati Bell', message)
		}
	})

	useEventListener(canvas, 'click', () => {
		addOverlay(OverlayName.Timer)
	})

	async function startSession() {
		if (store.state.openingBell) {
			await playBell('Bell (opening)')
		}

		start()
	}

	startSessionCountdown(3, () => {
		startSession().catch((err: unknown) => {
			alert(err)
			console.error(err)
		})
	})
})

watchPostEffect(() => {
	if (!canvasRef.value) {
		return
	}

	const view = {
		width: layoutWidth.value,
		height: layoutHeight.value,
	}
	const layerCtx = setupCanvas(staticLayer)

	ring.center = {
		x: view.width / 2,
		y: view.height / 2,
	}

	drawBackground({ ctx: layerCtx, img: backgroundImage, view })
	drawArc({ ctx: layerCtx, ring: { ...ring, opacity: 1, color: RING_TRACK_COLOR } })
	drawStaticLayer(setupCanvas(canvasRef.value))
})

onBeforeUnmount(() => {
	stopAudio()
	releaseWakeLock()
})
</script>

<template>
	<AppLayout>
		<canvas ref="canvas" class="canvas" />

		<AppOverlayTransition>
			<TimerOverlay v-if="isOverlayActive(OverlayName.Timer)" :clock="sessionClock" />
		</AppOverlayTransition>

		<AppOverlayTransition>
			<SessionCountdownOverlay v-if="sessionCountdown > 0" />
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

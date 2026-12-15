<script lang="ts" setup>
import { ref, onMounted, onBeforeUnmount, watchPostEffect, useTemplateRef } from 'vue'

import { store } from '@/support/store'
import { audio, playAudio, stopAudio, playWakeAudio } from '@/support/audio'
import { toPx, msToMins, floorToSecond, isDocumentVisible } from '@/support/utils'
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

import { drawArc, drawArcTip, drawBackground, getArcAngles } from './utils/canvas'
import { getPauseDuration } from './utils/pause'
import { getTimerSchedule, isBellDue } from './utils/schedule'
import {
	TRANSITION_DURATION_MS,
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

function getCanvas(): HTMLCanvasElement {
	const canvas = canvasRef.value

	if (!canvas) {
		throw new Error('Canvas error')
	}

	return canvas
}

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

// The static layer holds the background and the ring track. Each tick copies it,
// because it changes only with the layout size.
const staticLayer = document.createElement('canvas')

function drawStaticLayer(ctx: CanvasRenderingContext2D) {
	const transform = ctx.getTransform()

	ctx.resetTransform()
	ctx.drawImage(staticLayer, 0, 0)
	ctx.setTransform(transform)
}

function playOpeningAudio() {
	if (!store.state.openingBell) {
		return
	}

	playAudio(audio.defaultBowl)
		.then(() => {
			trackEvent('audio_play', {
				category: 'Timer',
				label: 'Bell (opening)',
				value: msToMins(roundDuration),
				nonInteraction: true,
			})
		})
		.catch((err: unknown) => {
			alert(err)
			console.error(err)
		})
}

function playPhaseEndAudio(isPause: boolean) {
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

	playAudio(audio.defaultBowl)
	trackEvent('audio_play', {
		category: 'Timer',
		label,
		value: msToMins(roundDuration),
		nonInteraction: true,
	})
	sendNotification('Sati Bell', message)
}

onMounted(() => {
	const canvas = getCanvas()
	const ctx = getContext(canvas)

	requestWakeLock()

	const { start } = useTicker((sessionElapsed, deltaTime) => {
		const { isPause, phaseElapsed, phaseDuration } = getTimerSchedule(sessionElapsed, roundDuration, pauseDuration)
		const isDue = isBellDue(sessionElapsed, deltaTime, roundDuration, pauseDuration)

		sessionClock.value = floorToSecond(sessionElapsed)

		if (isDocumentVisible()) {
			const { startAngle, endAngle } = getArcAngles(phaseElapsed, phaseDuration)
			const arc = {
				...ring,
				opacity: Math.min(sessionElapsed / TRANSITION_DURATION_MS, 1),
				color: isPause ? PAUSE_ARC_COLOR : ARC_COLOR,
			}

			drawStaticLayer(ctx)
			drawArc({ ring: arc, startAngle, endAngle, ctx })
			drawArcTip({ ring: arc, angle: endAngle, ctx })
		}

		if (phaseDuration - phaseElapsed < WAKE_AUDIO_LEAD_MS) {
			playWakeAudio(audio.defaultBowl)
		}

		if (isDue) {
			playPhaseEndAudio(isPause)
		}
	})

	useEventListener(canvas, 'click', () => {
		addOverlay(OverlayName.Timer)
	})

	startSessionCountdown(3, () => {
		playOpeningAudio()
		start()
	})

	trackView('Timer')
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

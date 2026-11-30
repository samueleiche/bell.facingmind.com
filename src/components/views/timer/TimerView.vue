<template>
	<AppLayout>
		<canvas ref="canvasRef" class="canvas" />

		<AppOverlayTransition>
			<TimerOverlay v-if="isOverlayActive(OverlayName.Timer)" />
		</AppOverlayTransition>

		<AppOverlayTransition>
			<CountDownOverlay v-if="isOverlayActive(OverlayName.CountDown)" />
		</AppOverlayTransition>
	</AppLayout>
</template>

<script lang="ts">
import { onMounted, onBeforeUnmount, watchPostEffect, ref, computed, defineComponent } from 'vue'

import { store } from '../../../support/store'
import { audio, playAudio, pauseAudio } from '../../../support/audio'
import { toPx, m2PI, mPI2 } from '../../../support/utils'
import { trackEvent, trackView } from '../../../support/analytics'
import { requestWakeLock, releaseWakeLock } from '../../../support/wakeLock'
import { sendNotification } from '../../../support/notification'
import { updateThemeColorMeta } from '../../../support/dom'
import { type TimerBell, type TimerFrame } from '../../../support/timerSession'

import { useLayoutSize } from '@/composables/useLayoutSize'
import { useOverlay, OverlayName } from '../../../composables/global/useOverlay'
import { useEventListener } from '../../../composables/useEventListener'
import { useTimerSession } from '../../../composables/global/useTimerSession'

import AppLayout from '../../app/AppLayout.vue'
import AppOverlayTransition from '../../app/AppOverlayTransition.vue'
import TimerOverlay from './components/TimerOverlay.vue'
import CountDownOverlay from './components/CountDownOverlay.vue'

import { drawCircle, drawPoint, drawBackground } from './utils/canvas'
import { CIRCLE_COLOR, CIRCLE_BACKGROUND_COLOR, backgroundImage } from './utils/config'

// matches AppViewTransition's 1s clip-path reveal; cancelling mid-animation orphans the view
const CANCEL_LOCK_MS = 1000

const circle = {
	baseRadius: 100,
	radius: 0,
	baseWidth: 8,
	width: 0,
	color: CIRCLE_COLOR,
	opacity: 1,
	center: { x: 0, y: 0 },
}

export default defineComponent({
	components: {
		AppLayout,
		AppOverlayTransition,
		TimerOverlay,
		CountDownOverlay,
	},
	setup() {
		updateThemeColorMeta('#000000')

		const { layoutWidth, layoutHeight } = useLayoutSize()
		const { addOverlay, removeOverlay, isOverlayActive } = useOverlay()
		const { phase, begin, end } = useTimerSession()

		const canvasRef = ref<HTMLCanvasElement | null>(null)

		const isStartSoundEnabled = computed(() => store.state.startWithSound)

		function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
			const ctx = canvas.getContext('2d')!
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
			const canvas = canvasRef.value!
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

			useEventListener(ctx.canvas, 'click', () => {
				addOverlay(OverlayName.Timer)
			})

			// the session captures the interval; changing the setting mid-session has no effect
			const intervalMs = store.state.timerInterval

			function draw(frame: Extract<TimerFrame, { phase: 'running' }>) {
				drawBackground({ ctx, img: backgroundImage })
				drawCircle({
					circle: { ...circle, opacity: 1, color: CIRCLE_BACKGROUND_COLOR },
					startAngle: 0,
					endAngle: m2PI,
					ctx,
				})

				// the engine hands fractions of a full turn; arcs begin at the top (-PI/2)
				const startAngle = m2PI * frame.trail - mPI2
				const endAngle = m2PI * frame.progress - mPI2

				circle.opacity = frame.opacity
				drawCircle({ circle, startAngle, endAngle, ctx })
				drawPoint({ circle, angle: endAngle, ctx })
			}

			function onBell(bell: TimerBell) {
				if (bell === 'start' && !isStartSoundEnabled.value) {
					return
				}

				const intervalMins = intervalMs / (60 * 1000)

				playAudio(audio.defaultBowl).catch(console.error)

				trackEvent('audio_play', {
					category: 'Timer',
					label: bell === 'start' ? 'Sound (initial)' : 'Sound',
					value: intervalMins,
					nonInteraction: true,
				})

				if (bell === 'interval') {
					sendNotification('OM says:', `${intervalMins}min passed`)
				}
			}

			begin({
				intervalMs,
				cancelLockMs: CANCEL_LOCK_MS,
				onFrame: (frame) => {
					if (frame.phase !== 'running') {
						return
					}

					draw(frame)

					if (frame.bell) {
						onBell(frame.bell)
					}
				},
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
			if (phase.value === 'countdown' && !isOverlayActive(OverlayName.CountDown)) {
				addOverlay(OverlayName.CountDown)
			}

			if (phase.value !== 'countdown') {
				removeOverlay(OverlayName.CountDown)
			}
		})

		onBeforeUnmount(() => {
			try {
				end()
				pauseAudio(audio.defaultBowl)
				releaseWakeLock()
			} catch (err) {
				console.error(err)
			}
		})

		return {
			canvasRef,
			isOverlayActive,
			OverlayName,
		}
	},
})
</script>

<style lang="scss" scoped>
.canvas {
	background-color: var(--black);
	cursor: pointer;
	-webkit-tap-highlight-color: transparent;
}
</style>

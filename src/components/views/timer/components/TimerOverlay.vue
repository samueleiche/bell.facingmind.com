<script setup lang="ts">
import { computed } from 'vue'

import { store } from '@/support/store'
import { trackEvent } from '@/support/analytics'
import { timerOptions } from '@/support/timerOptions'
import { msToMins, toPx } from '@/support/utils'

import { useLayoutSize, MAX_LAYOUT_SCALE } from '@/composables/useLayoutSize'
import { useOverlay, OverlayName } from '@/composables/global/useOverlay'
import { useViewController } from '@/composables/global/useViewController/useViewController'

import AppOverlay from '@/components/app/AppOverlay.vue'

import { getPauseDuration } from '../utils/pause'
import { PAUSE_ARC_COLOR, RING_RADIUS, RING_WIDTH } from '../utils/config'

const props = defineProps<{
	clock: number
}>()

const { transitionToView, AppView } = useViewController()
const { removeOverlay } = useOverlay()
const { layoutScale } = useLayoutSize()

const MIN_BUTTON_SIZE = 64
const MAX_BUTTON_SIZE = 78
const RING_EDGE_OFFSET = RING_RADIUS + RING_WIDTH / 2
const MAX_RING_GAP = 28 // at the largest button size, the gap shrinks with the button
const FONT_SIZE_RATIO = 11.5 / 52 // Same font size to size ratio as a lotus option (11.5px font on 52px)

const computedButton = computed(() => {
	const scaledSize = Math.round((MAX_BUTTON_SIZE * layoutScale.value) / MAX_LAYOUT_SCALE)
	const buttonSize = Math.max(scaledSize, MIN_BUTTON_SIZE)
	const innerSize = buttonSize - 12
	const ringGap = Math.round((MAX_RING_GAP * buttonSize) / MAX_BUTTON_SIZE)

	return {
		size: toPx(buttonSize),
		offset: toPx(RING_EDGE_OFFSET + ringGap + buttonSize / 2),
		innerSize: toPx(innerSize),
		fontSize: toPx(innerSize * FONT_SIZE_RATIO),
	}
})

// With a pause, the label shows only the part of the round before the pause.
const roundLabel = computed(() => {
	const roundDuration = store.state.roundDuration
	const pauseDuration = getPauseDuration()

	if (pauseDuration) {
		return `${msToMins(roundDuration - pauseDuration)} min`
	}

	return timerOptions.find((o) => o.id === roundDuration)?.text || ''
})

const pauseLabel = computed(() => {
	const pauseMins = msToMins(getPauseDuration())
	return pauseMins ? `+ ${pauseMins} min pause` : ''
})

const elapsedTime = computed(() => {
	return new Date(props.clock).toISOString().substring(11, 19)
})

function onStop(event: MouseEvent) {
	const button = event.target as HTMLElement

	trackEvent('click', { category: 'Timer', label: 'Navigate Back' })

	transitionToView(AppView.MENU, button)
	onClose()
}

function onClose() {
	removeOverlay(OverlayName.Timer)
}
</script>

<template>
	<AppOverlay class="timer-overlay">
		<div class="timer-overlay-content" @click="onClose">
			<div class="active-round">
				<div class="active-round-label">Repeat</div>
				<div class="active-round-duration">
					{{ roundLabel }}
					<span v-if="pauseLabel" class="active-round-pause">
						{{ pauseLabel }}
					</span>
				</div>
			</div>

			<div class="clock">
				{{ elapsedTime }}
			</div>

			<div class="timer-stop-button">
				<button class="timer-stop-button-inner" type="button" @click.stop="onStop">Back</button>
			</div>
		</div>
	</AppOverlay>
</template>

<style lang="scss" scoped>
.timer-overlay {
	cursor: pointer;
	-webkit-tap-highlight-color: transparent;
	user-select: none;
}

.timer-overlay-content {
	display: flex;
	justify-content: center;
	align-items: center;
	flex-direction: column;
	width: 100vw;
	height: 100vh;
	color: var(--primary-light);
}

.clock {
	position: absolute;
	font-size: 30px;
	font-weight: 700;
	font-variant-numeric: tabular-nums;
}

.active-round {
	position: absolute;
	transform: translate(0, -152px);
	text-align: center;
	font-weight: 700;
}

.active-round-label {
	font-size: 12px;
	opacity: 0.7;
}

.active-round-duration {
	font-size: 16px;
}

.active-round-pause {
	color: v-bind(PAUSE_ARC_COLOR);
}

.timer-stop-button {
	transform: translate3d(0, v-bind('computedButton.offset'), 0);
	display: flex;
	justify-content: center;
	align-items: center;
	position: absolute;
	width: v-bind('computedButton.size');
	height: v-bind('computedButton.size');
	overflow: hidden;
	border-radius: 50%;
}

.timer-stop-button-inner {
	position: absolute;
	width: v-bind('computedButton.innerSize');
	height: v-bind('computedButton.innerSize');
	border: 2px solid var(--primary-light);
	border-radius: 50%;
	font-weight: 700;
	font-size: v-bind('computedButton.fontSize');
	color: var(--black);
	background-color: var(--primary-light);
	-webkit-tap-highlight-color: transparent;

	&::before {
		content: '';
		position: absolute;
		top: -8px;
		right: -8px;
		bottom: -8px;
		left: -8px;
		border: 3px solid var(--primary-light);
		border-radius: 50%;
	}

	&::after {
		content: '';
		position: absolute;
		top: 0px;
		right: 0px;
		bottom: 0px;
		left: 0px;
		border: 8px solid var(--primary-light);
		border-radius: 50%;
		z-index: -1;
	}

	&:focus::after {
		animation: button 0.5s var(--ease-out-quad);
	}

	.app-layout:not(.app-layout--mobile) & {
		&:hover::after,
		&:active::after {
			animation: button 0.5s var(--ease-out-quad);
		}
	}
}

@keyframes button {
	0% {
		transform: scale(1);
		opacity: 1;
	}
	70% {
		opacity: 1;
	}
	100% {
		transform: scale(1.55);
		opacity: 0;
	}
}
</style>

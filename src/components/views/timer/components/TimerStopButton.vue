<script setup lang="ts">
import { computed } from 'vue'
import { toPx } from '@/support/utils'
import { useLayoutSize, MAX_LAYOUT_SCALE } from '@/composables/useLayoutSize'
import { RING_RADIUS, RING_WIDTH } from '../utils/config'

const emit = defineEmits<{
	click: [event: MouseEvent]
}>()

const { layoutWidth, layoutHeight, layoutScale } = useLayoutSize()

const MIN_BUTTON_SIZE = 64
const MAX_BUTTON_SIZE = 84
const RING_EDGE_OFFSET = RING_RADIUS + RING_WIDTH / 2
const MAX_RING_GAP = 28 // at the largest button size, the gap shrinks with the button
const FONT_SIZE_RATIO = 11.5 / 52 // Same font size to size ratio as a lotus option (11.5px font on 52px)
const BUTTON_RING_SIZE = 12 // The ring sits 8px outside the inner padding box (inside its 2px border): 2 × (8 - 2)
const MIN_LAYOUT_EDGE_GAP = 16

const computedButton = computed(() => {
	const scaledSize = Math.round((MAX_BUTTON_SIZE * layoutScale.value) / MAX_LAYOUT_SCALE)
	const buttonSize = Math.max(scaledSize, MIN_BUTTON_SIZE)
	const innerSize = buttonSize - BUTTON_RING_SIZE // Matches a lotus option's element: the black gap and the ring lie outside it
	const ringGap = Math.round((MAX_RING_GAP * buttonSize) / MAX_BUTTON_SIZE)
	const offset = RING_EDGE_OFFSET + ringGap + buttonSize / 2

	// In a short landscape layout, the button goes to the right of the ring when it does not fit below it.
	const stackHeight = 2 * (offset + buttonSize / 2 + MIN_LAYOUT_EDGE_GAP)
	const isRightOfRing = layoutWidth.value > layoutHeight.value && layoutHeight.value < stackHeight
	const [x, y] = isRightOfRing ? [offset, 0] : [0, offset]

	return {
		size: toPx(buttonSize),
		transform: `translate3d(${toPx(x)}, ${toPx(y)}, 0)`,
		innerSize: toPx(innerSize),
		fontSize: toPx(innerSize * FONT_SIZE_RATIO),
	}
})

function onClick(event: MouseEvent) {
	emit('click', event)
}
</script>

<template>
	<div class="timer-stop-button">
		<button class="timer-stop-button-inner" type="button" @click="onClick">Back</button>
	</div>
</template>

<style lang="scss" scoped>
.timer-stop-button {
	transform: v-bind('computedButton.transform');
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

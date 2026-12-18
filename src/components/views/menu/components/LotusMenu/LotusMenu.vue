<script lang="ts">
import { ref } from 'vue'

// module scope: shared and kept across mounts.
// The entrance animation only has to play on the first mount.
const isLoaded = ref(false)
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { StyleValue } from 'vue'
import { toPx, clamp, m2PI, mPI2 } from '@/support/utils'
import { store } from '@/support/store'
import { useLayoutSize } from '@/composables/useLayoutSize'
import type { MenuOption } from './utils/types'

const props = defineProps<{
	modelValue: number
	options: Omit<MenuOption, 'style'>[]
}>()

const emit = defineEmits<{
	'update:modelValue': [id: number, event: MouseEvent]
}>()

const { layoutWidth, layoutHeight } = useLayoutSize()
const { round, min, cos, sin } = Math

const MAX_RADIUS = 150
const MIN_RADIUS = 100

const MIN_ELEM_SIZE = 52
const ELEM_SIZE_RATIO = MIN_RADIUS / MIN_ELEM_SIZE

const TOP_ELEM_GAP_STEPS = 1.75 // One unit is the arc of one option

const MIN_FONT_SIZE = 11.5
const FONT_SIZE_RATIO = MIN_ELEM_SIZE / MIN_FONT_SIZE

const computedOptions = computed<MenuOption[]>(() => {
	const minDimension = min(layoutWidth.value, layoutHeight.value)
	const radius = clamp(minDimension / 3, MIN_RADIUS, MAX_RADIUS)
	const elemSize = radius / ELEM_SIZE_RATIO
	const fontSize = elemSize / FONT_SIZE_RATIO

	const angleStep = m2PI / (props.options.length + TOP_ELEM_GAP_STEPS)

	let startAngle = -mPI2 // top center
	// align the top spacing to the center of the circle
	startAngle += angleStep * (TOP_ELEM_GAP_STEPS / 2)
	startAngle += angleStep / 2

	const result: MenuOption[] = []

	for (const [i, entry] of props.options.entries()) {
		const angle = startAngle + angleStep * i
		const cosθ = cos(angle)
		const sinθ = sin(angle)
		const x = round(layoutWidth.value / 2 + radius * cosθ - elemSize / 2)
		const y = round(layoutHeight.value / 2 + radius * sinθ - elemSize / 2)
		const background = getBorderGradient(angle)

		const style: StyleValue = {
			'--transition-transform-x': toPx(Math.floor((radius / 10) * -cosθ)),
			'--transition-transform-y': toPx(Math.floor((radius / 10) * -sinθ)),
			'--transition-delay': 200 + i * 90 + 'ms',
			'--transition-property': store.state.reducedMotion ? 'opacity' : 'opacity, transform',
			position: 'absolute',
			fontSize: toPx(fontSize),
			height: toPx(elemSize),
			width: toPx(elemSize),
			left: toPx(x),
			top: toPx(y),
			background,
		}

		result.push({ ...entry, style })
	}

	return result
})

function getBorderGradient(angle: number) {
	const deg = (angle + 55) * (180 / Math.PI)

	return `linear-gradient(${deg}deg, var(--primary-light), var(--primary-light)) padding-box, linear-gradient(${deg}deg, var(--primary-dark), #997b3e 60%) border-box`
}

function onClick(option: MenuOption, event: MouseEvent) {
	emit('update:modelValue', option.id, event)
}

function onAfterEnter() {
	isLoaded.value = true
}
</script>

<template>
	<TransitionGroup
		:appear="!isLoaded"
		tag="div"
		name="lotus-menu-option-transition"
		class="lotus-menu"
		@afterEnter="onAfterEnter"
	>
		<button
			v-for="option of computedOptions"
			:key="`menu-option-${option.id}`"
			:style="option.style"
			:class="['lotus-menu-option', { 'lotus-menu-option-active': modelValue === option.id }]"
			@click="onClick(option, $event)"
		>
			<span>{{ option.text }}</span>
		</button>
	</TransitionGroup>
</template>

<style lang="scss" scoped>
.lotus-menu {
	position: relative;
	height: 100%;
	width: 100%;
	transition: opacity 1500ms var(--ease-out-cubic);
}

.lotus-menu-option {
	position: relative;
	display: inline-flex;
	justify-content: center;
	align-items: center;
	text-align: center;
	border-radius: 50%;
	color: var(--primary-dark);
	border: 2px solid transparent;
	font-weight: 700;
	line-height: 1.2;
	cursor: pointer;
	user-select: none;
	-webkit-tap-highlight-color: transparent;

	&::before {
		content: '';
		opacity: 0;
		position: absolute;
		top: -8px;
		right: -8px;
		bottom: -8px;
		left: -8px;
		border: 3px solid var(--secondary-light);
		border-radius: 50%;
		transition: opacity 120ms;
	}

	&:not(.lotus-menu-option-transition-enter-active) {
		&:focus::before {
			opacity: 1;
		}
	}

	.app-layout:not(.app-layout--mobile) & {
		&:not(.lotus-menu-option-transition-enter-active) {
			&:hover::before,
			&:active::before {
				opacity: 1;
			}
		}
	}
}

.lotus-menu-option-active::before {
	opacity: 1;
}

.lotus-menu-option-transition-enter-active {
	transition-duration: 900ms;
	transition-timing-function: var(--ease-out-quad);
	transition-property: var(--transition-property);
	transition-delay: var(--transition-delay, 0ms);
}
.lotus-menu-option-transition-enter-from {
	opacity: 0;
	transform: translate3d(var(--transition-transform-x, 0), var(--transition-transform-y, 0), 0);
}
</style>

<template>
	<component
		:is="type === 'range' ? 'label' : 'button'"
		:type="type === 'range' ? undefined : 'button'"
		:class="['settings-item', { 'settings-item-pressable': type !== 'range' }]"
		@click="onClick"
	>
		<div class="settings-item-text">
			<div class="settings-item-label">
				{{ label }}
			</div>

			<div class="settings-item-description">
				{{ description }}
			</div>

			<div v-if="hint" class="settings-item-hint">
				{{ hint }}
			</div>
		</div>

		<div v-if="type === 'action'" class="settings-item-action">
			{{ actionLabel }}
		</div>

		<div v-if="type === 'switch'" :class="['settings-item-switch', { 'settings-item-switch-checked': checked }]">
			<div class="settings-item-switch-thumb"></div>
		</div>

		<template v-if="type === 'range'">
			<div class="settings-item-value">
				{{ valueLabel ?? value }}
			</div>

			<input
				v-model.number="value"
				class="settings-item-range"
				type="range"
				:min="min"
				:max="max"
				:step="step"
				:style="rangeStyle"
			/>
		</template>
	</component>
</template>

<script lang="ts" setup>
import { computed } from 'vue'

const {
	type = 'switch',
	min = 0,
	max = 5,
	step = 1,
} = defineProps<{
	type?: 'switch' | 'action' | 'range'
	label: string
	description: string
	hint?: string
	// For the switch type.
	checked?: boolean
	// For the action type.
	actionLabel?: string
	// For the range type.
	min?: number
	max?: number
	step?: number
	// Replaces the number that shows next to the label.
	valueLabel?: string
}>()

const emit = defineEmits<{
	click: [event: MouseEvent]
}>()

// For the range type.
const value = defineModel<number>('value', { default: 0 })

const rangeStyle = computed(() => {
	return {
		'--range-progress': (value.value - min) / (max - min),
		'--range-steps': (max - min) / step,
	}
})

function onClick(event: MouseEvent) {
	if (type !== 'range') {
		emit('click', event)
	}
}
</script>

<style lang="scss" scoped>
.settings-item {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 10px 16px;
	width: 100%;
	padding: 12px;
	border-radius: 12px;
	text-align: left;
	color: var(--primary-dark);
	user-select: none;
	-webkit-tap-highlight-color: transparent;
	transition: background-color 120ms;

	&:focus-visible {
		outline: 2px solid var(--secondary-light);
		outline-offset: -2px;
	}
}

.settings-item-pressable {
	&:active {
		background-color: rgb(72 64 46 / 8%);
	}

	.app-layout:not(.app-layout--mobile) &:hover {
		background-color: rgb(72 64 46 / 5%);
	}
}

.settings-item-text {
	flex: 1;
	min-width: 0;
}

.settings-item-label {
	font-size: 15px;
	font-weight: 600;
	line-height: 1.35;
}

.settings-item-description {
	margin-top: 2px;
	font-size: 13px;
	line-height: 1.4;
	opacity: 0.7;
}

.settings-item-hint {
	margin-top: 4px;
	font-size: 12px;
	font-weight: 600;
	line-height: 1.4;
}

.settings-item-action {
	flex-shrink: 0;
	min-width: 76px;
	padding: 5px 14px;
	text-align: center;
	border: 2px solid var(--primary-dark);
	border-radius: 10px;
	font-size: 13px;
	font-weight: 700;
	letter-spacing: 0.02em;
}

.settings-item-switch {
	flex-shrink: 0;
	width: 44px;
	height: 26px;
	padding: 2px;
	border-radius: 13px;
	background-color: rgb(72 64 46 / 22%);
	transition: background-color 200ms var(--ease-out-cubic);
}

.settings-item-switch-checked {
	background-color: var(--secondary-light);

	.settings-item-switch-thumb {
		transform: translateX(18px);
	}
}

.settings-item-switch-thumb {
	width: 22px;
	height: 22px;
	border-radius: 50%;
	background-color: white;
	box-shadow: 0 1px 3px rgb(0 0 0 / 25%);
	transition: transform 200ms var(--ease-out-cubic);

	.app-layout--reduced-motion & {
		transition: none;
	}
}

.settings-item-value {
	flex-shrink: 0;
	min-width: 44px;
	text-align: right;
	font-size: 15px;
	font-weight: 700;
	font-variant-numeric: tabular-nums;
}

$range-thumb-size: 22px;
$range-track-height: 6px;

@mixin range-track {
	// The thumb center moves between half a thumb from each end of the track.
	$travel: calc(100% - #{$range-thumb-size});
	$fill: calc(#{$range-thumb-size} / 2 + var(--range-progress) * #{$travel});
	$step-width: calc(#{$travel} / var(--range-steps));

	height: $range-track-height;
	border-radius: $range-track-height * 0.5;
	background:
		radial-gradient(circle at #{$range-thumb-size * 0.5} 50%, rgb(72 64 46 / 40%) 1.5px, transparent 2px) 0 0 /
			#{$step-width} 100% repeat-x,
		linear-gradient(to right, var(--secondary-light) #{$fill}, rgb(72 64 46 / 22%) #{$fill});
}

@mixin range-thumb {
	appearance: none;
	width: $range-thumb-size;
	height: $range-thumb-size;
	border: none;
	border-radius: 50%;
	background-color: white;
	box-shadow: 0 1px 3px rgb(0 0 0 / 25%);
}

.settings-item-range {
	appearance: none;
	flex-basis: 100%;
	height: $range-thumb-size;
	margin: 0;
	background: transparent;
	cursor: pointer;
	touch-action: pan-y;

	&:focus {
		outline: none;
	}

	&::-webkit-slider-runnable-track {
		@include range-track;
	}

	&::-moz-range-track {
		@include range-track;
	}

	&::-webkit-slider-thumb {
		@include range-thumb;
		margin-top: ($range-track-height - $range-thumb-size) * 0.5;
	}

	&::-moz-range-thumb {
		@include range-thumb;
	}

	&:focus-visible::-webkit-slider-thumb {
		outline: 2px solid var(--secondary-light);
		outline-offset: 2px;
	}

	&:focus-visible::-moz-range-thumb {
		outline: 2px solid var(--secondary-light);
		outline-offset: 2px;
	}
}
</style>

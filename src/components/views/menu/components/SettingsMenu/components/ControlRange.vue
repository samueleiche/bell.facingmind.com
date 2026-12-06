<template>
	<div class="control-range-value">
		{{ valueLabel ?? value }}
	</div>

	<input v-model.number="value" class="control-range" type="range" min="0" :max="max" step="1" :style="rangeStyle" />
</template>

<script lang="ts" setup>
import { computed } from 'vue'

const { max } = defineProps<{
	// The range goes from 0 to max in steps of 1.
	max: number
	// Replaces the number that shows next to the label.
	valueLabel?: string
}>()

const value = defineModel<number>('value', { required: true })

const rangeStyle = computed(() => {
	return {
		'--range-progress': value.value / max,
		'--range-steps': max,
	}
})
</script>

<style lang="scss" scoped>
.control-range-value {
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
	$tick-color: rgb(72 64 46 / 40%);
	$track-color: rgb(72 64 46 / 22%);

	height: $range-track-height;
	border-radius: $range-track-height * 0.5;
	background:
		radial-gradient(circle at #{$range-thumb-size * 0.5} 50%, #{$tick-color} 1.5px, transparent 2px) 0 0 /
			#{$step-width} 100% repeat-x,
		linear-gradient(to right, var(--secondary-light) #{$fill}, #{$track-color} #{$fill});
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

.control-range {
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

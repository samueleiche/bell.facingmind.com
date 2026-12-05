<template>
	<AppOverlay class="breath-overlay" :style="{ '--breath-duration': `${BREATH_DURATION_MS}ms` }">
		<div class="breath-overlay-content">
			<div class="breath-blob" />

			<div class="breath-text">Take a deep breath, slowly</div>
		</div>
	</AppOverlay>
</template>

<script setup lang="ts">
import AppOverlay from '@/components/app/AppOverlay.vue'

import { BREATH_DURATION_MS } from '../utils/config'
</script>

<style lang="scss" scoped>
.breath-overlay {
	pointer-events: none;
	user-select: none;
}

.breath-overlay-content {
	display: flex;
	justify-content: center;
	align-items: center;
}

// the blob grows from the center for 40% of the duration (inhale), then shrinks (exhale)
.breath-blob {
	position: absolute;
	width: 400px;
	height: 400px;
	border-radius: 58% 42% 55% 45% / 48% 60% 40% 52%;
	background-color: #fff;
	animation:
		breath-blob var(--breath-duration) var(--ease-in-out-cubic) both,
		breath-blob-shape var(--breath-duration) var(--ease-in-out-cubic) both,
		breath-blob-turn 40s linear infinite;

	// with reduced motion the blob keeps its size, and only its opacity follows the breath
	.app-layout--reduced-motion & {
		animation: breath-blob-fade var(--breath-duration) var(--ease-in-out-cubic) both;
	}
}

.breath-text {
	position: relative;
	max-width: 150px;
	font-size: 16px;
	font-weight: 700;
	line-height: 1.35;
	text-align: center;
	color: var(--primary-light);
}

@keyframes breath-blob {
	0% {
		transform: scale(0.1);
		opacity: 0;
	}
	40% {
		transform: scale(1);
		opacity: 0.35;
	}
	100% {
		transform: scale(0.1);
		opacity: 0;
	}
}

@keyframes breath-blob-fade {
	0% {
		opacity: 0;
	}
	40% {
		opacity: 0.35;
	}
	100% {
		opacity: 0;
	}
}

@keyframes breath-blob-turn {
	100% {
		rotate: 360deg;
	}
}

@keyframes breath-blob-shape {
	0%,
	100% {
		border-radius: 58% 42% 55% 45% / 48% 60% 40% 52%;
	}
	40% {
		border-radius: 42% 58% 38% 62% / 60% 44% 56% 40%;
	}
}
</style>

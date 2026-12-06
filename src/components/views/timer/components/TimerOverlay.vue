<template>
	<AppOverlay class="timer-overlay">
		<div class="timer-overlay-content" @click="close">
			<div class="active-round">
				<div class="active-round-label">Repeat</div>
				<div class="active-round-duration">
					{{ roundLabel }}
					<span v-if="pauseLabel" class="active-round-pause">
						{{ pauseLabel }}
					</span>
				</div>
			</div>

			<div class="total-elapsed-time">
				{{ totalElapsedTime }}
			</div>

			<div class="timer-stop-button-wrapper">
				<button class="timer-stop-button" type="button" @click.stop="stop">Back</button>
			</div>
		</div>
	</AppOverlay>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'

import { store } from '@/support/store'
import { trackEvent } from '@/support/analytics'
import { timerOptions } from '@/support/timerOptions'
import { msToMins } from '@/support/utils'

import { useOverlay, OverlayName } from '@/composables/global/useOverlay'
import { useViewController } from '@/composables/global/useViewController/useViewController'

import AppOverlay from '@/components/app/AppOverlay.vue'

import { getPauseDuration } from '../utils/pause'

export default defineComponent({
	components: {
		AppOverlay,
	},
	setup() {
		const { transitionToView, AppView } = useViewController()
		const { removeOverlay } = useOverlay()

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

		const totalElapsedTime = computed(() => {
			const elapsedTime = store.state.timerElapsed
			return new Date(elapsedTime).toISOString().substring(11, 19)
		})

		function stop(event: MouseEvent) {
			const button = event.target as HTMLElement

			trackEvent('click', { category: 'Timer', label: 'Navigate Back' })

			transitionToView(AppView.MENU, button)
			close()
		}

		function close() {
			removeOverlay(OverlayName.Timer)
		}

		return {
			stop,
			close,
			roundLabel,
			pauseLabel,
			totalElapsedTime,
		}
	},
})
</script>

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

.total-elapsed-time {
	position: absolute;
	font-size: 30px;
	font-weight: 700;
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
	color: rgb(187 191 189);
}

.timer-stop-button-wrapper {
	transform: translate3d(0, 174px, 0);
	display: flex;
	justify-content: center;
	align-items: center;
	position: absolute;
	width: 83px;
	height: 83px;
	overflow: hidden;
	border-radius: 50%;
}

.timer-stop-button {
	position: absolute;
	width: 70px;
	height: 70px;
	border: 2px solid var(--primary-light);
	border-radius: 50%;
	font-weight: 700;
	font-size: 16px;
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

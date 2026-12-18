<script setup lang="ts">
import { computed } from 'vue'
import { store } from '@/support/store'
import { trackEvent } from '@/support/analytics'
import { timerOptions } from '@/support/timerOptions'
import { msToMins } from '@/support/utils'
import { useOverlay, OverlayName } from '@/composables/global/useOverlay'
import { useViewController } from '@/composables/global/useViewController/useViewController'
import AppOverlay from '@/components/app/AppOverlay.vue'
import TimerStopButton from './TimerStopButton.vue'
import { getPauseDuration } from '../utils/pause'
import { PAUSE_ARC_COLOR } from '../utils/config'

const props = defineProps<{
	clock: number
}>()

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

			<TimerStopButton @click.stop="onStop" />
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
</style>

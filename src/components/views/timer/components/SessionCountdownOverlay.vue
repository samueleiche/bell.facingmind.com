<script setup lang="ts">
import { computed } from 'vue'
import { useSessionCountdown } from '@/composables/global/useSessionCountdown'
import AppOverlay from '@/components/app/AppOverlay.vue'
import { useViewController } from '@/composables/global/useViewController/useViewController'

const { time, clearSessionCountdown } = useSessionCountdown()
const { transitionToView, AppView } = useViewController()

const sessionCountdown = computed(() => {
	return time.value > 0 ? String(time.value) : ''
})

function onCancel() {
	if (time.value > 2) {
		return // avoid canceling before animation is finished
	}

	transitionToView(AppView.MENU)
	clearSessionCountdown()
}
</script>

<template>
	<AppOverlay class="session-countdown-overlay" @click="onCancel">
		<div class="session-countdown-overlay-content">
			<Transition name="session-countdown">
				<div :key="sessionCountdown" class="session-countdown-time">
					{{ sessionCountdown }}
				</div>
			</Transition>
		</div>
	</AppOverlay>
</template>

<style lang="scss" scoped>
.session-countdown-overlay {
	cursor: pointer;
	-webkit-tap-highlight-color: transparent;
}

.session-countdown-overlay-content {
	display: flex;
	justify-content: center;
	align-items: center;
}

.session-countdown-time {
	position: absolute;
	font-size: 52px;
	font-weight: 700;
	color: var(--primary-light);
}

.session-countdown-enter-active,
.session-countdown-leave-active {
	transition: all 250ms var(--ease-in-out-cubic);
}

.session-countdown-enter-from {
	transform: translateY(18px);
}

.session-countdown-leave-to {
	transform: translateY(-18px);
}

.session-countdown-enter-from,
.session-countdown-leave-to {
	opacity: 0;
}
</style>

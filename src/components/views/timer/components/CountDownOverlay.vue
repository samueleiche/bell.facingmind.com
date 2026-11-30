<template>
	<AppOverlay class="count-down-overlay" @click="onCancel">
		<div class="count-down-overlay-content">
			<Transition name="count-down">
				<div :key="countDownTime" class="count-down-time">
					{{ countDownTime }}
				</div>
			</Transition>
		</div>
	</AppOverlay>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue'
import { useTimerSession } from '../../../../composables/global/useTimerSession'
import AppOverlay from '../../../app/AppOverlay.vue'
import { useViewController } from '../../../../composables/global/useViewController'

export default defineComponent({
	components: {
		AppOverlay,
	},
	setup() {
		const { countdownDigit, cancel } = useTimerSession()
		const { transitionToView, AppView } = useViewController()

		const countDownTime = computed(() => {
			return countdownDigit.value > 0 ? String(countdownDigit.value) : ''
		})

		const onCancel = () => {
			// cancel() is locked while the view-reveal animation plays
			if (cancel()) {
				transitionToView(AppView.MENU)
			}
		}
		return {
			countDownTime,
			onCancel,
		}
	},
})
</script>

<style lang="scss" scoped>
.count-down-overlay {
	cursor: pointer;
	-webkit-tap-highlight-color: transparent;
}

.count-down-overlay-content {
	display: flex;
	justify-content: center;
	align-items: center;
}

.count-down-time {
	position: absolute;
	font-size: 52px;
	font-weight: 700;
	color: var(--primary-light);
}

.count-down-enter-active,
.count-down-leave-active {
	transition: all 250ms var(--ease-in-out-cubic);
}

.count-down-enter-from {
	transform: translateY(18px);
}

.count-down-leave-to {
	transform: translateY(-18px);
}

.count-down-enter-from,
.count-down-leave-to {
	opacity: 0;
}
</style>

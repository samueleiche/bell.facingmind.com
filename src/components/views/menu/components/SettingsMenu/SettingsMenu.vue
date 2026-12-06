<template>
	<SettingsPanel v-model:active="isActive">
		<SettingsItem
			label="Opening bell"
			description="Ring the bell once when the timer begins."
			role="switch"
			@click="toggleOpeningBell"
		>
			<template #append>
				<ControlSwitch :checked="isOpeningBellEnabled" />
			</template>
		</SettingsItem>

		<SettingsItem
			label="Pauses"
			description="End each round with a timed pause. The pause is part of the round time."
			:hint="pauseHint"
		>
			<template #append>
				<ControlRange :max="5" :value="pauseMins" @update:value="onPauseDurationUpdate">
					<template #value>
						{{ pauseLabel }}
					</template>
				</ControlRange>
			</template>
		</SettingsItem>

		<SettingsItem
			label="Reduce motion"
			description="Replace animations with simple fades."
			role="switch"
			@click="toggleReducedMotionMode"
		>
			<template #append>
				<ControlSwitch :checked="isReducedMotionMode" />
			</template>
		</SettingsItem>

		<SettingsItem
			v-if="canAskNotificationPermission"
			label="Desktop notifications"
			description="Show a silent notification at each bell."
			@click="askNotificationPermission"
		>
			<template #append>
				<ControlButton label="Ask" />
			</template>
		</SettingsItem>

		<SettingsItem
			v-if="canInstall"
			label="Install"
			description="Add it to your home screen or desktop."
			@click="promptInstall"
		>
			<template #append>
				<ControlButton label="Install" />
			</template>
		</SettingsItem>
	</SettingsPanel>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'

import { store } from '@/support/store'
import { getNotificationPermission, requestNotificationPermission } from '@/support/notification'
import { isMobile, minsToMs, msToMins } from '@/support/utils'

import { useInstallPrompt } from '@/composables/global/useInstallPrompt'

import SettingsPanel from './components/SettingsPanel.vue'
import SettingsItem from './components/SettingsItem.vue'
import ControlButton from './components/ControlButton.vue'
import ControlRange from './components/ControlRange.vue'
import ControlSwitch from './components/ControlSwitch.vue'

const isActive = defineModel<boolean>('active', { required: true })

const { canInstall, promptInstall } = useInstallPrompt()

const isReducedMotionMode = computed(() => store.state.reducedMotion)
const isOpeningBellEnabled = computed(() => store.state.openingBell)
const pauseMins = computed(() => msToMins(store.state.pauseDuration))
const pauseHint = computed(() => {
	return pauseMins.value ? `Off for rounds of ${pauseMins.value} min or shorter.` : undefined
})
const pauseLabel = computed(() => (pauseMins.value ? `${pauseMins.value} min` : 'Off'))

const canAskNotificationPermission = ref(!isMobile() && !!getNotificationPermission().default)

function askNotificationPermission() {
	requestNotificationPermission().then(() => {
		canAskNotificationPermission.value = !!getNotificationPermission().default
	})
}

function toggleReducedMotionMode() {
	store.actions.toggleReducedMotion()
}

function toggleOpeningBell() {
	store.actions.toggleOpeningBell()
}

function onPauseDurationUpdate(mins: number) {
	store.actions.setPauseDuration(minsToMs(mins))
}
</script>

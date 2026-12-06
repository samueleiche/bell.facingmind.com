<template>
	<SettingsDrawer v-model:active="isActive">
		<SettingsItem
			label="Opening bell"
			description="Ring the bell once when the timer begins."
			:checked="isOpeningBellEnabled"
			@click="toggleOpeningBell"
		/>
		<SettingsItem
			type="range"
			label="Pause bell"
			description="End each round with a pause. The pause is part of the round time."
			:max="5"
			:value="pauseMins"
			:valueLabel="pauseLabel"
			:hint="pauseHint"
			@update:value="onPauseDurationUpdate"
		/>
		<SettingsItem
			label="Reduce motion"
			description="Replace animations with simple fades."
			:checked="isReducedMotionMode"
			@click="toggleReducedMotionMode"
		/>
		<SettingsItem
			v-if="canAskNotificationPermission"
			type="action"
			label="Desktop notifications"
			description="Show a silent notification at each bell."
			actionLabel="Ask"
			@click="askNotificationPermission"
		/>
		<SettingsItem
			v-if="canInstall"
			type="action"
			label="Install"
			description="Add it to your home screen or desktop."
			actionLabel="Install"
			@click="promptInstall"
		/>
	</SettingsDrawer>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'

import { store } from '@/support/store'
import { getNotificationPermission, requestNotificationPermission } from '@/support/notification'
import { isMobile, minsToMs, msToMins } from '@/support/utils'

import { useInstallPrompt } from '@/composables/global/useInstallPrompt'

import SettingsDrawer from './components/SettingsDrawer.vue'
import SettingsItem from './components/SettingsItem.vue'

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

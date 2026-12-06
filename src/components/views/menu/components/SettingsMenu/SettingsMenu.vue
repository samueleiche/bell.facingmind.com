<template>
	<SettingsDrawer v-model:active="isActive">
		<SettingsItem
			label="Start with sound"
			description="Ring the bell once when the timer starts."
			:checked="isStartSoundEnabled"
			@click="toggleStartWithSound"
		/>
		<SettingsItem
			label="Breath guide"
			description="Guide one slow, deep breath after each bell."
			:checked="isBreathGuideEnabled"
			@click="toggleBreathGuide"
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
import { isMobile } from '@/support/utils'

import { useInstallPrompt } from './composables/useInstallPrompt'

import SettingsDrawer from './components/SettingsDrawer.vue'
import SettingsItem from './components/SettingsItem.vue'

const isActive = defineModel<boolean>('active', { required: true })

const { canInstall, promptInstall } = useInstallPrompt()

const isReducedMotionMode = computed(() => store.state.reducedMotion)
const isStartSoundEnabled = computed(() => store.state.startWithSound)
const isBreathGuideEnabled = computed(() => store.state.breathGuide)

const canAskNotificationPermission = ref(!isMobile() && !!getNotificationPermission().default)

function askNotificationPermission() {
	requestNotificationPermission().then(() => {
		canAskNotificationPermission.value = !!getNotificationPermission().default
	})
}

function toggleReducedMotionMode() {
	store.actions.toggleReducedMotion()
}

function toggleStartWithSound() {
	store.actions.toggleStartWithSound()
}

function toggleBreathGuide() {
	store.actions.toggleBreathGuide()
}
</script>

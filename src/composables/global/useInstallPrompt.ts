import { computed, shallowRef } from 'vue'

const deferredPrompt = shallowRef<BeforeInstallPromptEvent | null>(null)
const canInstall = computed(() => !!deferredPrompt.value)

window.addEventListener('beforeinstallprompt', (event) => {
	event.preventDefault()
	deferredPrompt.value = event
})

async function promptInstall() {
	if (!deferredPrompt.value) {
		return
	}

	deferredPrompt.value.prompt()
	await deferredPrompt.value.userChoice
	deferredPrompt.value = null
}

export function useInstallPrompt() {
	return {
		canInstall,
		promptInstall,
	}
}

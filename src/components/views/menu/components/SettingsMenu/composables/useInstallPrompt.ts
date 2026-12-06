import { ref, shallowRef } from 'vue'
import { useEventListener } from '@/composables/useEventListener'

export function useInstallPrompt() {
	const deferredPrompt = shallowRef<BeforeInstallPromptEvent | null>(null)
	const canInstall = ref(false)

	useEventListener(window, 'beforeinstallprompt', (event: BeforeInstallPromptEvent) => {
		event.preventDefault()
		deferredPrompt.value = event
		canInstall.value = true
	})

	async function promptInstall() {
		if (!deferredPrompt.value) {
			return
		}

		deferredPrompt.value.prompt()
		const { outcome } = await deferredPrompt.value.userChoice

		deferredPrompt.value = null
		canInstall.value = outcome !== 'accepted'
	}

	return {
		canInstall,
		promptInstall,
	}
}

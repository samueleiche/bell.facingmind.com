import { store } from '@/support/store'
import { tryOnScopeDispose } from '@/support/vue'

import { useOverlay, OverlayName } from '@/composables/global/useOverlay'

import { BREATH_DURATION_MS } from '../utils/config'

export function useBreath() {
	const { addOverlay, removeOverlay } = useOverlay()

	let timeoutId: number | undefined

	function startBreath() {
		if (!store.state.breathGuide) {
			return
		}

		stopBreath()
		addOverlay(OverlayName.Breath)

		timeoutId = window.setTimeout(stopBreath, BREATH_DURATION_MS)
	}

	function stopBreath() {
		clearTimeout(timeoutId)
		removeOverlay(OverlayName.Breath)
	}

	tryOnScopeDispose(stopBreath)

	return {
		startBreath,
		stopBreath,
	}
}

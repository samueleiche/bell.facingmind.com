import { ref, readonly, computed, onMounted } from 'vue'
import { clamp } from '@/support/utils'
import { useEventListener } from './useEventListener'

// Elements keep their base size until the shorter layout side reaches this.
const SCALE_START_SIDE = 300
const MIN_LAYOUT_SCALE = 1
export const MAX_LAYOUT_SCALE = 1.5

export function useLayoutSize() {
	const width = ref(window.innerWidth)
	const height = ref(window.innerHeight)

	// Grows with the shorter layout side, so that elements also fit a short landscape layout.
	const layoutScale = computed(() => {
		const minDimension = Math.min(width.value, height.value)
		return clamp(minDimension / SCALE_START_SIDE, MIN_LAYOUT_SCALE, MAX_LAYOUT_SCALE)
	})

	function updateSize() {
		const layout = document.querySelector('.app-layout')

		if (layout) {
			width.value = layout.clientWidth
			height.value = layout.clientHeight
		}
	}

	onMounted(() => {
		updateSize()
	})

	useEventListener(window, 'resize', updateSize, { passive: true })

	return {
		layoutWidth: readonly(width),
		layoutHeight: readonly(height),
		layoutScale,
	}
}

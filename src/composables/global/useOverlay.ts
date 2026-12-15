import { ref } from 'vue'

export enum OverlayName {
	Timer = 'timer',
}

const overlays = ref([] as OverlayName[])

function addOverlay(name: OverlayName) {
	overlays.value.push(name)
}

function removeOverlay(name: OverlayName) {
	overlays.value = overlays.value.filter((modal) => modal !== name)
}

function isOverlayActive(name: OverlayName) {
	return overlays.value.includes(name)
}

export function useOverlay() {
	return {
		addOverlay,
		removeOverlay,
		isOverlayActive,
	}
}

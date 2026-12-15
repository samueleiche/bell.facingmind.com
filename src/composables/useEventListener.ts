import { onScopeDispose } from 'vue'

export function useEventListener(
	target: EventTarget,
	event: string,
	listener: (event: Event) => void,
	options?: AddEventListenerOptions,
) {
	target.addEventListener(event, listener, options)

	onScopeDispose(() => {
		target.removeEventListener(event, listener, options)
	}, true)
}

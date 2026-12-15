import { tryOnScopeDispose } from '@/support/vue'

export function useEventListener(
	target: EventTarget,
	event: string,
	listener: (event: Event) => void,
	options?: AddEventListenerOptions,
) {
	target.addEventListener(event, listener, options)

	tryOnScopeDispose(() => {
		target.removeEventListener(event, listener, options)
	})
}

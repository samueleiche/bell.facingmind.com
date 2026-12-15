import { createApp } from 'vue'

/** Runs a composable in the `setup` of a mounted test app. Unmount `testApp` after the test. */
export function withSetup<T>(composable: () => T, options: { provide?: Record<string | symbol, unknown> } = {}) {
	const { provide = {} } = options
	let result!: T

	const app = createApp({
		setup() {
			result = composable()

			return () => {}
		},
	})

	for (const key of Reflect.ownKeys(provide)) {
		app.provide(key, provide[key])
	}

	app.mount(document.createElement('div'))

	return { result, testApp: app }
}

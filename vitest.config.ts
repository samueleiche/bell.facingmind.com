import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// The tests do not load vite.config.ts, because its plugins are for the app build only.
export default defineConfig({
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},
	test: {
		include: ['src/**/*.test.ts'],
	},
})

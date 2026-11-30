import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// Standalone config: vite.config.ts pulls in mkcert/PWA/ejs plugins,
// none of which the node-environment unit tests need
export default defineConfig({
	test: {
		environment: 'node',
		include: ['src/**/__tests__/*.test.ts'],
	},
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},
})

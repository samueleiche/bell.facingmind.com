import { globalIgnores } from 'eslint/config'
import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

export default defineConfigWithVueTs(
	globalIgnores(['**/dist/**', '**/dev-dist/**']),
	js.configs.recommended,
	pluginVue.configs['flat/recommended'],
	vueTsConfigs.recommended,
	{
		name: 'app/vue',
		files: ['**/*.vue'],
		rules: {
			'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
			'vue/block-lang': ['error', { script: { lang: 'ts' }, style: { lang: 'scss' } }],
			'vue/enforce-style-attribute': ['error', { allow: ['scoped'] }],
			'vue/no-restricted-props': [
				'error',
				{
					name: '/^(is|has|can|should)[A-Z]/',
					message: 'A boolean prop has no prefix: `loading`, not `isLoading`.',
				},
			],
			'vue/prefer-use-template-ref': 'error',
			'vue/no-restricted-static-attribute': [
				'error',
				{
					key: 'ref',
					value: '/Ref$/',
					message: 'The `Ref` suffix is for the variable, not for the template attribute.',
				},
			],
			'no-restricted-syntax': [
				'error',
				{
					selector: 'VariableDeclarator[init.callee.name="useTemplateRef"]:not([id.name=/Ref$/])',
					message: 'A template ref variable has the `Ref` suffix.',
				},
				{
					selector: 'CallExpression[callee.name="withDefaults"]',
					message: 'Destructure the props that have defaults.',
				},
			],

			'vue/eqeqeq': 'error',
			'vue/no-v-html': 'error',
			'vue/require-default-prop': 'off',
			'vue/v-on-event-hyphenation': ['error', 'never'],
			'vue/attribute-hyphenation': ['error', 'never'],
			'vue/component-name-in-template-casing': ['error', 'PascalCase'],
			'vue/custom-event-name-casing': ['error', 'camelCase'],
			'vue/define-macros-order': [
				'error',
				{ order: ['defineOptions', 'defineProps', 'defineEmits', 'defineSlots'] },
			],
			'vue/no-unused-refs': 'error',
			'vue/no-useless-v-bind': 'error',
			'vue/prefer-template': 'error',
		},
	},
	{
		name: 'app/ts',
		rules: {
			eqeqeq: 'error',
			'@typescript-eslint/no-explicit-any': 'off',
			'@typescript-eslint/method-signature-style': ['error', 'property'],
			'@typescript-eslint/no-non-null-assertion': 'error',
		},
	},
	{
		name: 'app/node-config',
		files: ['*.config.{js,ts}'],
		languageOptions: { globals: globals.node },
	},
	skipFormatting,
)

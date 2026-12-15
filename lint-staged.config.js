export default {
	'src/**/*.{ts,vue}': ['prettier --write', 'eslint --fix'],
	'src/**/*.{js,json,scss}': 'prettier --write',
	'*.html': 'prettier --write',
}

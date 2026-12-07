<script lang="ts" setup>
defineProps<{
	label: string
}>()
</script>

<template>
	<div class="footer-text">{{ label }}</div>
</template>

<style lang="scss" scoped>
.footer-text {
	font-size: 12px;
	line-height: 28px;
	color: var(--primary-dark);
	user-select: none;
}
</style>

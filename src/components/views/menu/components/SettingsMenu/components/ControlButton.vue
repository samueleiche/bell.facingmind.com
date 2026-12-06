<template>
	<div class="control-button">
		{{ label }}
	</div>
</template>

<script lang="ts" setup>
defineProps<{
	label: string
}>()
</script>

<style lang="scss" scoped>
.control-button {
	flex-shrink: 0;
	min-width: 76px;
	padding: 5px 14px;
	text-align: center;
	border: 2px solid var(--primary-dark);
	border-radius: 10px;
	font-size: 13px;
	font-weight: 700;
	letter-spacing: 0.02em;
}
</style>

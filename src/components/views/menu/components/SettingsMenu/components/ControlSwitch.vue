<script lang="ts" setup>
defineProps<{
	checked: boolean
}>()
</script>

<template>
	<div :class="['control-switch', { 'control-switch-checked': checked }]">
		<div class="control-switch-thumb" />
	</div>
</template>

<style lang="scss" scoped>
.control-switch {
	flex-shrink: 0;
	width: 44px;
	height: 26px;
	padding: 2px;
	border-radius: 13px;
	background-color: rgb(72 64 46 / 22%);
	transition: background-color 200ms var(--ease-out-cubic);
}

.control-switch-checked {
	background-color: var(--secondary-light);

	.control-switch-thumb {
		transform: translateX(18px);
	}
}

.control-switch-thumb {
	width: 22px;
	height: 22px;
	border-radius: 50%;
	background-color: white;
	box-shadow: 0 1px 3px rgb(0 0 0 / 25%);
	transition: transform 200ms var(--ease-out-cubic);
}
</style>

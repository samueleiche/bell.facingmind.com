<template>
	<component
		:is="onClick ? 'button' : 'label'"
		:type="onClick ? 'button' : undefined"
		:class="['settings-item', { 'settings-item-pressable': onClick }]"
		@click="onClick"
	>
		<div class="settings-item-text">
			<div class="settings-item-label">
				{{ label }}
			</div>

			<div class="settings-item-description">
				{{ description }}
			</div>

			<div v-if="hint" class="settings-item-hint">
				{{ hint }}
			</div>
		</div>

		<slot name="append" />
	</component>
</template>

<script lang="ts" setup>
defineProps<{
	label: string
	description: string
	hint?: string
	onClick?: (event: MouseEvent) => void // Assigned automagically when @click is provided.
}>()
</script>

<style lang="scss" scoped>
.settings-item {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 10px 16px;
	width: 100%;
	padding: 12px;
	border-radius: 12px;
	text-align: left;
	color: var(--primary-dark);
	user-select: none;
	-webkit-tap-highlight-color: transparent;
	transition: background-color 120ms;

	&:focus-visible {
		outline: 2px solid var(--secondary-light);
		outline-offset: -2px;
	}
}

.settings-item-pressable {
	.app-layout:not(.app-layout--mobile) &:hover {
		background-color: rgb(72 64 46 / 5%);
	}

	.app-layout:not(.app-layout--mobile) &:active {
		background-color: rgb(72 64 46 / 8%);
	}

	.app-layout--mobile &:active {
		background-color: rgb(72 64 46 / 8%);
		transition-duration: 0s; // Show at once, because a tap is short.
	}
}

.settings-item-text {
	flex: 1;
	min-width: 0;
}

.settings-item-label {
	font-size: 15px;
	font-weight: 600;
	line-height: 1.35;
}

.settings-item-description {
	margin-top: 2px;
	font-size: 13px;
	line-height: 1.4;
	opacity: 0.7;
}

.settings-item-hint {
	margin-top: 4px;
	font-size: 12px;
	font-weight: 600;
	line-height: 1.4;
}
</style>

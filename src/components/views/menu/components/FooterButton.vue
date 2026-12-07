<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
	props: {
		label: String,
	},
	emits: ['click'],
})
</script>

<template>
	<button type="button" class="footer-button" @click="$emit('click', $event)">
		{{ label }}
	</button>
</template>

<style lang="scss" scoped>
.footer-button {
	text-align: center;
	font-size: 12px;
	line-height: 28px;
	color: var(--primary-dark);
	-webkit-tap-highlight-color: transparent;
	user-select: none;

	.app-layout:not(.app-layout--mobile) &:hover {
		opacity: 0.7;
	}
}
</style>

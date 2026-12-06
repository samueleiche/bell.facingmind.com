<template>
	<Transition name="settings-drawer" :duration="{ enter: 350, leave: 180 }" @afterLeave="onAfterLeave">
		<div v-if="isActive" class="settings-drawer" @keydown.esc="close">
			<div class="settings-drawer-backdrop" @click="close" />

			<div
				ref="panel"
				:class="['settings-drawer-panel', { 'settings-drawer-panel-dragging': isDragging }]"
				:style="panelStyle"
				tabindex="-1"
			>
				<div
					class="settings-drawer-header"
					@pointerdown="onPointerDown"
					@pointermove="onPointerMove"
					@pointerup="onPointerUp"
					@pointercancel="onPointerUp"
				>
					<div class="settings-drawer-handle" />
					<div class="settings-drawer-title">Settings</div>
				</div>

				<div class="settings-drawer-content">
					<slot />
				</div>
			</div>
		</div>
	</Transition>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { isMobile, toPx } from '@/support/utils'

const DRAG_CLOSE_DISTANCE_PX = 80

const isActive = defineModel<boolean>('active', { required: true })

const panelRef = useTemplateRef('panel')
const isDragging = ref(false)
const dragOffset = ref(0)

let dragStartY = 0
let returnFocusElement: HTMLElement | null = null

const panelStyle = computed(() => {
	return dragOffset.value ? { transform: `translateY(${toPx(dragOffset.value)})` } : undefined
})

watch(isActive, async (value) => {
	if (value) {
		returnFocusElement = document.activeElement as HTMLElement | null
		await nextTick()
		// The panel starts off-screen, and a focus with scroll pulls it into view before the slide.
		panelRef.value?.focus({ preventScroll: true })
	} else {
		returnFocusElement?.focus()
		returnFocusElement = null
	}
})

function close() {
	isActive.value = false
}

function onPointerDown(event: PointerEvent) {
	if (!isMobile()) {
		return
	}

	isDragging.value = true
	dragStartY = event.clientY
	;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
	if (isDragging.value) {
		dragOffset.value = Math.max(0, event.clientY - dragStartY)
	}
}

function onPointerUp() {
	if (!isDragging.value) {
		return
	}

	isDragging.value = false

	if (dragOffset.value > DRAG_CLOSE_DISTANCE_PX) {
		nextTick(close)
	} else {
		dragOffset.value = 0
	}
}

function onAfterLeave() {
	dragOffset.value = 0
}
</script>

<style lang="scss" scoped>
$mobile: 'max-width: 767px';
$desktop: 'min-width: 768px';

.settings-drawer {
	position: absolute;
	inset: 0;
	z-index: 2;
}

.settings-drawer-backdrop {
	position: absolute;
	inset: 0;

	@media ($mobile) {
		background-color: rgb(0 0 0 / 35%);
		transition: opacity 300ms var(--ease-out-cubic);
	}
}

.settings-drawer-panel {
	position: absolute;
	display: flex;
	flex-direction: column;
	background-color: var(--primary-light);
	transition-property: transform, opacity;
	transition-duration: 350ms;
	transition-timing-function: var(--ease-out-quint);

	&:focus {
		outline: none;
	}

	@media ($mobile) {
		right: 0;
		bottom: 0;
		left: 0;
		max-height: 85%;
		padding-bottom: env(safe-area-inset-bottom);
		border-radius: 20px 20px 0 0;
		box-shadow: 0 -8px 24px rgb(0 0 0 / 12%);
	}

	@media ($desktop) {
		right: 0;
		bottom: 44px;
		left: 0;
		width: 400px;
		max-height: calc(100% - 60px);
		margin: 0 auto;
		border-radius: 16px;
		box-shadow:
			0 20px 25px -5px rgb(0 0 0 / 10%),
			0 8px 10px -6px rgb(0 0 0 / 10%),
			0 0 0 1px rgb(72 64 46 / 6%);
	}
}

.settings-drawer-panel-dragging {
	transition: none;
}

.settings-drawer-header {
	flex-shrink: 0;
	padding: 16px 20px 4px;
	user-select: none;

	@media ($mobile) {
		padding-top: 8px;
		touch-action: none;
	}
}

.settings-drawer-handle {
	width: 36px;
	height: 4px;
	margin: 0 auto 12px;
	border-radius: 2px;
	background-color: rgb(72 64 46 / 25%);

	@media ($desktop) {
		display: none;
	}
}

.settings-drawer-title {
	font-size: 12px;
	font-weight: 700;
	letter-spacing: 0.08em;
	text-transform: uppercase;
	opacity: 0.6;
}

.settings-drawer-content {
	padding: 0 8px 8px;
	overflow-y: auto;
}

.settings-drawer-leave-active {
	.settings-drawer-backdrop,
	.settings-drawer-panel {
		transition-duration: 180ms;
		transition-timing-function: var(--ease-out-cubic);
	}
}

.settings-drawer-enter-from,
.settings-drawer-leave-to {
	.settings-drawer-backdrop {
		opacity: 0;
	}

	.settings-drawer-panel {
		@media ($mobile) {
			// Overrides the inline transform of a drag.
			transform: translateY(100%) !important;
		}

		@media ($desktop) {
			transform: translateY(8px);
			opacity: 0;
		}

		.app-layout--reduced-motion & {
			transform: none !important;
			opacity: 0;
		}
	}
}
</style>

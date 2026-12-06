<template>
	<Transition name="settings-panel" :duration="transitionDuration" @afterLeave="onAfterLeave">
		<div v-if="isActive" class="settings-panel" @keydown.esc="close">
			<div class="settings-panel-backdrop" @click="close" />

			<div
				ref="sheet"
				:class="['settings-panel-sheet', { 'settings-panel-sheet-dragging': isDragging }]"
				:style="sheetStyle"
				tabindex="-1"
			>
				<div
					class="settings-panel-header"
					@pointerdown="onPointerDown"
					@pointermove="onPointerMove"
					@pointerup="onPointerUp"
					@pointercancel="onPointerUp"
				>
					<div class="settings-panel-handle" />
					<div class="settings-panel-title">Settings</div>
				</div>

				<div class="settings-panel-content">
					<slot />
				</div>
			</div>
		</div>
	</Transition>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { store } from '@/support/store'
import { isMobile, toPx } from '@/support/utils'

const DRAG_CLOSE_DISTANCE_PX = 80
const REDUCED_MOTION_DURATION_MS = 120

const isActive = defineModel<boolean>('active', { required: true })

const sheetRef = useTemplateRef('sheet')
const isDragging = ref(false)
const dragOffset = ref(0)

let dragStartY = 0
let returnFocusElement: HTMLElement | null = null

const transitionDuration = computed(() => {
	return store.state.reducedMotion
		? { enter: REDUCED_MOTION_DURATION_MS, leave: REDUCED_MOTION_DURATION_MS }
		: { enter: 350, leave: 180 }
})

const sheetStyle = computed(() => {
	return dragOffset.value ? { transform: `translateY(${toPx(dragOffset.value)})` } : undefined
})

watch(isActive, async (value) => {
	if (value) {
		returnFocusElement = document.activeElement as HTMLElement | null
		await nextTick()
		// The sheet starts off-screen, and a focus with scroll pulls it into view before the slide.
		sheetRef.value?.focus({ preventScroll: true })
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
.settings-panel {
	position: absolute;
	inset: 0;
	z-index: 2;
}

.settings-panel-backdrop {
	position: absolute;
	inset: 0;

	.app-layout--mobile & {
		background-color: rgb(0 0 0 / 35%);
		transition: opacity 300ms var(--ease-out-cubic);
	}
}

.settings-panel-sheet {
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

	.app-layout--mobile & {
		right: 0;
		bottom: 0;
		left: 0;
		max-height: 85%;
		padding-bottom: env(safe-area-inset-bottom);
		border-radius: 20px 20px 0 0;
		box-shadow: 0 -8px 24px rgb(0 0 0 / 12%);
	}

	.app-layout:not(.app-layout--mobile) & {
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

.settings-panel-sheet-dragging {
	transition: none;
}

.settings-panel-header {
	flex-shrink: 0;
	padding: 16px 20px 4px;
	user-select: none;

	.app-layout--mobile & {
		padding-top: 8px;
		touch-action: none;
	}
}

.settings-panel-handle {
	width: 36px;
	height: 4px;
	margin: 0 auto 12px;
	border-radius: 2px;
	background-color: rgb(72 64 46 / 25%);

	.app-layout:not(.app-layout--mobile) & {
		display: none;
	}
}

.settings-panel-title {
	font-size: 12px;
	font-weight: 700;
	text-transform: uppercase;
	opacity: 0.6;
}

.settings-panel-content {
	padding: 0 8px 8px;
	overflow-y: auto;
}

.settings-panel-leave-active {
	.settings-panel-backdrop,
	.settings-panel-sheet {
		transition-duration: 180ms;
		transition-timing-function: var(--ease-out-cubic);
	}
}

.settings-panel-enter-from,
.settings-panel-leave-to {
	.settings-panel-backdrop {
		opacity: 0;
	}

	.settings-panel-sheet {
		.app-layout--mobile & {
			// Overrides the inline transform of a drag.
			transform: translateY(100%) !important;
		}

		.app-layout:not(.app-layout--mobile) & {
			transform: translateY(8px);
			opacity: 0;
		}
	}
}

.app-layout--reduced-motion {
	.settings-panel-backdrop,
	.settings-panel-sheet:not(.settings-panel-sheet-dragging) {
		transition-duration: v-bind("REDUCED_MOTION_DURATION_MS + 'ms'");
	}
}
</style>

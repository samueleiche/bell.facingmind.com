import { m2PI } from '@/support/utils'

interface Ring {
	radius: number
	color: string
	opacity: number
	width: number
	center: {
		x: number
		y: number
	}
}

interface View {
	width: number
	height: number
}

export function drawArc({
	ring,
	startAngle = 0,
	endAngle = m2PI,
	ctx,
}: {
	ring: Ring
	startAngle?: number
	endAngle?: number
	ctx: CanvasRenderingContext2D
}) {
	ctx.beginPath()
	ctx.arc(ring.center.x, ring.center.y, ring.radius, startAngle, endAngle)
	ctx.lineWidth = ring.width
	ctx.lineCap = 'round'
	ctx.strokeStyle = ring.color
	ctx.globalAlpha = ring.opacity
	ctx.stroke()
	ctx.globalAlpha = 1
}

export function drawArcTip({ ring, angle, ctx }: { ring: Ring; angle: number; ctx: CanvasRenderingContext2D }) {
	const center = {
		x: ring.center.x + ring.radius * Math.cos(angle),
		y: ring.center.y + ring.radius * Math.sin(angle),
	}

	drawArc({ ring: { ...ring, radius: 2, width: 12, center }, ctx })
	drawArc({ ring: { ...ring, radius: 6, width: 20, center, opacity: ring.opacity * 0.15 }, ctx })
}

function drawGradient(ctx: CanvasRenderingContext2D, view: View) {
	const centerX = view.width / 2
	const centerY = view.height / 2
	const outerRadius = Math.hypot(view.width, view.height) / 2
	const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, outerRadius)

	gradient.addColorStop(0, 'rgba(0, 0, 0, 0.8)')
	gradient.addColorStop(0.1, 'rgba(0, 0, 0, 0.8)')
	gradient.addColorStop(0.2, 'rgba(0, 0, 0, 0.7)')
	gradient.addColorStop(0.3, 'rgba(0, 0, 0, 0.6)')
	gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.5)')
	gradient.addColorStop(1, 'rgba(0, 0, 0, 0.1)')

	ctx.fillStyle = gradient
	ctx.fillRect(0, 0, view.width, view.height)
}

function drawBackgroundImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, view: View) {
	const imgRatio = img.height / img.width
	const viewRatio = view.height / view.width

	if (imgRatio > viewRatio) {
		const height = view.width * imgRatio
		ctx.drawImage(img, 0, (view.height - height) / 2, view.width, height)
	} else {
		const width = (view.width * viewRatio) / imgRatio
		ctx.drawImage(img, (view.width - width) / 2, 0, width, view.height)
	}
}

export function drawBackground({
	ctx,
	img,
	view,
}: {
	ctx: CanvasRenderingContext2D
	img: HTMLImageElement
	view: View
}) {
	if (!img.complete) {
		return
	}

	drawBackgroundImage(ctx, img, view)
	drawGradient(ctx, view)
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let elements: FakeAudio[] = []
let gainNodes: FakeGainNode[] = []
let sourceNodes: FakeSourceNode[] = []

class FakeAudio {
	paused = true
	currentTime = 0
	source: string

	constructor(source: string) {
		this.source = source
		elements.push(this)
	}

	load = vi.fn()

	play = vi.fn(() => {
		this.paused = false

		return Promise.resolve()
	})

	pause = vi.fn(() => {
		this.paused = true
	})
}

class FakeGainNode {
	gain = { value: 1 }
	connect = vi.fn()
}

class FakeSourceNode {
	element: FakeAudio
	connect = vi.fn()

	constructor(element: FakeAudio) {
		this.element = element
	}
}

class FakeAudioContext {
	destination = {}
	resume = vi.fn(() => Promise.resolve())

	createGain() {
		const node = new FakeGainNode()

		gainNodes.push(node)

		return node
	}

	createMediaElementSource(element: FakeAudio) {
		const node = new FakeSourceNode(element)

		sourceNodes.push(node)

		return node
	}
}

// The module keeps its elements and its audio context, so each test imports a new copy of it.
async function setup() {
	const { audio, loadAudio, playWakeAudio, stopAudio } = await import('./audio')

	await loadAudio({ bowl: 'bowl.mp3' })

	const [bell, wakeCopy] = elements

	return { audio, playWakeAudio, stopAudio, bell, wakeCopy }
}

beforeEach(() => {
	elements = []
	gainNodes = []
	sourceNodes = []
	vi.resetModules()
	vi.stubGlobal('Audio', FakeAudio)
	vi.stubGlobal('AudioContext', FakeAudioContext)
})

afterEach(() => {
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

describe('loadAudio', () => {
	it('makes one wake copy of each bell from the same source', async () => {
		const { bell, wakeCopy } = await setup()

		expect(elements).toHaveLength(2)
		expect(wakeCopy.source).toBe(bell.source)
	})

	it('sends only the wake copy through a gain that is too quiet to hear', async () => {
		const { wakeCopy } = await setup()
		const [sourceNode] = sourceNodes
		const [gainNode] = gainNodes

		expect(sourceNodes).toHaveLength(1)
		expect(sourceNode.element).toBe(wakeCopy)
		expect(sourceNode.connect).toHaveBeenCalledWith(gainNode)
		expect(gainNode.gain.value).toBe(0.001)
	})

	it('loads the bell and the wake copy', async () => {
		const { bell, wakeCopy } = await setup()

		expect(bell.load).toHaveBeenCalledTimes(1)
		expect(wakeCopy.load).toHaveBeenCalledTimes(1)
	})
})

describe('playWakeAudio', () => {
	it('plays the wake copy and not the bell', async () => {
		const { audio, playWakeAudio, bell, wakeCopy } = await setup()

		playWakeAudio(audio.bowl)

		expect(wakeCopy.play).toHaveBeenCalledTimes(1)
		expect(bell.play).not.toHaveBeenCalled()
	})

	it('does nothing while the wake copy plays', async () => {
		const { audio, playWakeAudio, wakeCopy } = await setup()

		playWakeAudio(audio.bowl)
		playWakeAudio(audio.bowl)
		playWakeAudio(audio.bowl)

		expect(wakeCopy.play).toHaveBeenCalledTimes(1)
	})

	it('plays the wake copy again after it stopped', async () => {
		const { audio, playWakeAudio, stopAudio, wakeCopy } = await setup()

		playWakeAudio(audio.bowl)
		stopAudio()
		playWakeAudio(audio.bowl)

		expect(wakeCopy.play).toHaveBeenCalledTimes(2)
	})

	it('does nothing without an element', async () => {
		const { playWakeAudio, bell, wakeCopy } = await setup()

		playWakeAudio(undefined)

		expect(wakeCopy.play).not.toHaveBeenCalled()
		expect(bell.play).not.toHaveBeenCalled()
	})

	it('does nothing for an element that has no wake copy', async () => {
		const { playWakeAudio, wakeCopy } = await setup()

		playWakeAudio(document.createElement('audio'))

		expect(wakeCopy.play).not.toHaveBeenCalled()
	})

	it('logs the error when the browser refuses to play', async () => {
		const { audio, playWakeAudio, wakeCopy } = await setup()
		const error = new Error('NotAllowedError')
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

		wakeCopy.play.mockRejectedValueOnce(error)
		playWakeAudio(audio.bowl)

		await vi.waitFor(() => {
			expect(consoleError).toHaveBeenCalledWith(error)
		})
	})
})

describe('stopAudio', () => {
	it('stops and rewinds the bell and the wake copy', async () => {
		const { audio, playWakeAudio, stopAudio, bell, wakeCopy } = await setup()

		playWakeAudio(audio.bowl)
		bell.currentTime = 4
		wakeCopy.currentTime = 4
		stopAudio()

		expect(bell.pause).toHaveBeenCalledTimes(1)
		expect(wakeCopy.pause).toHaveBeenCalledTimes(1)
		expect(bell.currentTime).toBe(0)
		expect(wakeCopy.currentTime).toBe(0)
	})
})

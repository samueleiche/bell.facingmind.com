export const audio: Record<string, HTMLAudioElement> = {}

const context = new AudioContext()

// must match the cacheName of the audio route in vite.config.ts
const AUDIO_CACHE_NAME = 'audio'

/**
 * Stores full copies of the audio files in the cache the service worker serves audio from.
 * Media elements request byte ranges, and partial responses can't be cached as they come in,
 * so the cache has to be filled explicitly for audio to play offline.
 */
export async function cacheAudio(sources: string[]): Promise<void> {
	if (!('caches' in window)) {
		return
	}

	try {
		const cache = await caches.open(AUDIO_CACHE_NAME)
		const urls = sources.map((source) => new URL(source, location.href).href)

		for (const request of await cache.keys()) {
			if (!urls.includes(request.url)) {
				await cache.delete(request)
			}
		}

		for (const url of urls) {
			if (!(await cache.match(url))) {
				await cache.add(url)
			}
		}
	} catch (err) {
		console.warn('[cacheAudio]: Failed to cache audio: ', err)
	}
}

// Some output devices power down on silence, and then cut the start of the next sound.
// A copy of the sound at this gain is too quiet to hear and wakes the device.
const WAKE_GAIN = 0.001
const wakeElements = new Map<HTMLAudioElement, HTMLAudioElement>()

// The gain node sets the level, because iOS ignores the volume of an element.
function createWakeElement(source: string) {
	const wakeElement = new Audio(source)
	const gain = context.createGain()

	gain.gain.value = WAKE_GAIN
	context.createMediaElementSource(wakeElement).connect(gain)
	gain.connect(context.destination)

	return wakeElement
}

/** Call this a few seconds before the sound is due. */
export function wakeAudioOutput(audioElement?: HTMLAudioElement) {
	const wakeElement = audioElement && wakeElements.get(audioElement)

	if (!wakeElement?.paused) {
		return
	}

	wakeElement.play().catch((err: unknown) => {
		console.error(err)
	})
}

/**
 * Call this in an event handler. A browser lets audio and the context start only on user interaction,
 * and iOS plays an element on demand only when it was loaded there.
 */
export async function loadAudio(data: { [key: string]: string }): Promise<void> {
	for (const name in data) {
		if (!audio[name]) {
			audio[name] = new Audio(data[name])
			wakeElements.set(audio[name], createWakeElement(data[name]))
		}

		audio[name].load()

		const wakeElement = wakeElements.get(audio[name])

		if (wakeElement) {
			wakeElement.load()
		}
	}

	await context.resume()
}

export async function playAudio(audioElement?: HTMLAudioElement): Promise<void> {
	if (!audioElement) {
		throw new Error('[playAudio] audioElement not found')
	}

	await audioElement.play()
}

export function stopAudio() {
	for (const audioElement of [...Object.values(audio), ...wakeElements.values()]) {
		audioElement.pause()
		audioElement.currentTime = 0
	}
}

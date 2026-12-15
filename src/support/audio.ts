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

// Some output devices power down on silence and cut the start of the next sound.
// A copy of the sound at this gain wakes the device and is too quiet to hear.
const WAKE_AUDIO_GAIN = 0.001
const wakeAudio = new Map<HTMLAudioElement, HTMLAudioElement>()

// iOS ignores the volume of an element.
function createWakeAudio(source: string) {
	const wakeAudioElement = new Audio(source)
	const gain = context.createGain()

	gain.gain.value = WAKE_AUDIO_GAIN
	context.createMediaElementSource(wakeAudioElement).connect(gain)
	gain.connect(context.destination)

	return wakeAudioElement
}

/** Call this shortly before the sound is due. */
export function playWakeAudio(audioElement?: HTMLAudioElement) {
	const wakeAudioElement = audioElement && wakeAudio.get(audioElement)

	if (!wakeAudioElement?.paused) {
		return
	}

	wakeAudioElement.play().catch((err: unknown) => {
		console.error(err)
	})
}

/** Call this in an event handler. Browsers unlock audio only on user interaction, and iOS does so per element. */
export async function loadAudio(data: { [key: string]: string }): Promise<void> {
	for (const name in data) {
		if (!audio[name]) {
			audio[name] = new Audio(data[name])
			wakeAudio.set(audio[name], createWakeAudio(data[name]))
		}

		audio[name].load()

		const wakeAudioElement = wakeAudio.get(audio[name])

		if (wakeAudioElement) {
			wakeAudioElement.load()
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
	for (const audioElement of [...Object.values(audio), ...wakeAudio.values()]) {
		audioElement.pause()
		audioElement.currentTime = 0
	}
}

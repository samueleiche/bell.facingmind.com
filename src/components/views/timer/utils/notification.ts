const formatMins = (mins: number) => (mins === 1 ? '1 minute' : `${mins} minutes`)

export function getNotificationBody(options: { isPauseEnd: boolean; elapsedMins: number; nextPauseMins: number }) {
	const { isPauseEnd, elapsedMins, nextPauseMins } = options

	if (isPauseEnd) {
		return 'The pause is over. Carry on.'
	}

	const elapsedText = `${formatMins(elapsedMins)} ${elapsedMins === 1 ? 'has' : 'have'} passed.`

	if (nextPauseMins) {
		return `${elapsedText} Pause for ${formatMins(nextPauseMins)}.`
	}

	return `${elapsedText} Begin again.`
}

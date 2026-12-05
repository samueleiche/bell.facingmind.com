const isWebNotificationSupported = 'Notification' in window

let activeNotification: Notification | undefined

export function getNotificationPermission() {
	if (!isWebNotificationSupported) {
		return {
			supported: false,
		}
	}

	return {
		supported: true,
		default: Notification.permission === 'default',
		granted: Notification.permission === 'granted',
		denied: Notification.permission === 'denied',
	}
}

export function sendNotification(title: string, body: string) {
	if (!getNotificationPermission().granted || !isWebNotificationSupported) {
		return
	}

	try {
		activeNotification?.close()

		const notification = new Notification(title, {
			body: body,
			icon: '/android-chrome-192x192.png',
			silent: true,
		})

		notification.onclick = () => {
			window.focus()
			notification.close()
		}

		activeNotification = notification
	} catch (err) {
		console.error('[sendNotification]: Failed to send notification: ', err)
	}
}

export function requestNotificationPermission(): Promise<NotificationPermission | void> {
	if (!getNotificationPermission().default || !isWebNotificationSupported) {
		return Promise.resolve()
	}

	return Notification.requestPermission()
}

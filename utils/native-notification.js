// Android 原生本地通知模块（直接调用系统 NotificationManager，不依赖 UniPush / Push 模块）

const CHANNEL_ID = 'xingxu_reminder'

function getNotificationManager(main) {
	const Context = plus.android.importClass('android.content.Context')
	return plus.android.invoke(main, 'getSystemService', Context.NOTIFICATION_SERVICE || 'notification')
}

function ensureChannel(nm) {
	try {
		const BuildVersion = plus.android.importClass('android.os.Build$VERSION')
		if ((BuildVersion.SDK_INT || 0) >= 26) {
			const NotificationManager = plus.android.importClass('android.app.NotificationManager')
			const importance = NotificationManager.IMPORTANCE_HIGH
			const channel = plus.android.newObject('android.app.NotificationChannel', CHANNEL_ID, '上课与待办提醒', importance)
			plus.android.invoke(nm, 'createNotificationChannel', channel)
		}
	} catch (e) {}
}

// 检测系统通知总开关是否开启
export function checkSystemNotificationEnabled() {
	// #ifdef APP-PLUS
	try {
		if (typeof plus === 'undefined' || !plus.android) return false
		const main = plus.android.runtimeMainActivity()
		const nm = getNotificationManager(main)
		const val = plus.android.invoke(nm, 'areNotificationsEnabled')
		return Boolean(val)
	} catch (e) {
		return false
	}
	// #endif
	// #ifndef APP-PLUS
	return true
	// #endif
}

// 申请通知权限（Android 13+ 动态权限；低版本无此权限则直接返回系统开关状态）
export function requestSystemNotificationPermission() {
	return new Promise((resolve) => {
		// #ifdef APP-PLUS
		try {
			if (typeof plus === 'undefined' || !plus.android) {
				resolve(false)
				return
			}
			const BuildVersion = plus.android.importClass('android.os.Build$VERSION')
			if ((BuildVersion.SDK_INT || 0) >= 33) {
				plus.android.requestPermissions(['android.permission.POST_NOTIFICATIONS'], () => {
					resolve(checkSystemNotificationEnabled())
				}, () => {
					resolve(checkSystemNotificationEnabled())
				})
				return
			}
			resolve(checkSystemNotificationEnabled())
		} catch (e) {
			resolve(checkSystemNotificationEnabled())
		}
		return
		// #endif
		resolve(false)
	})
}

// 跳转系统通知设置页
export function openSystemNotificationSettings() {
	// #ifdef APP-PLUS
	try {
		const main = plus.android.runtimeMainActivity()
		const pkg = plus.android.invoke(main, 'getPackageName')
		const Intent = plus.android.importClass('android.content.Intent')
		let intent = new Intent('android.settings.APP_NOTIFICATION_SETTINGS')
		intent.putExtra('android.provider.extra.APP_PACKAGE', pkg)
		try {
			main.startActivity(intent)
		} catch (e) {
			intent = new Intent('android.settings.APP_NOTIFICATION_SETTINGS')
			main.startActivity(intent)
		}
		return true
	} catch (e) {
		return false
	}
	// #endif
	// #ifndef APP-PLUS
	return false
	// #endif
}

function getSmallIconResId(main) {
	try {
		const pkg = plus.android.invoke(main, 'getPackageName')
		const resources = plus.android.invoke(main, 'getResources')
		for (const folder of ['mipmap', 'drawable']) {
			const id = plus.android.invoke(resources, 'getIdentifier', 'ic_launcher', folder, pkg)
			if (id && id > 0) return id
		}
	} catch (e) {}
	// 兜底使用 Android 系统内置信息图标，避免 setSmallIcon(0) 崩溃
	try {
		const drawable = plus.android.importClass('android.R$drawable')
		const fallback = drawable.ic_dialog_info || plus.android.getAttribute(drawable, 'ic_dialog_info')
		if (fallback) return fallback
	} catch (e) {}
	return 17301616 // android.R.drawable.ic_dialog_info 固定值兜底
}

// 发送本地系统通知到手机通知栏
export function sendNativeLocalNotification(title, message) {
	// #ifdef APP-PLUS
	try {
		if (typeof plus === 'undefined' || !plus.android) return { ok: false, reason: '当前环境不支持原生通知' }
		const main = plus.android.runtimeMainActivity()
		const nm = getNotificationManager(main)
		if (!nm) return { ok: false, reason: '通知服务不可用' }
		if (!plus.android.invoke(nm, 'areNotificationsEnabled')) {
			return { ok: false, reason: '通知权限未开启', needSettings: true }
		}
		ensureChannel(nm)

		const Builder = plus.android.importClass('android.app.Notification$Builder')
		const BuildVersion = plus.android.importClass('android.os.Build$VERSION')
		const sdk = BuildVersion.SDK_INT || 0
		const builder = sdk >= 26 ? new Builder(main, CHANNEL_ID) : new Builder(main)
		plus.android.invoke(builder, 'setContentTitle', String(title || '星序课表'))
		plus.android.invoke(builder, 'setContentText', String(message || ''))
		plus.android.invoke(builder, 'setSmallIcon', getSmallIconResId(main))
		plus.android.invoke(builder, 'setAutoCancel', true)
		try {
			plus.android.invoke(builder, 'setVisibility', 1) // PUBLIC 可见
		} catch (e) {}

		// 点击通知拉起应用
		try {
			const pkg = plus.android.invoke(main, 'getPackageName')
			const pm = plus.android.invoke(main, 'getPackageManager')
			const launchIntent = plus.android.invoke(pm, 'getLaunchIntentForPackage', pkg)
			if (launchIntent) {
				// FLAG_UPDATE_CURRENT (134217728) | FLAG_IMMUTABLE (67108864) = 201326592，兼容 Android 12+
				const flags = sdk >= 23 ? 201326592 : 134217728
				const pi = plus.android.invoke('android.app.PendingIntent', 'getActivity', main, 0, launchIntent, flags)
				if (pi) plus.android.invoke(builder, 'setContentIntent', pi)
			}
		} catch (e) {}

		const notification = plus.android.invoke(builder, 'build')
		const notifyId = Math.floor(Date.now() % 2000000000)
		plus.android.invoke(nm, 'notify', notifyId, notification)
		return { ok: true }
	} catch (err) {
		return { ok: false, reason: '发送通知异常：' + (err && err.message ? err.message : String(err)) }
	}
	// #endif
	// #ifndef APP-PLUS
	return { ok: false, reason: '非 App 环境' }
	// #endif
}

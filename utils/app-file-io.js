// App 端与 H5 通用的二进制文件读写桥
// App 逻辑层没有 Blob / FileReader / DOM canvas，统一使用 Uint8Array + Base64 + Native.js 原生 IO

const B64_TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const B64_LOOKUP = (() => {
	const map = new Int16Array(256).fill(-1)
	for (let i = 0; i < B64_TABLE.length; i++) map[B64_TABLE.charCodeAt(i)] = i
	return map
})()

export function uint8ToBase64(input) {
	const bytes = input instanceof Uint8Array ? input : new Uint8Array(input)
	const len = bytes.length
	const out = []
	const chunkSize = 0x6000 // 24576 是 3 的整数倍，确保跨块边界字节三元组对齐
	for (let start = 0; start < len; start += chunkSize) {
		const end = Math.min(len, start + chunkSize)
		let s = ''
		let i = start
		for (; i + 2 < end; i += 3) {
			const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]
			s += B64_TABLE[(n >>> 18) & 63] + B64_TABLE[(n >>> 12) & 63] + B64_TABLE[(n >>> 6) & 63] + B64_TABLE[n & 63]
		}
		const rem = end - i
		if (rem === 1) {
			const n = bytes[i] << 16
			s += B64_TABLE[(n >>> 18) & 63] + B64_TABLE[(n >>> 12) & 63] + '=='
		} else if (rem === 2) {
			const n = (bytes[i] << 16) | (bytes[i + 1] << 8)
			s += B64_TABLE[(n >>> 18) & 63] + B64_TABLE[(n >>> 12) & 63] + B64_TABLE[(n >>> 6) & 63] + '='
		}
		out.push(s)
	}
	return out.join('')
}

export function base64ToUint8(input) {
	const clean = String(input || '').replace(/^data:[^,]*,/, '').replace(/[^A-Za-z0-9+/=]/g, '')
	let len = clean.length
	while (len > 0 && clean[len - 1] === '=') len--
	const outLen = Math.floor((len * 3) / 4)
	const out = new Uint8Array(outLen)
	let o = 0
	let i = 0
	for (; i + 3 < len; i += 4) {
		const n = (B64_LOOKUP[clean.charCodeAt(i)] << 18) | (B64_LOOKUP[clean.charCodeAt(i + 1)] << 12) | (B64_LOOKUP[clean.charCodeAt(i + 2)] << 6) | B64_LOOKUP[clean.charCodeAt(i + 3)]
		if (o < outLen) out[o++] = (n >>> 16) & 255
		if (o < outLen) out[o++] = (n >>> 8) & 255
		if (o < outLen) out[o++] = n & 255
	}
	const rem = len - i
	if (rem === 2) {
		const n = (B64_LOOKUP[clean.charCodeAt(i)] << 18) | (B64_LOOKUP[clean.charCodeAt(i + 1)] << 12)
		if (o < outLen) out[o++] = (n >>> 16) & 255
	} else if (rem === 3) {
		const n = (B64_LOOKUP[clean.charCodeAt(i)] << 18) | (B64_LOOKUP[clean.charCodeAt(i + 1)] << 12) | (B64_LOOKUP[clean.charCodeAt(i + 2)] << 6)
		if (o < outLen) out[o++] = (n >>> 16) & 255
		if (o < outLen) out[o++] = (n >>> 8) & 255
	}
	return out
}

export function stringToUtf8(str) {
	if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str))
	// 兜底 UTF-8 编码
	const encoded = unescape(encodeURIComponent(String(str)))
	const out = new Uint8Array(encoded.length)
	for (let i = 0; i < encoded.length; i++) out[i] = encoded.charCodeAt(i)
	return out
}

function sanitizeFileName(name) {
	return String(name || 'export.bin').replace(/[\\/:*?"<>|\r\n]/g, '_')
}

// App 端将 Base64 字节流写入应用专属私有文档目录（_doc），无需存储权限
function writeBase64ToPrivateDoc(base64Data, fileName) {
	return new Promise((resolve, reject) => {
		plus.io.requestFileSystem(plus.io.PRIVATE_DOC, (fs) => {
			fs.root.getFile(fileName, { create: true }, (entry) => {
				try {
					let absPath = plus.io.convertLocalFileSystemURL(entry.fullPath)
					if (absPath.startsWith('file://')) absPath = absPath.slice(7)
					const FileOutputStream = plus.android.importClass('java.io.FileOutputStream')
					const Base64 = plus.android.importClass('android.util.Base64')
					const fos = new FileOutputStream(absPath)
					try {
						fos.write(Base64.decode(base64Data, 2))
						fos.flush()
					} finally {
						fos.close()
					}
					resolve({ fullPath: entry.fullPath, absPath })
				} catch (err) {
					reject(new Error('写入文件失败：' + (err && err.message ? err.message : String(err))))
				}
			}, (err) => {
				reject(new Error('创建文件失败：' + (err && err.message ? err.message : '目录不可写')))
			})
		}, (err) => {
			reject(new Error('无法访问应用文档目录：' + (err && err.message ? err.message : '权限受限')))
		})
	})
}

// App 端通过系统文件选择器（ACTION_OPEN_DOCUMENT）选择表格并读取字节，返回 Promise<{ name, uint8 } | null>
export function pickExcelFileNative() {
	return new Promise((resolve, reject) => {
		// #ifdef APP-PLUS
		try {
			const main = plus.android.runtimeMainActivity()
			if (!main) {
				reject(new Error('无法获取应用 Activity 实例'))
				return
			}
			const Intent = plus.android.importClass('android.content.Intent')
			const intent = new Intent(Intent.ACTION_OPEN_DOCUMENT || 'android.intent.action.OPEN_DOCUMENT')
			intent.addCategory(Intent.CATEGORY_OPENABLE || 'android.intent.category.OPENABLE')
			intent.setType('*/*')
			intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)

			const requestCode = 0x5844
			const previousHandler = main.onActivityResult
			let settled = false

			const cleanup = () => {
				try {
					main.onActivityResult = previousHandler || null
				} catch (e) {
					try { main.onActivityResult = previousHandler } catch (err) {}
				}
			}
			const finishResolve = (value) => {
				if (settled) return
				settled = true
				cleanup()
				resolve(value)
			}
			const finishReject = (err) => {
				if (settled) return
				settled = true
				cleanup()
				reject(err instanceof Error ? err : new Error(String(err || '选择文件失败')))
			}

			main.onActivityResult = function (currentRequestCode, resultCode, data) {
				if (currentRequestCode !== requestCode) {
					if (typeof previousHandler === 'function') {
						try { previousHandler(currentRequestCode, resultCode, data) } catch (e) {}
					}
					return
				}
				// 立即释放回调回到主线程，再把文件读取放到下一个事件循环执行
				setTimeout(() => {
					try {
						if (resultCode === 0 || !data) {
							finishResolve(null) // 用户主动取消选择
							return
						}
						const uri = plus.android.invoke(data, 'getData')
						if (!uri) {
							finishReject(new Error('未获取到所选文件地址'))
							return
						}
						const resolver = plus.android.invoke(main, 'getContentResolver')
						if (!resolver) {
							finishReject(new Error('无法访问系统文件服务'))
							return
						}
						let fileName = ''
						try {
							const cursor = plus.android.invoke(resolver, 'query', uri, null, null, null, null)
							if (cursor) {
								try {
									if (plus.android.invoke(cursor, 'moveToFirst')) {
										const idx = plus.android.invoke(cursor, 'getColumnIndex', '_display_name')
										if (idx >= 0) {
											const val = plus.android.invoke(cursor, 'getString', idx)
											if (val) fileName = String(val)
										}
									}
								} finally {
									plus.android.invoke(cursor, 'close')
								}
							}
						} catch (e) {}
						if (!fileName || fileName === 'undefined') fileName = '课表导入.xlsx'

						const inputStream = plus.android.invoke(resolver, 'openInputStream', uri)
						if (!inputStream) {
							finishReject(new Error('无法打开该文件，文件可能已被移动或删除'))
							return
						}
						try {
							const ByteArrayOutputStream = plus.android.importClass('java.io.ByteArrayOutputStream')
							const baos = new ByteArrayOutputStream()
							const JavaArray = plus.android.importClass('java.lang.reflect.Array')
							const Byte = plus.android.importClass('java.lang.Byte')
							const byteType = Byte.TYPE || plus.android.getAttribute(Byte, 'TYPE')
							const buffer = plus.android.invoke(JavaArray, 'newInstance', byteType, 8192)
							let readLen = 0
							let guard = 0
							while ((readLen = plus.android.invoke(inputStream, 'read', buffer)) > 0) {
								plus.android.invoke(baos, 'write', buffer, 0, readLen)
								if (++guard > 2560) throw new Error('文件超过 20MB 大小限制')
							}
							const rawBytes = plus.android.invoke(baos, 'toByteArray')
							const Base64 = plus.android.importClass('android.util.Base64')
							const b64 = String(plus.android.invoke(Base64, 'encodeToString', rawBytes, 2) || '')
							const uint8 = base64ToUint8(b64)
							if (!uint8.length) {
								finishReject(new Error('所选文件内容为空'))
								return
							}
							finishResolve({ name: fileName, uint8 })
						} finally {
							try { plus.android.invoke(inputStream, 'close') } catch (e) {}
						}
					} catch (err) {
						finishReject(err)
					}
				}, 0)
			}

			main.startActivityForResult(intent, requestCode)
		} catch (err) {
			// 兜底回退 ACTION_GET_CONTENT
			reject(new Error('无法打开系统文件选择器：' + (err && err.message ? err.message : String(err))))
		}
		return
		// #endif

		reject(new Error('当前环境不支持原生文件选择'))
	})
}

// 跨端导出 Uint8Array 文件（App 写私有文档目录并弹窗打开，H5 走浏览器下载）
export async function exportUint8File(uint8OrArrayBuffer, fileName, mimeType = 'application/octet-stream') {
	const bytes = uint8OrArrayBuffer instanceof Uint8Array ? uint8OrArrayBuffer : new Uint8Array(uint8OrArrayBuffer)
	const safeName = sanitizeFileName(fileName)

	// #ifdef APP-PLUS
	const base64 = uint8ToBase64(bytes)
	const saved = await writeBase64ToPrivateDoc(base64, safeName)
	uni.showModal({
		title: '导出成功',
		content: `文件已保存：\n${safeName}\n\n点击「打开文件」可选择 WPS / 日历等应用直接打开或分享。`,
		confirmText: '打开文件',
		cancelText: '完成',
		success: (res) => {
			if (res.confirm) {
				plus.runtime.openFile(saved.fullPath, {}, () => {
					uni.showToast({ title: '已保存，可在文件管理中搜索文件名打开', icon: 'none', duration: 3000 })
				})
			}
		}
	})
	return true
	// #endif

	// #ifndef APP-PLUS
	if (typeof Blob !== 'undefined' && typeof document !== 'undefined' && typeof URL !== 'undefined') {
		const blob = new Blob([bytes], { type: mimeType })
		const url = URL.createObjectURL(blob)
		const link = document.createElement('a')
		link.href = url
		link.download = safeName
		document.body.appendChild(link)
		link.click()
		document.body.removeChild(link)
		setTimeout(() => URL.revokeObjectURL(url), 2000)
		return true
	}
	return false
	// #endif
}

export async function exportTextFile(text, fileName, mimeType = 'text/plain;charset=utf-8') {
	return exportUint8File(stringToUtf8(text), fileName, mimeType)
}

// App 端将临时 PNG 图片保存到系统相册；若权限被拒则兜底写入私有文档目录供打开
export function saveImageToAlbumOrDoc(tempFilePath, fileName = '课表海报.png') {
	return new Promise((resolve, reject) => {
		// #ifdef APP-PLUS
		uni.saveImageToPhotosAlbum({
			filePath: tempFilePath,
			success: () => {
				uni.showToast({ title: '已保存到相册', icon: 'success', duration: 2000 })
				resolve('album')
			},
			fail: (err) => {
				// 相册权限拒绝或保存失败时兜底写入 _doc 目录
				try {
					let srcPath = plus.io.convertLocalFileSystemURL(tempFilePath)
					if (srcPath.startsWith('file://')) srcPath = srcPath.slice(7)
					const FileInputStream = plus.android.importClass('java.io.FileInputStream')
					const ByteArrayOutputStream = plus.android.importClass('java.io.ByteArrayOutputStream')
					const JavaArray = plus.android.importClass('java.lang.reflect.Array')
					const Byte = plus.android.importClass('java.lang.Byte')
					const byteType = Byte.TYPE || plus.android.getAttribute(Byte, 'TYPE')
					const buffer = plus.android.invoke(JavaArray, 'newInstance', byteType, 16384)
					const fis = new FileInputStream(srcPath)
					const baos = new ByteArrayOutputStream()
					try {
						let len = 0
						while ((len = plus.android.invoke(fis, 'read', buffer)) > 0) {
							plus.android.invoke(baos, 'write', buffer, 0, len)
						}
					} finally {
						fis.close()
					}
					const rawBytes = plus.android.invoke(baos, 'toByteArray')
					const Base64 = plus.android.importClass('android.util.Base64')
					const b64 = String(plus.android.invoke(Base64, 'encodeToString', rawBytes, 2) || '')
					const safeName = sanitizeFileName(fileName)
					writeBase64ToPrivateDoc(b64, safeName).then((saved) => {
						uni.showModal({
							title: '已保存海报文件',
							content: '相册权限未开启，图片已保存为 PNG 文件。可点击「打开文件」预览后分享或保存。',
							confirmText: '打开文件',
							cancelText: '完成',
							success: (r) => {
								if (r.confirm) plus.runtime.openFile(saved.fullPath, {}, () => {})
							}
						})
						resolve('doc')
					}).catch((e2) => reject(new Error('保存失败：' + (e2.message || String(e2)))))
				} catch (e) {
					reject(new Error('相册权限未授予，且本地保存失败：' + (err && err.errMsg ? err.errMsg : '请在系统设置允许保存图片')))
				}
			}
		})
		return
		// #endif
		reject(new Error('当前平台请使用浏览器下载'))
	})
}

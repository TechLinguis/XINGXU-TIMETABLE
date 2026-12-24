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

// 把 Base64 DataURL（或纯 Base64 字符串）解码为 Uint8Array
function decodeBase64Payload(result) {
	if (!result) return new Uint8Array(0)
	let str = String(result)
	const commaIdx = str.indexOf(',')
	if (str.slice(0, Math.min(commaIdx === -1 ? 0 : commaIdx, 64)).indexOf('base64') !== -1 && commaIdx > 0) {
		str = str.slice(commaIdx + 1)
	} else if (commaIdx > 0 && str.slice(0, commaIdx).indexOf('data:') === 0) {
		str = str.slice(commaIdx + 1)
	}
	return base64ToUint8(str)
}

// 用 HTML5+ 原生 plus.io.FileReader 读取指定 URL（不经过 JS byte[] 参数传递）
function readUrlViaPlusReader(url, timeoutMs = 5000) {
	return new Promise((resolve) => {
		// #ifdef APP-PLUS
		let done = false
		const finish = (val) => { if (!done) { done = true; clearTimeout(timer); resolve(val) } }
		const timer = setTimeout(() => finish(null), timeoutMs)
		try {
			plus.io.resolveLocalFileSystemURL(url, (entry) => {
				if (!entry || typeof entry.file !== 'function') { finish(null); return }
				entry.file((file) => {
					try {
						if (Number(file.size) === 0) { finish(new Uint8Array(0)); return }
						const reader = new plus.io.FileReader()
						reader.onloadend = (e) => {
							try {
								const u8 = decodeBase64Payload(e && e.target && e.target.result)
								finish(u8 && u8.length ? u8 : null)
							} catch (err) { finish(null) }
						}
						reader.onerror = () => finish(null)
						reader.readAsDataURL(file)
					} catch (err) { finish(null) }
				}, () => finish(null))
			}, () => finish(null))
		} catch (err) { finish(null) }
		return
		// #endif
		resolve(null)
	})
}

// 方式一：DCloud 原生 IO 工具类在 Java 层一次性读取 InputStream，再用原生 Base64 转字符串
function readStreamViaIOUtil(inputStream) {
	// #ifdef APP-PLUS
	try {
		if (!inputStream) return null
		const IOUtil = plus.android.importClass('io.dcloud.util.IOUtil')
		if (!IOUtil) return null
		const rawBytes = plus.android.invoke(IOUtil, 'getBytes', inputStream)
		if (!rawBytes) return null
		const len = Number(plus.android.getAttribute(rawBytes, 'length') || 0)
		if (!(len > 0)) return null
		const Base64 = plus.android.importClass('android.util.Base64')
		const b64 = plus.android.invoke(Base64, 'encodeToString', rawBytes, 2)
		if (!b64) return null
		const u8 = base64ToUint8(String(b64))
		return u8.length ? u8 : null
	} catch (e) {
		return null
	}
	// #endif
	return null
}

// 把指定 _doc 相对文件名对应的沙箱本地文件读成字节（供缓存文件读取）
function readSandboxDocFileBytes(relName) {
	return new Promise((resolve) => {
		plus.io.requestFileSystem(plus.io.PRIVATE_DOC, (fs) => {
			fs.root.getFile(relName, { create: false }, (entry) => {
				entry.file((file) => {
					const reader = new plus.io.FileReader()
					reader.onloadend = (e) => {
						const u8 = decodeBase64Payload(e && e.target && e.target.result)
						resolve(u8 && u8.length ? u8 : null)
					}
					reader.onerror = () => resolve(null)
					reader.readAsDataURL(file)
				}, () => resolve(null))
			}, () => resolve(null))
		}, () => resolve(null))
	})
}

// 方式二：Java NIO Channels + FileChannel.transferFrom 将 content:// 流复制到 _doc 私有缓存（只传 Java 对象与数字，不碰 byte[] 参数）
async function readStreamViaChannelCopy(inputStream, fileName) {
	// #ifdef APP-PLUS
	if (!inputStream) return null
	let fos = null
	let srcChannel = null
	let dstChannel = null
	let localAbsPath = ''
	const tempName = `import-tmp-${Date.now()}.bin`
	try {
		const fsRootAbs = await new Promise((resolve) => {
			plus.io.requestFileSystem(plus.io.PRIVATE_DOC, (fs) => {
				const p = plus.io.convertLocalFileSystemURL(fs.root.fullPath)
				resolve(String(p).replace(/^file:\/\//, ''))
			}, () => resolve(''))
		})
		if (!fsRootAbs) return null
		localAbsPath = fsRootAbs.replace(/\/+$/, '') + '/' + tempName

		const FileOutputStream = plus.android.importClass('java.io.FileOutputStream')
		const Channels = plus.android.importClass('java.nio.channels.Channels')
		fos = new FileOutputStream(localAbsPath)
		dstChannel = plus.android.invoke(fos, 'getChannel')
		srcChannel = plus.android.invoke(Channels, 'newChannel', inputStream)
		if (!srcChannel || !dstChannel) return null

		let pos = 0
		const chunkSize = 262144 // 256KB 每次原生块复制
		const maxBytes = 20 * 1024 * 1024
		while (pos < maxBytes) {
			let n = plus.android.invoke(dstChannel, 'transferFrom', srcChannel, pos, chunkSize)
			if (typeof n !== 'number') {
				// 兼容部分机型需 Long 装箱对象匹配 (ReadableByteChannel, long, long) 重载
				const LongCls = plus.android.importClass('java.lang.Long')
				n = plus.android.invoke(dstChannel, 'transferFrom', srcChannel, plus.android.newObject('java.lang.Long', pos), plus.android.newObject('java.lang.Long', chunkSize))
				if (typeof n !== 'number') break
			}
			if (!(n > 0)) break
			pos += n
		}
		try { plus.android.invoke(dstChannel, 'close') } catch (e) {}
		try { fos.close() } catch (e) {}
		dstChannel = null
		fos = null

		if (pos <= 0) return null
		return await readSandboxDocFileBytes(tempName)
	} catch (e) {
		return null
	} finally {
		try { if (dstChannel) plus.android.invoke(dstChannel, 'close') } catch (e) {}
		try { if (fos) fos.close() } catch (e) {}
		try { if (srcChannel) plus.android.invoke(srcChannel, 'close') } catch (e) {}
		// 清理缓存临时文件
		if (localAbsPath) {
			try {
				const File = plus.android.importClass('java.io.File')
				const f = new File(localAbsPath)
				plus.android.invoke(f, 'delete')
			} catch (e) {}
		}
	}
	// #endif
	return null
}

// 方式三：无参 inputStream.read() 逐字节保底（不依赖任何数组参数，限 2MB 内并定时让出主线程）
async function readStreamByteByByte(inputStream, maxBytes = 2 * 1024 * 1024) {
	// #ifdef APP-PLUS
	if (!inputStream) return null
	try {
		const out = new Uint8Array(maxBytes)
		let i = 0
		while (i < maxBytes) {
			const b = plus.android.invoke(inputStream, 'read')
			if (typeof b !== 'number' || b < 0) break
			out[i++] = b & 255
			if (i % 16384 === 0) await new Promise((r) => setTimeout(r, 0))
		}
		if (!i) return null
		return out.slice(0, i)
	} catch (e) {
		return null
	}
	// #endif
	return null
}

// 统一入口：打开输入流并多级降级读取为 Uint8Array（彻底规避 Native.js 不支持传 byte[] 参数的限制）
async function readUriBytesWithFallback(uri, fileName, resolver) {
	const uriStr = String(plus.android.invoke(uri, 'toString') || '')
	const diag = []

	// 方案 A：HTML5+ 原生 FileReader 直接解析 URI（对 content:// 支持因机型而异，3.5s 超时即降级）
	if (uriStr) {
		const u8a = await readUrlViaPlusReader(uriStr, 3500)
		if (u8a && u8a.length) return u8a
		diag.push('原生直读未命中')
	}

	// 方案 B：DCloud 原生 IOUtil.getBytes 在 Java 层读取完整字节数组
	let inputStream = null
	try {
		inputStream = plus.android.invoke(resolver, 'openInputStream', uri)
	} catch (e) {}

	if (inputStream) {
		const u8b = readStreamViaIOUtil(inputStream)
		if (u8b && u8b.length) {
			try { plus.android.invoke(inputStream, 'close') } catch (e) {}
			return u8b
		}
		diag.push('IOUtil未返回')

		// 方案 C：NIO 通道复制到私有缓存后用原生 FileReader 读取（注意若 B 已消费部分流则重新打开新流）
		let streamC = null
		try { streamC = plus.android.invoke(resolver, 'openInputStream', uri) } catch (e) {}
		if (streamC) {
			try {
				const u8c = await readStreamViaChannelCopy(streamC, fileName)
				if (u8c && u8c.length) {
					try { plus.android.invoke(inputStream, 'close') } catch (e) {}
					return u8c
				}
			} catch (e) {} finally {
				try { plus.android.invoke(streamC, 'close') } catch (e) {}
			}
		}
		diag.push('通道复制未返回')

		// 方案 D：无参单字节保底（重新打开流，确保从头读取）
		let streamD = null
		try { streamD = plus.android.invoke(resolver, 'openInputStream', uri) } catch (e) {}
		if (streamD) {
			try {
				const u8d = await readStreamByteByByte(streamD, 2 * 1024 * 1024)
				try { plus.android.invoke(inputStream, 'close') } catch (e) {}
				if (u8d && u8d.length) return u8d
			} catch (e) {} finally {
				try { plus.android.invoke(streamD, 'close') } catch (e) {}
			}
		}
		try { plus.android.invoke(inputStream, 'close') } catch (e) {}
	} else {
		diag.push('无法重新打开输入流')
	}
	throw new Error(`文件读取失败（${diag.join(' / ')}）。请尝试把文件先保存到手机「下载」目录，或复制进 App 文档目录后再导入。`)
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

						readUriBytesWithFallback(uri, fileName, resolver)
							.then((uint8) => {
								if (!uint8 || !uint8.length) {
									finishReject(new Error('读取到的文件内容为空，请确认该文件不是空文件，或换「文件管理」中的文件重试'))
									return
								}
								finishResolve({ name: fileName, uint8 })
							})
							.catch((err) => finishReject(err))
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
				// 相册权限拒绝或保存失败时兜底写入 _doc 目录（用原生 FileReader 读临时图，避免 byte[] 数组参数）
				try {
					let srcPath = plus.io.convertLocalFileSystemURL(tempFilePath)
					const srcUrl = srcPath.startsWith('file://') ? srcPath : 'file://' + srcPath
					readUrlViaPlusReader(srcUrl, 6000).then(async (u8) => {
						if (!u8 || !u8.length) throw new Error('读取生成的海报图片失败')
						const b64 = uint8ToBase64(u8)
						const safeName = sanitizeFileName(fileName)
						const saved = await writeBase64ToPrivateDoc(b64, safeName)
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
					}).catch((e2) => reject(new Error('保存失败：' + (e2 && e2.message ? e2.message : String(e2)))))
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

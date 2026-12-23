import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// 生成 HBuilderX「Android 启动界面设置 -> 自定义启动图」所需的三档标准 PNG
// 不依赖第三方 npm 包，调用本机 Chrome / Edge 无头模式按精确尺寸矢量渲染
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const outDir = path.join(rootDir, 'unpackage', 'splash')
fs.mkdirSync(outDir, { recursive: true })

const logoSvg = fs.readFileSync(path.join(rootDir, 'static', 'app-logo.svg'), 'utf8')
const logoDataUri = 'data:image/svg+xml;base64,' + Buffer.from(logoSvg).toString('base64')

// 使用思源黑体（Noto Sans SC）子集 XingXu Sans SC（SIL Open Font License 1.1，免费可商用）
// 许可证全文见 static/fonts/OFL-NotoSansSC.txt
const fontFaceCss = [500, 700, 900].map((weight) => {
	const b64 = fs.readFileSync(path.join(rootDir, 'static', 'fonts', `xingxu-sans-sc-${weight}.woff2`)).toString('base64')
	return `@font-face{font-family:'XingXu Sans SC';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`
}).join('\n')

function buildSplashSvg(W, H) {
	const s = W / 1080
	const logoSize = 248 * s
	const logoX = (W - logoSize) / 2
	const cy = H * 0.445
	const logoY = cy - logoSize / 2 - 22 * s
	const titleY = logoY + logoSize + 128 * s
	const engY = titleY + 64 * s
	const barY = engY + 28 * s
	const sloganY = barY + 76 * s

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
	<defs>
		<pattern id="bgGrid" width="${44 * s}" height="${44 * s}" patternUnits="userSpaceOnUse">
			<path d="M${44 * s} 0H0V${44 * s}" fill="none" stroke="#172033" stroke-opacity="0.07" stroke-width="${2 * s}"/>
		</pattern>
		<pattern id="checker" width="${24 * s}" height="${24 * s}" patternUnits="userSpaceOnUse">
			<rect width="${24 * s}" height="${24 * s}" fill="#FFFDF8"/>
			<rect width="${12 * s}" height="${12 * s}" fill="#172033"/>
			<rect x="${12 * s}" y="${12 * s}" width="${12 * s}" height="${12 * s}" fill="#172033"/>
		</pattern>
	</defs>
	<rect width="${W}" height="${H}" fill="#F4F0E6"/>
	<rect width="${W}" height="${H}" fill="url(#bgGrid)"/>

	<!-- 边缘几何装饰（置于四周边缘，避开中心拉伸敏感区） -->
	<circle cx="${W - 14 * s}" cy="${220 * s}" r="${142 * s}" fill="#D5F552" stroke="#172033" stroke-width="${6 * s}"/>
	<circle cx="${20 * s}" cy="${H * 0.37}" r="${112 * s}" fill="#FF5A36" stroke="#172033" stroke-width="${6 * s}"/>
	<g transform="translate(${W - 108 * s}, ${H * 0.73}) rotate(-14)">
		<rect width="${84 * s}" height="${84 * s}" rx="${14 * s}" fill="url(#checker)" stroke="#172033" stroke-width="${4 * s}"/>
	</g>
	<g transform="translate(${44 * s}, ${H - 260 * s}) rotate(20)">
		<rect width="${86 * s}" height="${86 * s}" rx="${16 * s}" fill="#2D4CFF" stroke="#172033" stroke-width="${4 * s}"/>
	</g>

	<!-- 中心品牌徽标（硬投影 + 原创星形图标） -->
	<rect x="${logoX + 12 * s}" y="${logoY + 14 * s}" width="${logoSize}" height="${logoSize}" rx="${48 * s}" fill="#172033"/>
	<image href="${logoDataUri}" x="${logoX}" y="${logoY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet"/>

	<!-- 中文主品牌名 -->
	<text x="${W / 2}" y="${titleY}" text-anchor="middle" font-family="XingXu Sans SC" font-size="${110 * s}" font-weight="900" fill="#172033" letter-spacing="${6 * s}">星序课表</text>

	<!-- 英文副标 -->
	<text x="${W / 2 + 4 * s}" y="${engY}" text-anchor="middle" font-family="XingXu Sans SC" font-size="${27 * s}" font-weight="700" fill="#2D4CFF" letter-spacing="${7 * s}">XINGXU TIMETABLE</text>

	<!-- 荧光绿装饰底线 -->
	<rect x="${W / 2 - 78 * s}" y="${barY}" width="${156 * s}" height="${13 * s}" rx="${6.5 * s}" fill="#D5F552" stroke="#172033" stroke-width="${2.5 * s}"/>

	<!-- 品牌标语 -->
	<text x="${W / 2 + 1 * s}" y="${sloganY}" text-anchor="middle" font-family="XingXu Sans SC" font-size="${34 * s}" font-weight="500" fill="#4B5568" letter-spacing="${3 * s}">知时而行，星序井然。</text>

	<!-- 底部出品信息（不使用假进度条） -->
	<g transform="translate(${W / 2 - 64 * s}, ${H - 172 * s})">
		<rect x="0" y="0" width="${22 * s}" height="${22 * s}" rx="${5 * s}" fill="#2D4CFF" stroke="#172033" stroke-width="${2 * s}"/>
		<rect x="${44 * s}" y="0" width="${22 * s}" height="${22 * s}" rx="${5 * s}" fill="#D5F552" stroke="#172033" stroke-width="${2 * s}"/>
		<rect x="${88 * s}" y="0" width="${22 * s}" height="${22 * s}" rx="${5 * s}" fill="#FF5A36" stroke="#172033" stroke-width="${2 * s}"/>
	</g>
	<text x="${W / 2 + 1 * s}" y="${H - 98 * s}" text-anchor="middle" font-family="XingXu Sans SC" font-size="${27 * s}" font-weight="700" fill="#556074" letter-spacing="${3 * s}">科技语者  出品</text>
</svg>`
}

const browserCandidates = [
	process.env.CHROME_PATH,
	'C:/Program Files/Google/Chrome/Application/chrome.exe',
	'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
	'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
	'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
].filter(Boolean)

const browser = browserCandidates.find((p) => fs.existsSync(p))
if (!browser) {
	console.error('未找到 Chrome 或 Edge 浏览器，请设置环境变量 CHROME_PATH 指向浏览器可执行文件后重试。')
	process.exit(1)
}

const targets = [
	{ key: 'hdpi', width: 480, height: 762 },
	{ key: 'xhdpi', width: 720, height: 1242 },
	{ key: 'xxhdpi', width: 1080, height: 1882 }
]

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xingxu-splash-'))

for (const item of targets) {
	const htmlPath = path.join(tempDir, `splash-${item.key}.html`)
	const outPath = path.join(outDir, `splash-${item.key}.png`)
	const svg = buildSplashSvg(item.width, item.height)
	const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontFaceCss}\nhtml,body{margin:0;padding:0;width:${item.width}px;height:${item.height}px;overflow:hidden;background:#F4F0E6;}svg{display:block;}text{font-family:'XingXu Sans SC' !important;}</style></head><body>${svg}</body></html>`
	fs.writeFileSync(htmlPath, html, 'utf8')

	execFileSync(browser, [
		'--headless',
		'--disable-gpu',
		'--hide-scrollbars',
		'--allow-file-access-from-files',
		'--force-device-scale-factor=1',
		'--virtual-time-budget=10000',
		`--window-size=${item.width},${item.height}`,
		`--screenshot=${outPath}`,
		`file://${htmlPath.replace(/\\/g, '/')}`
	], { stdio: 'pipe' })

	// 校验 PNG 魔数与 IHDR 精确宽高
	const buf = fs.readFileSync(outPath)
	const width = buf.readUInt32BE(16)
	const height = buf.readUInt32BE(20)
	if (buf[0] !== 0x89 || width !== item.width || height !== item.height) {
		throw new Error(`${item.key} 生成尺寸异常：实际 ${width}x${height}，期望 ${item.width}x${item.height}`)
	}
	console.log(`Generated ${path.relative(rootDir, outPath)} (${width}x${height}, ${buf.length} bytes)`)
}

fs.rmSync(tempDir, { recursive: true, force: true })

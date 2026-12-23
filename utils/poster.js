import {
	COURSE_COLORS,
	SECTIONS,
	DAY_SHORT_LABELS,
	getColorTheme,
	getCourseTimes,
	getWeekDates,
	isCourseInWeek,
	normalizeSectionTimes,
	DAY_FULL_NAMES,
	formatMonthDay
} from './timetable.js'

const INK = '#172033'
const PAPER = '#FFFDF8'

function esc(value) {
	return String(value == null ? '' : value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
}

// 估算文本像素宽度（中文全角按 1em，数字/字母按 0.56em），确保不溢出
function estimateWidth(text, fontSize) {
	let units = 0
	for (const ch of String(text)) {
		units += /[\u0000-\u00ff]/.test(ch) ? 0.56 : 1
	}
	return units * fontSize
}

function fitFontSize(text, baseSize, minSize, maxWidth) {
	let size = baseSize
	while (size > minSize && estimateWidth(text, size) > maxWidth) size -= 0.5
	return size
}

function fitEllipsis(text, fontSize, maxWidth) {
	const str = String(text || '')
	if (estimateWidth(str, fontSize) <= maxWidth) return str
	let out = ''
	for (const ch of str) {
		if (estimateWidth(out + ch + '…', fontSize) > maxWidth) break
		out += ch
	}
	return out + '…'
}

/**
 * 中文课程名智能两行断行：
 * 1. 括号后缀整体保留，如「高等数学」/「（上）」
 * 2. 常见连接词「与/和」拆开，如「数据结构」/「算法」、「概率论」/「数理统计」
 * 3. 常见课程后缀词前置拆分，如「大学物理」/「实验」
 * 4. 兜底均衡两行切分，避开括号闭合/开头等问题
 */
export function splitCourseTitle(rawName, maxChars = 5) {
	const name = String(rawName || '').replace(/\s+/g, '').trim()
	if (!name) return ['未命名']
	if (name.length <= maxChars) return [name]

	// 1. 括号后缀单独成行
	const bracketMatch = name.match(/^(.+?)(（[^）]+）|\([^)]+\))$/)
	if (bracketMatch) {
		const core = bracketMatch[1]
		const suffix = bracketMatch[2]
		if (core.length <= maxChars && suffix.length <= maxChars + 1) return [core, suffix]
	}

	// 2. 连接词拆分（去掉连接词让两行都是完整词组）
	for (const sep of ['与', '和']) {
		const idx = name.indexOf(sep)
		if (idx >= 2) {
			const left = name.slice(0, idx)
			const right = name.slice(idx + 1)
			if (left.length <= maxChars && right.length >= 2 && right.length <= maxChars + 1) {
				return [left, right]
			}
		}
	}

	// 3. 常见后缀词拆分
	const suffixes = ['实验', '导论', '原理', '概论', '基础', '写作', '鉴赏', '实践', '设计', '实训', '专项', '专题', '程序设计', '开发', '统计', '物理', '英语']
	for (const suffix of suffixes) {
		if (name.endsWith(suffix) && name.length > suffix.length) {
			const left = name.slice(0, name.length - suffix.length)
			if (left.length >= 2 && left.length <= maxChars + 1) return [left, suffix]
		}
	}

	// 4. 均衡切分，选择不别扭的断点
	let best = null
	for (let i = 1; i < name.length; i++) {
		const a = name.slice(0, i)
		const b = name.slice(i)
		if (a.length > maxChars + 1 || b.length > maxChars + 1) continue
		let score = Math.abs(a.length - b.length) * 1.5
		if (/^[）),，、。.]/.test(b)) score += 50
		if (/[（(]$/.test(a)) score += 50
		if (/^[的了与和及]$/.test(b[0])) score += 4
		if (b.length > maxChars) score += 3
		if (a.length > maxChars) score += 3
		if (!best || score < best.score) best = { lines: [a, b], score }
	}
	if (best) return best.lines
	return [fitEllipsis(name, 20, maxChars * 21), '']
}

function compactRoom(room) {
	return String(room || '待定').replace(/\s+/g, '').replace(/教学楼/g, '教')
}

function renderCourseTile(course, x, y, w, h) {
	const theme = getColorTheme(course.color)
	const innerLeft = x + 17
	const availW = w - 25
	const out = []

	// 硬投影 + 主卡片
	out.push(`<rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="13" fill="${INK}"/>`)
	out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="13" fill="${theme.bg}" stroke="${INK}" stroke-width="2"/>`)
	// 左上角短色条代替整条左边框，节省横向空间
	out.push(`<rect x="${x + 15}" y="${y + 12}" width="26" height="5" rx="2.5" fill="${theme.accent}"/>`)

	if (h < 112) {
		// 单节紧凑卡：最多两行标题 + 简短地点
		const lines = splitCourseTitle(course.name, 5)
		const fontSize = fitFontSize(lines[0], 18, 15, availW)
		if (lines.length === 1) {
			out.push(`<text x="${innerLeft}" y="${y + 38}" font-size="${fontSize}" font-weight="800" fill="${INK}">${esc(fitEllipsis(lines[0], fontSize, availW))}</text>`)
			const roomFont = fitFontSize(compactRoom(course.room), 14, 11, availW)
			out.push(`<text x="${innerLeft}" y="${y + 66}" font-size="${roomFont}" font-weight="600" fill="#4B5568">${esc(fitEllipsis(compactRoom(course.room), roomFont, availW))}</text>`)
		} else {
			const f1 = fitFontSize(lines[0], 18, 14, availW)
			const f2 = fitFontSize(lines[1], 18, 14, availW)
			out.push(`<text x="${innerLeft}" y="${y + 36}" font-size="${f1}" font-weight="800" fill="${INK}">${esc(lines[0])}</text>`)
			out.push(`<text x="${innerLeft}" y="${y + 60}" font-size="${f2}" font-weight="800" fill="${INK}">${esc(lines[1])}</text>`)
		}
		return out.join('')
	}

	// 双节及以上课程卡：标题（最多2行） → 教室 → 教师，固定节奏不贴底
	const lines = splitCourseTitle(course.name, 5).slice(0, 2)
	const maxLen = Math.max(...lines.map((l) => l.length))
	const baseFont = maxLen >= 5 ? 19 : 21
	const titleSize = fitFontSize(lines.join(''), baseFont, 16, availW * Math.min(lines.length, 2) / Math.max(1, lines.length))
	// 分别保证每行不超宽
	const sizes = lines.map((line) => fitFontSize(line, titleSize, 15, availW))
	const firstY = y + 42
	const lineGap = 27
	lines.forEach((line, idx) => {
		out.push(`<text x="${innerLeft}" y="${firstY + idx * lineGap}" font-size="${sizes[idx]}" font-weight="800" fill="${INK}">${esc(line)}</text>`)
	})

	const lastTitleY = firstY + (lines.length - 1) * lineGap
	const roomY = lastTitleY + 32
	if (roomY + 44 < y + h) {
		const room = compactRoom(course.room)
		const roomFont = fitFontSize(room, 15, 12, availW)
		out.push(`<text x="${innerLeft}" y="${roomY}" font-size="${roomFont}" font-weight="700" fill="#344054">${esc(fitEllipsis(room, roomFont, availW))}</text>`)
		// 教师行仅在空间充足时显示
		if (roomY + 30 < y + h - 6 && course.teacher) {
			const teacherFont = fitFontSize(course.teacher, 14, 11, availW)
			out.push(`<text x="${innerLeft}" y="${roomY + 25}" font-size="${teacherFont}" font-weight="500" fill="#667085">${esc(fitEllipsis(course.teacher, teacherFont, availW))}</text>`)
		}
	} else {
		const roomFont = fitFontSize(compactRoom(course.room), 14, 11, availW)
		out.push(`<text x="${innerLeft}" y="${roomY}" font-size="${roomFont}" font-weight="600" fill="#4B5568">${esc(fitEllipsis(compactRoom(course.room), roomFont, availW))}</text>`)
	}

	// 单双周或特殊周次小标签
	if (course.weekType === 'odd' || course.weekType === 'even') {
		const tag = course.weekType === 'odd' ? '单周' : '双周'
		if (y + h - 34 > roomY + 38) {
			out.push(`<rect x="${innerLeft}" y="${y + h - 30}" width="44" height="21" rx="6" fill="${INK}" fill-opacity="0.1"/>`)
			out.push(`<text x="${innerLeft + 22}" y="${y + h - 15}" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}">${tag}</text>`)
		}
	}
	return out.join('')
}

function buildWeekPosterBody(courses, term, week, now, sectionTimes = null) {
	const weekDates = getWeekDates(term, week)
	const table = normalizeSectionTimes(sectionTimes)
	const sectionCount = table.length
	const active = courses.filter((c) => isCourseInWeek(c, week) && Number(c.startSection) <= sectionCount)
	const cardX = 40
	const cardY = 330
	const cardW = 1000
	const cardH = 1492
	const rowH = sectionCount <= 8 ? 100 : 88
	const gridTop = cardY + 206
	const gridBottom = gridTop + rowH * sectionCount
	const gutterW = 62
	const gridInnerLeft = cardX + 24
	const gridInnerRight = cardX + cardW - 24
	const colW = (cardW - 48 - gutterW) / 7

	let html = ''
	// 卡片标题栏
	html += `<text x="${cardX + 30}" y="${cardY + 64}" font-size="31" font-weight="900" fill="${INK}">${esc(term.name)} · 第${week}周</text>`
	html += `<text x="${cardX + cardW - 30}" y="${cardY + 64}" text-anchor="end" font-size="23" font-weight="600" fill="#667085">${formatMonthDay(weekDates[0])} – ${formatMonthDay(weekDates[6])}</text>`
	html += `<line x1="${cardX + 26}" x2="${cardX + cardW - 26}" y1="${cardY + 92}" y2="${cardY + 92}" stroke="${INK}" stroke-width="2.5"/>`

	// 今日高亮列背景
	weekDates.forEach((date, i) => {
		if (date.toDateString() !== now.toDateString()) return
		const colLeft = gridInnerLeft + gutterW + i * colW
		html += `<rect x="${colLeft + 2}" y="${gridTop - 6}" width="${colW - 4}" height="${rowH * sectionCount + 12}" rx="12" fill="#FFD43B" fill-opacity="0.16"/>`
	})

	// 星期与日期表头
	html += `<text x="${gridInnerLeft + gutterW / 2}" y="${cardY + 128}" text-anchor="middle" font-size="17" font-weight="700" fill="#667085">节次</text>`
	for (let i = 0; i < 7; i++) {
		const cx = gridInnerLeft + gutterW + i * colW + colW / 2
		const isToday = weekDates[i].toDateString() === now.toDateString()
		html += `<text x="${cx}" y="${cardY + 128}" text-anchor="middle" font-size="21" font-weight="800" fill="${isToday ? '#2D4CFF' : INK}">周${DAY_SHORT_LABELS[i]}</text>`
		html += `<circle cx="${cx}" cy="${cardY + 168}" r="23" fill="${isToday ? '#FF5A36' : '#F1EDE2'}" stroke="${INK}" stroke-width="${isToday ? 2.5 : 1.5}"/>`
		html += `<text x="${cx}" y="${cardY + 177}" text-anchor="middle" font-size="22" font-weight="800" fill="${isToday ? '#FFFFFF' : INK}">${weekDates[i].getDate()}</text>`
	}

	// 左侧节次与时间列 + 横向分隔线
	for (let r = 0; r < sectionCount; r++) {
		const y = gridTop + r * rowH
		const sec = table[r]
		const cx = gridInnerLeft + gutterW / 2
		html += `<text x="${cx}" y="${y + 34}" text-anchor="middle" font-size="21" font-weight="900" fill="${INK}">${r + 1}</text>`
		html += `<text x="${cx}" y="${y + 57}" text-anchor="middle" font-size="14" font-weight="700" fill="#556074">${sec.start}</text>`
		html += `<text x="${cx}" y="${y + 75}" text-anchor="middle" font-size="12" fill="#98A2B3">${sec.end}</text>`

		const isBlockEnd = r < sectionCount - 1 && (r === 3 || r === 7)
		html += `<line x1="${gridInnerLeft}" x2="${gridInnerRight}" y1="${y + rowH}" y2="${y + rowH}" stroke="${isBlockEnd ? INK : '#DCD7CC'}" stroke-width="${isBlockEnd ? 1.8 : 1.2}" stroke-dasharray="${isBlockEnd ? 'none' : '5 6'}"/>`
	}
	// 时间栏与网格之间竖线
	html += `<line x1="${gridInnerLeft + gutterW - 6}" x2="${gridInnerLeft + gutterW - 6}" y1="${gridTop - 8}" y2="${gridBottom}" stroke="#E4DFD4" stroke-width="2"/>`

	// 课程色块（重叠泳道支持）
	const clustersByDay = {}
	active.forEach((course) => {
		const day = Number(course.day)
		if (!clustersByDay[day]) clustersByDay[day] = []
		clustersByDay[day].push(course)
	})
	Object.entries(clustersByDay).forEach(([dayStr, list]) => {
		const dayIndex = Number(dayStr) - 1
		list.sort((a, b) => a.startSection - b.startSection || a.endSection - b.endSection)
		const lanes = []
		const withLane = list.map((course) => {
			let lane = lanes.findIndex((end) => end < Number(course.startSection))
			if (lane === -1) {
				lane = lanes.length
				lanes.push(Number(course.endSection))
			} else lanes[lane] = Number(course.endSection)
			return { course, lane }
		})
		// 同一重叠簇内计算最大泳道数，简单按全列共享 laneCount 保证并排清晰
		const laneCount = Math.max(1, lanes.length)
		const colLeft = gridInnerLeft + gutterW + dayIndex * colW
		withLane.forEach(({ course, lane }) => {
			const tileW = (colW - 8) / laneCount
			const x = colLeft + 4 + lane * tileW
			const clampedEnd = Math.min(sectionCount, Number(course.endSection))
			const y = gridTop + (Number(course.startSection) - 1) * rowH + 4
			const h = (clampedEnd - Number(course.startSection) + 1) * rowH - 8
			html += renderCourseTile(course, x, y, tileW, h)
		})
	})

	// 下方「本周课程与教师」双栏速览表（利用原本空置的下半部分空间）
	const uniqueMap = new Map()
	active.forEach((course) => {
		const key = `${course.name}__${course.teacher || ''}`
		if (!uniqueMap.has(key)) uniqueMap.set(key, course)
	})
	const uniqueCourses = Array.from(uniqueMap.values())

	html += `<line x1="${cardX + 26}" x2="${cardX + cardW - 26}" y1="${gridBottom + 26}" y2="${gridBottom + 26}" stroke="${INK}" stroke-width="2"/>`
	html += `<text x="${cardX + 30}" y="${gridBottom + 70}" font-size="25" font-weight="900" fill="${INK}">本周课程与教师</text>`
	html += `<text x="${cardX + cardW - 30}" y="${gridBottom + 70}" text-anchor="end" font-size="21" font-weight="700" fill="#2D4CFF">共 ${uniqueCourses.length} 门 · ${new Set(active.map((c) => c.name)).size} 科目</text>`

	const rowStep = 36
	const startY = gridBottom + 116
	const maxSlots = Math.max(10, Math.min(24, Math.floor((cardY + cardH - 30 - startY) / rowStep) * 2))
	let itemsToRender = uniqueCourses
	if (uniqueCourses.length > maxSlots) {
		itemsToRender = uniqueCourses.slice(0, maxSlots - 1)
	}
	const colOffset = (cardW - 76) / 2
	for (let idx = 0; idx < itemsToRender.length; idx++) {
		const course = itemsToRender[idx]
		const theme = getColorTheme(course.color)
		const col = idx % 2
		const row = Math.floor(idx / 2)
		const x = cardX + 34 + col * colOffset
		const y = startY + row * rowStep
		html += `<rect x="${x}" y="${y - 16}" width="14" height="14" rx="4" fill="${theme.accent}" stroke="${INK}" stroke-width="1.5"/>`
		const nameFont = fitFontSize(course.name, 20, 16, 262)
		const shownName = fitEllipsis(course.name, nameFont, 262)
		html += `<text x="${x + 24}" y="${y - 1}" font-size="${nameFont}" font-weight="700" fill="${INK}">${esc(shownName)}</text>`
		const teacher = course.teacher || '未填教师'
		const tFont = fitFontSize(teacher, 19, 15, 150)
		html += `<text x="${x + 292}" y="${y - 1}" font-size="${tFont}" font-weight="600" fill="#667085">${esc(fitEllipsis(teacher, tFont, 152))}</text>`
	}
	if (uniqueCourses.length > maxSlots) {
		const idx = itemsToRender.length
		const col = idx % 2
		const row = Math.floor(idx / 2)
		const x = cardX + 34 + col * colOffset
		const y = startY + row * rowStep
		html += `<text x="${x + 24}" y="${y - 1}" font-size="19" font-weight="700" fill="#667085">另有 ${uniqueCourses.length - itemsToRender.length} 门课程详见应用内课表…</text>`
	}

	return html
}

function buildTodayPosterBody(courses, term, now, sectionTimes = null) {
	const day = now.getDay() || 7
	const list = courses
		.filter((c) => Number(c.day) === day)
		.map((course) => ({ course, t: getCourseTimes(course, sectionTimes) }))
		.sort((a, b) => a.t.startMinutes - b.t.startMinutes)
		.map((entry) => entry.course)
	const dateStr = `${now.getMonth() + 1}月${now.getDate()}日`

	let html = ''
	// 上半区概览卡
	html += `<text x="72" y="430" font-size="96" font-weight="900" fill="#FFFFFF">${dateStr}</text>`
	html += `<text x="76" y="486" font-size="30" font-weight="600" fill="#E8ECFF">${DAY_FULL_NAMES[day - 1]} · ${esc(term.name)}</text>`
	html += `<circle cx="916" cy="424" r="88" fill="#D5F552" stroke="${INK}" stroke-width="5"/>`
	html += `<text x="916" y="442" text-anchor="middle" font-size="64" font-weight="900" fill="${INK}">${list.length}</text>`
	html += `<text x="916" y="480" text-anchor="middle" font-size="20" font-weight="700" fill="${INK}">门课程</text>`

	if (!list.length) {
		html += `<rect x="82" y="562" width="940" height="980" rx="42" fill="${INK}"/>`
		html += `<rect x="70" y="548" width="940" height="980" rx="42" fill="${PAPER}" stroke="${INK}" stroke-width="5"/>`
		html += `<circle cx="540" cy="860" r="112" fill="#D5F552" stroke="${INK}" stroke-width="4"/>`
		html += `<text x="540" y="1130" text-anchor="middle" font-size="52" font-weight="900" fill="${INK}">今天没有课</text>`
		html += `<text x="540" y="1196" text-anchor="middle" font-size="28" font-weight="600" fill="#667085">享受自由而充实的闲暇时光</text>`
		return html
	}

	const maxRows = list.length <= 5 ? list.length : 6
	const rowHeight = maxRows <= 5 ? 208 : 170
	const startY = 548
	list.slice(0, maxRows).forEach((course, index) => {
		const theme = getColorTheme(course.color)
		const y = startY + index * (rowHeight + 22)
		const t = getCourseTimes(course, sectionTimes)
		const h = rowHeight
		html += `<rect x="80" y="${y + 12}" width="940" height="${h}" rx="34" fill="${INK}"/>`
		html += `<rect x="70" y="${y}" width="940" height="${h}" rx="34" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`
		// 左侧时间徽章
		html += `<rect x="96" y="${y + 26}" width="164" height="${h - 52}" rx="22" fill="${theme.bg}" stroke="${INK}" stroke-width="2"/>`
		html += `<text x="178" y="${y + 84}" text-anchor="middle" font-size="34" font-weight="900" fill="${INK}">${t.start}</text>`
		html += `<text x="178" y="${y + 124}" text-anchor="middle" font-size="24" font-weight="600" fill="#556074">${t.end}</text>`
		const secText = `第${course.startSection}${course.endSection !== course.startSection ? '-' + course.endSection : ''}节`
		html += `<text x="178" y="${y + h - 36}" text-anchor="middle" font-size="21" font-weight="700" fill="${theme.text}">${secText}</text>`

		const titleSize = fitFontSize(course.name, 38, 28, 600)
		const title = fitEllipsis(course.name, titleSize, 610)
		html += `<text x="292" y="${y + 72}" font-size="${titleSize}" font-weight="900" fill="${INK}">${esc(title)}</text>`
		const roomText = fitEllipsis(`${course.room || '待定教室'}  ·  ${course.teacher || '未填教师'}`, 24, 640)
		html += `<text x="292" y="${y + 122}" font-size="24" font-weight="600" fill="#4B5568">${esc(roomText)}</text>`
	})
	return html
}

export function buildPosterSvg({ mode = 'week', courses = [], term, week = 1, now = new Date(), sectionTimes = null }) {
	const isWeek = mode !== 'today'
	const subtitle = isWeek
		? `${term.name} · 第 ${week} 周课表`
		: `${term.name} · 今日学习日程海报`

	return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
	<defs>
		<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#2D4CFF"/>
			<stop offset="56%" stop-color="#485AF2"/>
			<stop offset="100%" stop-color="#6E56D8"/>
		</linearGradient>
		<pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
			<path d="M44 0H0V44" fill="none" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1.5"/>
		</pattern>
		<pattern id="checker" width="24" height="24" patternUnits="userSpaceOnUse">
			<rect width="24" height="24" fill="#FFFDF8"/>
			<rect width="12" height="12" fill="#172033"/>
			<rect x="12" y="12" width="12" height="12" fill="#172033"/>
		</pattern>
	</defs>
	<rect width="1080" height="1920" fill="url(#bg)"/>
	<rect width="1080" height="1920" fill="url(#grid)"/>

	<!-- 背景几何装饰（避开内容文字区） -->
	<circle cx="976" cy="112" r="136" fill="#D5F552" stroke="${INK}" stroke-width="6"/>
	<circle cx="1002" cy="108" r="170" fill="none" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="2" stroke-dasharray="8 8"/>
	<rect x="-46" y="214" width="96" height="96" rx="20" fill="url(#checker)" stroke="${INK}" stroke-width="4" transform="rotate(-12 0 262)"/>

	<!-- 顶部刊头 -->
	<rect x="64" y="68" width="276" height="62" rx="14" fill="${INK}" stroke="#D5F552" stroke-width="2"/>
	<text x="202" y="109" text-anchor="middle" font-size="28" font-weight="800" fill="#D5F552">✦ 星序课表</text>
	<text x="976" y="123" text-anchor="middle" font-size="25" font-weight="900" fill="${INK}">${esc(term.shortName || term.name)}</text>

	<text x="60" y="222" font-size="90" font-weight="900" fill="#FFFFFF" letter-spacing="2">${isWeek ? '本周课表' : '今日课程'}</text>
	<text x="64" y="282" font-size="30" font-weight="600" fill="#E8ECFF">${esc(subtitle)}</text>

	${isWeek
		? `<rect x="52" y="${330 + 12}" width="1000" height="1492" rx="46" fill="${INK}"/><rect x="40" y="330" width="1000" height="1492" rx="46" fill="${PAPER}" stroke="${INK}" stroke-width="5"/>`
		: ''}

	${isWeek ? buildWeekPosterBody(courses, term, week, now, sectionTimes) : buildTodayPosterBody(courses, term, now, sectionTimes)}

	<!-- 底部品牌落款 -->
	<rect x="390" y="1852" width="300" height="42" rx="21" fill="#FFFFFF" fill-opacity="0.14"/>
	<text x="540" y="1881" text-anchor="middle" font-size="21" font-weight="700" letter-spacing="3" fill="#FFFFFF">XINGXU · 星序课表</text>
</svg>`
}

export function svgToPngBlob(svgString) {
	return new Promise((resolve, reject) => {
		if (typeof document === 'undefined' || typeof Image === 'undefined') {
			reject(new Error('当前环境不支持生成 PNG 图片'))
			return
		}
		const svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString)
		const img = new Image()
		img.onload = () => {
			try {
				const canvas = document.createElement('canvas')
				canvas.width = 1080
				canvas.height = 1920
				const ctx = canvas.getContext('2d')
				ctx.fillStyle = '#2D4CFF'
				ctx.fillRect(0, 0, canvas.width, canvas.height)
				ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
				canvas.toBlob((blob) => {
					if (blob) resolve(blob)
					else reject(new Error('图片编码失败'))
				}, 'image/png')
			} catch (e) {
				reject(e)
			}
		}
		img.onerror = () => reject(new Error('海报绘制失败'))
		img.src = svgUrl
	})
}

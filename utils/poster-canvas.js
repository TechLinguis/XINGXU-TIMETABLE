// 跨端 uni.createCanvasContext 海报绘制器（App 原生 Canvas 可离线绘制并导出 1080×1920 PNG）
import { DAY_SHORT_LABELS, DAY_FULL_NAMES, getColorTheme, getCourseTimes, getWeekDates, isCourseInWeek, formatMonthDay, normalizeSectionTimes, getWeekForDate } from './timetable.js'

export const POSTER_CANVAS_W = 540
export const POSTER_CANVAS_H = 960

const INK = '#172033'
const LIME = '#D5F552'
const BLUE = '#2D4CFF'
const PAPER = '#FFFDF8'

function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1) {
	const radius = Math.min(r, w / 2, h / 2)
	ctx.beginPath()
	ctx.moveTo(x + radius, y)
	ctx.lineTo(x + w - radius, y)
	ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
	ctx.lineTo(x + w, y + h - radius)
	ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
	ctx.lineTo(x + radius, y + h)
	ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
	ctx.lineTo(x, y + radius)
	ctx.quadraticCurveTo(x, y, x + radius, y)
	ctx.closePath()
	if (fill) {
		ctx.setFillStyle(fill)
		ctx.fill()
	}
	if (stroke) {
		ctx.setStrokeStyle(stroke)
		ctx.setLineWidth(lineWidth)
		ctx.stroke()
	}
}

function drawText(ctx, text, x, y, size, color, align = 'left') {
	ctx.setFontSize(Math.round(size))
	ctx.setFillStyle(color)
	ctx.setTextAlign(align)
	ctx.setTextBaseline('top')
	ctx.fillText(String(text == null ? '' : text), x, y)
}

function fitText(str, size, maxW) {
	const s = String(str || '')
	const est = (t) => {
		let w = 0
		for (const ch of t) w += ch.charCodeAt(0) > 255 ? size : size * 0.56
		return w
	}
	if (est(s) <= maxW) return s
	let out = ''
	for (const ch of s) {
		if (est(out + ch + '…') > maxW) return out + '…'
		out += ch
	}
	return out || s.slice(0, 1)
}

// 中文课程名智能断行（最多两行）
function wrapCourseName(name, maxW, fontSize) {
	const s = String(name || '').trim()
	const maxChars = Math.max(3, Math.floor(maxW / fontSize))
	if (s.length <= maxChars) return [s]
	// 优先按括号后缀或连接词断行
	const bracket = s.match(/^(.*?)([（(][^）)]+[）)])$/)
	if (bracket && bracket[1].length <= maxChars && bracket[2].length <= maxChars) {
		return [bracket[1], bracket[2]]
	}
	const conjunction = s.match(/^(.*?)(与|和)(.+)$/)
	if (conjunction && conjunction[1].length <= maxChars && conjunction[3].length <= maxChars) {
		return [conjunction[1], conjunction[3]]
	}
	if (s.length <= maxChars * 2) {
		const cut = Math.min(maxChars, Math.ceil(s.length / 2))
		return [s.slice(0, cut), s.slice(cut)]
	}
	return [s.slice(0, maxChars), s.slice(maxChars, maxChars * 2 - 1) + '…']
}

function drawBackground(ctx) {
	ctx.setFillStyle(BLUE)
	ctx.fillRect(0, 0, POSTER_CANVAS_W, POSTER_CANVAS_H)
	// 蓝图细网格
	ctx.setStrokeStyle('#3B5EFF')
	ctx.setLineWidth(0.6)
	for (let x = 0; x <= POSTER_CANVAS_W; x += 22) {
		ctx.beginPath()
		ctx.moveTo(x, 0)
		ctx.lineTo(x, POSTER_CANVAS_H)
		ctx.stroke()
	}
	for (let y = 0; y <= POSTER_CANVAS_H; y += 22) {
		ctx.beginPath()
		ctx.moveTo(0, y)
		ctx.lineTo(POSTER_CANVAS_W, y)
		ctx.stroke()
	}
	// 装饰几何
	ctx.setFillStyle('#FF5A36')
	ctx.beginPath()
	ctx.arc(8, 210, 46, 0, Math.PI * 2)
	ctx.fill()
	ctx.setStrokeStyle(INK)
	ctx.setLineWidth(3)
	ctx.stroke()

	ctx.setFillStyle(LIME)
	ctx.beginPath()
	ctx.arc(532, 190, 40, 0, Math.PI * 2)
	ctx.fill()
	ctx.stroke()
}

function drawHeader(ctx, { mode, term, week, now }) {
	// 品牌胶囊
	fillRoundRect(ctx, 22, 20, 96, 24, 5, INK, null)
	ctx.setFillStyle(LIME)
	ctx.fillRect(30, 27, 10, 10)
	drawText(ctx, '星序课表', 46, 25, 13, LIME)

	// 右上角学期圆章
	ctx.setFillStyle(LIME)
	ctx.beginPath()
	ctx.arc(492, 40, 28, 0, Math.PI * 2)
	ctx.fill()
	ctx.setStrokeStyle(INK)
	ctx.setLineWidth(2.5)
	ctx.stroke()
	drawText(ctx, fitText(term.shortName || term.name || '', 11, 46), 492, 34, 11, INK, 'center')

	const isWeek = mode === 'week'
	drawText(ctx, isWeek ? '本周课表' : '今日课程', 22, 64, 38, '#FFFFFF')
	const weekDates = getWeekDates(term, week)
	const sub = isWeek
		? `${term.name} · 第 ${week} 周 · ${formatMonthDay(weekDates[0])}–${formatMonthDay(weekDates[6])}`
		: `${now.getMonth() + 1}月${now.getDate()}日 ${DAY_FULL_NAMES[(now.getDay() || 7) - 1]} · ${term.name}`
	drawText(ctx, fitText(sub, 13, 480), 24, 112, 13, '#E4EAFF')
}

function drawWeekBody(ctx, { courses, term, week, now, sectionTimes }) {
	const table = normalizeSectionTimes(sectionTimes)
	const sectionCount = table.length
	const rowH = Math.min(34, 360 / sectionCount)
	const cardX = 20
	const cardY = 142
	const cardW = 500
	const pad = 12
	const gutterW = 30
	const gridLeft = cardX + pad
	const gridRight = cardX + cardW - pad
	const colW = (gridRight - gridLeft - gutterW) / 7
	const headerH = 80
	const gridTop = cardY + headerH
	const gridH = rowH * sectionCount
	const gridBottom = gridTop + gridH

	const active = courses.filter((c) => isCourseInWeek(c, week))
	const uniqueMap = new Map()
	active.forEach((c) => {
		const k = `${c.name}__${c.teacher || ''}`
		if (!uniqueMap.has(k)) uniqueMap.set(k, c)
	})
	const unique = Array.from(uniqueMap.values())
	const summaryMaxRows = Math.max(3, Math.min(12, Math.floor((886 - (gridBottom + 30)) / 15)))
	const itemCount = Math.min(unique.length, summaryMaxRows * 2)
	const summaryRows = Math.ceil(itemCount / 2)
	const summaryH = unique.length ? 34 + summaryRows * 15 + 14 : 34
	const cardH = headerH + gridH + summaryH + 8

	// 卡片硬投影与主体
	fillRoundRect(ctx, cardX + 5, cardY + 6, cardW, cardH, 14, INK, null)
	fillRoundRect(ctx, cardX, cardY, cardW, cardH, 14, PAPER, INK, 2)

	// 卡片标题
	drawText(ctx, fitText(`${term.name} · 第${week}周`, 13, 280), cardX + 16, cardY + 12, 13, INK)
	drawText(ctx, '节次', gridLeft + gutterW / 2, cardY + 40, 9, '#667085', 'center')
	const weekDates = getWeekDates(term, week)
	for (let i = 0; i < 7; i++) {
		const cx = gridLeft + gutterW + i * colW + colW / 2
		const isToday = weekDates[i].toDateString() === now.toDateString()
		if (isToday) {
			fillRoundRect(ctx, cx - colW / 2 + 2, gridTop - 4, colW - 4, gridH + 8, 5, '#FFF4CF', null)
		}
		drawText(ctx, `周${DAY_SHORT_LABELS[i]}`, cx, cardY + 36, 11, isToday ? '#2D4CFF' : INK, 'center')
		ctx.setFillStyle(isToday ? '#FF5A36' : '#F1EDE2')
		ctx.beginPath()
		ctx.arc(cx, cardY + 64, 12, 0, Math.PI * 2)
		ctx.fill()
		ctx.setStrokeStyle(INK)
		ctx.setLineWidth(1.2)
		ctx.stroke()
		drawText(ctx, String(weekDates[i].getDate()), cx, cardY + 57, 10, isToday ? '#FFFFFF' : INK, 'center')
	}

	// 节次栏与网格线
	for (let r = 0; r < sectionCount; r++) {
		const y = gridTop + r * rowH
		const sec = table[r]
		drawText(ctx, String(r + 1), gridLeft + gutterW / 2, y + 5, 10, INK, 'center')
		drawText(ctx, sec.start.slice(0, 5), gridLeft + gutterW / 2, y + 16, 7.5, '#556074', 'center')
		drawText(ctx, sec.end.slice(0, 5), gridLeft + gutterW / 2, y + 24, 7, '#98A2B3', 'center')

		ctx.beginPath()
		ctx.setStrokeStyle(r === sectionCount - 1 ? INK : '#DCD7CC')
		ctx.setLineWidth(r === sectionCount - 1 ? 1.5 : 0.7)
		ctx.moveTo(gridLeft, y + rowH)
		ctx.lineTo(gridRight, y + rowH)
		ctx.stroke()
	}

	// 按天排布课程块（简单泳道避让）
	for (let day = 1; day <= 7; day++) {
		const dayList = active
			.filter((c) => Number(c.day) === day && Number(c.startSection) <= sectionCount)
			.sort((a, b) => a.startSection - b.startSection)
		const lanes = []
		dayList.forEach((c) => {
			let lane = lanes.findIndex((end) => end < Number(c.startSection))
			if (lane === -1) {
				lane = lanes.length
				lanes.push(Math.min(sectionCount, Number(c.endSection)))
			} else {
				lanes[lane] = Math.min(sectionCount, Number(c.endSection))
			}
			c._lane = lane
		})
		const laneCount = Math.max(1, lanes.length)
		const colLeft = gridLeft + gutterW + (day - 1) * colW
		dayList.forEach((course) => {
			const tileW = (colW - 4) / laneCount
			const x = colLeft + 2 + course._lane * tileW
			const y = gridTop + (Number(course.startSection) - 1) * rowH + 2
			const clampedEnd = Math.min(sectionCount, Number(course.endSection))
			const h = (clampedEnd - Number(course.startSection) + 1) * rowH - 4
			const theme = getColorTheme(course.color)
			fillRoundRect(ctx, x, y, tileW, h, 4, theme.bg, INK, 1)
			ctx.setFillStyle(theme.accent)
			ctx.fillRect(x + 1, y + 3, 3, Math.max(4, h - 6))

			const innerW = Math.max(16, tileW - 8)
			const fontSize = h < 26 ? 8.5 : 10
			const lines = wrapCourseName(course.name, innerW, fontSize).slice(0, 2)
			lines.forEach((line, idx) => {
				drawText(ctx, line, x + 5, y + 5 + idx * (fontSize + 3), fontSize, INK)
			})
			if (h >= 48) {
				const roomY = y + 8 + lines.length * (fontSize + 3) + 2
				if (roomY + 11 < y + h) drawText(ctx, fitText(course.room, 7.5, innerW), x + 5, roomY, 7.5, '#4B5568')
			}
		})
	}

	// 本周课程与教师索引
	if (unique.length) {
		const sepY = gridBottom + 8
		ctx.beginPath()
		ctx.setStrokeStyle(INK)
		ctx.setLineWidth(1.2)
		ctx.moveTo(cardX + 14, sepY)
		ctx.lineTo(cardX + cardW - 14, sepY)
		ctx.stroke()
		drawText(ctx, `本周课程与教师（共 ${unique.length} 门）`, cardX + 16, sepY + 8, 11.5, INK)
		const colOffset = (cardW - 48) / 2
		for (let i = 0; i < itemCount; i++) {
			const course = unique[i]
			const col = i % 2
			const row = Math.floor(i / 2)
			const x = cardX + 16 + col * colOffset
			const y = sepY + 30 + row * 15
			const theme = getColorTheme(course.color)
			ctx.setFillStyle(theme.accent)
			ctx.fillRect(x, y + 2, 7, 7)
			drawText(ctx, fitText(course.name, 9.5, 120), x + 11, y, 9.5, INK)
			drawText(ctx, fitText(course.teacher || '未填教师', 8.5, 75), x + 132, y + 0.5, 8.5, '#667085')
		}
	}
}

function drawTodayBody(ctx, { courses, term, now, sectionTimes }) {
	const day = now.getDay() || 7
	const week = getWeekForDate(term, now)
	const list = courses
		.filter((c) => Number(c.day) === day && isCourseInWeek(c, week))
		.map((c) => ({ course: c, t: getCourseTimes(c, sectionTimes) }))
		.sort((a, b) => a.t.startMinutes - b.t.startMinutes)

	const cardX = 20
	const cardY = 144
	const cardW = 500
	let y = cardY

	if (!list.length) {
		fillRoundRect(ctx, cardX + 5, cardY + 6, cardW, 360, 14, INK, null)
		fillRoundRect(ctx, cardX, cardY, cardW, 360, 14, PAPER, INK, 2)
		drawText(ctx, '今天没有课程安排', POSTER_CANVAS_W / 2, cardY + 130, 26, INK, 'center')
		drawText(ctx, '享受属于自己的自由时光吧', POSTER_CANVAS_W / 2, cardY + 176, 14, '#667085', 'center')
	} else {
		const cardH = Math.min(62 + Math.min(list.length, 7) * 98 + 22, 750)
		fillRoundRect(ctx, cardX + 5, cardY + 6, cardW, cardH, 14, INK, null)
		fillRoundRect(ctx, cardX, cardY, cardW, cardH, 14, PAPER, INK, 2)
		drawText(ctx, `${DAY_FULL_NAMES[day - 1]} · 共 ${list.length} 节课`, cardX + 20, y + 20, 15, INK)
		y += 62
		for (const { course, t } of list.slice(0, 7)) {
			const theme = getColorTheme(course.color)
			fillRoundRect(ctx, cardX + 16, y, cardW - 32, 84, 10, theme.bg, INK, 1.5)
			fillRoundRect(ctx, cardX + 28, y + 14, 96, 56, 8, PAPER, INK, 1.5)
			drawText(ctx, t.start, cardX + 76, y + 22, 16, INK, 'center')
			drawText(ctx, t.end, cardX + 76, y + 44, 12, '#556074', 'center')
			drawText(ctx, fitText(course.name, 16, 300), cardX + 140, y + 14, 16, INK)
			drawText(ctx, fitText(`${course.room || '待定教室'}${course.teacher ? ' · ' + course.teacher : ''}`, 11.5, 310), cardX + 140, y + 40, 11.5, '#4B5568')
			drawText(ctx, `第${course.startSection}-${course.endSection}节`, cardX + 140, y + 60, 10, '#667085')
			y += 98
		}
	}
}

export function drawPosterOnUniCanvas(ctx, { mode = 'week', courses = [], term, week = 1, now = new Date(), sectionTimes = null }) {
	drawBackground(ctx)
	drawHeader(ctx, { mode, term, week, now })
	if (mode === 'today') drawTodayBody(ctx, { courses, term, now, sectionTimes })
	else drawWeekBody(ctx, { courses, term, week, now, sectionTimes })

	// 底部落款
	drawText(ctx, 'XINGXU · 星序课表', POSTER_CANVAS_W / 2, 934, 11, '#E4EAFF', 'center')
}

import * as XLSXModule from 'xlsx'
import {
	SECTIONS,
	MAX_SECTIONS,
	COURSE_COLORS,
	DAY_NAMES,
	timeToMinutes,
	getSectionLabel,
	getWeekLabel,
	getCourseTimes,
	normalizeSectionTimes
} from './timetable.js'

const XLSX = XLSXModule

const HEADER_ALIASES = {
	name: ['课程名称', '课程名', '课程', '名称', '科目', '科目名称', '课程名字', 'coursename', 'course', 'course name', 'title'],
	teacher: ['授课教师', '教师', '老师', '任课教师', '主讲教师', '授课老师', 'teacher', 'instructor'],
	room: ['上课地点', '教室', '地点', '上课教室', '教室地点', '地点教室', '上课位置', 'room', 'location', 'classroom'],
	day: ['星期', '周几', '星期几', '上课星期', '星期几上课', 'day', 'weekday', 'dayofweek'],
	sections: ['节次', '节数', '上课节次', '上课节数', '节', '节次范围', 'sections', 'section'],
	startSection: ['开始节次', '起始节次', '开始节', 'startsection', 'start_section'],
	endSection: ['结束节次', '结束节', 'endsection', 'end_section'],
	weeks: ['周次', '上课周次', '周次范围', '上课周', 'weeks', 'weekrange'],
	startWeek: ['开始周', '起始周', '开始周次', '起始周次', 'startweek'],
	endWeek: ['结束周', '结束周次', 'endweek'],
	weekType: ['单双周', '周类型', '重复方式', 'weektype', 'parity'],
	time: ['上课时间', '时间段', '具体时间', 'time', 'timerange'],
	reminder: ['提醒', '提前提醒', '提前分钟', '提醒设置', '提前提醒分钟', 'reminder'],
	category: ['类别', '课程类别', '课程分类', '课程性质', '分类', 'category'],
	note: ['备注', '说明', '笔记', '备注信息', 'note', 'notes', 'remark']
}

function cleanHeader(value) {
	return String(value || '')
		.replace(/[\r\n\t\s]+/g, '')
		.replace(/[（(][^)）]*[)）]/g, '')
		.replace(/\*/g, '')
		.trim()
		.toLowerCase()
}

function matchHeaderField(header) {
	const cleaned = cleanHeader(header)
	if (!cleaned) return null
	for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
		if (aliases.some((alias) => cleaned === cleanHeader(alias))) return field
	}
	return null
}

export function parseDay(value) {
	const text = String(value == null ? '' : value).trim()
	if (!text) return null
	if (/^[1-7]$/.test(text)) return Number(text)
	const map = {
		'一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7, '天': 7,
		'1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7
	}
	const match = text.match(/[一二三四五六日天1-7]/)
	if (match && (text.includes('周') || text.includes('星期') || text.includes('礼拜') || text.length === 1)) {
		return map[match[0]]
	}
	const en = text.toLowerCase()
	const enMap = { mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5, sat: 6, sun: 7 }
	for (const [key, num] of Object.entries(enMap)) {
		if (en.startsWith(key)) return num
	}
	return null
}

function clampInt(num, min, max) {
	return Math.max(min, Math.min(max, Math.round(Number(num))))
}

export function parseSectionRange(text, startCell, endCell, timeText = '') {
	const toNum = (v) => {
		if (v == null || v === '') return null
		const m = String(v).match(/\d{1,2}/)
		return m ? Number(m[0]) : null
	}
	let s = toNum(startCell)
	let e = toNum(endCell)
	const rawCleaned = String(text || '').replace(/\d{1,2}[:：]\d{1,2}/g, ' ').trim()
	if (!s || !e) {
		const rangeMatch = rawCleaned.match(/(\d{1,2})\s*[-~～—–至]\s*(\d{1,2})/)
		if (rangeMatch) {
			s = Number(rangeMatch[1])
			e = Number(rangeMatch[2])
		} else {
			const allNums = (rawCleaned.match(/\d{1,2}/g) || []).map(Number).filter((n) => n >= 1 && n <= MAX_SECTIONS)
			if (allNums.length === 1) {
				s = allNums[0]
				e = allNums[0]
			} else if (allNums.length > 1) {
				s = Math.min(...allNums)
				e = Math.max(...allNums)
			}
		}
	}
	if (!s || !e) {
		// 尝试从时间段反推节次，如 08:00-09:40
		const times = String(`${text || ''} ${timeText || ''}`).match(/(\d{1,2})[:：点](\d{1,2})?/g)
		if (times && times.length >= 2) {
			const toMin = (t) => {
				const parts = t.replace(/[:：点]/g, ' ').trim().split(/\s+/)
				return Number(parts[0]) * 60 + Number(parts[1] || 0)
			}
			const t1 = toMin(times[0])
			const t2 = toMin(times[1])
			const matched = SECTIONS.filter((sec) => {
				const sMin = timeToMinutes(sec.start)
				const eMin = timeToMinutes(sec.end)
				return eMin > t1 && sMin < t2
			})
			if (matched.length) {
				s = matched[0].section
				e = matched[matched.length - 1].section
			}
		}
	}
	if (!s || !e) return null
	s = clampInt(s, 1, SECTIONS.length)
	e = clampInt(e, 1, SECTIONS.length)
	return { startSection: Math.min(s, e), endSection: Math.max(s, e) }
}

export function parseWeekSpec(weekText, weekTypeText = '', startCell = '', endCell = '', totalWeeks = 20) {
	const warnings = []
	const maxWeeks = Number(totalWeeks) || 20
	const combined = `${weekTypeText || ''} ${weekText || ''}`.trim()
	let weekType = 'all'
	if (/单周|奇数周|odd/i.test(combined)) weekType = 'odd'
	if (/双周|偶数周|even/i.test(combined)) weekType = 'even'

	const explicitStart = parseInt(String(startCell).match(/\d{1,2}/)?.[0] || '', 10)
	const explicitEnd = parseInt(String(endCell).match(/\d{1,2}/)?.[0] || '', 10)
	if (!isNaN(explicitStart) && !isNaN(explicitEnd)) {
		return { startWeek: Math.min(explicitStart, maxWeeks), endWeek: Math.max(explicitStart, Math.min(explicitEnd, maxWeeks)), weekType, customWeeks: [], warnings }
	}

	let cleaned = combined
		.replace(/单周|双周|奇数周|偶数周|每周|全学期|全|上课周次|周次|odd|even/gi, '')
		.replace(/第|周|[（）()]/g, ' ')
		.trim()

	if (!cleaned || !/\d/.test(cleaned)) {
		return { startWeek: 1, endWeek: maxWeeks, weekType, customWeeks: [], warnings }
	}

	const weekSet = new Set()
	const tokens = cleaned.split(/[,，、;；\s/]+/).filter(Boolean)
	for (const token of tokens) {
		const range = token.match(/(\d{1,2})\s*[-~～—–至]\s*(\d{1,2})/)
		if (range) {
			const a = Number(range[1])
			const b = Number(range[2])
			for (let w = Math.min(a, b); w <= Math.max(a, b); w++) weekSet.add(w)
		} else {
			const n = Number(token.match(/\d{1,2}/)?.[0])
			if (n >= 1 && n <= 99) weekSet.add(n)
		}
	}
	const validWeeks = Array.from(weekSet).filter((w) => w >= 1 && w <= maxWeeks).sort((a, b) => a - b)
	if (!validWeeks.length) {
		return { startWeek: 1, endWeek: maxWeeks, weekType, customWeeks: [], warnings }
	}
	if (validWeeks.length !== weekSet.size) warnings.push('部分周次超出学期总周数已自动收敛')

	// 判断是否为简单连续区间（单双周单独用 weekType 表达）
	const minW = validWeeks[0]
	const maxW = validWeeks[validWeeks.length - 1]
	let contiguous = true
	for (let w = minW; w <= maxW; w++) {
		if (!validWeeks.includes(w)) {
			contiguous = false
			break
		}
	}
	if (contiguous) {
		return { startWeek: minW, endWeek: maxW, weekType, customWeeks: [], warnings }
	}
	return { startWeek: minW, endWeek: maxW, weekType: 'all', customWeeks: validWeeks, warnings }
}

function colorForName(name) {
	let hash = 0
	for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0
	return COURSE_COLORS[Math.abs(hash) % COURSE_COLORS.length].id
}

function parseReminder(value, defaultMinutes = 15) {
	if (value == null || value === '') return { reminder: true, reminderMinutes: defaultMinutes }
	const text = String(value).trim()
	if (/关闭|不提醒|否|取消|^0$|^false$/i.test(text)) return { reminder: false, reminderMinutes: defaultMinutes }
	const m = text.match(/\d{1,3}/)
	const mins = m ? clampInt(Number(m[0]), 1, 120) : defaultMinutes
	return { reminder: true, reminderMinutes: mins }
}

function isBlankRow(row) {
	return !row || row.every((cell) => String(cell == null ? '' : cell).trim() === '')
}

function findListHeader(rows) {
	const limit = Math.min(rows.length, 15)
	for (let r = 0; r < limit; r++) {
		const row = rows[r] || []
		const map = {}
		row.forEach((cell, col) => {
			const field = matchHeaderField(cell)
			if (field && !map[field]) map[field] = col
		})
		if (map.name !== undefined && (map.day !== undefined || map.sections !== undefined || map.startSection !== undefined || map.time !== undefined)) {
			return { rowIndex: r, map }
		}
	}
	return null
}

function normalizeFromRecord(record, meta, totalWeeks, defaultReminderMinutes, sectionTimes = null) {
	const name = String(record.name || '').trim()
	if (!name) return { error: '缺少课程名称' }
	const day = parseDay(record.day)
	if (!day) return { error: `无法识别星期「${record.day || '空'}」` }
	const sections = parseSectionRange(`${record.sections || ''} ${record.time || ''}`.trim(), record.startSection, record.endSection, record.time)
	if (!sections) return { error: `无法识别节次「${record.sections || ''}」` }

	const weekSpec = parseWeekSpec(record.weeks, record.weekType, record.startWeek, record.endWeek, totalWeeks)
	const reminder = parseReminder(record.reminder, defaultReminderMinutes)
	const table = normalizeSectionTimes(sectionTimes)
	const startSecTime = table[sections.startSection - 1]
	const endSecTime = table[sections.endSection - 1]
	let useCustomTime = false
	let customStart = startSecTime.start
	let customEnd = endSecTime.end
	const explicitTime = String(`${record.time || ''} ${record.sections || ''}`).match(/(\d{1,2})[:：](\d{2})\s*[-~～—–至]\s*(\d{1,2})[:：](\d{2})/)
	if (explicitTime) {
		const sText = `${explicitTime[1].padStart(2, '0')}:${explicitTime[2]}`
		const eText = `${explicitTime[3].padStart(2, '0')}:${explicitTime[4]}`
		if (timeToMinutes(eText) > timeToMinutes(sText) && (sText !== startSecTime.start || eText !== endSecTime.end)) {
			useCustomTime = true
			customStart = sText
			customEnd = eText
		}
	}
	const course = {
		name: name.slice(0, 40),
		teacher: String(record.teacher || '').trim().slice(0, 24),
		room: String(record.room || '').trim().slice(0, 30) || '待定教室',
		day,
		startSection: sections.startSection,
		endSection: sections.endSection,
		useCustomTime,
		customStart,
		customEnd,
		startWeek: weekSpec.startWeek,
		endWeek: weekSpec.endWeek,
		weekType: weekSpec.weekType,
		customWeeks: weekSpec.customWeeks || [],
		color: colorForName(name),
		reminder: reminder.reminder,
		reminderMinutes: reminder.reminderMinutes,
		category: String(record.category || '').trim().slice(0, 12),
		note: String(record.note || '').trim().slice(0, 200)
	}
	return {
		item: {
			course,
			sourceLabel: meta,
			warnings: weekSpec.warnings
		}
	}
}

function parseListSheet(rows, header, totalWeeks, defaultReminderMinutes, sectionTimes = null) {
	const items = []
	const invalidRows = []
	for (let r = header.rowIndex + 1; r < rows.length; r++) {
		const row = rows[r] || []
		if (isBlankRow(row)) continue
		const record = {}
		for (const [field, col] of Object.entries(header.map)) {
			record[field] = row[col]
		}
		// 忽略常见的表格页脚说明
		if (String(record.name || '').includes('注：') || String(record.name || '').includes('备注：') && !record.day) continue
		const parsed = normalizeFromRecord(record, `第 ${r + 1} 行`, totalWeeks, defaultReminderMinutes, sectionTimes)
		if (parsed.error) {
			invalidRows.push({ sourceLabel: `第 ${r + 1} 行`, reason: parsed.error, preview: String(record.name || '').slice(0, 20) })
		} else {
			items.push(parsed.item)
		}
	}
	return { mode: 'list', modeLabel: '课程清单', items, invalidRows }
}

function findDayColumns(row) {
	const cols = []
	row.forEach((cell, col) => {
		const text = String(cell || '').replace(/[\s\r\n]/g, '')
		if (/^(星期|周|礼拜)[一二三四五六日天1-7](上午|下午)?$/.test(text) || /^[一二三四五六日天]$/.test(text) || ['mon', 'monday', 'tue', 'tuesday', 'wed', 'wednesday', 'thu', 'thursday', 'fri', 'friday', 'sat', 'saturday', 'sun', 'sunday'].includes(text.toLowerCase())) {
			const day = parseDay(text) || (() => {
				const map = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 7 }
				for (const [k, v] of Object.entries(map)) if (text.toLowerCase().startsWith(k)) return v
				return null
			})()
			if (day && !cols.some((item) => item.day === day)) cols.push({ col, day })
		}
	})
	return cols
}

function findGridHeader(rows) {
	const limit = Math.min(rows.length, 15)
	for (let r = 0; r < limit; r++) {
		const dayCols = findDayColumns(rows[r] || [])
		if (dayCols.length >= 2) return { rowIndex: r, dayCols }
	}
	return null
}

function parseSingleGridBlock(text) {
	const raw = String(text || '').trim()
	if (!raw || raw === '/' || raw === '-' || raw === '无') return null

	// 只提取明确带“周”或位于括号内的周次，避免误吞教室编号（如 B105）中的数字
	const parenMatches = raw.match(/[（(]\s*\d{1,2}(?:\s*[-~～—–至]\s*\d{1,2})?(?:\s*[,、，]\s*\d{1,2}(?:\s*[-~～—–至]\s*\d{1,2})?)*\s*(?:单周|双周)?\s*[)）]/g) || []
	const weekMatches = raw.match(/\d{1,2}(?:\s*[-~～—–至]\s*\d{1,2})?(?:\s*[,、，]\s*\d{1,2}(?:\s*[-~～—–至]\s*\d{1,2})?)*\s*(?:单|双)?周(?:次)?|[单双]周/g) || []
	const weekString = [...parenMatches, ...weekMatches].join(',').replace(/[()（）]/g, '')
	let body = raw
	for (const m of parenMatches) body = body.replace(m, ' ')
	for (const m of weekMatches) body = body.replace(m, ' ')
	body = body.replace(/单周|双周|[（）()]\s*(?=\n|$|[\s])/g, ' ')

	// 先按换行/竖线拆段；若某段内还有空格分隔的教师和教室，做尾部字段提取
	const rawSegments = body.split(/[\r\n|｜;；/]+/).map((line) => line.trim()).filter(Boolean)
	if (!rawSegments.length) return null

	const roomPattern = /(楼|室|馆|厅|场|区|中心|教[0-9A-Z]|^[A-Z]?\d{2,4}室?$|[东西南北]区|\d{2,4}$)/i
	const teacherPattern = /^[\u4e00-\u9fa5]{2,4}(老师|教授|讲师)?$/

	let name = ''
	let teacher = ''
	let room = ''
	const consumeToken = (token) => {
		const cleaned = token.replace(/^(地点|教室|教师|老师|授课教师)[:：]/, '').trim()
		if (!cleaned) return
		if (!room && roomPattern.test(cleaned)) {
			room = cleaned
		} else if (!teacher && (teacherPattern.test(cleaned) || rawSegments.length > 1)) {
			teacher = cleaned
		} else if (!room) {
			room = cleaned
		}
	}

	for (const seg of rawSegments) {
		const tokens = seg.split(/\s+/).map((t) => t.trim()).filter(Boolean)
		if (!name) {
			// 第一段的首个词通常为课程名（或整段无空格时的名称）
			name = tokens[0]
			for (let i = 1; i < tokens.length; i++) consumeToken(tokens[i])
		} else {
			for (const token of tokens) consumeToken(token)
		}
	}
	name = String(name || '').replace(/^[·•\-—\s]+/g, '').trim()
	if (!name || /^第?\d+节$/.test(name)) return null
	return { name: name.slice(0, 40), teacher: teacher.slice(0, 24), room: (room || '待定教室').slice(0, 30), weekString }
}

function parseGridSheet(rows, gridHeader, merges, totalWeeks, defaultReminderMinutes) {
	const { rowIndex, dayCols } = gridHeader
	const dayColsSet = new Set(dayCols.map((d) => d.col))
	const maxCols = Math.max(...rows.map((r) => (r || []).length), 7)

	// 找到节次标签列
	let labelCol = 0
	let bestScore = -1
	for (let c = 0; c < Math.min(maxCols, 6); c++) {
		if (dayColsSet.has(c)) continue
		let score = 0
		for (let r = rowIndex + 1; r < rows.length; r++) {
			if (/\d{1,2}/.test(String(rows[r]?.[c] || ''))) score++
		}
		if (score > bestScore) {
			bestScore = score
			labelCol = c
		}
	}

	const mergeAt = (r, c) => (merges || []).find((m) => r >= m.s.r && r <= m.e.r && c >= m.s.c && c <= m.e.c)
	const rowToSection = {}
	for (let r = rowIndex + 1; r < rows.length; r++) {
		const merge = mergeAt(r, labelCol)
		const topRow = merge ? merge.s.r : r
		const span = merge ? merge.e.r - merge.s.r + 1 : 1
		const labelText = String(rows[topRow]?.[labelCol] || '')
		const numMatch = labelText.match(/(\d{1,2})/)
		if (numMatch) {
			const base = Number(numMatch[1])
			rowToSection[r] = Math.min(MAX_SECTIONS, base + (r - topRow))
		} else if (r - 1 in rowToSection) {
			rowToSection[r] = Math.min(MAX_SECTIONS, rowToSection[r - 1] + 1)
		} else if (span >= 2) {
			rowToSection[r] = 1
		}
	}
	// 连续补齐空缺行节次
	for (let r = rowIndex + 1; r < rows.length; r++) {
		if (!rowToSection[r]) rowToSection[r] = Math.min(MAX_SECTIONS, (rowToSection[r - 1] || 0) + 1)
	}

	const collected = []
	for (const { col, day } of dayCols) {
		for (let r = rowIndex + 1; r < rows.length; r++) {
			const cellMerge = mergeAt(r, col)
			if (cellMerge && (cellMerge.s.r !== r || cellMerge.s.c !== col)) continue
			const value = String(rows[r]?.[col] == null ? '' : rows[r][col]).trim()
			if (!value || value === '-' || value === '—') continue
			const endRow = cellMerge ? cellMerge.e.r : r
			const startSection = rowToSection[r] || 1
			const endSection = Math.max(startSection, rowToSection[endRow] || startSection)
			if (startSection > MAX_SECTIONS) continue

			const blocks = value.split(/\r?\n\s*\r?\n|\n-{2,}\n/).map((b) => b.trim()).filter(Boolean)
			const parsedBlocks = (blocks.length ? blocks : [value]).map(parseSingleGridBlock).filter(Boolean)
			for (const block of parsedBlocks) {
				const weekSpec = parseWeekSpec(block.weekString, '', '', '', totalWeeks)
				collected.push({
					day,
					name: block.name,
					teacher: block.teacher,
					room: block.room,
					startSection: Math.min(MAX_SECTIONS, startSection),
					endSection: Math.min(MAX_SECTIONS, endSection),
					startWeek: weekSpec.startWeek,
					endWeek: weekSpec.endWeek,
					weekType: weekSpec.weekType,
					customWeeks: weekSpec.customWeeks || [],
					color: colorForName(block.name),
					reminder: true,
					reminderMinutes: defaultReminderMinutes,
					category: '',
					note: ''
				})
			}
		}
	}

	// 同一课程跨相邻未合并行自动合并为一个连续节次段
	const signature = (item) => [item.day, item.name, item.teacher, item.room, item.startWeek, item.endWeek, item.weekType, JSON.stringify(item.customWeeks || [])].join('|')
	collected.sort((a, b) => a.day - b.day || a.startSection - b.startSection)
	const merged = []
	for (const item of collected) {
		const prev = merged[merged.length - 1]
		if (prev && signature(prev) === signature(item) && item.startSection <= prev.endSection + 1) {
			prev.endSection = Math.max(prev.endSection, item.endSection)
		} else {
			merged.push({ ...item })
		}
	}
	const items = merged.map((course) => ({
		course,
		sourceLabel: `${DAY_NAMES[course.day - 1]} 第${course.startSection}${course.endSection !== course.startSection ? '-' + course.endSection : ''}节`,
		warnings: []
	}))
	return { mode: 'grid', modeLabel: '周课表矩阵', items, invalidRows: [] }
}

export function parseExcelBuffer(arrayBuffer, fileName = '课表.xlsx', options = {}) {
	const totalWeeks = Number(options.totalWeeks) || 20
	const defaultReminderMinutes = Number(options.defaultReminderMinutes) || 15
	let workbook
	const lowerName = fileName.toLowerCase()
	if (lowerName.endsWith('.csv')) {
		let text = ''
		try {
			text = new TextDecoder('utf-8', { fatal: true }).decode(arrayBuffer)
		} catch (e) {
			try {
				text = new TextDecoder('gb18030').decode(arrayBuffer)
			} catch (err) {
				text = new TextDecoder().decode(arrayBuffer)
			}
		}
		workbook = XLSX.read(text, { type: 'string' })
	} else {
		workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: true })
	}

	const sheets = []
	for (const sheetName of workbook.SheetNames) {
		if (/说明|说明文档|readme|instructions/i.test(sheetName)) continue
		const ws = workbook.Sheets[sheetName]
		if (!ws) continue
		const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false })
		if (!rows.length) continue
		const totalWeeksToUse = totalWeeks

		const gridHeader = findGridHeader(rows)
		const listHeader = findListHeader(rows)
		let parsed = null
		// 优先匹配出现位置更早的表头：避免清单表的数据行被误判为矩阵表头
		if (listHeader && (!gridHeader || listHeader.rowIndex <= gridHeader.rowIndex)) {
			parsed = parseListSheet(rows, listHeader, totalWeeksToUse, defaultReminderMinutes, options.sectionTimes || null)
		} else if (gridHeader) {
			parsed = parseGridSheet(rows, gridHeader, ws['!merges'] || [], totalWeeksToUse, defaultReminderMinutes)
		}
		if (parsed && (parsed.items.length || parsed.invalidRows.length)) {
			sheets.push({
				sheetName,
				...parsed,
				items: parsed.items.map((item, idx) => ({
					localKey: `${sheets.length}-${idx}`,
					...item
				}))
			})
		}
	}

	if (!sheets.length) {
		throw new Error('未识别到有效课表：请确认表格包含「课程名称、星期、节次」列，或标准的「星期一至星期日」周课表表头')
	}
	return { fileName, sheets }
}

function saveBlobOnAppPlus(blob, fileName) {
	const safeName = String(fileName || 'export.xlsx').replace(/[\\/:*?"<>|]/g, '_')
	const reader = new FileReader()
	reader.onload = () => {
		try {
			const base64Data = String(reader.result || '').split(',')[1] || ''
			plus.io.requestFileSystem(plus.io.PUBLIC_DOWNLOADS, (fs) => {
				fs.root.getFile(safeName, { create: true }, (entry) => {
					try {
						const absPath = plus.io.convertLocalFileSystemURL(entry.fullPath)
						// #ifdef APP-PLUS
						if (plus.os.name && plus.os.name.toLowerCase() === 'android') {
							const FileOutputStream = plus.android.importClass('java.io.FileOutputStream')
							const Base64 = plus.android.importClass('android.util.Base64')
							const fos = new FileOutputStream(absPath)
							fos.write(Base64.decode(base64Data, 2))
							fos.flush()
							fos.close()
						} else {
							const NSData = plus.ios.importClass('NSData')
							const data = plus.ios.invoke(plus.ios.invoke(NSData, 'alloc'), 'initWithBase64Encoding:', base64Data)
							plus.ios.invoke(data, 'writeToFile:atomically:', absPath, true)
						}
						// #endif
						uni.showModal({
							title: '文件已导出',
							content: `已保存到下载目录：\n${safeName}`,
							confirmText: '打开文件',
							cancelText: '知道了',
							success: (res) => {
								if (res.confirm) {
									plus.runtime.openFile(entry.fullPath, {}, () => {
										uni.showToast({ title: '已保存，可在文件管理中查看', icon: 'none', duration: 2500 })
									})
								}
							}
						})
					} catch (err) {
						uni.showToast({ title: '文件写入失败，请检查存储权限', icon: 'none' })
					}
				}, () => uni.showToast({ title: '无法创建导出文件', icon: 'none' }))
			}, () => uni.showToast({ title: '无法访问下载目录，请检查存储权限', icon: 'none' }))
		} catch (e) {
			uni.showToast({ title: '文件导出失败', icon: 'none' })
		}
	}
	reader.onerror = () => uni.showToast({ title: '文件读取失败', icon: 'none' })
	reader.readAsDataURL(blob)
}

export function downloadBlob(blob, fileName) {
	// #ifdef APP-PLUS
	if (typeof plus !== 'undefined' && plus.io) {
		saveBlobOnAppPlus(blob, fileName)
		return true
	}
	// #endif
	if (typeof document !== 'undefined' && typeof window !== 'undefined') {
		const url = URL.createObjectURL(blob)
		const link = document.createElement('a')
		link.href = url
		link.download = fileName
		document.body.appendChild(link)
		link.click()
		document.body.removeChild(link)
		setTimeout(() => URL.revokeObjectURL(url), 2000)
		return true
	}
	return false
}

export function buildTemplateExcelUint8() {
	const listData = [
		['课程名称', '星期', '节次', '上课周次', '授课教师', '上课教室', '提前提醒', '备注'],
		['高等数学（上）', '周一', '1-2', '1-16周', '林知远', '博学楼 B204', '15分钟', '带习题册'],
		['数据结构与算法', '周三', '第3-4节', '1-18周', '陈默', '计算机楼 A301', '20分钟', '带电脑'],
		['大学物理实验', '周三', '5-6节', '2-16周 双周', '叶青', '实验中心 B412', '30分钟', '穿长裤'],
		['专业选修专题', '周五', '7-8', '1-8,10-16周', '苏子衿', '信息楼 C201', '否', '支持不连续周次']
	]
	const wb = XLSX.utils.book_new()
	const ws1 = XLSX.utils.aoa_to_sheet(listData)
	ws1['!cols'] = [{ wch: 22 }, { wch: 10 }, { wch: 12 }, { wch: 20 }, { wch: 14 }, { wch: 22 }, { wch: 12 }, { wch: 24 }]
	XLSX.utils.book_append_sheet(wb, ws1, '课程清单模板')

	const matrixData = [
		['节次', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'],
		['第1节', '高等数学\n1-16周\n林知远\n博学楼B204', '线性代数\n1-16周', '概率论\n1-18周', '', '英语视听说\n1-16单周', '', ''],
		['第2节', '', '', '', '', '', '', ''],
		['第3节', '大学英语\n1-16周', '操作系统\n1-16周', '数据结构\n1-16周', '计算机网络\n1-16周', '软件工程\n1-16周', '', ''],
		['第4节', '', '', '', '', '', '', ''],
		['第5节', '', '', '体育\n1-16周', '', '', '', ''],
		['第6节', '', '', '', '', '', '', '']
	]
	const ws2 = XLSX.utils.aoa_to_sheet(matrixData)
	// 示例矩阵合并节次标签，展示合并单元格解析效果
	ws2['!merges'] = [
		{ s: { r: 1, c: 0 }, e: { r: 2, c: 0 } },
		{ s: { r: 1, c: 1 }, e: { r: 2, c: 1 } },
		{ s: { r: 1, c: 2 }, e: { r: 2, c: 2 } },
		{ s: { r: 3, c: 0 }, e: { r: 4, c: 0 } }
	]
	ws2['!cols'] = Array.from({ length: 8 }, () => ({ wch: 22 }))
	XLSX.utils.book_append_sheet(wb, ws2, '矩阵周课表示例')

	const tips = [
		['星序课表 Excel 导入说明'],
		['1. 支持两种格式：Sheet1 为「课程清单」，Sheet2 为学校常见的「周课表矩阵」。'],
		['2. 清单格式支持字段：课程名称（必填）、星期、节次（如 3-4 或第3-4节，也支持 08:00-09:40 自动换算节次）、上课周次、教师、教室、提醒、备注。'],
		['3. 周次支持：1-16周、单周、双周、1-8,10-16周（不连续周次）。'],
		['4. 矩阵格式支持合并单元格，也支持同一课程跨相邻行自动合并；单元格内换行分别填写：课程名 / 周次 / 教师 / 教室。'],
		['5. 可直接把本模板另存修改后导入，也可导入教务系统导出的 .xlsx / .xls / .csv 原表（导入前预览可勾选需要的课程）。']
	]
	const ws3 = XLSX.utils.aoa_to_sheet(tips)
	ws3['!cols'] = [{ wch: 96 }]
	XLSX.utils.book_append_sheet(wb, ws3, '填写说明')

	return XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
}

export function downloadTemplateExcel() {
	const out = buildTemplateExcelUint8()
	return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export function buildCoursesExcelUint8(courses, term, sectionTimes = null) {
	const rows = [
		['课程名称', '星期', '节次', '上课时间', '开始节次', '结束节次', '上课周次', '授课教师', '上课教室', '提前提醒', '课程分类', '备注'],
		...courses.slice().sort((a, b) => a.day - b.day || a.startSection - b.startSection).map((course) => {
			const t = getCourseTimes(course, sectionTimes)
			return [
			course.name,
			DAY_NAMES[course.day - 1],
			getSectionLabel(course),
			`${t.start}-${t.end}`,
			course.startSection,
			course.endSection,
			getWeekLabel(course, term.totalWeeks),
			course.teacher,
			course.room,
			course.reminder ? `${course.reminderMinutes}分钟` : '关闭',
			course.category || '',
			course.note || ''
			]
		})
	]
	const wb = XLSX.utils.book_new()
	const ws = XLSX.utils.aoa_to_sheet(rows)
	ws['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 22 }, { wch: 14 }, { wch: 22 }, { wch: 12 }, { wch: 14 }, { wch: 34 }]
	XLSX.utils.book_append_sheet(wb, ws, '课程清单')
	return XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
}

export function downloadCoursesExcel(courses, term, sectionTimes = null) {
	const out = buildCoursesExcelUint8(courses, term, sectionTimes)
	return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

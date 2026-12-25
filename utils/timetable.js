// Security baseline: dependencies pinned via package.json overrides (postcss>=8.5.23, intlify patched).
const STORAGE_KEYS = {
	COURSES: 'shiguang_courses_v1',
	TERMS: 'shiguang_terms_v1',
	SETTINGS: 'shiguang_settings_v1',
	ACTIVE_TERM: 'shiguang_active_term_v1'
}

export const DAY_NAMES = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
export const DAY_FULL_NAMES = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日']
export const DAY_SHORT_LABELS = ['一', '二', '三', '四', '五', '六', '日']

export const MIN_SECTIONS = 6
export const MAX_SECTIONS = 12

export const SECTIONS = [
	{ section: 1, start: '08:00', end: '08:45' },
	{ section: 2, start: '08:55', end: '09:40' },
	{ section: 3, start: '10:00', end: '10:45' },
	{ section: 4, start: '10:55', end: '11:40' },
	{ section: 5, start: '14:00', end: '14:45' },
	{ section: 6, start: '14:55', end: '15:40' },
	{ section: 7, start: '16:00', end: '16:45' },
	{ section: 8, start: '16:55', end: '17:40' },
	{ section: 9, start: '19:00', end: '19:45' },
	{ section: 10, start: '19:55', end: '20:40' },
	{ section: 11, start: '20:50', end: '21:35' },
	{ section: 12, start: '21:45', end: '22:30' }
]

export function clampSectionCount(count) {
	const n = Number(count)
	if (!Number.isFinite(n)) return 10
	return Math.min(MAX_SECTIONS, Math.max(MIN_SECTIONS, Math.round(n)))
}

export const COURSE_COLORS = [
	{ id: 'indigo', bg: '#DCE3FF', accent: '#2D4CFF', text: '#182966', border: '#172033' },
	{ id: 'blue', bg: '#D6EEFF', accent: '#0088D9', text: '#0D3B5E', border: '#172033' },
	{ id: 'mint', bg: '#D4F5E3', accent: '#00A876', text: '#0B4A38', border: '#172033' },
	{ id: 'amber', bg: '#FFF0BF', accent: '#E9A800', text: '#5C3D00', border: '#172033' },
	{ id: 'coral', bg: '#FFDDD4', accent: '#FF5A36', text: '#7A2412', border: '#172033' },
	{ id: 'pink', bg: '#FFDCEB', accent: '#E83E8C', text: '#73153E', border: '#172033' },
	{ id: 'cyan', bg: '#D5F4F3', accent: '#0DA5AE', text: '#084F54', border: '#172033' },
	{ id: 'violet', bg: '#E8DEFF', accent: '#7C4DFF', text: '#3B1B8F', border: '#172033' }
]

export const DEFAULT_SETTINGS = {
	reminderEnabled: true,
	reminderMinutes: 15,
	showNonCurrentWeek: true,
	showTeacherOnCard: true,
	vibrateEnabled: true,
	totalSections: 10,
	sectionTimes: SECTIONS.slice(0, 10).map((item) => ({ section: item.section, start: item.start, end: item.end }))
}

export function normalizeSectionTimes(list, count = null) {
	let targetCount
	if (count != null) {
		targetCount = clampSectionCount(count)
	} else if (Array.isArray(list) && list.length >= 1 && list.length <= MAX_SECTIONS) {
		targetCount = list.length
	} else {
		targetCount = DEFAULT_SETTINGS.totalSections
	}
	const timeRe = /^\d{2}:\d{2}$/
	const result = []
	for (let index = 0; index < targetCount; index++) {
		const item = Array.isArray(list) ? list[index] : null
		const fallback = SECTIONS[index] || SECTIONS[SECTIONS.length - 1]
		const start = item && timeRe.test(item.start) ? item.start : fallback.start
		const end = item && timeRe.test(item.end) ? item.end : fallback.end
		result.push({ section: index + 1, start, end })
	}
	return result
}

export const DEFAULT_TERMS = [
	{
		id: 'term-2026-autumn',
		name: '2026 秋季学期',
		shortName: '2026 秋',
		startDate: '2026-09-07',
		totalWeeks: 20,
		holidayName: '寒假',
		holidayDate: '2027-01-23'
	},
	{
		id: 'term-2027-spring',
		name: '2027 春季学期',
		shortName: '2027 春',
		startDate: '2027-02-22',
		totalWeeks: 20,
		holidayName: '暑假',
		holidayDate: '2027-07-12'
	}
]

function pad(num) {
	return String(num).padStart(2, '0')
}

export function formatDate(date) {
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function formatMonthDay(date) {
	return `${date.getMonth() + 1}月${date.getDate()}日`
}

export function parseDate(value) {
	if (value instanceof Date) {
		return new Date(value.getFullYear(), value.getMonth(), value.getDate())
	}
	const parts = String(value || '').split('-').map(Number)
	if (parts.length !== 3 || parts.some(isNaN)) {
		return new Date()
	}
	return new Date(parts[0], parts[1] - 1, parts[2])
}

export function addDays(date, amount) {
	const result = parseDate(date)
	result.setDate(result.getDate() + amount)
	return result
}

export function getMonday(date) {
	const result = parseDate(date)
	const day = result.getDay() || 7
	result.setDate(result.getDate() - (day - 1))
	return result
}

export function diffDays(dateA, dateB) {
	const a = parseDate(dateA)
	const b = parseDate(dateB)
	return Math.round((a.getTime() - b.getTime()) / 86400000)
}

// JS getDay(): 周日为 0，统一转换为周一 1 ... 周日 7
export function getDayOfWeek(date) {
	return parseDate(date).getDay() || 7
}

export function getTermStartMonday(term) {
	return getMonday(term.startDate)
}

export function getWeekDates(term, week) {
	const monday = addDays(getTermStartMonday(term), (Number(week) - 1) * 7)
	return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
}

export function getCurrentWeekInfo(term, date = new Date()) {
	const rawWeek = Math.floor(diffDays(date, getTermStartMonday(term)) / 7) + 1
	const totalWeeks = Number(term.totalWeeks) || 20
	let currentWeek = rawWeek
	let phase = 'during'
	if (rawWeek < 1) {
		currentWeek = 1
		phase = 'before'
	} else if (rawWeek > totalWeeks) {
		currentWeek = totalWeeks
		phase = 'after'
	}
	return { currentWeek, rawWeek, phase }
}

export function getWeekForDate(term, date) {
	return Math.floor(diffDays(date, getTermStartMonday(term)) / 7) + 1
}

export function isCourseInWeek(course, week) {
	const targetWeek = Number(week)
	if (Array.isArray(course.customWeeks) && course.customWeeks.length) {
		return course.customWeeks.map(Number).includes(targetWeek)
	}
	if (targetWeek < Number(course.startWeek) || targetWeek > Number(course.endWeek)) {
		return false
	}
	if (course.weekType === 'odd') return targetWeek % 2 === 1
	if (course.weekType === 'even') return targetWeek % 2 === 0
	return true
}

export function compressWeekRanges(weeks) {
	const sorted = Array.from(new Set(weeks.map(Number))).sort((a, b) => a - b)
	if (!sorted.length) return ''
	const parts = []
	let start = sorted[0]
	let prev = sorted[0]
	for (let i = 1; i <= sorted.length; i++) {
		const current = sorted[i]
		if (current !== prev + 1) {
			parts.push(start === prev ? `${start}` : `${start}-${prev}`)
			start = current
		}
		prev = current
	}
	return parts.join('、')
}

export function findScheduleConflicts(courses, totalWeeks = 20) {
	const conflicts = []
	for (let i = 0; i < courses.length; i++) {
		for (let j = i + 1; j < courses.length; j++) {
			const a = courses[i]
			const b = courses[j]
			if (Number(a.day) !== Number(b.day)) continue
			if (Number(a.startSection) > Number(b.endSection) || Number(b.startSection) > Number(a.endSection)) continue
			const maxWeek = Math.max(Number(totalWeeks) || 20, Number(a.endWeek) || 1, Number(b.endWeek) || 1)
			let sharedWeek = null
			for (let week = 1; week <= maxWeek; week++) {
				if (isCourseInWeek(a, week) && isCourseInWeek(b, week)) {
					sharedWeek = week
					break
				}
			}
			if (sharedWeek !== null) {
				conflicts.push({ courseA: a, courseB: b, sharedWeek })
			}
		}
	}
	return conflicts
}

export function getColorTheme(colorId) {
	return COURSE_COLORS.find((item) => item.id === colorId) || COURSE_COLORS[0]
}

export function getCourseTimes(course, sectionTable = null) {
	if (course && course.useCustomTime && course.customStart && course.customEnd) {
		return {
			start: course.customStart,
			end: course.customEnd,
			startMinutes: timeToMinutes(course.customStart),
			endMinutes: timeToMinutes(course.customEnd),
			isCustom: true
		}
	}
	const table = normalizeSectionTimes(sectionTable)
	const startIdx = Math.min(table.length, Math.max(1, Number(course.startSection) || 1)) - 1
	const endIdx = Math.min(table.length, Math.max(1, Number(course.endSection) || 1)) - 1
	const startItem = table[startIdx]
	const endItem = table[endIdx]
	return {
		start: startItem.start,
		end: endItem.end,
		startMinutes: timeToMinutes(startItem.start),
		endMinutes: timeToMinutes(endItem.end),
		isCustom: false
	}
}

export function timeToMinutes(timeStr) {
	const [hour, minute] = String(timeStr).split(':').map(Number)
	return hour * 60 + minute
}

export function getSectionLabel(course) {
	const start = Number(course.startSection)
	const end = Number(course.endSection)
	return start === end ? `第${start}节` : `第${start}-${end}节`
}

export function getWeekLabel(course, totalWeeks = 20) {
	if (Array.isArray(course.customWeeks) && course.customWeeks.length) {
		return `第${compressWeekRanges(course.customWeeks)}周`
	}
	let label = Number(course.startWeek) === Number(course.endWeek)
		? `第${course.startWeek}周`
		: `${course.startWeek}-${course.endWeek}周`
	if (course.weekType === 'odd') label += ' · 单周'
	if (course.weekType === 'even') label += ' · 双周'
	if (Number(course.startWeek) === 1 && Number(course.endWeek) === Number(totalWeeks) && course.weekType === 'all') {
		label = '全学期'
	}
	return label
}

function createDefaultAutumnCourses() {
	const termId = 'term-2026-autumn'
	const list = [
		['高等数学（上）', '林知远', '博学楼 B204', 1, 1, 2, 1, 18, 'all', 'indigo', true, 15, '专业基础', '课前复习极限与导数公式，带课堂练习本。'],
		['大学英语（四）', '周晚晴', '外语楼 302', 1, 3, 4, 1, 16, 'all', 'blue', false, 15, '公共必修', 'Unit 6 听说训练，记得带耳机。'],
		['计算机网络', '许星河', '信息楼 C402', 1, 7, 8, 1, 16, 'odd', 'cyan', false, 15, '专业核心', '下次课分组汇报网络拓扑实验。'],
		['线性代数', '宋明轩', '博学楼 B105', 2, 1, 2, 1, 18, 'all', 'violet', false, 15, '专业基础', '矩阵特征值章节重点，课后完成 4.2 习题。'],
		['操作系统', '沈清禾', '明德楼 A203', 2, 3, 4, 1, 16, 'all', 'coral', true, 20, '专业核心', '进程调度实验报告周四前提交至课程平台。'],
		['羽毛球专项', '赵一鸣', '东区体育馆 2号场', 2, 5, 6, 1, 16, 'all', 'mint', false, 30, '体育必修', '自备球拍与饮用水，穿浅色运动鞋。'],
		['概率论与数理统计', '顾言', '博学楼 B302', 3, 1, 2, 1, 18, 'all', 'amber', true, 15, '专业基础', '随机变量分布函数专题。'],
		['数据结构与算法', '陈默', '计算机楼 A301', 3, 3, 4, 1, 18, 'all', 'indigo', true, 15, '专业核心', '携带笔记本电脑，课堂进行图遍历上机练习。'],
		['大学物理实验', '叶青', '实验中心 B412', 3, 5, 6, 2, 16, 'even', 'mint', true, 30, '实践必修', '穿长裤进入实验室，提前完成预习报告。'],
		['人工智能导论', '苏子衿', '信息楼 C201', 3, 7, 8, 1, 16, 'all', 'blue', false, 15, '专业选修', '主题：神经网络与反向传播直觉。'],
		['大学英语（四）', '周晚晴', '外语楼 302', 4, 1, 2, 1, 16, 'odd', 'blue', false, 15, '公共必修', '周四早课口语展示，每组 6 分钟。'],
		['计算机网络', '许星河', '信息楼 C402', 4, 3, 4, 1, 16, 'all', 'cyan', true, 15, '专业核心', 'TCP 拥塞控制窗口推演。'],
		['数据库系统原理', '韩叙', '计算机楼 A302', 4, 5, 6, 1, 18, 'all', 'coral', false, 15, '专业核心', 'SQL 索引优化实践，带实验手册。'],
		['形势与政策', '何思源', '公教楼 101', 4, 9, 10, 9, 16, 'even', 'pink', false, 15, '公共必修', '专题研讨：数字时代的科技伦理。'],
		['高等数学（上）', '林知远', '博学楼 B204', 5, 1, 2, 1, 18, 'all', 'indigo', false, 15, '专业基础', '周五习题答疑课，可提前整理错题。'],
		['软件工程', '方知衡', '信息楼 C305', 5, 3, 4, 1, 16, 'all', 'violet', true, 15, '专业核心', '敏捷开发 Sprint 计划评审，准备小组原型。'],
		['音乐鉴赏', '白露', '艺术中心 音乐厅', 5, 7, 8, 1, 16, 'all', 'pink', false, 20, '通识选修', '交响乐赏析专场，提前十分钟入场。'],
		['创新创业实践', '秦朗', '创新工场 2楼', 6, 3, 4, 8, 15, 'all', 'amber', false, 15, '实践选修', '项目路演工作坊，携带商业画布。'],
		['学术英语写作', '许清欢', '外语楼 204', 6, 5, 6, 1, 14, 'odd', 'coral', false, 15, '公共选修', '摘要写作互评练习。']
	]

	return list.map((item, index) => ({
		id: `c-aut-${pad(index + 1)}`,
		termId,
		name: item[0],
		teacher: item[1],
		room: item[2],
		day: item[3],
		startSection: item[4],
		endSection: item[5],
		startWeek: item[6],
		endWeek: item[7],
		weekType: item[8],
		color: item[9],
		reminder: item[10],
		reminderMinutes: item[11],
		category: item[12],
		note: item[13]
	}))
}

function createDefaultSpringCourses() {
	const termId = 'term-2027-spring'
	const list = [
		['高等数学（下）', '林知远', '博学楼 B204', 1, 1, 2, 1, 18, 'all', 'indigo', true, 15, '专业基础'],
		['面向对象程序设计', '陆星野', '计算机楼 A401', 1, 3, 4, 1, 16, 'all', 'blue', false, 15, '专业核心'],
		['计算机组成原理', '沈清禾', '信息楼 C402', 2, 1, 2, 1, 16, 'all', 'coral', true, 15, '专业核心'],
		['英语视听说', '周晚晴', '外语楼 语音室 3', 2, 3, 4, 1, 16, 'odd', 'cyan', false, 15, '公共必修'],
		['概率论与数理统计', '顾言', '博学楼 B302', 3, 3, 4, 1, 18, 'all', 'amber', true, 15, '专业基础'],
		['数字逻辑实验', '叶青', '实验中心 A208', 4, 5, 6, 2, 16, 'even', 'mint', false, 30, '实践必修'],
		['设计思维与表达', '白露', '艺术中心 201', 5, 7, 8, 1, 16, 'all', 'pink', false, 15, '通识选修']
	]
	return list.map((item, index) => ({
		id: `c-spr-${pad(index + 1)}`,
		termId,
		name: item[0],
		teacher: item[1],
		room: item[2],
		day: item[3],
		startSection: item[4],
		endSection: item[5],
		startWeek: item[6],
		endWeek: item[7],
		weekType: item[8],
		color: item[9],
		reminder: item[10],
		reminderMinutes: item[11],
		category: item[12],
		note: ''
	}))
}

export function getDefaultCourses() {
	return [...createDefaultAutumnCourses(), ...createDefaultSpringCourses()]
}

function readStorage(key) {
	try {
		return uni.getStorageSync(key)
	} catch (e) {
		return ''
	}
}

function writeStorage(key, value) {
	try {
		uni.setStorageSync(key, value)
	} catch (e) {
		console.warn('本地存储失败', e)
	}
}

export function loadAppData() {
	let courses = readStorage(STORAGE_KEYS.COURSES)
	let terms = readStorage(STORAGE_KEYS.TERMS)
	let settings = readStorage(STORAGE_KEYS.SETTINGS)
	const activeTermId = readStorage(STORAGE_KEYS.ACTIVE_TERM)

	if (!Array.isArray(courses) || !courses.length && !readStorage('shiguang_initialized')) {
		courses = getDefaultCourses()
		writeStorage(STORAGE_KEYS.COURSES, courses)
	}
	if (!Array.isArray(courses)) courses = []
	if (!Array.isArray(terms) || !terms.length) {
		terms = DEFAULT_TERMS.map((item) => ({ ...item }))
	} else {
		terms = terms.map((item) => {
			const preset = DEFAULT_TERMS.find((t) => t.id === item.id) || {}
			return { holidayName: preset.holidayName || '假期', holidayDate: preset.holidayDate || '', ...item }
		})
	}
	writeStorage(STORAGE_KEYS.TERMS, terms)
	settings = settings && typeof settings === 'object'
		? { ...DEFAULT_SETTINGS, ...settings }
		: { ...DEFAULT_SETTINGS }
	settings.totalSections = clampSectionCount(settings.totalSections)
	settings.sectionTimes = normalizeSectionTimes(settings.sectionTimes, settings.totalSections)

	writeStorage('shiguang_initialized', true)
	const activeExists = terms.some((item) => item.id === activeTermId)
	return {
		courses,
		terms,
		settings,
		activeTermId: activeExists ? activeTermId : terms[0].id
	}
}

export function persistAppData({ courses, terms, settings, activeTermId }) {
	if (courses) writeStorage(STORAGE_KEYS.COURSES, courses)
	if (terms) writeStorage(STORAGE_KEYS.TERMS, terms)
	if (settings) writeStorage(STORAGE_KEYS.SETTINGS, settings)
	if (activeTermId) writeStorage(STORAGE_KEYS.ACTIVE_TERM, activeTermId)
}

export function createCourseId() {
	return `course_${Date.now()}_${Math.floor(Math.random() * 1000)}`
}

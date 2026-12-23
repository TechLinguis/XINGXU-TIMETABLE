import {
	SECTIONS,
	DAY_NAMES,
	parseDate,
	addDays,
	formatDate,
	diffDays,
	timeToMinutes,
	getCourseTimes,
	getSectionLabel,
	getWeekForDate,
	isCourseInWeek,
	normalizeSectionTimes
} from './timetable.js'

export const TASK_TYPES = ['作业', '考试', '报告', '其他']

export const PRIORITY_OPTIONS = [
	{ value: 'normal', label: '普通' },
	{ value: 'important', label: '重要' },
	{ value: 'urgent', label: '紧急' }
]

export function taskDueMs(task) {
	const date = parseDate(task.dueDate)
	const [h, m] = String(task.dueTime || '23:59').split(':').map(Number)
	date.setHours(h || 0, m || 0, 0, 0)
	return date.getTime()
}

export function getTaskDueInfo(task, now = new Date()) {
	if (task.done) {
		return { text: '已完成', state: 'done', diffDays: diffDays(parseDate(task.dueDate), now) }
	}
	const dueMs = taskDueMs(task)
	const diffMs = dueMs - now.getTime()
	const dueDayDiff = diffDays(parseDate(task.dueDate), now)

	if (diffMs < 0) {
		if (dueDayDiff < 0) return { text: `已逾期 ${Math.abs(dueDayDiff)} 天`, state: 'overdue', diffDays: dueDayDiff }
		const hours = Math.floor(Math.abs(diffMs) / 3600000)
		return { text: hours > 0 ? `已逾期 ${hours} 小时` : '刚刚到期', state: 'overdue', diffDays: dueDayDiff }
	}
	const timePart = task.dueTime && task.dueTime !== '23:59' ? ` ${task.dueTime}` : ''
	if (dueDayDiff === 0) {
		const minutes = Math.ceil(diffMs / 60000)
		return {
			text: minutes <= 120 ? `${minutes} 分钟后截止` : `今天${timePart || '截止'}`,
			state: 'today',
			diffDays: 0
		}
	}
	if (dueDayDiff === 1) return { text: `明天${timePart || '截止'}`, state: 'tomorrow', diffDays: 1 }
	const md = `${parseDate(task.dueDate).getMonth() + 1}月${parseDate(task.dueDate).getDate()}日`
	return { text: `${md}${timePart || ''}`, state: dueDayDiff <= 7 ? 'week' : 'future', diffDays: dueDayDiff }
}

export function taskPriorityLabel(priority) {
	if (priority === 'urgent') return '紧急'
	if (priority === 'important') return '重要'
	return '普通'
}

export function sortTasks(list, now = new Date()) {
	return [...list].sort((a, b) => {
		if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1
		const weight = { urgent: 0, important: 1, normal: 2 }
		const wa = weight[a.priority] ?? 2
		const wb = weight[b.priority] ?? 2
		// 优先按截止时间，其次优先级
		const diff = taskDueMs(a) - taskDueMs(b)
		if (Math.abs(diff) > 86400000) return diff
		return wa - wb || diff
	})
}

// 计算某天在当前周次的空闲节次区间
export function computeFreeSlots(courses, term, week, day, sectionTimes = null) {
	const table = normalizeSectionTimes(sectionTimes)
	const total = table.length
	const active = courses
		.filter((course) => Number(course.day) === Number(day) && isCourseInWeek(course, week))
		.map((course) => {
			// 周课表按节次网格占位计算空档
			return { start: Math.max(1, Number(course.startSection)), end: Math.min(total, Number(course.endSection)) }
		})
		.filter((range) => range.start <= total)
		.sort((a, b) => a.start - b.start)

	const busy = []
	active.forEach((range) => {
		const prev = busy[busy.length - 1]
		if (prev && range.start <= prev.end + 1) prev.end = Math.max(prev.end, range.end)
		else busy.push({ ...range })
	})

	const free = []
	let cursor = 1
	const pushRange = (s, e) => {
		if (s > e) return
		const startTime = table[s - 1].start
		const endTime = table[e - 1].end
		const duration = timeToMinutes(endTime) - timeToMinutes(startTime)
		const hour = Number(startTime.split(':')[0])
		const period = hour < 12 ? '上午' : hour < 18 ? '下午' : '晚上'
		const sectionsText = s === e ? `第${s}节` : `第${s}-${e}节`
		free.push({
			startSection: s,
			endSection: e,
			count: e - s + 1,
			startTime,
			endTime,
			durationMinutes: duration,
			period,
			label: `${period} ${sectionsText}`,
			recommend: e - s + 1 >= 2
		})
	}
	busy.forEach((b) => {
		if (cursor < b.start) pushRange(cursor, b.start - 1)
		cursor = Math.max(cursor, b.end + 1)
	})
	if (cursor <= total) pushRange(cursor, total)
	return { slots: free, busyRanges: busy, courseCount: active.length }
}

export function formatFreeSlotsText(term, week, day, slots) {
	if (!slots.length) return `${term.name} 第${week}周 ${DAY_NAMES[day - 1]}：全天满课，没有连空时段。`
	const parts = slots.map((slot) => `${slot.startTime}-${slot.endTime}（${slot.label.replace(/^(上午|下午|晚上)\s*/, '')}）`)
	return `【自习空档】${term.shortName || term.name} · 第${week}周 ${DAY_NAMES[day - 1]}\n` + parts.join('\n') + `\n—— 来自星序课表`
}

export function formatDayScheduleText(courses, term, dateValue, sectionTimes = null, now = new Date()) {
	const date = parseDate(dateValue)
	const day = date.getDay() || 7
	const week = getWeekForDate(term, date)
	const list = courses
		.filter((c) => Number(c.day) === day && (week < 1 || week > Number(term.totalWeeks) || isCourseInWeek(c, week)))
		.map((course) => ({ course, t: getCourseTimes(course, sectionTimes) }))
		.sort((a, b) => a.t.startMinutes - b.t.startMinutes)
	const header = `【${formatDate(date)} ${DAY_NAMES[day - 1]} 课表】${week >= 1 && week <= Number(term.totalWeeks) ? `第${week}周` : ''}`
	if (!list.length) return `${header}\n今天没有排课，可以自由安排～`
	const lines = list.map(({ course, t }) => `${t.start}-${t.end}  ${course.name} @ ${course.room || '待定教室'}${course.teacher ? `（${course.teacher}）` : ''}`)
	return `${header}\n` + lines.join('\n')
}

export const ATTENDANCE_LABELS = {
	present: '已出勤',
	leave: '请假',
	absent: '缺勤'
}

export function summarizeAttendance(attendanceMap, courseId = null) {
	const prefix = courseId ? `${courseId}_` : ''
	let present = 0
	let leave = 0
	let absent = 0
	Object.keys(attendanceMap || {}).forEach((key) => {
		if (!key.startsWith(prefix)) return
		const val = attendanceMap[key]
		if (val === 'present') present++
		else if (val === 'leave') leave++
		else if (val === 'absent') absent++
	})
	const totalMarked = present + leave + absent
	// 出勤率按（出勤 / (出勤+缺勤)）计，请假不计入缺勤分母
	const denominator = present + absent
	const rate = denominator > 0 ? Math.round((present / denominator) * 100) : null
	return { present, leave, absent, totalMarked, rate }
}

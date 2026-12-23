import { getTermStartMonday, addDays, isCourseInWeek, getCourseTimes, getSectionLabel, getWeekLabel, DAY_FULL_NAMES } from './timetable.js'

function pad(num) {
	return String(num).padStart(2, '0')
}

function toUtcIcsStamp(date, timeStr) {
	const [hour, minute] = timeStr.split(':').map(Number)
	// 课程作息为北京时间（UTC+8），转为 UTC 时间戳保证系统日历正确解析
	const utcMs = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), hour - 8, minute, 0)
	const d = new Date(utcMs)
	return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`
}

function escapeIcs(value) {
	return String(value == null ? '' : value)
		.replace(/\\/g, '\\\\')
		.replace(/\n/g, '\\n')
		.replace(/;/g, '\\;')
		.replace(/,/g, '\\,')
}

function foldLine(line) {
	const maxLength = 64
	if (line.length <= maxLength) return line
	const parts = []
	let rest = line
	while (rest.length > maxLength) {
		parts.push(rest.slice(0, maxLength))
		rest = ' ' + rest.slice(maxLength)
	}
	parts.push(rest)
	return parts.join('\r\n')
}

export function buildCourseIcs(courses, term, now = new Date(), sectionTimes = null) {
	const startMonday = getTermStartMonday(term)
	const totalWeeks = Number(term.totalWeeks) || 20
	const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`
	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Xingxu Timetable//CN',
		'CALSCALE:GREGORIAN',
		'METHOD:PUBLISH',
		'X-WR-CALNAME:星序课表 · ' + escapeIcs(term.name),
		'X-WR-TIMEZONE:Asia/Shanghai'
	]

	courses.forEach((course) => {
		const t = getCourseTimes(course, sectionTimes)
		for (let week = 1; week <= totalWeeks; week++) {
			if (!isCourseInWeek(course, week)) continue
			const date = addDays(startMonday, (week - 1) * 7 + (Number(course.day) - 1))
			const dtStart = toUtcIcsStamp(date, t.start)
			const dtEnd = toUtcIcsStamp(date, t.end)
			const desc = [
				`教师：${course.teacher || '未填写'}`,
				`时间：${DAY_FULL_NAMES[course.day - 1]} ${getSectionLabel(course)}`,
				`周次：${getWeekLabel(course, totalWeeks)}`,
				course.note ? `备注：${course.note}` : ''
			].filter(Boolean).join('\n')

			lines.push('BEGIN:VEVENT')
			lines.push(`UID:${course.id}-w${week}-${course.day}@shiguang-timetable`)
			lines.push(`DTSTAMP:${stamp}`)
			lines.push(`DTSTART:${dtStart}`)
			lines.push(`DTEND:${dtEnd}`)
			lines.push(foldLine(`SUMMARY:${escapeIcs(course.name)}`))
			lines.push(foldLine(`LOCATION:${escapeIcs(course.room)}`))
			lines.push(foldLine(`DESCRIPTION:${escapeIcs(desc)}`))
			lines.push('STATUS:CONFIRMED')
			if (course.reminder) {
				const advance = Number(course.reminderMinutes || 15)
				lines.push('BEGIN:VALARM')
				lines.push('ACTION:DISPLAY')
				lines.push(foldLine(`DESCRIPTION:${escapeIcs('即将上课：' + course.name)}`))
				lines.push(`TRIGGER:-PT${advance}M`)
				lines.push('END:VALARM')
			}
			lines.push('END:VEVENT')
		}
	})

	lines.push('END:VCALENDAR')
	return '﻿' + lines.join('\r\n') + '\r\n'
}

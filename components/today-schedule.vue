<template>
	<view class="today-view">
		<!-- 日期切换 -->
		<view class="date-nav-card">
			<view class="date-nav-top">
				<view class="date-arrow pressable" @click="shiftDate(-1)">
					<app-icon name="chevron-left" size="34" color="dark" />
				</view>
				<view class="date-center">
					<view class="date-title-row">
						<text class="date-title">{{ selectedDate.getMonth() + 1 }}月{{ selectedDate.getDate() }}日</text>
						<view v-if="isRealToday" class="today-pill">今天</view>
					</view>
					<text class="date-subtitle">{{ DAY_FULL_NAMES[selectedDate.getDay() ? selectedDate.getDay() - 1 : 6] }} · {{ weekLabelText }}</text>
				</view>
				<view class="date-arrow pressable" @click="shiftDate(1)">
					<app-icon name="chevron-right" size="34" color="dark" />
				</view>
			</view>

			<view class="day-strip">
				<view
					v-for="(item, index) in stripDays"
					:key="item.dateStr"
					class="strip-day pressable"
					:class="{ selected: item.isSelected, today: item.isToday }"
					@click="$emit('update:dateValue', item.dateStr)"
				>
					<text class="strip-label">周{{ DAY_SHORT_LABELS[index] }}</text>
					<view class="strip-num-wrap">
						<text class="strip-num">{{ item.dayNum }}</text>
					</view>
					<view class="strip-dot" :class="{ visible: item.count > 0, selected: item.isSelected }"></view>
				</view>
			</view>
		</view>

		<!-- 今日概览卡片 -->
		<view class="hero-card">
			<view class="hero-circle hero-circle-one"></view>
			<view class="hero-circle hero-circle-two"></view>
			<view class="hero-top">
				<text class="hero-eyebrow">{{ isRealToday ? '今日学习日程' : '当日学习日程' }}</text>
				<view class="hero-week-tag">{{ weekLabelText }}</view>
			</view>
			<view class="hero-main">
				<view class="hero-count-wrap">
					<text class="hero-count">{{ dayCourses.length }}</text>
					<text class="hero-unit">门课程</text>
				</view>
				<view class="hero-summary-right">
					<text class="hero-hours">{{ totalSectionCount }} 节次</text>
					<text class="hero-duration">约 {{ totalHoursText }} 小时</text>
				</view>
			</view>
			<view class="hero-progress-track">
				<view class="hero-progress-bar" :style="{ width: progressPercent + '%' }"></view>
			</view>
			<view class="hero-next-box pressable" @click="handleHeroNextClick">
				<view class="hero-next-icon">
					<app-icon :name="nextCourseInfo.icon" size="32" color="dark" />
				</view>
				<view class="hero-next-text">
					<text class="hero-next-label">{{ nextCourseInfo.label }}</text>
					<text class="hero-next-title">{{ nextCourseInfo.title }}</text>
				</view>
				<app-icon v-if="nextCourseInfo.course" name="chevron-right" size="30" color="white" />
			</view>
		</view>

		<!-- 假期倒数日 -->
		<view v-if="holidayDays !== null && holidayDays >= 0" class="holiday-strip">
			<view class="hs-icon">
				<app-icon name="flag" size="30" color="primary" />
			</view>
			<view class="hs-text">
				<text class="hs-title">距离{{ term.holidayName || '假期' }}还有 <text class="hs-days">{{ holidayDays }}</text> 天</text>
				<text class="hs-sub">{{ term.holidayDate }} · 继续加油，假期就在眼前</text>
			</view>
			<picker mode="date" :value="term.holidayDate" @change="$emit('change-holiday-date', $event.detail.value)">
				<view class="hs-btn pressable">改期</view>
			</picker>
		</view>

		<!-- 学期外日期提示 -->
		<view v-if="!inTermRange" class="out-term-banner">
			<app-icon name="info" size="30" color="amber" />
			<view class="out-term-text">
				<text class="out-term-title">{{ weekNumber < 1 ? '该日期在开学前' : '该日期超出本学期教学周' }}</text>
				<text class="out-term-desc">仍可按星期查看固定课程安排，或回到学期内日期</text>
			</view>
			<view class="back-term-btn pressable" @click="goTermFirstWeek">回到学期</view>
		</view>

		<!-- 学习待办与考试提醒 -->
		<view class="task-widget">
			<view class="tw-head">
				<view class="tw-head-left">
					<view class="tw-icon-box"><app-icon name="clipboard" size="28" color="primary" /></view>
					<text class="tw-title">学习待办</text>
					<text v-if="overdueTasksCount" class="tw-overdue-pill">{{ overdueTasksCount }} 项逾期</text>
				</view>
				<view class="tw-board-link pressable" @click="$emit('open-task-center')">
					<text>全部 {{ activeTasksCount }} ›</text>
				</view>
			</view>

			<view class="tw-scope-row">
				<view class="tw-scope-chip pressable" :class="{ active: taskScope === 'today' }" @click="taskScope = 'today'">今日与逾期</view>
				<view class="tw-scope-chip pressable" :class="{ active: taskScope === 'week' }" @click="taskScope = 'week'">7 天内</view>
				<view class="tw-scope-chip pressable" :class="{ active: taskScope === 'all' }" @click="taskScope = 'all'">全部未完</view>
			</view>

			<view v-if="widgetTasks.length" class="tw-list">
				<view v-for="task in widgetTasks.slice(0, 4)" :key="task.id" class="tw-task">
					<view class="tw-check pressable" @click.stop="$emit('toggle-task', task)"></view>
					<view class="tw-body pressable" @click.stop="$emit('edit-task', task)">
						<view class="tw-name-line">
							<text class="tw-name">{{ task.title }}</text>
							<text class="tw-type" :class="task.type === '考试' ? 'exam' : ''">{{ task.type }}</text>
						</view>
						<view class="tw-meta">
							<text class="tw-due" :class="taskDueInfo(task).state">{{ taskDueInfo(task).text }}</text>
							<text v-if="taskCourseName(task.courseId)" class="tw-course">· {{ taskCourseName(task.courseId) }}</text>
						</view>
					</view>
					<view v-if="task.priority === 'urgent'" class="tw-prio-dot"></view>
				</view>
				<view v-if="widgetTasks.length > 4" class="tw-more pressable" @click="$emit('open-task-center')">还有 {{ widgetTasks.length - 4 }} 项，打开看板查看 →</view>
			</view>
			<view v-else class="tw-empty-row">
				<text>当前范围没有未完成待办，轻松一下 ✨</text>
			</view>

			<view class="tw-footer">
				<view class="tw-add-btn pressable" @click="$emit('add-task')">
					<app-icon name="plus" size="26" color="white" />
					<text>记作业 / 考试</text>
				</view>
			</view>
		</view>

		<!-- 课程时间轴 -->
		<view v-if="dayCourses.length" class="timeline-section">
			<view class="section-head">
				<view class="sh-left-group">
					<text class="section-title">课程安排</text>
					<view class="copy-schedule-btn pressable" @click="$emit('copy-day-schedule')">
						<app-icon name="copy" size="22" color="primary" />
						<text>复制课表</text>
					</view>
				</view>
				<text class="section-hint">{{ finishedCount }} 门已结束 · {{ upcomingCount }} 门待上课</text>
			</view>

			<view class="timeline-list">
				<view v-for="(course, index) in dayCourses" :key="course.id" class="timeline-item">
					<view class="timeline-time">
						<text class="t-start">{{ courseTimes(course).start }}</text>
						<text class="t-end">{{ courseTimes(course).end }}</text>
					</view>
					<view class="timeline-axis">
						<view class="axis-dot" :class="courseStatus(course).type" :style="axisDotStyle(course)"></view>
						<view v-if="index < dayCourses.length - 1" class="axis-line"></view>
					</view>

					<view
						class="timeline-card pressable"
						:class="{ done: courseStatus(course).type === 'done', ongoing: courseStatus(course).type === 'ongoing' }"
						:style="{ backgroundColor: getTheme(course.color).bg }"
						@click="$emit('open-course', course)"
					>
						<view class="tc-top">
							<view class="tc-title-wrap">
								<text class="tc-title">{{ course.name }}</text>
								<view class="status-chip" :class="courseStatus(course).type">
									{{ courseStatus(course).label }}
								</view>
							</view>
							<view
								class="bell-toggle pressable"
								:class="{ active: course.reminder }"
								@click.stop="$emit('toggle-reminder', course)"
							>
								<app-icon :name="course.reminder ? 'bell' : 'bell-off'" size="30" :color="course.reminder ? 'primary' : 'muted'" />
							</view>
						</view>

						<view class="tc-info-row">
							<app-icon name="clock" size="25" color="default" />
							<text class="tc-info-text">{{ getSectionLabel(course) }} · {{ courseTimes(course).start }}–{{ courseTimes(course).end }}{{ course.useCustomTime ? '（自定义）' : '' }}</text>
						</view>
						<view class="tc-info-row">
							<app-icon name="map-pin" size="25" color="default" />
							<text class="tc-info-text">{{ course.room }}</text>
							<text class="tc-sep">|</text>
							<app-icon name="user" size="24" color="default" />
							<text class="tc-info-text">{{ course.teacher }}</text>
						</view>

						<view v-if="courseStatus(course).type === 'ongoing'" class="ongoing-progress">
							<view class="ongoing-bar" :style="{ width: courseStatus(course).progress + '%' }"></view>
						</view>

						<view class="tc-footer">
							<view class="tc-left-tags">
								<text class="tc-week-tag">{{ getWeekLabel(course, term.totalWeeks) }}</text>
								<text v-if="attendanceInfo(course)" class="att-mini-tag" :class="attendanceInfo(course).status">{{ attendanceInfo(course).label }}</text>
							</view>
							<view class="detail-link">
								<text>课程详情</text>
								<app-icon name="chevron-right" size="24" color="primary" />
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>

		<view v-else class="today-empty-card">
			<empty-state
				icon="sun"
				:title="isRealToday ? '今天没有课，享受闲暇时光' : '这一天暂无课程安排'"
				:description="emptyDescription"
				:action-text="isRealToday ? '添加一节课' : '回到今天'"
				:secondary-text="isRealToday ? '' : '在此日期添加'"
				:show-plus="isRealToday"
				@action="isRealToday ? $emit('add-course', { day: currentDayOfWeek }) : resetToToday()"
				@secondary="$emit('add-course', { day: currentDayOfWeek })"
			/>
		</view>

		<!-- 一周课程节奏预览 -->
		<view class="rhythm-card">
			<view class="rhythm-header">
				<text class="rhythm-title">本周每日课程分布</text>
				<view class="back-today-link pressable" v-if="!isRealToday" @click="resetToToday">回到今天</view>
			</view>
			<view class="rhythm-bars">
				<view v-for="item in weekRhythm" :key="item.day" class="rhythm-col pressable" @click="$emit('update:dateValue', item.dateStr)">
					<view class="rhythm-track">
						<view class="rhythm-bar" :class="{ active: item.isSelected }" :style="{ height: item.percent + '%' }"></view>
					</view>
					<text class="rhythm-day" :class="{ selected: item.isSelected }">{{ item.label }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import EmptyState from './empty-state.vue'
	import {
		DAY_NAMES,
		DAY_SHORT_LABELS,
		DAY_FULL_NAMES,
		getColorTheme,
		getCourseTimes,
		getSectionLabel,
		getWeekLabel,
		getWeekForDate,
		getWeekDates,
		isCourseInWeek,
		SECTIONS,
		normalizeSectionTimes,
		formatDate,
		parseDate,
		addDays,
		diffDays
	} from '../utils/timetable.js'
	import { getTaskDueInfo, sortTasks, ATTENDANCE_LABELS } from '../utils/study-tools.js'

	export default {
		name: 'TodaySchedule',
		components: { AppIcon, EmptyState },
		props: {
			courses: { type: Array, default: () => [] },
			term: { type: Object, required: true },
			dateValue: { type: String, required: true },
			now: { type: Date, default: () => new Date() },
			sectionTimes: { type: Array, default: () => [] },
			tasks: { type: Array, default: () => [] },
			attendanceMap: { type: Object, default: () => ({}) }
		},
		emits: ['update:dateValue', 'open-course', 'add-course', 'toggle-reminder', 'change-holiday-date', 'toggle-task', 'add-task', 'edit-task', 'open-task-center', 'copy-day-schedule'],
		data() {
			return {
				taskScope: 'week',
				DAY_NAMES,
				DAY_SHORT_LABELS,
				DAY_FULL_NAMES
			}
		},
		computed: {
			normalizedSections() {
				return normalizeSectionTimes(this.sectionTimes)
			},
			activeTasksCount() {
				return this.tasks.filter((t) => !t.done).length
			},
			overdueTasksCount() {
				return this.tasks.filter((t) => !t.done && getTaskDueInfo(t, this.now).state === 'overdue').length
			},
			widgetTasks() {
				const pending = this.tasks.filter((t) => !t.done)
				const filtered = pending.filter((task) => {
					const diff = getTaskDueInfo(task, this.now).diffDays
					if (this.taskScope === 'today') return diff <= 0
					if (this.taskScope === 'week') return diff <= 7
					return true
				})
				return sortTasks(filtered, this.now)
			},
			selectedDate() {
				return parseDate(this.dateValue)
			},
			todayStr() {
				return formatDate(new Date())
			},
			isRealToday() {
				return this.dateValue === formatDate(this.now)
			},
			holidayDays() {
				if (!this.term.holidayDate) return null
				return diffDays(parseDate(this.term.holidayDate), this.now)
			},
			currentDayOfWeek() {
				return this.selectedDate.getDay() || 7
			},
			weekNumber() {
				return getWeekForDate(this.term, this.selectedDate)
			},
			inTermRange() {
				return this.weekNumber >= 1 && this.weekNumber <= Number(this.term.totalWeeks)
			},
			weekLabelText() {
				if (this.weekNumber < 1) return '开学前'
				if (this.weekNumber > Number(this.term.totalWeeks)) return '学期外'
				return `第 ${this.weekNumber} 周`
			},
			dayCourses() {
				const day = this.currentDayOfWeek
				return this.courses
					.filter((course) => Number(course.day) === day && Number(course.startSection) <= this.normalizedSections.length)
					.filter((course) => this.inTermRange ? isCourseInWeek(course, this.weekNumber) : true)
					.sort((a, b) => this.courseTimes(a).startMinutes - this.courseTimes(b).startMinutes || a.startSection - b.startSection)
			},
			stripDays() {
				const monday = addDays(this.selectedDate, 1 - this.currentDayOfWeek)
				return Array.from({ length: 7 }, (_, index) => {
					const date = addDays(monday, index)
					const dateStr = formatDate(date)
					const week = getWeekForDate(this.term, date)
					const count = this.courses.filter((course) => Number(course.day) === index + 1 && (week < 1 || week > Number(this.term.totalWeeks) || isCourseInWeek(course, week))).length
					return {
						dateStr,
						dayNum: date.getDate(),
						isSelected: dateStr === this.dateValue,
						isToday: dateStr === formatDate(this.now),
						count
					}
				})
			},
			totalSectionCount() {
				return this.dayCourses.reduce((sum, item) => sum + (Number(item.endSection) - Number(item.startSection) + 1), 0)
			},
			totalHoursText() {
				const minutes = this.dayCourses.reduce((sum, item) => {
					const times = this.courseTimes(item)
					return sum + (times.endMinutes - times.startMinutes)
				}, 0)
				return (minutes / 60).toFixed(1).replace('.0', '')
			},
			finishedCount() {
				return this.dayCourses.filter((course) => this.courseStatus(course).type === 'done').length
			},
			upcomingCount() {
				return this.dayCourses.length - this.finishedCount
			},
			progressPercent() {
				if (!this.dayCourses.length) return 0
				return Math.round(this.finishedCount / this.dayCourses.length * 100)
			},
			nextCourseInfo() {
				if (!this.dayCourses.length) {
					return { icon: 'sparkles', label: '今日状态', title: '暂无课程，自由安排每一天', course: null }
				}
				const nowMinutes = this.now.getHours() * 60 + this.now.getMinutes()
				const ongoing = this.dayCourses.find((course) => {
					const t = this.courseTimes(course)
					return this.isRealToday && t.startMinutes <= nowMinutes && t.endMinutes > nowMinutes
				})
				if (ongoing) {
					const t = this.courseTimes(ongoing)
					return { icon: 'clock', label: `正在上课 · ${t.end} 下课`, title: `${ongoing.name} · ${ongoing.room}`, course: ongoing }
				}
				const next = this.dayCourses.find((course) => !this.isRealToday || this.courseTimes(course).startMinutes > nowMinutes)
				if (next) {
					const t = this.courseTimes(next)
					const diff = t.startMinutes - nowMinutes
					const countdown = this.isRealToday && diff <= 120 ? ` · ${diff} 分钟后开始` : ''
					return { icon: 'alarm', label: `下一节 ${t.start}${countdown}`, title: `${next.name} · ${next.room}`, course: next }
				}
				return { icon: 'check', label: '今日课程已全部结束', title: '辛苦了，今晚好好休息吧', course: null }
			},
			emptyDescription() {
				if (this.inTermRange) return `${DAY_NAMES[this.currentDayOfWeek - 1]}暂时没有排课，可以预习、阅读或安排一场运动。`
				return '所选日期不在本学期教学周内，也可以为这一天补充固定课程。'
			},
			weekRhythm() {
				const monday = addDays(this.selectedDate, 1 - this.currentDayOfWeek)
				const items = Array.from({ length: 7 }, (_, index) => {
					const date = addDays(monday, index)
					const dateStr = formatDate(date)
					const week = getWeekForDate(this.term, date)
					const count = this.courses.filter((course) => Number(course.day) === index + 1 && (week < 1 || week > Number(this.term.totalWeeks) || isCourseInWeek(course, week))).length
					return { day: index + 1, label: DAY_SHORT_LABELS[index], count, dateStr, isSelected: dateStr === this.dateValue }
				})
				const max = Math.max(4, ...items.map((item) => item.count))
				items.forEach((item) => {
					item.percent = item.count ? Math.max(20, Math.round(item.count / max * 100)) : 0
				})
				return items
			}
		},
		methods: {
			taskDueInfo(task) {
				return getTaskDueInfo(task, this.now)
			},
			taskCourseName(id) {
				if (!id) return ''
				const found = this.courses.find((c) => c.id === id)
				return found ? found.name : ''
			},
			attendanceInfo(course) {
				const status = this.attendanceMap[`${course.id}_${this.dateValue}`]
				if (!status || !ATTENDANCE_LABELS[status]) return null
				return { status, label: ATTENDANCE_LABELS[status] }
			},
			courseTimes(course) {
				return getCourseTimes(course, this.normalizedSections)
			},
			getTheme: getColorTheme,
			getSectionLabel,
			getWeekLabel,
			isRealDateToday(date) {
				return formatDate(date) === formatDate(this.now)
			},
			courseStatus(course) {
				const t = this.courseTimes(course)
				const nowMinutes = this.now.getHours() * 60 + this.now.getMinutes()
				const selectedStr = formatDate(this.selectedDate)
				const todayStr = formatDate(this.now)
				const diff = diffDays(this.selectedDate, this.now)

				if (diff < 0 || selectedStr === todayStr && nowMinutes >= t.endMinutes) {
					return { type: 'done', label: '已结束', progress: 100 }
				}
				if (selectedStr === todayStr && nowMinutes >= t.startMinutes && nowMinutes < t.endMinutes) {
					return {
						type: 'ongoing',
						label: '进行中',
						progress: Math.min(100, Math.round((nowMinutes - t.startMinutes) / (t.endMinutes - t.startMinutes) * 100))
					}
				}
				if (selectedStr === todayStr) {
					const remain = t.startMinutes - nowMinutes
					return { type: 'upcoming', label: remain <= 60 ? `${remain}分钟后` : '待上课', progress: 0 }
				}
				return { type: 'upcoming', label: diff === 1 ? '明天' : '未开始', progress: 0 }
			},
			axisDotStyle(course) {
				return { backgroundColor: getColorTheme(course.color).accent }
			},
			shiftDate(amount) {
				this.$emit('update:dateValue', formatDate(addDays(this.selectedDate, amount)))
			},
			resetToToday() {
				this.$emit('update:dateValue', formatDate(this.now))
			},
			goTermFirstWeek() {
				this.$emit('update:dateValue', this.term.startDate)
			},
			handleHeroNextClick() {
				if (this.nextCourseInfo.course) this.$emit('open-course', this.nextCourseInfo.course)
			}
		}
	}
</script>

<style scoped>
	.today-view {
		padding: 0 24rpx;
	}

	.date-nav-card {
		background: #FFFFFF;
		border-radius: 28rpx;
		padding: 22rpx 20rpx 16rpx;
		box-shadow: 0 8rpx 24rpx rgba(27, 36, 64, 0.035);
	}

	.date-nav-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 6rpx 18rpx;
	}

	.date-arrow {
		width: 72rpx;
		height: 72rpx;
		border-radius: 22rpx;
		background: #F5F6FA;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.date-center {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
	}

	.date-title-row {
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.date-title {
		font-size: 38rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.today-pill {
		font-size: 20rpx;
		font-weight: 600;
		color: #5B5BD6;
		background: #ECEBFF;
		padding: 4rpx 14rpx;
		border-radius: 12rpx;
	}

	.date-subtitle {
		font-size: 23rpx;
		color: #8A93A6;
	}

	.day-strip {
		display: flex;
		justify-content: space-between;
		border-top: 1rpx solid #F2F3F8;
		padding-top: 18rpx;
	}

	.strip-day {
		width: 82rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 6rpx 0 4rpx;
		border-radius: 20rpx;
	}

	.strip-label {
		font-size: 20rpx;
		color: #98A2B3;
	}

	.strip-num-wrap {
		width: 54rpx;
		height: 54rpx;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		margin: 4rpx 0 2rpx;
	}

	.strip-day.today .strip-num {
		color: #5B5BD6;
		font-weight: 700;
	}

	.strip-day.selected .strip-num-wrap {
		background: #5B5BD6;
	}

	.strip-day.selected .strip-num {
		color: #FFFFFF;
		font-weight: 650;
	}

	.strip-num {
		font-size: 26rpx;
		color: #344054;
	}

	.strip-dot {
		width: 8rpx;
		height: 8rpx;
		border-radius: 50%;
		background: transparent;
	}

	.strip-dot.visible {
		background: #8E87FF;
	}

	.strip-dot.visible.selected {
		background: #5B5BD6;
	}

	.hero-card {
		position: relative;
		overflow: hidden;
		margin-top: 22rpx;
		border-radius: 32rpx;
		padding: 30rpx 30rpx 28rpx;
		background: linear-gradient(135deg, #5956D6 0%, #7563F2 58%, #8D73F6 100%);
		box-shadow: 0 18rpx 36rpx rgba(91, 91, 214, 0.25);
		color: #FFFFFF;
	}

	.hero-circle {
		position: absolute;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.08);
		pointer-events: none;
	}

	.hero-circle-one {
		width: 300rpx;
		height: 300rpx;
		right: -90rpx;
		top: -110rpx;
	}

	.hero-circle-two {
		width: 180rpx;
		height: 180rpx;
		right: 60rpx;
		bottom: -90rpx;
		background: rgba(255, 255, 255, 0.06);
	}

	.hero-top {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.hero-eyebrow {
		font-size: 24rpx;
		color: rgba(255, 255, 255, 0.86);
		letter-spacing: 1rpx;
	}

	.hero-week-tag {
		font-size: 21rpx;
		padding: 6rpx 16rpx;
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.18);
		color: #FFFFFF;
	}

	.hero-main {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		margin-top: 20rpx;
	}

	.hero-count-wrap {
		display: flex;
		align-items: baseline;
		gap: 12rpx;
	}

	.hero-count {
		font-size: 76rpx;
		font-weight: 750;
		line-height: 1;
	}

	.hero-unit {
		font-size: 27rpx;
		color: rgba(255, 255, 255, 0.9);
	}

	.hero-summary-right {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 6rpx;
	}

	.hero-hours {
		font-size: 28rpx;
		font-weight: 650;
	}

	.hero-duration {
		font-size: 22rpx;
		color: rgba(255, 255, 255, 0.76);
	}

	.hero-progress-track {
		position: relative;
		z-index: 1;
		height: 8rpx;
		border-radius: 8rpx;
		background: rgba(255, 255, 255, 0.2);
		margin-top: 24rpx;
		overflow: hidden;
	}

	.hero-progress-bar {
		height: 100%;
		border-radius: 8rpx;
		background: #FFFFFF;
		transition: width 0.3s ease;
	}

	.hero-next-box {
		position: relative;
		z-index: 1;
		margin-top: 24rpx;
		padding: 20rpx 20rpx;
		border-radius: 24rpx;
		background: rgba(255, 255, 255, 0.16);
		backdrop-filter: blur(10px);
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.hero-next-icon {
		width: 64rpx;
		height: 64rpx;
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.18);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.hero-next-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	.hero-next-label {
		font-size: 22rpx;
		color: rgba(255, 255, 255, 0.85);
	}

	.hero-next-title {
		font-size: 26rpx;
		font-weight: 600;
		color: #FFFFFF;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.holiday-strip {
		margin-top: 18rpx;
		padding: 18rpx 20rpx;
		border-radius: 24rpx;
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.62), rgba(240, 238, 255, 0.42));
		backdrop-filter: blur(24px) saturate(180%);
		-webkit-backdrop-filter: blur(24px) saturate(180%);
		border: 1rpx solid rgba(255, 255, 255, 0.85);
		box-shadow: 8rpx 10rpx 22rpx rgba(94, 102, 158, 0.09), inset 0 2rpx 0 rgba(255, 255, 255, 0.95);
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.hs-icon {
		width: 60rpx;
		height: 60rpx;
		border-radius: 18rpx;
		background: rgba(236, 233, 255, 0.85);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.hs-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.hs-title {
		font-size: 24rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.hs-days {
		font-size: 30rpx;
		color: #5B5BD6;
		font-weight: 750;
	}

	.hs-sub {
		font-size: 20rpx;
		color: #8A93A6;
	}

	.hs-btn {
		padding: 10rpx 20rpx;
		border-radius: 16rpx;
		background: rgba(236, 233, 255, 0.9);
		color: #5B5BD6;
		font-size: 22rpx;
		font-weight: 600;
	}

	.out-term-banner {
		margin-top: 22rpx;
		background: #FFF8EB;
		border: 1rpx solid #FBE5BC;
		border-radius: 24rpx;
		padding: 20rpx;
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.out-term-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.out-term-title {
		font-size: 24rpx;
		font-weight: 600;
		color: #9A5B0B;
	}

	.out-term-desc {
		font-size: 20rpx;
		color: #AD7B38;
	}

	.back-term-btn {
		font-size: 22rpx;
		color: #9A5B0B;
		font-weight: 600;
		background: #FFEAC5;
		padding: 10rpx 16rpx;
		border-radius: 14rpx;
		white-space: nowrap;
	}

	.task-widget {
		margin-top: 24rpx;
		padding: 24rpx;
		border-radius: 28rpx;
		background: #FFFDF8;
		border: 2.5rpx solid #172033;
		box-shadow: 6rpx 7rpx 0 #172033;
	}

	.tw-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.tw-head-left {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.tw-icon-box {
		width: 52rpx;
		height: 52rpx;
		border-radius: 14rpx;
		background: #DCE3FF;
		border: 1.5rpx solid #172033;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.tw-title {
		font-size: 30rpx;
		font-weight: 850;
		color: #172033;
	}

	.tw-overdue-pill {
		font-size: 19rpx;
		font-weight: 700;
		color: #FFFFFF;
		background: #FF5A36;
		padding: 3rpx 10rpx;
		border-radius: 10rpx;
	}

	.tw-board-link {
		font-size: 22rpx;
		font-weight: 750;
		color: #2D4CFF;
	}

	.tw-scope-row {
		display: flex;
		gap: 10rpx;
		margin: 18rpx 0;
	}

	.tw-scope-chip {
		padding: 8rpx 16rpx;
		border-radius: 12rpx;
		font-size: 21rpx;
		font-weight: 650;
		color: #556074;
		background: #F1EDE2;
		border: 1.5rpx solid rgba(23, 32, 51, 0.25);
	}

	.tw-scope-chip.active {
		background: #D5F552;
		color: #172033;
		border-color: #172033;
	}

	.tw-list {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.tw-task {
		display: flex;
		align-items: center;
		gap: 12rpx;
		padding: 14rpx 16rpx;
		border-radius: 18rpx;
		background: #F7F4EB;
		border: 1.5rpx solid rgba(23, 32, 51, 0.22);
	}

	.tw-check {
		width: 36rpx;
		height: 36rpx;
		border-radius: 10rpx;
		background: #FFFFFF;
		border: 2rpx solid #172033;
		flex-shrink: 0;
	}

	.tw-body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 5rpx;
	}

	.tw-name-line {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.tw-name {
		font-size: 25rpx;
		font-weight: 700;
		color: #172033;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		max-width: 360rpx;
	}

	.tw-type {
		font-size: 18rpx;
		padding: 1rpx 8rpx;
		border-radius: 8rpx;
		background: #DCE3FF;
		color: #1E38B8;
		flex-shrink: 0;
	}

	.tw-type.exam {
		background: #FFDDD4;
		color: #B03018;
	}

	.tw-meta {
		display: flex;
		align-items: center;
		gap: 6rpx;
		font-size: 20rpx;
	}

	.tw-due {
		font-weight: 700;
		color: #556074;
	}

	.tw-due.overdue { color: #E5482C; }
	.tw-due.today { color: #2D4CFF; }

	.tw-course {
		color: #7A8498;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.tw-prio-dot {
		width: 14rpx;
		height: 14rpx;
		border-radius: 50%;
		background: #FF5A36;
	}

	.tw-more {
		text-align: center;
		font-size: 21rpx;
		color: #2D4CFF;
		font-weight: 650;
		padding: 12rpx 0 2rpx;
	}

	.tw-empty-row {
		padding: 20rpx 10rpx;
		font-size: 23rpx;
		color: #7A8498;
		text-align: center;
	}

	.tw-footer {
		margin-top: 16rpx;
	}

	.tw-add-btn {
		height: 72rpx;
		border-radius: 18rpx;
		background: #2D4CFF;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 #172033;
		color: #FFFFFF;
		font-size: 24rpx;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
	}

	.sh-left-group {
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.copy-schedule-btn {
		display: flex;
		align-items: center;
		gap: 4rpx;
		font-size: 20rpx;
		font-weight: 650;
		color: #2D4CFF;
		background: #DCE3FF;
		padding: 5rpx 10rpx;
		border-radius: 10rpx;
		border: 1rpx solid #172033;
	}

	.tc-left-tags {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.att-mini-tag {
		font-size: 19rpx;
		font-weight: 700;
		padding: 2rpx 10rpx;
		border-radius: 8rpx;
		border: 1rpx solid #172033;
		color: #172033;
	}

	.att-mini-tag.present { background: #D5F552; }
	.att-mini-tag.leave { background: #FFE89A; }
	.att-mini-tag.absent { background: #FFDDD4; color: #B03018; }

	.section-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: 32rpx 4rpx 22rpx;
	}

	.section-title {
		font-size: 32rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.section-hint {
		font-size: 22rpx;
		color: #8A93A6;
	}

	.timeline-list {
		display: flex;
		flex-direction: column;
	}

	.timeline-item {
		display: flex;
		align-items: stretch;
	}

	.timeline-time {
		width: 92rpx;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding-top: 24rpx;
	}

	.t-start {
		font-size: 26rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.t-end {
		font-size: 21rpx;
		color: #98A2B3;
		margin-top: 6rpx;
	}

	.timeline-axis {
		width: 30rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 32rpx;
	}

	.axis-dot {
		width: 16rpx;
		height: 16rpx;
		border-radius: 50%;
		border: 4rpx solid #F5F6FA;
		box-shadow: 0 0 0 2rpx rgba(91, 91, 214, 0.18);
		z-index: 2;
	}

	.axis-dot.ongoing {
		box-shadow: 0 0 0 6rpx rgba(91, 91, 214, 0.2);
	}

	.axis-dot.done {
		opacity: 0.45;
	}

	.axis-line {
		width: 2rpx;
		flex: 1;
		background: #E1E4EE;
		margin: 6rpx 0 -18rpx;
	}

	.timeline-card {
		flex: 1;
		min-width: 0;
		border-radius: 28rpx;
		padding: 24rpx 24rpx 20rpx;
		margin-bottom: 20rpx;
	}

	.timeline-card.done {
		opacity: 0.68;
	}

	.timeline-card.ongoing {
		box-shadow: 0 0 0 3rpx #635BFF;
	}

	.tc-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12rpx;
	}

	.tc-title-wrap {
		flex: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12rpx;
	}

	.tc-title {
		font-size: 31rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.status-chip {
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 10rpx;
		font-weight: 600;
	}

	.status-chip.upcoming {
		background: rgba(255, 255, 255, 0.8);
		color: #68748B;
	}

	.status-chip.ongoing {
		background: #5B5BD6;
		color: #FFFFFF;
	}

	.status-chip.done {
		background: rgba(255, 255, 255, 0.6);
		color: #8A93A6;
	}

	.bell-toggle {
		width: 62rpx;
		height: 62rpx;
		margin: -8rpx -8rpx 0 0;
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.55);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.bell-toggle.active {
		background: rgba(255, 255, 255, 0.9);
	}

	.tc-info-row {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-top: 14rpx;
		flex-wrap: wrap;
	}

	.tc-info-text {
		font-size: 24rpx;
		color: #4F5A73;
	}

	.tc-sep {
		margin: 0 8rpx;
		color: rgba(104, 116, 139, 0.35);
	}

	.ongoing-progress {
		height: 6rpx;
		border-radius: 6rpx;
		background: rgba(91, 91, 214, 0.16);
		margin-top: 18rpx;
		overflow: hidden;
	}

	.ongoing-bar {
		height: 100%;
		background: #5B5BD6;
		border-radius: 6rpx;
	}

	.tc-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 18rpx;
		padding-top: 14rpx;
		border-top: 1rpx solid rgba(255, 255, 255, 0.6);
	}

	.tc-week-tag {
		font-size: 21rpx;
		color: #68748B;
	}

	.detail-link {
		display: flex;
		align-items: center;
		gap: 2rpx;
		font-size: 22rpx;
		color: #5B5BD6;
		font-weight: 500;
	}

	.today-empty-card {
		margin-top: 24rpx;
		background: #FFFFFF;
		border-radius: 28rpx;
	}

	.rhythm-card {
		margin-top: 8rpx;
		background: #FFFFFF;
		border-radius: 28rpx;
		padding: 26rpx 24rpx 24rpx;
	}

	.rhythm-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.rhythm-title {
		font-size: 27rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.back-today-link {
		font-size: 23rpx;
		color: #5B5BD6;
		font-weight: 500;
	}

	.rhythm-bars {
		display: flex;
		justify-content: space-between;
		margin-top: 26rpx;
		padding: 0 6rpx;
	}

	.rhythm-col {
		width: 62rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.rhythm-track {
		width: 24rpx;
		height: 110rpx;
		border-radius: 12rpx;
		background: #F2F3F8;
		display: flex;
		align-items: flex-end;
		overflow: hidden;
	}

	.rhythm-bar {
		width: 100%;
		background: #CFCDFE;
		border-radius: 12rpx;
		min-height: 0;
		transition: height 0.25s ease;
	}

	.rhythm-bar.active {
		background: #5B5BD6;
	}

	.rhythm-day {
		font-size: 22rpx;
		color: #98A2B3;
		margin-top: 12rpx;
	}

	.rhythm-day.selected {
		color: #5B5BD6;
		font-weight: 650;
	}
</style>

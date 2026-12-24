<template>
	<view class="app-shell">
		<!-- 拟态毛玻璃环境折射层 -->
		<view class="ambient-stage">
			<view class="orb orb-violet"></view>
			<view class="orb orb-cyan"></view>
			<view class="orb orb-peach"></view>
			<view class="orb orb-mint"></view>
			<view class="orb orb-pink"></view>
			<view class="glass-ring ring-one"></view>
			<view class="glass-ring ring-two"></view>
			<view class="prism prism-one"></view>
			<view class="prism prism-two"></view>
		</view>

		<!-- 应用内通知横幅 -->
		<view v-if="banner.visible" class="notification-banner" :style="{ top: (statusBarHeight + 12) + 'px' }" @click="openBannerCourse">
			<view class="nb-icon">
				<app-icon name="bell" size="36" color="white" />
			</view>
			<view class="nb-body">
				<view class="nb-head-line">
					<text class="nb-title">{{ banner.title }}</text>
					<text class="nb-time">现在</text>
				</view>
				<text class="nb-message">{{ banner.message }}</text>
			</view>
			<view class="nb-close" @click.stop="dismissBanner">
				<app-icon name="close" size="26" color="white" />
			</view>
		</view>

		<!-- 顶部品牌与标题 -->
		<view class="header-wrap">
			<view :style="{ height: statusBarHeight + 'px' }"></view>
			<view class="top-nav">
				<view class="brand-mini">
					<view class="mini-logo">
						<app-icon name="calendar" size="30" color="white" />
					</view>
					<text class="brand-name">星序课表</text>
				</view>
				<view class="nav-actions">
					<view class="icon-action pressable" @click="switchTab('reminder')">
						<app-icon name="bell" size="36" color="dark" />
						<view v-if="todayReminderBadge > 0 && settings.reminderEnabled" class="badge-dot">{{ todayReminderBadge > 9 ? '9+' : todayReminderBadge }}</view>
					</view>
					<view class="add-action pressable" @click="openAddEditor(defaultAddDay)">
						<app-icon name="plus" size="38" color="white" />
					</view>
				</view>
			</view>

			<view class="headline-row">
				<view class="headline-texts">
					<text class="editorial-kicker">{{ pageMeta.kicker }}</text>
					<text class="page-title">{{ pageMeta.title }}</text>
					<text class="page-subtitle">{{ pageMeta.subtitle }}</text>
				</view>
				<view class="term-mini-tag pressable" v-if="activeTab !== 'settings'" @click="openTermSheet">
					<text>{{ activeTerm.shortName || activeTerm.name }}</text>
					<app-icon name="chevron-down" size="20" color="primary" />
				</view>
			</view>
		</view>

		<!-- 主内容区 -->
		<view class="page-body">
			<view v-show="activeTab === 'week'">
				<week-schedule
					:courses="termCourses"
					:term="activeTerm"
					:selected-week="selectedWeek"
					:term-phase="weekInfo.phase"
					:current-term-week="weekInfo.currentWeek"
					:now="now"
					:show-non-current-week-setting="settings.showNonCurrentWeek"
					:section-times="settings.sectionTimes"
					@update:selectedWeek="updateSelectedWeek"
					@open-term="openTermSheet"
					@open-course="openCourseDetail"
					@add-course="openAddEditor"
					@switch-today-date="switchToTodayDate"
				/>
			</view>

			<view v-show="activeTab === 'today'">
				<today-schedule
					:courses="termCourses"
					:term="activeTerm"
					:date-value="todayDate"
					:now="now"
					:section-times="settings.sectionTimes"
					@update:dateValue="todayDate = $event"
					@open-course="openCourseDetail"
					@add-course="openAddEditor"
					@toggle-reminder="handleToggleCourseReminder"
					@change-holiday-date="handleQuickHolidayDate"
					:tasks="tasks"
					:attendance-map="attendanceMap"
					@toggle-task="toggleTask"
					@add-task="openCreateTask()"
					@edit-task="openEditTask"
					@open-task-center="taskCenterVisible = true"
					@copy-day-schedule="copyTodaySchedule"
				/>
			</view>

			<view v-show="activeTab === 'toolbox'">
				<toolbox-view
					:term="activeTerm"
					:terms="terms"
					:all-courses="courses"
					:now="now"
					:last-import-batch="lastImportBatch"
					:settings="settings"
					:attendance-map="attendanceMap"
					@apply-import="applyImportBatch"
					@undo-import="undoLastImport"
					@update-holiday="updateActiveTerm"
					@go-week="switchTab('week')"
					@open-course="openCourseDetail"
				/>
			</view>

			<view v-show="activeTab === 'reminder'">
				<reminder-center
					:courses="termCourses"
					:settings="settings"
					:term="activeTerm"
					:now="now"
					@update-settings="updateSettings"
					@apply-minutes="applyReminderMinutes"
					@toggle-course="handleToggleCourseReminder"
					@enable-all="enableAllReminders"
					@test-reminder="sendTestReminder"
					@open-notification-settings="handleOpenNotificationSettings"
					@open-course="openCourseDetail"
					@add-course="openAddEditor"
				/>
			</view>

			<view v-show="activeTab === 'settings'">
				<settings-view
					:term="activeTerm"
					:courses="termCourses"
					:settings="settings"
					:now="now"
					@open-term="openTermSheet"
					@update-term="updateActiveTerm"
					@update-settings="updateSettings"
					@restore-defaults="confirmRestoreDefaults"
					@clear-courses="confirmClearCourses"
					@export-data="exportCurrentTerm"
				/>
			</view>
		</view>

		<!-- 悬浮新增按钮 -->
		<view v-if="activeTab === 'week' || activeTab === 'today'" class="fab pressable" @click="openAddEditor(defaultAddDay)">
			<app-icon name="plus" size="32" color="white" />
			<text class="fab-text">记一门课</text>
		</view>

		<!-- 底部导航 -->
		<view class="bottom-tabbar">
			<view
				v-for="item in navItems"
				:key="item.key"
				class="tab-item pressable"
				@click="switchTab(item.key)"
			>
				<view class="tab-icon-wrap" :class="{ active: activeTab === item.key }">
					<app-icon :name="item.icon" size="40" :color="activeTab === item.key ? 'white' : 'dark'" />
					<view v-if="item.key === 'today' && dueBadgeCount > 0" class="nav-task-dot"></view>
				</view>
				<text class="tab-label" :class="{ active: activeTab === item.key }">{{ item.label }}</text>
			</view>
		</view>

		<!-- 弹层模块 -->
		<course-detail-sheet
			:visible="detailVisible"
			:course="activeDetailCourse"
			:term="activeTerm"
			:section-times="settings.sectionTimes"
			@close="detailVisible = false"
			@edit="handleEditFromDetail"
			@delete="confirmDeleteCourse"
			@toggle-reminder="handleToggleCourseReminder"
			:tasks="detailCourseTasks"
			:attendance-map="attendanceMap"
			:date-context="todayDate"
			@toggle-task="toggleTask"
			@add-task-for-course="addTaskForCourse"
			@edit-task="openEditTask"
			@mark-attendance="markAttendance"
		/>

		<course-editor-sheet
			:visible="editorVisible"
			:course="editingCourse"
			:term="activeTerm"
			:initial-day="editorInitialDay"
			:default-reminder-minutes="settings.reminderMinutes"
			:section-times="settings.sectionTimes"
			@close="editorVisible = false"
			@save="saveCourse"
			@delete="confirmDeleteCourse"
		/>

		<term-sheet
			:visible="termSheetVisible"
			:terms="terms"
			:courses="courses"
			:active-term-id="activeTermId"
			@close="termSheetVisible = false"
			@select="handleSelectTerm"
			@create="handleCreateTerm"
		/>

		<task-center-sheet
			:visible="taskCenterVisible"
			:tasks="tasks"
			:courses="courses"
			:now="now"
			@close="taskCenterVisible = false"
			@create-task="openCreateTask()"
			@edit-task="openEditTask"
			@delete-task="confirmDeleteTask"
			@toggle-task="toggleTask"
		/>

		<task-editor-sheet
			:visible="taskEditorVisible"
			:task="editingTask"
			:courses="courses"
			:default-course-id="taskDefaultCourseId"
			:default-due-date="taskDefaultDueDate"
			@close="taskEditorVisible = false"
			@save="saveTask"
			@delete="confirmDeleteTask"
		/>
	</view>
</template>

<script>
	import AppIcon from '../../components/app-icon.vue'
	import WeekSchedule from '../../components/week-schedule.vue'
	import TodaySchedule from '../../components/today-schedule.vue'
	import ReminderCenter from '../../components/reminder-center.vue'
	import SettingsView from '../../components/settings-view.vue'
	import ToolboxView from '../../components/toolbox-view.vue'
	import CourseDetailSheet from '../../components/course-detail-sheet.vue'
	import CourseEditorSheet from '../../components/course-editor-sheet.vue'
	import TermSheet from '../../components/term-sheet.vue'
	import TaskEditorSheet from '../../components/task-editor-sheet.vue'
	import TaskCenterSheet from '../../components/task-center-sheet.vue'
	import { taskDueMs, getTaskDueInfo, formatDayScheduleText, ATTENDANCE_LABELS } from '../../utils/study-tools.js'

	import {
		DAY_NAMES,
		DAY_FULL_NAMES,
		getDefaultCourses,
		loadAppData,
		persistAppData,
		createCourseId,
		getCurrentWeekInfo,
		getCourseTimes,
		getSectionLabel,
		getDayOfWeek,
		isCourseInWeek,
		formatDate,
		parseDate,
		addDays,
		clampSectionCount,
		normalizeSectionTimes
	} from '../../utils/timetable.js'
	import { checkSystemNotificationEnabled, requestSystemNotificationPermission, openSystemNotificationSettings, sendNativeLocalNotification } from '../../utils/native-notification.js'

	export default {
		name: 'IndexPage',
		components: {
			AppIcon,
			WeekSchedule,
			TodaySchedule,
			ReminderCenter,
			SettingsView,
			ToolboxView,
			CourseDetailSheet,
			CourseEditorSheet,
			TermSheet,
			TaskEditorSheet,
			TaskCenterSheet
		},
		data() {
			return {
				statusBarHeight: 0,
				activeTab: 'week',
				now: new Date(),
				courses: [],
				terms: [],
				settings: {},
				activeTermId: '',
				selectedWeekMap: {},
				todayDate: formatDate(new Date()),
				detailVisible: false,
				detailCourseId: '',
				editorVisible: false,
				editingCourse: null,
				editorInitialDay: 1,
				termSheetVisible: false,
				timer: null,
				notifiedKeys: {},
				bannerTimer: null,
				banner: {
					visible: false,
					courseId: '',
					title: '',
					message: ''
				},
				lastImportBatch: null,
				tasks: [],
				attendanceMap: {},
				taskEditorVisible: false,
				editingTask: null,
				taskDefaultCourseId: '',
				taskDefaultDueDate: '',
				taskCenterVisible: false,
				navItems: [
					{ key: 'week', label: '周课表', icon: 'grid' },
					{ key: 'today', label: '今日', icon: 'sun' },
					{ key: 'toolbox', label: '工具', icon: 'table' },
					{ key: 'reminder', label: '提醒', icon: 'bell' },
					{ key: 'settings', label: '设置', icon: 'settings' }
				]
			}
		},
		computed: {
			activeTerm() {
				return this.terms.find((item) => item.id === this.activeTermId) || this.terms[0] || { id: 'default', name: '默认学期', startDate: '2026-09-07', totalWeeks: 20 }
			},
			termCourses() {
				return this.courses.filter((course) => course.termId === this.activeTerm.id)
			},
			weekInfo() {
				return getCurrentWeekInfo(this.activeTerm, this.now)
			},
			selectedWeek() {
				const value = this.selectedWeekMap[this.activeTerm.id]
				if (value) return value
				return this.weekInfo.currentWeek
			},
			activeDetailCourse() {
				return this.courses.find((item) => item.id === this.detailCourseId) || null
			},
			detailCourseTasks() {
				return this.tasks.filter((task) => task.courseId === this.detailCourseId)
			},
			dueBadgeCount() {
				return this.tasks.filter((task) => !task.done && getTaskDueInfo(task, this.now).diffDays <= 0).length
			},
			defaultAddDay() {
				if (this.activeTab === 'today') {
					return parseDate(this.todayDate).getDay() || 7
				}
				return getDayOfWeek(this.now)
			},
			todayReminderBadge() {
				const todayDay = getDayOfWeek(this.now)
				return this.termCourses.filter((course) => Number(course.day) === todayDay && course.reminder).length
			},
			pageMeta() {
				const currentDayName = DAY_FULL_NAMES[(this.now.getDay() || 7) - 1]
				const map = {
					week: {
						kicker: '01 / WEEKLY GRID',
						title: '周课表',
						subtitle: `${this.activeTerm.name} · 本学期共 ${this.termCourses.length} 门课程`
					},
					today: {
						kicker: '02 / TODAY LINEUP',
						title: '今日课程',
						subtitle: `${this.now.getMonth() + 1}月${this.now.getDate()}日 ${currentDayName} · 元气满满的一天`
					},
					toolbox: {
						kicker: '03 / STUDIO TOOLS',
						title: '课表工具箱',
						subtitle: 'Excel 导入导出 · 系统日历 · 海报分享 · 实用工具'
					},
					reminder: {
						kicker: '04 / ALARM DESK',
						title: '上课提醒',
						subtitle: '提前准备，从容走进每一间教室'
					},
					settings: {
						kicker: '05 / SETTINGS',
						title: '课表设置',
						subtitle: '学期管理、偏好与课表数据备份'
					}
				}
				return map[this.activeTab] || map.week
			}
		},
		onLoad() {
			try {
				const info = uni.getSystemInfoSync()
				this.statusBarHeight = info.statusBarHeight || 0
			} catch (e) {
				this.statusBarHeight = 0
			}
			const data = loadAppData()
			this.courses = data.courses
			this.terms = data.terms
			this.settings = data.settings
			this.activeTermId = data.activeTermId
			this.initSelectedWeeks()
			try {
				const savedBatch = uni.getStorageSync('shiguang_last_import_batch')
				if (savedBatch && Array.isArray(savedBatch.snapshot)) this.lastImportBatch = savedBatch
			} catch (e) {}
			this.initTasksAndAttendance()
		},
		mounted() {
			this.timer = setInterval(() => {
				this.now = new Date()
				this.checkCourseReminders()
			}, 20000)
		},
		beforeUnmount() {
			if (this.timer) clearInterval(this.timer)
			if (this.bannerTimer) clearTimeout(this.bannerTimer)
		},
		methods: {
			courseTimes(course) {
				return getCourseTimes(course, this.settings && this.settings.sectionTimes)
			},
			buildDefaultTasks() {
				const now = this.now || new Date()
				const findId = (name) => {
					const hit = this.courses.find((c) => c.name === name)
					return hit ? hit.id : ''
				}
				return [
					{
						id: 'task_seed_1',
						title: '数据结构实验五：图的最短路径报告',
						courseId: findId('数据结构与算法'),
						type: '作业',
						dueDate: formatDate(now),
						dueTime: '23:59',
						priority: 'urgent',
						reminder: true,
						remindMinutes: 60,
						note: '提交 PDF 报告与源码压缩包至课程平台',
						done: false,
						createdAt: now.getTime()
					},
					{
						id: 'task_seed_2',
						title: '概率论第三章随堂小测（随机变量）',
						courseId: findId('概率论与数理统计'),
						type: '考试',
						dueDate: formatDate(addDays(now, 2)),
						dueTime: '10:00',
						priority: 'important',
						reminder: true,
						remindMinutes: 120,
						note: '复习离散型随机变量分布与期望公式',
						done: false,
						createdAt: now.getTime()
					},
					{
						id: 'task_seed_3',
						title: '操作系统进程调度实验报告',
						courseId: findId('操作系统'),
						type: '报告',
						dueDate: formatDate(addDays(now, 4)),
						dueTime: '20:00',
						priority: 'normal',
						reminder: true,
						remindMinutes: 30,
						note: '',
						done: false,
						createdAt: now.getTime()
					},
					{
						id: 'task_seed_4',
						title: '线性代数第 4 章课后习题整理',
						courseId: findId('线性代数'),
						type: '作业',
						dueDate: formatDate(addDays(now, -1)),
						dueTime: '22:00',
						priority: 'normal',
						reminder: false,
						remindMinutes: 30,
						note: '',
						done: true,
						createdAt: now.getTime() - 86400000
					}
				]
			},
			initTasksAndAttendance() {
				try {
					const storedTasks = uni.getStorageSync('shiguang_tasks_v1')
					const initialized = uni.getStorageSync('shiguang_tasks_initialized')
					if (Array.isArray(storedTasks) && (storedTasks.length || initialized)) {
						this.tasks = storedTasks
					} else {
						this.tasks = this.buildDefaultTasks()
						uni.setStorageSync('shiguang_tasks_v1', this.tasks)
						uni.setStorageSync('shiguang_tasks_initialized', true)
					}
					const att = uni.getStorageSync('shiguang_attendance_v1')
					if (att && typeof att === 'object' && !Array.isArray(att)) this.attendanceMap = att
				} catch (e) {
					this.tasks = this.buildDefaultTasks()
				}
			},
			persistTasks() {
				try {
					uni.setStorageSync('shiguang_tasks_v1', this.tasks)
				} catch (e) {}
			},
			openCreateTask(options = {}) {
				this.editingTask = null
				this.taskDefaultCourseId = (options && options.courseId) || ''
				this.taskDefaultDueDate = (options && options.dueDate) || ''
				this.taskEditorVisible = true
			},
			openEditTask(task) {
				this.editingTask = { ...task }
				this.taskDefaultCourseId = task.courseId || ''
				this.taskDefaultDueDate = task.dueDate || ''
				this.taskEditorVisible = true
			},
			addTaskForCourse(course) {
				this.openCreateTask({ courseId: course.id, dueDate: formatDate(addDays(new Date(), 1)) })
			},
			saveTask(payload) {
				if (payload.id && this.tasks.some((t) => t.id === payload.id)) {
					this.tasks = this.tasks.map((t) => t.id === payload.id ? { ...payload } : t)
					uni.showToast({ title: '待办已更新', icon: 'none' })
				} else {
					const newTask = { ...payload, id: `task_${Date.now()}_${Math.floor(Math.random() * 999)}`, createdAt: Date.now() }
					this.tasks = [newTask, ...this.tasks]
					uni.showToast({ title: '已添加学习待办', icon: 'success' })
				}
				this.persistTasks()
				this.taskEditorVisible = false
				this.feedbackVibrate()
			},
			toggleTask(task) {
				if (!task || !task.id) return
				this.tasks = this.tasks.map((t) => t.id === task.id ? { ...t, done: !t.done } : t)
				this.persistTasks()
				this.feedbackVibrate()
				const target = this.tasks.find((t) => t.id === task.id)
				uni.showToast({ title: target && target.done ? '已完成，继续保持！' : '已恢复为未完成', icon: 'none' })
			},
			confirmDeleteTask(task) {
				if (!task || !task.id) return
				uni.showModal({
					title: '删除待办',
					content: `确定删除「${task.title}」吗？`,
					confirmText: '删除',
					confirmColor: '#FF5A36',
					success: (res) => {
						if (!res.confirm) return
						this.tasks = this.tasks.filter((t) => t.id !== task.id)
						if (this.editingTask && this.editingTask.id === task.id) this.taskEditorVisible = false
						this.persistTasks()
						uni.showToast({ title: '待办已删除', icon: 'none' })
					}
				})
			},
			markAttendance({ courseId, dateStr, status }) {
				const key = `${courseId}_${dateStr}`
				const next = { ...this.attendanceMap }
				if (next[key] === status) {
					delete next[key]
					uni.showToast({ title: '已取消该日考勤记录', icon: 'none' })
				} else {
					next[key] = status
					uni.showToast({ title: `已记录：${ATTENDANCE_LABELS[status]}`, icon: 'none' })
				}
				this.attendanceMap = next
				try {
					uni.setStorageSync('shiguang_attendance_v1', next)
				} catch (e) {}
				this.feedbackVibrate()
			},
			copyTodaySchedule() {
				const text = formatDayScheduleText(this.termCourses, this.activeTerm, this.todayDate, this.settings.sectionTimes, this.now)
				uni.setClipboardData({
					data: text,
					success: () => uni.showToast({ title: '当日课表文字已复制', icon: 'none' })
				})
			},
			initSelectedWeeks() {
				const map = { ...this.selectedWeekMap }
				this.terms.forEach((term) => {
					if (!map[term.id]) map[term.id] = getCurrentWeekInfo(term, this.now).currentWeek
				})
				this.selectedWeekMap = map
			},
			persist() {
				persistAppData({
					courses: this.courses,
					terms: this.terms,
					settings: this.settings,
					activeTermId: this.activeTermId
				})
			},
			feedbackVibrate() {
				if (!this.settings.vibrateEnabled) return
				try {
					uni.vibrateShort({ type: 'light' })
				} catch (e) {}
			},
			switchTab(key) {
				this.activeTab = key
				this.scrollPageTop()
				this.feedbackVibrate()
			},
			scrollPageTop() {
				uni.pageScrollTo({ scrollTop: 0, duration: 0 })
				setTimeout(() => {
					uni.pageScrollTo({ scrollTop: 0, duration: 0 })
				}, 30)
			},
			handleQuickHolidayDate(dateStr) {
				this.updateActiveTerm({ holidayDate: dateStr })
			},
			importCoursesOverlap(a, b) {
				if (Number(a.day) !== Number(b.day)) return false
				if (Number(a.startSection) > Number(b.endSection) || Number(b.startSection) > Number(a.endSection)) return false
				const term = this.terms.find((t) => t.id === a.termId) || this.activeTerm
				const maxWeek = Math.max(Number(term.totalWeeks) || 20, Number(a.endWeek) || 1, Number(b.endWeek) || 1)
				for (let w = 1; w <= maxWeek; w++) {
					if (isCourseInWeek(a, w) && isCourseInWeek(b, w)) return true
				}
				return false
			},
			applyImportBatch({ termId, strategy, courses }) {
				const targetTerm = this.terms.find((t) => t.id === termId) || this.activeTerm
				const totalWeeks = Number(targetTerm.totalWeeks) || 20
				const currentTermCourses = this.courses.filter((course) => course.termId === termId)
				const snapshot = JSON.parse(JSON.stringify(currentTermCourses))
				const imported = courses.map((course, idx) => ({
					...course,
					id: `${createCourseId()}_${idx}`,
					termId,
					startWeek: Math.max(1, Math.min(totalWeeks, Number(course.startWeek) || 1)),
					endWeek: Math.min(totalWeeks, Math.max(Number(course.startWeek) || 1, Number(course.endWeek) || totalWeeks)),
					customWeeks: Array.isArray(course.customWeeks)
						? course.customWeeks.map(Number).filter((w) => w >= 1 && w <= totalWeeks)
						: []
				}))

				let nextTermCourses = [...currentTermCourses]
				if (strategy === 'replace') {
					nextTermCourses = imported
				} else if (strategy === 'overwrite') {
					for (const item of imported) {
						nextTermCourses = nextTermCourses.filter((existing) => !this.importCoursesOverlap(existing, item))
					}
					nextTermCourses = [...nextTermCourses, ...imported]
				} else {
					nextTermCourses = [...nextTermCourses, ...imported]
				}

				const otherCourses = this.courses.filter((course) => course.termId !== termId)
				this.courses = [...otherCourses, ...nextTermCourses]
				this.activeTermId = termId
				this.selectedWeekMap = { ...this.selectedWeekMap, [termId]: getCurrentWeekInfo(targetTerm, this.now).currentWeek }
				this.persist()

				const batch = { termId, importedCount: imported.length, time: Date.now(), snapshot }
				this.lastImportBatch = batch
				try {
					uni.setStorageSync('shiguang_last_import_batch', batch)
				} catch (e) {}
				this.feedbackVibrate()
				uni.showToast({ title: `已导入 ${imported.length} 门课程`, icon: 'success' })
			},
			undoLastImport() {
				const batch = this.lastImportBatch
				if (!batch) return
				const otherCourses = this.courses.filter((course) => course.termId !== batch.termId)
				const restored = JSON.parse(JSON.stringify(batch.snapshot)).map((course) => ({ ...course, termId: batch.termId }))
				this.courses = [...otherCourses, ...restored]
				this.lastImportBatch = null
				try {
					uni.removeStorageSync('shiguang_last_import_batch')
				} catch (e) {}
				this.persist()
				this.feedbackVibrate()
				uni.showToast({ title: '已撤销导入并还原原课表', icon: 'none' })
			},
			updateSelectedWeek(week) {
				this.selectedWeekMap = { ...this.selectedWeekMap, [this.activeTerm.id]: Number(week) }
			},
			switchToTodayDate(date) {
				this.todayDate = formatDate(date)
				this.activeTab = 'today'
				this.scrollPageTop()
				this.feedbackVibrate()
			},
			openTermSheet() {
				this.termSheetVisible = true
			},
			handleSelectTerm(termId) {
				this.activeTermId = termId
				const term = this.activeTerm
				const info = getCurrentWeekInfo(term, this.now)
				if (!this.selectedWeekMap[termId]) {
					this.selectedWeekMap = { ...this.selectedWeekMap, [termId]: info.currentWeek }
				}
				// 若今天不在目标学期时间范围内，今日页跳至该学期第一天，保证浏览连贯
				if (info.phase !== 'during') {
					this.todayDate = term.startDate
				}
				this.termSheetVisible = false
				this.persist()
				this.feedbackVibrate()
				uni.showToast({ title: `已切换至${term.name}`, icon: 'none' })
			},
			handleCreateTerm(term) {
				this.terms = [...this.terms, term]
				this.handleSelectTerm(term.id)
			},
			updateActiveTerm(patch) {
				const updated = this.terms.map((item) => {
					if (item.id !== this.activeTerm.id) return item
					const next = { ...item, ...patch }
					if (patch.startDate) next.startDate = formatDate(new Date(parseDate(patch.startDate)))
					return next
				})
				this.terms = updated
				const info = getCurrentWeekInfo(this.activeTerm, this.now)
				this.selectedWeekMap = { ...this.selectedWeekMap, [this.activeTerm.id]: info.currentWeek }
				this.persist()
				const isHolidayPatch = Boolean(patch.holidayDate) && patch.startDate === undefined && patch.totalWeeks === undefined
				uni.showToast({ title: isHolidayPatch ? '假期倒数已更新' : '学期设置已更新', icon: 'none' })
			},
			updateSettings(patch) {
				const next = { ...this.settings, ...patch }
				next.totalSections = clampSectionCount(next.totalSections)
				next.sectionTimes = normalizeSectionTimes(next.sectionTimes, next.totalSections)
				this.settings = next
				this.persist()
				if (patch.totalSections !== undefined) {
					uni.showToast({ title: `每天节数已设为 ${next.totalSections} 节`, icon: 'none' })
				} else if (patch.reminderEnabled === true) {
					this.requestNotificationPermission()
					uni.showToast({ title: '上课提醒已开启', icon: 'none' })
				} else if (patch.reminderEnabled === false) {
					uni.showToast({ title: '上课提醒已暂停', icon: 'none' })
				}
			},
			openCourseDetail(course) {
				this.detailCourseId = course.id
				this.detailVisible = true
			},
			openAddEditor(payload) {
				const day = payload && payload.day ? Number(payload.day) : this.defaultAddDay
				this.editingCourse = null
				this.editorInitialDay = day || 1
				this.detailVisible = false
				this.editorVisible = true
			},
			handleEditFromDetail(course) {
				this.editingCourse = { ...course }
				this.editorInitialDay = Number(course.day)
				this.detailVisible = false
				this.editorVisible = true
			},
			saveCourse(payload) {
				this.feedbackVibrate()
				if (payload.id && this.courses.some((item) => item.id === payload.id)) {
					this.courses = this.courses.map((item) => item.id === payload.id ? { ...payload } : item)
					uni.showToast({ title: '课程修改已保存', icon: 'none' })
				} else {
					const newCourse = { ...payload, id: createCourseId(), termId: this.activeTerm.id }
					this.courses = [...this.courses, newCourse]
					// 新增课程若不在当前查看周次，自动跳至该课程首个上课周
					const week = this.selectedWeek
					if (week < Number(newCourse.startWeek) || week > Number(newCourse.endWeek) || newCourse.weekType === 'odd' && week % 2 === 0 || newCourse.weekType === 'even' && week % 2 === 1) {
						this.updateSelectedWeek(Number(newCourse.startWeek))
					}
					uni.showToast({ title: '已添加到课表', icon: 'success' })
				}
				this.persist()
				this.editorVisible = false
			},
			confirmDeleteCourse(course) {
				if (!course) return
				uni.showModal({
					title: '删除课程',
					content: `确定要删除「${course.name}」（${DAY_NAMES[course.day - 1]}第${course.startSection}-${course.endSection}节）吗？此操作不可撤销。`,
					confirmText: '删除',
					confirmColor: '#E5484D',
					cancelText: '再想想',
					success: (res) => {
						if (res.confirm) this.deleteCourse(course.id)
					}
				})
			},
			deleteCourse(id) {
				this.courses = this.courses.filter((item) => item.id !== id)
				this.detailVisible = false
				this.editorVisible = false
				this.persist()
				this.feedbackVibrate()
				uni.showToast({ title: '课程已删除', icon: 'none' })
			},
			handleToggleCourseReminder(courseOrEvent, maybeValue) {
				const course = courseOrEvent.course ? courseOrEvent.course : courseOrEvent
				const id = course.id || (courseOrEvent && courseOrEvent.id)
				const target = this.courses.find((item) => item.id === id)
				if (!target) return
				const nextValue = typeof maybeValue === 'boolean' ? maybeValue : !target.reminder
				this.courses = this.courses.map((item) => item.id === id
					? { ...item, reminder: nextValue, reminderMinutes: item.reminderMinutes || this.settings.reminderMinutes || 15 }
					: item)
				this.persist()
				this.feedbackVibrate()
				uni.showToast({
					title: nextValue ? `已开启提醒 · 提前${target.reminderMinutes || 15}分钟` : '已关闭该课程提醒',
					icon: 'none'
				})
			},
			applyReminderMinutes(minutes) {
				this.settings = { ...this.settings, reminderMinutes: Number(minutes) }
				this.courses = this.courses.map((course) => {
					if (course.termId !== this.activeTerm.id) return course
					return { ...course, reminderMinutes: Number(minutes) }
				})
				this.persist()
				uni.showToast({ title: `已统一设为提前 ${minutes} 分钟提醒`, icon: 'none' })
			},
			enableAllReminders() {
				if (!this.termCourses.length) {
					this.openAddEditor(1)
					return
				}
				this.courses = this.courses.map((course) => {
					if (course.termId !== this.activeTerm.id) return course
					return { ...course, reminder: true }
				})
				this.settings = { ...this.settings, reminderEnabled: true }
				this.persist()
				this.requestNotificationPermission()
				uni.showToast({ title: '已为本学期全部课程开启提醒', icon: 'none' })
			},
			requestNotificationPermission() {
				// #ifdef APP-PLUS
				requestSystemNotificationPermission()
				return
				// #endif
				// #ifndef APP-PLUS
				if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
					try {
						Notification.requestPermission()
					} catch (e) {}
				}
				// #endif
			},
			showInAppBanner(course, customTitle, customMessage) {
				this.banner = {
					visible: true,
					courseId: course ? course.id : '',
					title: customTitle || '上课提醒',
					message: customMessage || ''
				}
				if (this.bannerTimer) clearTimeout(this.bannerTimer)
				this.bannerTimer = setTimeout(() => {
					this.banner.visible = false
				}, 7000)
			},
			async sendTestReminder() {
				const sample = this.termCourses.find((course) => course.day === getDayOfWeek(this.now)) || this.termCourses[0]
				const message = sample
					? `${sample.name} · ${getSectionLabel(sample)} · ${sample.room || '待定教室'}`
					: '这是一条测试提醒，上课前记得带好书和水杯哦'
				this.showInAppBanner(sample, '上课提醒 · 测试通知', message)
				this.feedbackVibrate()

				// #ifdef APP-PLUS
				let enabled = checkSystemNotificationEnabled()
				if (!enabled) {
					enabled = await requestSystemNotificationPermission()
				}
				if (!enabled) {
					uni.showModal({
						title: '系统通知权限未开启',
						content: '通知权限被系统关闭了，开启后才能在手机通知栏收到上课与待办提醒。\n\n上方应用内横幅已为你预览提醒效果，点击「去开启」可前往系统设置允许通知。',
						confirmText: '去开启',
						cancelText: '知道了',
						success: (r) => {
							if (r.confirm) openSystemNotificationSettings()
						}
					})
					return
				}
				const sent = sendNativeLocalNotification('星序课表 · 测试提醒', message)
				if (sent.ok) {
					uni.showToast({ title: '已推送到系统通知栏，下拉即可查看', icon: 'none', duration: 2500 })
				} else {
					uni.showModal({
						title: '未能推送系统通知',
						content: (sent.reason || '通知权限未开启') + '\n可前往系统通知设置检查是否允许星序课表发通知。',
						confirmText: '去开启',
						cancelText: '取消',
						success: (r) => {
							if (r.confirm) openSystemNotificationSettings()
						}
					})
				}
				return
				// #endif

				// #ifndef APP-PLUS
				this.sendBrowserNotification('星序课表 · 测试提醒', message)
				// #endif
			},
			handleOpenNotificationSettings() {
				// #ifdef APP-PLUS
				if (!openSystemNotificationSettings()) {
					uni.showToast({ title: '无法打开系统通知设置，请手动前往手机设置开启', icon: 'none', duration: 3000 })
				}
				// #endif
			},
			sendBrowserNotification(title, message) {
				// #ifdef APP-PLUS
				return sendNativeLocalNotification(title, message)
				// #endif
				// #ifndef APP-PLUS
				if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
					try {
						new Notification(title, { body: message })
						return { ok: true }
					} catch (e) {}
				}
				return { ok: false }
				// #endif
			},
			checkCourseReminders() {
				if (this.settings.reminderEnabled) {
					const todayDay = getDayOfWeek(this.now)
					const nowMinutes = this.now.getHours() * 60 + this.now.getMinutes()
					const week = this.weekInfo.rawWeek
					this.termCourses.forEach((course) => {
						if (!course.reminder || Number(course.day) !== todayDay || !isCourseInWeek(course, week)) return
						const advance = Number(course.reminderMinutes || this.settings.reminderMinutes || 15)
						const targetMinute = this.courseTimes(course).startMinutes - advance
						const key = `${course.id}-${formatDate(this.now)}-${targetMinute}`
						if (nowMinutes >= targetMinute && nowMinutes < targetMinute + 2 && !this.notifiedKeys[key]) {
							this.notifiedKeys[key] = true
							const startTime = this.courseTimes(course).start
							const message = `${course.name} 将于 ${startTime} 在 ${course.room} 上课，请提前出发`
							this.showInAppBanner(course, `上课提醒 · 提前${advance}分钟`, message)
							this.sendBrowserNotification('星序课表 · 即将上课', message)
							this.feedbackVibrate()
						}
					})
				}
				// 作业 / 考试待办到期提醒
				const nowMs = Date.now()
				this.tasks.forEach((task) => {
					if (task.done || task.reminder === false) return
					const advanceMs = (Number(task.remindMinutes) || 30) * 60000
					const triggerMs = taskDueMs(task) - advanceMs
					const key = `task_${task.id}_${triggerMs}`
					if (nowMs >= triggerMs && nowMs < triggerMs + 120000 && !this.notifiedKeys[key]) {
						this.notifiedKeys[key] = true
						const linkedCourse = this.courses.find((c) => c.id === task.courseId) || null
						const timeText = `${String(task.dueDate).slice(5)} ${task.dueTime}`
						const message = `「${task.title}」将于 ${timeText} 截止，记得按时完成`
						this.showInAppBanner(linkedCourse, `待办提醒 · ${task.type}`, message)
						this.sendBrowserNotification('星序课表 · 待办截止提醒', message)
						this.feedbackVibrate()
					}
				})
			},
			dismissBanner() {
				this.banner.visible = false
			},
			openBannerCourse() {
				const target = this.courses.find((item) => item.id === this.banner.courseId)
				this.banner.visible = false
				if (target) this.openCourseDetail(target)
			},
			confirmRestoreDefaults() {
				uni.showModal({
					title: '恢复默认课程',
					content: '将用示例数据覆盖当前学期的课程安排，是否继续？',
					confirmText: '恢复',
					confirmColor: '#5B5BD6',
					success: (res) => {
						if (!res.confirm) return
						const defaults = getDefaultCourses()
						let termDefaults = defaults.filter((item) => item.termId === this.activeTerm.id)
						if (!termDefaults.length) {
							const autumn = defaults.filter((item) => item.termId === 'term-2026-autumn')
							termDefaults = autumn.map((item, idx) => ({ ...item, id: `custom_${this.activeTerm.id}_${idx}`, termId: this.activeTerm.id }))
						}
						const otherCourses = this.courses.filter((item) => item.termId !== this.activeTerm.id)
						this.courses = [...otherCourses, ...termDefaults]
						this.persist()
						uni.showToast({ title: '已恢复默认示例课程', icon: 'none' })
					}
				})
			},
			confirmClearCourses() {
				if (!this.termCourses.length) {
					uni.showToast({ title: '本学期已经是空课表啦', icon: 'none' })
					return
				}
				uni.showModal({
					title: '清空本学期课程',
					content: `确定清空「${this.activeTerm.name}」的全部 ${this.termCourses.length} 门课程吗？`,
					confirmText: '清空',
					confirmColor: '#E5484D',
					success: (res) => {
						if (!res.confirm) return
						this.courses = this.courses.filter((item) => item.termId !== this.activeTerm.id)
						this.persist()
						uni.showToast({ title: '已清空本学期课程', icon: 'none' })
					}
				})
			},
			exportCurrentTerm() {
				const data = JSON.stringify({
					app: '星序课表',
					exportedAt: formatDate(new Date()),
					term: this.activeTerm,
					courses: this.termCourses
				}, null, 2)
				uni.setClipboardData({
					data,
					success: () => {
						uni.showToast({ title: '课表 JSON 已复制到剪贴板', icon: 'none' })
					}
				})
			}
		}
	}
</script>

<style scoped>
	.app-shell {
		position: relative;
		max-width: 520px;
		min-height: 100vh;
		margin: 0 auto;
		background: #F5F6FA;
		overflow-x: hidden;
		box-shadow: 0 0 50px rgba(27, 36, 64, 0.05);
	}

	.top-backdrop {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		height: 390rpx;
		background: linear-gradient(180deg, #EFEEFF 0%, #F5F3FF 48%, rgba(245, 246, 250, 0) 100%);
		pointer-events: none;
	}

	.header-wrap {
		position: relative;
		z-index: 2;
		padding: 0 28rpx 24rpx;
	}

	.top-nav {
		height: 88rpx;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.brand-mini {
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.mini-logo {
		width: 52rpx;
		height: 52rpx;
		border-radius: 16rpx;
		background: linear-gradient(135deg, #5B5BD6, #8370F4);
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 8rpx 18rpx rgba(91, 91, 214, 0.24);
	}

	.brand-name {
		font-size: 27rpx;
		font-weight: 650;
		color: #3B4260;
		letter-spacing: 1rpx;
	}

	.nav-actions {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.icon-action {
		position: relative;
		width: 80rpx;
		height: 80rpx;
		border-radius: 26rpx;
		background: rgba(255, 255, 255, 0.88);
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 6rpx 20rpx rgba(91, 91, 214, 0.06);
	}

	.badge-dot {
		position: absolute;
		top: 8rpx;
		right: 8rpx;
		min-width: 28rpx;
		height: 28rpx;
		padding: 0 5rpx;
		border-radius: 16rpx;
		background: #E5484D;
		color: #FFFFFF;
		font-size: 18rpx;
		font-weight: 650;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 3rpx solid #FFFFFF;
	}

	.add-action {
		width: 80rpx;
		height: 80rpx;
		border-radius: 26rpx;
		background: #5B5BD6;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 12rpx 24rpx rgba(91, 91, 214, 0.28);
	}

	.headline-row {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		margin-top: 22rpx;
	}

	.headline-texts {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.page-title {
		font-size: 52rpx;
		font-weight: 780;
		color: #17203A;
		line-height: 1.15;
		letter-spacing: 1rpx;
	}

	.page-subtitle {
		font-size: 23rpx;
		color: #7A8498;
	}

	.term-mini-tag {
		flex-shrink: 0;
		white-space: nowrap;
		margin-bottom: 4rpx;
		margin-left: 12rpx;
		display: flex;
		align-items: center;
		gap: 4rpx;
		padding: 12rpx 16rpx;
		border-radius: 18rpx;
		background: rgba(255, 255, 255, 0.85);
		color: #5B5BD6;
		font-size: 22rpx;
		font-weight: 600;
		box-shadow: 0 6rpx 16rpx rgba(27, 36, 64, 0.03);
	}

	.page-body {
		position: relative;
		padding-bottom: calc(230rpx + env(safe-area-inset-bottom));
	}

	.fab {
		position: fixed;
		right: calc(50% - min(50vw, 260px) + 24px);
		bottom: calc(154rpx + env(safe-area-inset-bottom));
		z-index: 40;
		height: 88rpx;
		padding: 0 28rpx 0 22rpx;
		border-radius: 30rpx;
		background: linear-gradient(135deg, #5B5BD6, #7362EC);
		box-shadow: 0 14rpx 30rpx rgba(91, 91, 214, 0.34);
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.fab-text {
		color: #FFFFFF;
		font-size: 25rpx;
		font-weight: 600;
	}

	.bottom-tabbar {
		position: fixed;
		bottom: 0;
		left: 50%;
		transform: translateX(-50%);
		width: 100%;
		max-width: 520px;
		z-index: 50;
		background: rgba(255, 255, 255, 0.96);
		backdrop-filter: blur(16px);
		border-top: 1rpx solid rgba(229, 231, 240, 0.85);
		padding: 12rpx 20rpx calc(12rpx + env(safe-area-inset-bottom));
		display: flex;
		justify-content: space-around;
	}

	.tab-item {
		flex: 1;
		height: 106rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
	}

	.nav-task-dot {
		position: absolute;
		top: -2rpx;
		right: 8rpx;
		width: 16rpx;
		height: 16rpx;
		border-radius: 50%;
		background: #FF5A36;
		border: 2rpx solid #FFFDF8;
	}

	.tab-icon-wrap {
		position: relative;
		width: 86rpx;
		height: 58rpx;
		border-radius: 20rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: background-color 0.2s ease;
	}

	.tab-icon-wrap.active {
		background: #EEEDFF;
	}

	.tab-label {
		font-size: 22rpx;
		color: #98A2B3;
		font-weight: 500;
	}

	.tab-label.active {
		color: #5B5BD6;
		font-weight: 650;
	}

	.notification-banner {
		position: fixed;
		left: 50%;
		transform: translateX(-50%);
		width: calc(100% - 32px);
		max-width: 492px;
		z-index: 1300;
		background: rgba(28, 32, 60, 0.96);
		backdrop-filter: blur(14px);
		border-radius: 26rpx;
		padding: 22rpx 20rpx;
		box-shadow: 0 18rpx 40rpx rgba(18, 22, 45, 0.32);
		display: flex;
		align-items: center;
		gap: 16rpx;
		color: #FFFFFF;
		animation: bannerDrop 0.32s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.nb-icon {
		width: 72rpx;
		height: 72rpx;
		border-radius: 22rpx;
		background: #635BFF;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.nb-body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.nb-head-line {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.nb-title {
		font-size: 25rpx;
		font-weight: 650;
		color: #FFFFFF;
	}

	.nb-time {
		font-size: 20rpx;
		color: rgba(255, 255, 255, 0.55);
	}

	.nb-message {
		font-size: 23rpx;
		color: rgba(255, 255, 255, 0.86);
		line-height: 1.45;
	}

	.nb-close {
		width: 48rpx;
		height: 48rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	@keyframes bannerDrop {
		from { opacity: 0; margin-top: -40rpx; }
		to { opacity: 1; margin-top: 0; }
	}
</style>

<template>
	<view v-if="visible && course" class="overlay" @click="handleMaskClick">
		<view class="detail-sheet" :class="{ 'sheet-dragging': isDraggingSheet || dragOffsetY !== 0 }" :style="sheetDragStyle" @click.stop>
			<view class="drag-handle-zone" @touchstart="onHandleTouchStart" @touchmove.stop.prevent="onHandleTouchMove" @touchend="onHandleTouchEnd" @touchcancel="onHandleTouchEnd" @mousedown="onHandleMouseDown" @click.stop>
				<view class="drag-handle"></view>
			</view>

			<scroll-view scroll-y class="detail-scroll">
				<!-- 彩色头部 -->
				<view class="detail-hero" :style="{ backgroundColor: theme.bg }">
					<view class="hero-deco deco-1" :style="{ backgroundColor: theme.accent, opacity: 0.09 }"></view>
					<view class="hero-deco deco-2" :style="{ backgroundColor: theme.accent, opacity: 0.07 }"></view>
					<view class="dh-top">
						<view class="category-badge" :style="{ color: theme.text, backgroundColor: 'rgba(255,255,255,0.72)' }">
							{{ course.category || '课程安排' }}
						</view>
						<view class="close-btn pressable" @click="$emit('close')">
							<app-icon name="close" size="30" color="dark" />
						</view>
					</view>
					<text class="dh-title">{{ course.name }}</text>
					<view class="dh-sub-row">
						<text class="dh-teacher">{{ course.teacher || '未填写教师' }}</text>
						<text class="dh-dot">·</text>
						<text class="dh-day">{{ DAY_FULL_NAMES[course.day - 1] }}</text>
					</view>
					<view class="dh-tags">
						<view class="dh-tag" :style="{ color: theme.text }">
							<text>{{ getWeekLabel(course, term.totalWeeks) }}</text>
						</view>
						<view class="dh-tag" :style="{ color: theme.text }">
							<text>{{ getSectionLabel(course) }}</text>
						</view>
						<view v-if="course.reminder" class="dh-tag reminder-on">
							<app-icon name="bell" size="20" color="primary" />
							<text>提前{{ course.reminderMinutes }}分钟</text>
						</view>
					</view>
				</view>

				<!-- 快捷操作 -->
				<view class="quick-actions">
					<view class="quick-item pressable" @click="$emit('toggle-reminder', course)">
						<view class="qa-icon" :class="{ active: course.reminder }">
							<app-icon :name="course.reminder ? 'bell' : 'bell-off'" size="34" :color="course.reminder ? 'primary' : 'default'" />
						</view>
						<text class="qa-label">{{ course.reminder ? '已开启提醒' : '开启提醒' }}</text>
					</view>
					<view class="quick-item pressable" @click="$emit('edit', course)">
						<view class="qa-icon">
							<app-icon name="edit" size="32" color="dark" />
						</view>
						<text class="qa-label">编辑课程</text>
					</view>
					<view class="quick-item pressable" @click="$emit('delete', course)">
						<view class="qa-icon danger">
							<app-icon name="trash" size="32" color="danger" />
						</view>
						<text class="qa-label danger-label">删除课程</text>
					</view>
				</view>

				<!-- 详细信息 -->
				<view class="info-card">
					<view class="info-row">
						<view class="ir-icon"><app-icon name="clock" size="32" color="primary" /></view>
						<view class="ir-body">
							<text class="ir-label">上课时间</text>
							<text class="ir-value">{{ DAY_FULL_NAMES[course.day - 1] }} · {{ getSectionLabel(course) }}</text>
							<text class="ir-sub">{{ courseTimes(course).start }} – {{ courseTimes(course).end }}{{ course.useCustomTime ? '（自定义时间）' : `（共 ${course.endSection - course.startSection + 1} 节次）` }}</text>
						</view>
					</view>
					<view class="ir-divider"></view>
					<view class="info-row">
						<view class="ir-icon"><app-icon name="map-pin" size="32" color="primary" /></view>
						<view class="ir-body">
							<text class="ir-label">上课地点</text>
							<text class="ir-value">{{ course.room || '暂未填写教室' }}</text>
						</view>
						<view class="copy-btn pressable" @click="copyRoom">
							<app-icon name="copy" size="24" color="primary" />
							<text>复制</text>
						</view>
					</view>
					<view class="ir-divider"></view>
					<view class="info-row">
						<view class="ir-icon"><app-icon name="user" size="32" color="primary" /></view>
						<view class="ir-body">
							<text class="ir-label">授课教师</text>
							<text class="ir-value">{{ course.teacher || '暂未填写教师' }}</text>
						</view>
					</view>
					<view class="ir-divider"></view>
					<view class="info-row">
						<view class="ir-icon"><app-icon name="layers" size="32" color="primary" /></view>
						<view class="ir-body">
							<text class="ir-label">上课周次</text>
							<text class="ir-value">第 {{ course.startWeek }} 周 – 第 {{ course.endWeek }} 周</text>
							<text class="ir-sub">{{ parityText }}</text>
						</view>
					</view>
					<template v-if="course.note">
						<view class="ir-divider"></view>
						<view class="info-row note-row">
							<view class="ir-icon"><app-icon name="book" size="32" color="primary" /></view>
							<view class="ir-body">
								<text class="ir-label">课程备注</text>
								<text class="note-text">{{ course.note }}</text>
							</view>
						</view>
					</template>
				</view>
				<!-- 本课关联待办 -->
				<view class="detail-sub-card">
					<view class="dsc-head">
						<view class="dsc-title-wrap">
							<app-icon name="clipboard" size="28" color="primary" />
							<text class="dsc-title">本课待办</text>
							<text class="dsc-count">{{ pendingCourseTaskCount }} 未完成</text>
						</view>
						<view class="dsc-add pressable" @click="$emit('add-task-for-course', course)">+ 添加</view>
					</view>
					<view v-if="relatedTasks.length" class="dsc-task-list">
						<view v-for="task in relatedTasks.slice(0, 4)" :key="task.id" class="dsc-task" :class="{ done: task.done }">
							<view class="dsc-check pressable" :class="{ checked: task.done }" @click.stop="$emit('toggle-task', task)">
								<app-icon v-if="task.done" name="check" size="22" color="white" />
							</view>
							<view class="dsc-task-body pressable" @click="$emit('edit-task', task)">
								<text class="dsc-task-title">{{ task.title }}</text>
								<text class="dsc-task-due" :class="getTaskDueInfo(task).state">{{ getTaskDueInfo(task).text }} · {{ task.type }}</text>
							</view>
						</view>
					</view>
					<text v-else class="dsc-empty">暂无关联作业或考试任务，点右上角「+ 添加」记一笔</text>
				</view>

				<!-- 课堂考勤 -->
				<view class="detail-sub-card" v-if="course">
					<view class="dsc-head">
						<view class="dsc-title-wrap">
							<app-icon name="chart" size="28" color="primary" />
							<text class="dsc-title">课堂考勤</text>
						</view>
						<text class="dsc-date">{{ dateContext }}</text>
					</view>
					<view class="att-buttons">
						<view class="att-btn pressable present" :class="{ active: currentAttendance === 'present' }" @click="markAttendance('present')">
							<app-icon name="check" size="26" :color="currentAttendance === 'present' ? 'white' : 'dark'" />
							<text>已出勤</text>
						</view>
						<view class="att-btn pressable leave" :class="{ active: currentAttendance === 'leave' }" @click="markAttendance('leave')">
							<app-icon name="clock" size="26" :color="currentAttendance === 'leave' ? 'dark' : 'dark'" />
							<text>请假</text>
						</view>
						<view class="att-btn pressable absent" :class="{ active: currentAttendance === 'absent' }" @click="markAttendance('absent')">
							<app-icon name="close" size="26" :color="currentAttendance === 'absent' ? 'white' : 'danger'" />
							<text>缺勤</text>
						</view>
					</view>
					<view class="att-summary">
						<text>本学期：出勤 {{ attStats.present }} · 请假 {{ attStats.leave }} · 缺勤 {{ attStats.absent }}</text>
						<text class="att-rate">出勤率 {{ attStats.rate !== null ? attStats.rate + '%' : '—' }}</text>
					</view>
				</view>
			</scroll-view>

			<view class="sheet-footer">
				<view class="footer-btn secondary pressable" @click="$emit('edit', course)">
					<app-icon name="edit" size="28" color="dark" />
					<text>编辑</text>
				</view>
				<view class="footer-btn primary pressable" @click="copyRoom">
					<text>复制上课信息</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import { DAY_NAMES, DAY_FULL_NAMES, getColorTheme, getCourseTimes, getSectionLabel, getWeekLabel, normalizeSectionTimes } from '../utils/timetable.js'
	import { getTaskDueInfo, sortTasks, summarizeAttendance } from '../utils/study-tools.js'
	import sheetDragMixin from '../utils/sheet-drag.js'

	export default {
		name: 'CourseDetailSheet',
		components: { AppIcon },
		mixins: [sheetDragMixin],
		props: {
			visible: { type: Boolean, default: false },
			course: { type: Object, default: null },
			term: { type: Object, required: true },
			sectionTimes: { type: Array, default: () => [] },
			tasks: { type: Array, default: () => [] },
			attendanceMap: { type: Object, default: () => ({}) },
			dateContext: { type: String, default: '' }
		},
		emits: ['close', 'edit', 'delete', 'toggle-reminder', 'toggle-task', 'add-task-for-course', 'edit-task', 'mark-attendance'],
		data() {
			return { DAY_NAMES, DAY_FULL_NAMES }
		},
		computed: {
			relatedTasks() {
				return sortTasks(this.tasks.filter((t) => this.course && t.courseId === this.course.id), new Date())
			},
			pendingCourseTaskCount() {
				return this.relatedTasks.filter((t) => !t.done).length
			},
			currentAttendance() {
				if (!this.course || !this.dateContext) return ''
				return this.attendanceMap[`${this.course.id}_${this.dateContext}`] || ''
			},
			attStats() {
				return summarizeAttendance(this.attendanceMap, this.course ? this.course.id : null)
			},
			normalizedSections() {
				return normalizeSectionTimes(this.sectionTimes)
			},
			theme() {
				return this.course ? getColorTheme(this.course.color) : getColorTheme('indigo')
			},
			parityText() {
				if (!this.course) return ''
				if (Array.isArray(this.course.customWeeks) && this.course.customWeeks.length) return `指定周上课（共 ${this.course.customWeeks.length} 周，第 ${this.course.customWeeks.join('、')} 周）`
				if (this.course.weekType === 'odd') return '单周上课（第 1、3、5… 周）'
				if (this.course.weekType === 'even') return '双周上课（第 2、4、6… 周）'
				return '每周固定上课'
			}
		},
		methods: {
			getTaskDueInfo(task) {
				return getTaskDueInfo(task, new Date())
			},
			markAttendance(status) {
				if (!this.course || !this.dateContext) return
				this.$emit('mark-attendance', { courseId: this.course.id, dateStr: this.dateContext, status })
			},
			courseTimes(course) {
				return getCourseTimes(course, this.normalizedSections)
			},
			getSectionLabel,
			getWeekLabel,
			handleMaskClick() {
				this.$emit('close')
			},
			copyRoom() {
				if (!this.course) return
				const t = this.courseTimes(this.course)
				const text = `${this.course.name}\n时间：${DAY_NAMES[this.course.day - 1]} ${t.start}-${t.end}（${getSectionLabel(this.course)}）\n地点：${this.course.room}\n教师：${this.course.teacher}`
				uni.setClipboardData({
					data: text,
					success: () => {
						uni.showToast({ title: '上课信息已复制', icon: 'none' })
					}
				})
			}
		}
	}
</script>

<style scoped>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 900;
		background: rgba(20, 26, 46, 0.48);
		backdrop-filter: blur(4px);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		animation: fadeIn 0.2s ease;
	}

	.detail-sheet {
		width: 100%;
		max-width: 520px;
		max-height: 90vh;
		background: #F7F8FC;
		border-radius: 36rpx 36rpx 0 0;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		padding-bottom: env(safe-area-inset-bottom);
		animation: slideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.drag-handle {
		width: 72rpx;
		height: 8rpx;
		border-radius: 8rpx;
		background: #D6DAE5;
		margin: 16rpx auto 12rpx;
		flex-shrink: 0;
	}

	.drag-handle-zone {
		position: relative;
		z-index: 5;
		width: 100%;
		height: 36rpx;
		touch-action: none;
		user-select: none;
		cursor: grab;
		flex-shrink: 0;
	}

	.drag-handle-zone::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		height: 112rpx;
	}

	.drag-handle-zone:active {

		cursor: grabbing;
	}

	.drag-handle-zone .drag-handle {
		pointer-events: none;
		position: absolute;
		left: 50%;
		top: 16rpx;
		transform: translateX(-50%);
		margin: 0;
	}

	.sheet-dragging {
		animation: none !important;
		will-change: transform;
	}

	.detail-scroll {
		flex: 1;
		height: auto;
		max-height: calc(90vh - 180rpx);
		padding: 0 24rpx;
	}

	.detail-hero {
		position: relative;
		overflow: hidden;
		border-radius: 30rpx;
		padding: 28rpx 28rpx 26rpx;
		margin-top: 6rpx;
	}

	.hero-deco {
		position: absolute;
		border-radius: 50%;
	}

	.deco-1 {
		width: 280rpx;
		height: 280rpx;
		right: -100rpx;
		top: -110rpx;
	}

	.deco-2 {
		width: 150rpx;
		height: 150rpx;
		right: 90rpx;
		bottom: -70rpx;
	}

	.dh-top {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.category-badge {
		font-size: 21rpx;
		font-weight: 600;
		padding: 8rpx 18rpx;
		border-radius: 16rpx;
	}

	.close-btn {
		width: 60rpx;
		height: 60rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.75);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.dh-title {
		position: relative;
		display: block;
		font-size: 44rpx;
		font-weight: 750;
		color: #1B2440;
		margin-top: 22rpx;
		line-height: 1.3;
	}

	.dh-sub-row {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10rpx;
		margin-top: 12rpx;
		font-size: 26rpx;
		color: #4F5A73;
	}

	.dh-dot {
		color: #A1A9B8;
	}

	.dh-tags {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		margin-top: 22rpx;
	}

	.dh-tag {
		display: flex;
		align-items: center;
		gap: 6rpx;
		padding: 8rpx 16rpx;
		border-radius: 14rpx;
		background: rgba(255, 255, 255, 0.66);
		font-size: 22rpx;
		font-weight: 500;
	}

	.dh-tag.reminder-on {
		color: #5B5BD6;
	}

	.quick-actions {
		display: flex;
		background: #FFFFFF;
		border-radius: 28rpx;
		padding: 24rpx 10rpx;
		margin-top: 20rpx;
	}

	.quick-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12rpx;
	}

	.qa-icon {
		width: 88rpx;
		height: 88rpx;
		border-radius: 26rpx;
		background: #F5F6FA;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.qa-icon.active {
		background: #ECEBFF;
	}

	.qa-icon.danger {
		background: #FFF1EF;
	}

	.qa-label {
		font-size: 23rpx;
		color: #4F5A73;
	}

	.danger-label {
		color: #E5484D;
	}

	.info-card {
		background: #FFFFFF;
		border-radius: 28rpx;
		padding: 8rpx 24rpx;
		margin: 20rpx 0 28rpx;
	}

	.info-row {
		display: flex;
		align-items: center;
		gap: 18rpx;
		padding: 22rpx 0;
	}

	.ir-icon {
		width: 64rpx;
		height: 64rpx;
		border-radius: 20rpx;
		background: #F3F2FF;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.ir-body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	.ir-label {
		font-size: 22rpx;
		color: #98A2B3;
	}

	.ir-value {
		font-size: 28rpx;
		font-weight: 600;
		color: #1B2440;
	}

	.ir-sub {
		font-size: 23rpx;
		color: #68748B;
	}

	.note-text {
		font-size: 25rpx;
		color: #4F5A73;
		line-height: 1.6;
	}

	.ir-divider {
		height: 1rpx;
		background: #F2F3F8;
		margin-left: 82rpx;
	}

	.copy-btn {
		display: flex;
		align-items: center;
		gap: 4rpx;
		font-size: 22rpx;
		color: #5B5BD6;
		background: #F0EFFF;
		padding: 10rpx 18rpx;
		border-radius: 14rpx;
	}

	.detail-sub-card {
		background: #FFFDF8;
		border: 2rpx solid #172033;
		border-radius: 26rpx;
		padding: 22rpx;
		margin-bottom: 20rpx;
		box-shadow: 4rpx 4rpx 0 rgba(23, 32, 51, 0.14);
	}

	.dsc-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 16rpx;
	}

	.dsc-title-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.dsc-title {
		font-size: 28rpx;
		font-weight: 800;
		color: #172033;
	}

	.dsc-count {
		font-size: 20rpx;
		font-weight: 700;
		color: #2D4CFF;
		background: #DCE3FF;
		padding: 2rpx 10rpx;
		border-radius: 10rpx;
	}

	.dsc-date {
		font-size: 21rpx;
		color: #68748B;
		font-weight: 600;
	}

	.dsc-add {
		padding: 8rpx 18rpx;
		border-radius: 14rpx;
		background: #D5F552;
		border: 2rpx solid #172033;
		font-size: 22rpx;
		font-weight: 700;
		color: #172033;
	}

	.dsc-task-list {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.dsc-task {
		display: flex;
		align-items: center;
		gap: 12rpx;
		padding: 14rpx;
		border-radius: 16rpx;
		background: #F6F3EB;
	}

	.dsc-task.done {
		opacity: 0.55;
	}

	.dsc-check {
		width: 38rpx;
		height: 38rpx;
		border-radius: 10rpx;
		background: #FFFFFF;
		border: 2rpx solid #172033;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.dsc-check.checked {
		background: #2D4CFF;
	}

	.dsc-task-body {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
		flex: 1;
	}

	.dsc-task-title {
		font-size: 25rpx;
		font-weight: 650;
		color: #172033;
	}

	.dsc-task-due {
		font-size: 21rpx;
		color: #68748B;
	}

	.dsc-task-due.overdue { color: #E5482C; }
	.dsc-task-due.today { color: #2D4CFF; }

	.dsc-empty {
		font-size: 22rpx;
		color: #7A8498;
	}

	.att-buttons {
		display: flex;
		gap: 12rpx;
	}

	.att-btn {
		flex: 1;
		height: 76rpx;
		border-radius: 18rpx;
		border: 2rpx solid #172033;
		background: #F6F3EB;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		font-size: 24rpx;
		font-weight: 700;
		color: #172033;
	}

	.att-btn.present.active { background: #2D4CFF; color: #FFFFFF; box-shadow: 3rpx 3rpx 0 #172033; }
	.att-btn.leave.active { background: #FFD43B; color: #172033; box-shadow: 3rpx 3rpx 0 #172033; }
	.att-btn.absent.active { background: #FF5A36; color: #FFFFFF; box-shadow: 3rpx 3rpx 0 #172033; }

	.att-summary {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 18rpx;
		font-size: 21rpx;
		color: #556074;
	}

	.att-rate {
		font-weight: 800;
		color: #2D4CFF;
		font-size: 24rpx;
	}

	.sheet-footer {
		flex-shrink: 0;
		display: flex;
		gap: 18rpx;
		padding: 20rpx 24rpx 24rpx;
		background: #FFFFFF;
		border-top: 1rpx solid #EEF0F5;
	}

	.footer-btn {
		height: 92rpx;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		font-size: 28rpx;
		font-weight: 600;
	}

	.footer-btn.secondary {
		width: 210rpx;
		background: #F2F3F8;
		color: #1B2440;
	}

	.footer-btn.primary {
		flex: 1;
		background: #5B5BD6;
		color: #FFFFFF;
		box-shadow: 0 10rpx 24rpx rgba(91, 91, 214, 0.22);
	}

	@keyframes fadeIn {
		from { opacity: 0; }
		to { opacity: 1; }
	}

	@keyframes slideUp {
		from { transform: translateY(100%); }
		to { transform: translateY(0); }
	}
</style>

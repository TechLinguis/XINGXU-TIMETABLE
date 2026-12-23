<template>
	<view v-if="visible" class="tc-overlay" @click="$emit('close')">
		<view class="tc-sheet" @click.stop>
			<view class="tc-handle"></view>
			<view class="tc-header">
				<view class="tc-header-left">
					<view class="tc-logo"><app-icon name="clipboard" size="34" color="white" /></view>
					<view>
						<text class="tc-title">学习待办看板</text>
						<text class="tc-subtitle">作业、考试与报告集中管理</text>
					</view>
				</view>
				<view class="tc-close pressable" @click="$emit('close')">
					<app-icon name="close" size="28" color="dark" />
				</view>
			</view>

			<view class="tc-stats">
				<view class="tcs-item"><text class="tcs-num">{{ pendingCount }}</text><text class="tcs-label">未完成</text></view>
				<view class="tcs-item coral"><text class="tcs-num">{{ overdueCount }}</text><text class="tcs-label">已逾期</text></view>
				<view class="tcs-item blue"><text class="tcs-num">{{ todayCount }}</text><text class="tcs-label">今日截止</text></view>
				<view class="tcs-item"><text class="tcs-num">{{ completionRate }}%</text><text class="tcs-label">完成率</text></view>
			</view>
			<view class="tc-progress"><view class="tcp-bar" :style="{ width: completionRate + '%' }"></view></view>

			<view class="tc-tabs">
				<view v-for="tab in tabs" :key="tab.key" class="tc-tab pressable" :class="{ active: filterTab === tab.key }" @click="filterTab = tab.key">
					{{ tab.label }}
				</view>
			</view>

			<scroll-view scroll-y class="tc-scroll">
				<view v-if="filteredTasks.length" class="task-list">
					<view v-for="task in filteredTasks" :key="task.id" class="task-row" :class="{ done: task.done }">
						<view class="t-check pressable" :class="{ checked: task.done }" @click.stop="$emit('toggle-task', task)">
							<app-icon v-if="task.done" name="check" size="24" color="white" />
						</view>
						<view class="t-main pressable" @click="$emit('edit-task', task)">
							<view class="t-title-line">
								<text class="t-title">{{ task.title }}</text>
								<text class="t-type-badge" :class="typeClass(task.type)">{{ task.type }}</text>
							</view>
							<view class="t-meta-line">
								<text class="t-due" :class="dueClass(task)">{{ dueInfo(task).text }}</text>
								<text v-if="courseName(task.courseId)" class="t-course">{{ courseName(task.courseId) }}</text>
								<text v-if="task.priority !== 'normal' && !task.done" class="t-priority" :class="task.priority">{{ task.priority === 'urgent' ? '紧急' : '重要' }}</text>
							</view>
							<text v-if="task.note" class="t-note">{{ task.note }}</text>
						</view>
						<view class="t-delete pressable" @click.stop="$emit('delete-task', task)">
							<app-icon name="trash" size="28" color="danger" />
						</view>
					</view>
				</view>

				<view v-else class="tc-empty">
					<app-icon name="clipboard" size="56" color="primary" />
					<text class="tce-title">{{ filterTab === 'done' ? '还没有已完成的待办' : '太棒了，暂无未完成的待办' }}</text>
					<text class="tce-desc">添加作业、考试或报告截止时间，再也不怕临时抱佛脚</text>
					<view class="tce-btn pressable" @click="$emit('create-task')">+ 新建待办</view>
				</view>
			</scroll-view>

			<view class="tc-footer">
				<view class="tc-add-btn pressable" @click="$emit('create-task')">
					<app-icon name="plus" size="30" color="white" />
					<text>新建学习待办</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import { getTaskDueInfo, sortTasks, taskDueMs } from '../utils/study-tools.js'
	import { parseDate, diffDays } from '../utils/timetable.js'

	export default {
		name: 'TaskCenterSheet',
		components: { AppIcon },
		props: {
			visible: { type: Boolean, default: false },
			tasks: { type: Array, default: () => [] },
			courses: { type: Array, default: () => [] },
			now: { type: Date, default: () => new Date() }
		},
		emits: ['close', 'create-task', 'edit-task', 'delete-task', 'toggle-task'],
		data() {
			return {
				filterTab: 'pending',
				tabs: [
					{ key: 'pending', label: '未完成' },
					{ key: 'done', label: '已完成' },
					{ key: 'all', label: '全部' }
				]
			}
		},
		computed: {
			pendingCount() {
				return this.tasks.filter((t) => !t.done).length
			},
			overdueCount() {
				return this.tasks.filter((t) => !t.done && getTaskDueInfo(t, this.now).state === 'overdue').length
			},
			todayCount() {
				return this.tasks.filter((t) => !t.done && getTaskDueInfo(t, this.now).diffDays === 0).length
			},
			completionRate() {
				if (!this.tasks.length) return 0
				const done = this.tasks.filter((t) => t.done).length
				return Math.round((done / this.tasks.length) * 100)
			},
			filteredTasks() {
				let list = this.tasks
				if (this.filterTab === 'pending') list = list.filter((t) => !t.done)
				else if (this.filterTab === 'done') list = list.filter((t) => t.done)
				if (this.filterTab === 'done') return [...list].sort((a, b) => taskDueMs(b) - taskDueMs(a))
				return sortTasks(list, this.now)
			}
		},
		methods: {
			dueInfo(task) {
				return getTaskDueInfo(task, this.now)
			},
			dueClass(task) {
				if (task.done) return 'done-text'
				return getTaskDueInfo(task, this.now).state
			},
			typeClass(type) {
				if (type === '考试') return 'exam'
				if (type === '报告') return 'report'
				return 'homework'
			},
			courseName(id) {
				if (!id) return ''
				const found = this.courses.find((c) => c.id === id)
				return found ? found.name : ''
			}
		}
	}
</script>

<style scoped>
	.tc-overlay {
		position: fixed;
		inset: 0;
		z-index: 940;
		background: rgba(23, 32, 51, 0.48);
		backdrop-filter: blur(4px);
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}

	.tc-sheet {
		width: 100%;
		max-width: 520px;
		height: 90vh;
		max-height: 980px;
		background: #F4F0E6;
		border-radius: 36rpx 36rpx 0 0;
		border-top: 3rpx solid #172033;
		box-shadow: 0 -12rpx 0 #D5F552;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		padding-bottom: env(safe-area-inset-bottom);
	}

	.tc-handle {
		width: 72rpx;
		height: 8rpx;
		border-radius: 8rpx;
		background: #C8C3B8;
		margin: 14rpx auto 6rpx;
	}

	.tc-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16rpx 24rpx;
	}

	.tc-header-left {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.tc-logo {
		width: 76rpx;
		height: 76rpx;
		border-radius: 22rpx;
		background: #2D4CFF;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 #172033;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.tc-title {
		display: block;
		font-size: 32rpx;
		font-weight: 850;
		color: #172033;
	}

	.tc-subtitle {
		display: block;
		font-size: 21rpx;
		color: #68748B;
		margin-top: 4rpx;
	}

	.tc-close {
		width: 60rpx;
		height: 60rpx;
		border-radius: 50%;
		background: #FFFDF8;
		border: 2rpx solid #172033;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.tc-stats {
		margin: 4rpx 24rpx 14rpx;
		padding: 20rpx 10rpx;
		border-radius: 22rpx;
		background: #FFFDF8;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 4rpx 0 #172033;
		display: flex;
	}

	.tcs-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4rpx;
	}

	.tcs-num {
		font-size: 34rpx;
		font-weight: 900;
		color: #172033;
	}

	.tcs-item.coral .tcs-num { color: #E5482C; }
	.tcs-item.blue .tcs-num { color: #2D4CFF; }

	.tcs-label {
		font-size: 20rpx;
		color: #68748B;
	}

	.tc-progress {
		margin: 0 24rpx 16rpx;
		height: 14rpx;
		border-radius: 10rpx;
		background: #E6E1D5;
		border: 1.5rpx solid #172033;
		overflow: hidden;
	}

	.tcp-bar {
		height: 100%;
		background: #D5F552;
		transition: width 0.25s ease;
	}

	.tc-tabs {
		display: flex;
		gap: 12rpx;
		padding: 0 24rpx 16rpx;
	}

	.tc-tab {
		padding: 10rpx 24rpx;
		border-radius: 16rpx;
		font-size: 23rpx;
		font-weight: 700;
		color: #556074;
		background: #E9E4D8;
		border: 1.5rpx solid rgba(23, 32, 51, 0.3);
	}

	.tc-tab.active {
		background: #D5F552;
		color: #172033;
		border-color: #172033;
		box-shadow: 2rpx 2rpx 0 #172033;
	}

	.tc-scroll {
		flex: 1;
		height: 0;
		min-height: 0;
		padding: 0 24rpx;
	}

	.task-list {
		display: flex;
		flex-direction: column;
		gap: 14rpx;
		padding-bottom: 20rpx;
	}

	.task-row {
		display: flex;
		align-items: flex-start;
		gap: 14rpx;
		padding: 20rpx;
		border-radius: 22rpx;
		background: #FFFDF8;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 4rpx 0 rgba(23, 32, 51, 0.85);
	}

	.task-row.done {
		opacity: 0.6;
		box-shadow: none;
	}

	.t-check {
		width: 42rpx;
		height: 42rpx;
		border-radius: 12rpx;
		border: 2rpx solid #172033;
		background: #FFFFFF;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-top: 4rpx;
		flex-shrink: 0;
	}

	.t-check.checked {
		background: #2D4CFF;
	}

	.t-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.t-title-line {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10rpx;
	}

	.task-row.done .t-title {
		text-decoration: line-through;
	}

	.t-title {
		font-size: 27rpx;
		font-weight: 750;
		color: #172033;
	}

	.t-type-badge {
		font-size: 19rpx;
		font-weight: 700;
		padding: 2rpx 10rpx;
		border-radius: 8rpx;
		border: 1rpx solid #172033;
	}

	.t-type-badge.exam { background: #FFDDD4; color: #9B2E16; }
	.t-type-badge.report { background: #D5F552; color: #172033; }
	.t-type-badge.homework { background: #DCE3FF; color: #1E38B8; }

	.t-meta-line {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10rpx;
		font-size: 21rpx;
	}

	.t-due {
		font-weight: 700;
		color: #556074;
	}

	.t-due.overdue { color: #E5482C; }
	.t-due.today { color: #2D4CFF; }
	.t-due.done-text { color: #7A8498; }

	.t-course {
		color: #556074;
		background: #F1EDE2;
		padding: 2rpx 10rpx;
		border-radius: 8rpx;
	}

	.t-priority.urgent { color: #E5482C; font-weight: 800; }
	.t-priority.important { color: #B87200; font-weight: 700; }

	.t-note {
		font-size: 22rpx;
		color: #68748B;
		line-height: 1.4;
	}

	.t-delete {
		width: 52rpx;
		height: 52rpx;
		border-radius: 14rpx;
		background: #FFF1EE;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.tc-empty {
		padding: 60rpx 30rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.tce-title {
		margin-top: 22rpx;
		font-size: 29rpx;
		font-weight: 800;
		color: #172033;
	}

	.tce-desc {
		margin-top: 10rpx;
		font-size: 23rpx;
		color: #7A8498;
		line-height: 1.5;
	}

	.tce-btn {
		margin-top: 26rpx;
		padding: 16rpx 34rpx;
		border-radius: 20rpx;
		background: #2D4CFF;
		color: #FFFFFF;
		font-weight: 700;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 4rpx 0 #172033;
	}

	.tc-footer {
		padding: 18rpx 24rpx 24rpx;
		background: #FFFDF8;
		border-top: 2rpx solid #172033;
	}

	.tc-add-btn {
		height: 88rpx;
		border-radius: 22rpx;
		background: #2D4CFF;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 4rpx 0 #172033;
		color: #FFFFFF;
		font-size: 27rpx;
		font-weight: 750;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
	}
</style>

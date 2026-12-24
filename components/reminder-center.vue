<template>
	<view class="reminder-view">
		<!-- 全局提醒主卡片 -->
		<view class="reminder-hero" :class="{ off: !settings.reminderEnabled }">
			<view class="rh-bg-circle"></view>
			<view class="rh-top">
				<view class="rh-icon-box" :class="{ off: !settings.reminderEnabled }">
					<app-icon :name="settings.reminderEnabled ? 'bell' : 'bell-off'" size="48" :color="settings.reminderEnabled ? 'primary' : 'muted'" />
				</view>
				<view class="rh-switch-wrap">
					<text class="rh-state-text">{{ settings.reminderEnabled ? '提醒已开启' : '提醒已暂停' }}</text>
					<switch :checked="settings.reminderEnabled" color="#2D4CFF" style="transform: scale(0.9)" @change="$emit('update-settings', { reminderEnabled: $event.detail.value })" />
				</view>
			</view>
			<text class="rh-title">{{ settings.reminderEnabled ? '不错过每一节重要的课' : '开启提醒，准时奔赴课堂' }}</text>
			<text class="rh-desc">
				{{ settings.reminderEnabled ? `当前有 ${enabledCourses.length} 门课程已设置提醒，到点自动通知` : '下方课程提醒开关将暂时不会触发通知' }}
			</text>

			<view class="rh-divider"></view>
			<view class="rh-time-head">
				<text class="rh-time-label">提前提醒时间</text>
				<text class="rh-time-tip">同步应用到全部课程</text>
			</view>
			<view class="rh-time-options">
				<view
					v-for="mins in minuteOptions"
					:key="mins"
					class="rh-time-chip pressable"
					:class="{ active: settings.reminderMinutes === mins }"
					@click="$emit('apply-minutes', mins)"
				>
					提前{{ mins }}分
				</view>
			</view>

			<view class="test-row">
				<view class="test-btn pressable" @click="$emit('test-reminder')">
					<app-icon name="sparkles" size="28" color="white" />
					<text>发送测试提醒</text>
				</view>
				<text class="test-hint">立即预览通知效果</text>
			</view>
			<!-- #ifdef APP-PLUS -->
			<view class="notif-settings-link pressable" @click="$emit('open-notification-settings')">
				<app-icon name="settings" size="24" color="dark" />
				<text>系统通知权限设置（若收不到通知点此开启）</text>
				<app-icon name="chevron-right" size="24" color="muted" />
			</view>
			<!-- #endif -->
		</view>

		<!-- 筛选标签 -->
		<view class="list-head-row">
			<view class="tab-pills">
				<view class="tab-pill pressable" :class="{ active: activeTab === 'upcoming' }" @click="activeTab = 'upcoming'">
					即将上课
					<text class="pill-count">{{ upcomingReminderList.length }}</text>
				</view>
				<view class="tab-pill pressable" :class="{ active: activeTab === 'today' }" @click="activeTab = 'today'">
					今天
					<text class="pill-count">{{ todayReminderList.length }}</text>
				</view>
			</view>
			<text class="head-count-text">{{ enabledCourses.length }} 门已开启</text>
		</view>

		<!-- 提醒课程列表 -->
		<view v-if="displayedList.length" class="reminder-list">
			<view
				v-for="item in displayedList"
				:key="item.course.id"
				class="reminder-card pressable"
				@click="$emit('open-course', item.course)"
			>
				<view class="rc-day-box" :style="{ backgroundColor: getTheme(item.course.color).bg }">
					<text class="rc-day" :style="{ color: getTheme(item.course.color).text }">{{ item.dayLabel }}</text>
					<text class="rc-sec">{{ item.course.startSection }}-{{ item.course.endSection }}</text>
				</view>
				<view class="rc-main">
					<view class="rc-title-row">
						<text class="rc-title">{{ item.course.name }}</text>
						<text v-if="!settings.reminderEnabled" class="rc-paused-tag">全局暂停</text>
					</view>
					<text class="rc-time">{{ item.timeLabel }} · {{ courseTimes(item.course).start }}</text>
					<view class="rc-sub-row">
						<text class="rc-room">{{ item.course.room }}</text>
						<text class="rc-advance">提前 {{ item.course.reminderMinutes || settings.reminderMinutes }} 分钟</text>
					</view>
				</view>
				<view @click.stop>
					<switch
						:checked="Boolean(item.course.reminder)"
						color="#2D4CFF"
						style="transform: scale(0.82)"
						@change="$emit('toggle-course', item.course, $event.detail.value)"
					/>
				</view>
			</view>
		</view>

		<view v-else class="empty-card">
			<empty-state
				icon="bell"
				:title="activeTab === 'today' ? '今天没有开启提醒的课程' : '还没有开启上课提醒'"
				:description="activeTab === 'today' ? '可以切换到「即将上课」查看本周后续提醒，或为课程开启提醒。' : '开启后，上课前将自动弹出提醒横幅与通知，再也不用担心错过课程。'"
				:action-text="activeTab === 'today' ? '' : '一键开启全部课程提醒'"
				:secondary-text="activeTab === 'today' ? '查看即将上课' : '新增课程'"
				@action="$emit('enable-all')"
				@secondary="handleEmptySecondary"
			/>
		</view>

		<!-- 提醒说明 -->
		<view class="tips-card">
			<text class="tips-title">温馨提醒</text>
			<view class="tip-line">
				<view class="tip-dot"></view>
				<text>课程编辑页可单独调整每门课的提醒开关和提前分钟数</text>
			</view>
			<view class="tip-line">
				<view class="tip-dot"></view>
				<text>保持应用在前台运行时，将在设定时间自动推送提醒横幅</text>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import EmptyState from './empty-state.vue'
	import { DAY_NAMES, getColorTheme, getCourseTimes, getWeekForDate, isCourseInWeek, getDayOfWeek, normalizeSectionTimes } from '../utils/timetable.js'

	export default {
		name: 'ReminderCenter',
		components: { AppIcon, EmptyState },
		props: {
			courses: { type: Array, default: () => [] },
			settings: { type: Object, required: true },
			term: { type: Object, required: true },
			now: { type: Date, default: () => new Date() }
		},
		emits: ['update-settings', 'apply-minutes', 'toggle-course', 'enable-all', 'test-reminder', 'open-course', 'add-course', 'open-notification-settings'],
		data() {
			return {
				activeTab: 'upcoming',
				minuteOptions: [5, 10, 15, 30, 45]
			}
		},
		computed: {
			normalizedSections() {
				return normalizeSectionTimes(this.settings.sectionTimes)
			},
			enabledCourses() {
				return this.courses.filter((course) => Boolean(course.reminder))
			},
			upcomingReminderList() {
				const todayDay = getDayOfWeek(this.now)
				const currentMinutes = this.now.getHours() * 60 + this.now.getMinutes()
				const currentWeek = getWeekForDate(this.term, this.now)

				return this.enabledCourses.map((course) => {
					let dayOffset = Number(course.day) - todayDay
					if (dayOffset < 0 || dayOffset === 0 && this.courseTimes(course).endMinutes <= currentMinutes) {
						dayOffset += 7
					}
					// 如果本周后续仍开课，优先排本周；跨周则顺延到下周
					const nextDate = new Date(this.now.getFullYear(), this.now.getMonth(), this.now.getDate() + dayOffset)
					const weekForDate = getWeekForDate(this.term, nextDate)
					if (!isCourseInWeek(course, weekForDate)) {
						for (let extra = 7; extra <= 28; extra += 7) {
							const tryDate = new Date(this.now.getFullYear(), this.now.getMonth(), this.now.getDate() + dayOffset + extra)
							if (isCourseInWeek(course, getWeekForDate(this.term, tryDate))) {
								dayOffset += extra
								break
							}
						}
					}
					return {
						course,
						dayOffset,
						dayLabel: dayOffset === 0 ? '今天' : dayOffset === 1 ? '明天' : DAY_NAMES[course.day - 1],
						timeLabel: dayOffset === 0 ? '今天' : dayOffset === 1 ? '明天' : DAY_NAMES[course.day - 1]
					}
				}).sort((a, b) => a.dayOffset - b.dayOffset || this.courseTimes(a.course).startMinutes - this.courseTimes(b.course).startMinutes).slice(0, 20)
			},
			todayReminderList() {
				const todayDay = getDayOfWeek(this.now)
				return this.enabledCourses
					.filter((course) => Number(course.day) === todayDay)
					.sort((a, b) => a.startSection - b.startSection)
					.map((course) => ({
						course,
						dayLabel: '今天',
						timeLabel: DAY_NAMES[course.day - 1]
					}))
			},
			displayedList() {
				return this.activeTab === 'today' ? this.todayReminderList : this.upcomingReminderList
			}
		},
		methods: {
			courseTimes(course) {
				return getCourseTimes(course, this.normalizedSections)
			},
			getTheme: getColorTheme,
			handleEmptySecondary() {
				if (this.activeTab === 'today') {
					this.activeTab = 'upcoming'
				} else {
					this.$emit('add-course', { day: getDayOfWeek(this.now) })
				}
			}
		}
	}
</script>

<style scoped>
	.reminder-view {
		padding: 0 24rpx;
	}

	.reminder-hero {
		position: relative;
		overflow: hidden;
		border-radius: 32rpx;
		padding: 32rpx 28rpx 28rpx;
		background: linear-gradient(145deg, #F0EEFF 0%, #F7F6FF 55%, #EEF6FF 100%);
		border: 1rpx solid #E5E2FF;
	}

	.reminder-hero.off {
		background: #F2F3F7;
		border-color: #E6E8EF;
	}

	.rh-bg-circle {
		position: absolute;
		right: -60rpx;
		top: -70rpx;
		width: 260rpx;
		height: 260rpx;
		border-radius: 50%;
		background: rgba(91, 91, 214, 0.06);
		pointer-events: none;
	}

	.rh-top {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.rh-icon-box {
		width: 96rpx;
		height: 96rpx;
		border-radius: 30rpx;
		background: #FFFFFF;
		box-shadow: 0 12rpx 28rpx rgba(91, 91, 214, 0.14);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.rh-icon-box.off {
		box-shadow: none;
	}

	.rh-switch-wrap {
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.rh-state-text {
		font-size: 23rpx;
		font-weight: 600;
		color: #5B5BD6;
	}

	.rh-title {
		display: block;
		position: relative;
		font-size: 36rpx;
		font-weight: 750;
		color: #1B2440;
		margin-top: 24rpx;
	}

	.rh-desc {
		display: block;
		position: relative;
		font-size: 24rpx;
		color: #68748B;
		margin-top: 10rpx;
		line-height: 1.5;
	}

	.rh-divider {
		height: 1rpx;
		background: rgba(91, 91, 214, 0.1);
		margin: 26rpx 0 22rpx;
	}

	.rh-time-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.rh-time-label {
		font-size: 26rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.rh-time-tip {
		font-size: 21rpx;
		color: #8A93A6;
	}

	.rh-time-options {
		display: flex;
		gap: 12rpx;
		margin-top: 16rpx;
	}

	.rh-time-chip {
		flex: 1;
		height: 66rpx;
		border-radius: 18rpx;
		background: rgba(255, 255, 255, 0.85);
		color: #68748B;
		font-size: 22rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		white-space: nowrap;
	}

	.rh-time-chip.active {
		background: #5B5BD6;
		color: #FFFFFF;
		font-weight: 600;
		box-shadow: 0 8rpx 18rpx rgba(91, 91, 214, 0.24);
	}

	.test-row {
		display: flex;
		align-items: center;
		gap: 16rpx;
		margin-top: 24rpx;
	}

	.test-btn {
		height: 68rpx;
		padding: 0 24rpx;
		border-radius: 20rpx;
		background: #1B2440;
		color: #FFFFFF;
		font-size: 23rpx;
		display: flex;
		align-items: center;
		gap: 8rpx;
	}

	.notif-settings-link {
		margin-top: 20rpx;
		padding: 16rpx 20rpx;
		background: rgba(255, 255, 255, 0.7);
		border: 2rpx solid #172033;
		border-radius: 14rpx;
		display: flex;
		align-items: center;
		gap: 10rpx;
		font-size: 23rpx;
		font-weight: 700;
		color: #172033;
	}

	.notif-settings-link text {
		flex: 1;
	}

	.test-hint {
		font-size: 21rpx;
		color: #8A93A6;
	}

	.list-head-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: 32rpx 2rpx 20rpx;
	}

	.tab-pills {
		display: flex;
		background: #E9EBF3;
		border-radius: 20rpx;
		padding: 6rpx;
		gap: 4rpx;
	}

	.tab-pill {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 12rpx 22rpx;
		border-radius: 16rpx;
		font-size: 24rpx;
		color: #68748B;
	}

	.tab-pill.active {
		background: #FFFFFF;
		color: #1B2440;
		font-weight: 650;
		box-shadow: 0 4rpx 12rpx rgba(27, 36, 64, 0.06);
	}

	.pill-count {
		font-size: 21rpx;
		padding: 0 8rpx;
		border-radius: 10rpx;
		background: #F0F1F7;
	}

	.tab-pill.active .pill-count {
		background: #EEEDFF;
		color: #5B5BD6;
	}

	.head-count-text {
		font-size: 22rpx;
		color: #8A93A6;
	}

	.reminder-list {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
	}

	.reminder-card {
		background: #FFFFFF;
		border-radius: 26rpx;
		padding: 22rpx 22rpx;
		display: flex;
		align-items: center;
		gap: 20rpx;
		box-shadow: 0 6rpx 20rpx rgba(27, 36, 64, 0.035);
	}

	.rc-day-box {
		width: 96rpx;
		height: 112rpx;
		border-radius: 22rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
		flex-shrink: 0;
	}

	.rc-day {
		font-size: 23rpx;
		font-weight: 650;
	}

	.rc-sec {
		font-size: 22rpx;
		color: #4F5A73;
	}

	.rc-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	.rc-title-row {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.rc-title {
		font-size: 29rpx;
		font-weight: 650;
		color: #1B2440;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.rc-paused-tag {
		font-size: 19rpx;
		color: #8A93A6;
		background: #F2F3F8;
		padding: 2rpx 8rpx;
		border-radius: 8rpx;
		white-space: nowrap;
	}

	.rc-time {
		font-size: 23rpx;
		color: #4F5A73;
		margin-top: 8rpx;
	}

	.rc-sub-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 8rpx;
	}

	.rc-room {
		font-size: 22rpx;
		color: #8A93A6;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		max-width: 230rpx;
	}

	.rc-advance {
		font-size: 20rpx;
		color: #5B5BD6;
		background: #F2F1FF;
		padding: 2rpx 10rpx;
		border-radius: 8rpx;
		white-space: nowrap;
	}

	.empty-card {
		background: #FFFFFF;
		border-radius: 28rpx;
	}

	.tips-card {
		margin-top: 24rpx;
		background: #FFFFFF;
		border-radius: 26rpx;
		padding: 24rpx 26rpx;
	}

	.tips-title {
		font-size: 25rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.tip-line {
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		margin-top: 14rpx;
		font-size: 22rpx;
		color: #8A93A6;
		line-height: 1.55;
	}

	.tip-dot {
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
		background: #B5B1FF;
		margin-top: 10rpx;
		flex-shrink: 0;
	}
</style>

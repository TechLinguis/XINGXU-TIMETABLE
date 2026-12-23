<template>
	<view class="settings-view">
		<!-- 品牌信息卡 -->
		<view class="brand-card">
			<view class="brand-row">
				<view class="brand-logo">
					<view class="logo-ring"></view>
					<app-icon name="calendar" size="46" color="white" />
				</view>
				<view class="brand-text">
					<text class="brand-name">星序课表</text>
					<text class="brand-slogan">把每一周的忙碌，排成清晰的秩序</text>
				</view>
			</view>
			<view class="brand-metrics">
				<view class="metric-pill">
					<text class="metric-value">{{ courseCount }}</text>
					<text class="metric-label">本学期课程</text>
				</view>
				<view class="metric-pill">
					<text class="metric-value">{{ term.totalWeeks }}周</text>
					<text class="metric-label">学期周期</text>
				</view>
				<view class="metric-pill">
					<text class="metric-value">{{ activeCoursesCount }}</text>
					<text class="metric-label">本周课程</text>
				</view>
			</view>
		</view>

		<!-- 学期设置 -->
		<text class="group-label">学期与周次</text>
		<view class="group-card">
			<view class="setting-row pressable" @click="$emit('open-term')">
				<view class="row-left">
					<view class="row-icon lavender"><app-icon name="layers" size="32" color="primary" /></view>
					<text class="row-title">当前学期</text>
				</view>
				<view class="row-right">
					<text class="row-value primary-text">{{ term.name }}</text>
					<app-icon name="chevron-right" size="28" color="muted" />
				</view>
			</view>
			<view class="row-line"></view>

			<picker mode="date" :value="term.startDate" @change="handleStartDateChange">
				<view class="setting-row">
					<view class="row-left">
						<view class="row-icon blue"><app-icon name="calendar" size="32" color="primary" /></view>
						<text class="row-title">学期开始日期</text>
					</view>
					<view class="row-right">
						<text class="row-value">{{ term.startDate }}</text>
						<app-icon name="chevron-right" size="28" color="muted" />
					</view>
				</view>
			</picker>
			<view class="row-line"></view>

			<view class="setting-row">
				<view class="row-left">
					<view class="row-icon mint"><app-icon name="clock" size="32" color="primary" /></view>
					<text class="row-title">学期总周数</text>
				</view>
				<view class="mini-stepper">
					<view class="step-btn pressable" @click="changeTotalWeeks(-1)">
						<app-icon name="minus" size="24" color="dark" />
					</view>
					<text class="step-value">{{ term.totalWeeks }} 周</text>
					<view class="step-btn pressable" @click="changeTotalWeeks(1)">
						<app-icon name="plus" size="24" color="dark" />
					</view>
				</view>
			</view>

			<view class="term-progress-box">
				<view class="tp-labels">
					<text>本学期时间进度</text>
					<text class="tp-percent">{{ semesterProgress }}%</text>
				</view>
				<view class="tp-track">
					<view class="tp-bar" :style="{ width: semesterProgress + '%' }"></view>
				</view>
			</view>
		</view>

		<!-- 作息时间表 -->
		<text class="group-label">作息时间表</text>
		<view class="group-card">
			<view class="setting-row">
				<view class="row-left">
					<view class="row-icon blue"><app-icon name="layers" size="32" color="primary" /></view>
					<view class="row-texts">
						<text class="row-title">每天上课节数</text>
						<text class="row-desc">可调 6–12 节 · 当前 {{ totalSectionCount }} 节</text>
					</view>
				</view>
				<view class="mini-stepper">
					<view class="step-btn pressable" @click="changeTotalSections(-1)">
						<app-icon name="minus" size="24" color="dark" />
					</view>
					<text class="step-value">{{ totalSectionCount }} 节</text>
					<view class="step-btn pressable" @click="changeTotalSections(1)">
						<app-icon name="plus" size="24" color="dark" />
					</view>
				</view>
			</view>
			<view class="section-preset-row">
				<text class="preset-label">快捷选择</text>
				<view class="preset-chips">
					<view
						v-for="preset in [6, 8, 10, 12]"
						:key="preset"
						class="preset-chip pressable"
						:class="{ active: totalSectionCount === preset }"
						@click="setTotalSections(preset)"
					>{{ preset }} 节</view>
				</view>
			</view>
			<view v-if="coursesAboveLimit > 0" class="section-hidden-hint">
				有 {{ coursesAboveLimit }} 门课程排在第 {{ totalSectionCount }} 节之后，已保留数据未删除，调回节数即可恢复显示。
			</view>
			<view class="row-line"></view>
			<view class="setting-row pressable" @click="scheduleExpanded = !scheduleExpanded">
				<view class="row-left">
					<view class="row-icon blue"><app-icon name="clock" size="32" color="primary" /></view>
					<view class="row-texts">
						<text class="row-title">节次上下课时间</text>
						<text class="row-desc">{{ sectionScheduleSummary }}</text>
					</view>
				</view>
				<view class="row-right">
					<text class="schedule-state-tag" :class="{ custom: isCustomSchedule }">{{ isCustomSchedule ? '已自定义' : '默认' }}</text>
					<view class="chev-wrap" :class="{ open: scheduleExpanded }">
						<app-icon name="chevron-down" size="28" color="dark" />
					</view>
				</view>
			</view>
			<template v-if="scheduleExpanded">
				<view class="row-line"></view>
				<view v-for="(item, index) in sectionRows" :key="item.section" class="section-time-row">
					<text class="sec-row-label">第 {{ item.section }} 节</text>
					<view class="sec-picker-group">
						<picker mode="time" :value="item.start" @change="changeSectionTime(index, 'start', $event.detail.value)">
							<view class="sec-time-pill pressable">{{ item.start }}</view>
						</picker>
						<text class="sec-time-dash">—</text>
						<picker mode="time" :value="item.end" @change="changeSectionTime(index, 'end', $event.detail.value)">
							<view class="sec-time-pill pressable">{{ item.end }}</view>
						</picker>
					</view>
				</view>
				<view class="schedule-footer">
					<text class="schedule-tip">非自定义课程会自动采用此处作息</text>
					<view class="reset-schedule-btn pressable" @click="resetSectionTimes">恢复默认作息</view>
				</view>
			</template>
		</view>

		<!-- 偏好设置 -->
		<text class="group-label">课表偏好</text>
		<view class="group-card">
			<view class="setting-row">
				<view class="row-left">
					<view class="row-icon lavender"><app-icon name="grid" size="32" color="primary" /></view>
					<view class="row-texts">
						<text class="row-title">浅色预览非本周课程</text>
						<text class="row-desc">在网格中保留单双周其他周课程的位置</text>
					</view>
				</view>
				<switch :checked="settings.showNonCurrentWeek" color="#2D4CFF" style="transform: scale(0.82)" @change="updateSetting('showNonCurrentWeek', $event.detail.value)" />
			</view>
			<view class="row-line"></view>
			<view class="setting-row">
				<view class="row-left">
					<view class="row-icon amber-bg"><app-icon name="sparkles" size="32" color="amber" /></view>
					<view class="row-texts">
						<text class="row-title">操作时轻微震动</text>
						<text class="row-desc">添加、删除课程时提供触感反馈（设备支持时）</text>
					</view>
				</view>
				<switch :checked="settings.vibrateEnabled" color="#2D4CFF" style="transform: scale(0.82)" @change="updateSetting('vibrateEnabled', $event.detail.value)" />
			</view>
		</view>

		<!-- 数据管理 -->
		<text class="group-label">数据管理</text>
		<view class="group-card">
			<view class="setting-row pressable" @click="$emit('export-data')">
				<view class="row-left">
					<view class="row-icon blue"><app-icon name="copy" size="32" color="primary" /></view>
					<view class="row-texts">
						<text class="row-title">复制课表备份数据</text>
						<text class="row-desc">将当前学期 JSON 数据复制到剪贴板</text>
					</view>
				</view>
				<app-icon name="chevron-right" size="28" color="muted" />
			</view>
			<view class="row-line"></view>
			<view class="setting-row pressable" @click="$emit('restore-defaults')">
				<view class="row-left">
					<view class="row-icon mint"><app-icon name="refresh" size="32" color="success" /></view>
					<view class="row-texts">
						<text class="row-title">恢复默认示例课程</text>
						<text class="row-desc">重新载入丰富的示例课表数据</text>
					</view>
				</view>
				<app-icon name="chevron-right" size="28" color="muted" />
			</view>
			<view class="row-line"></view>
			<view class="setting-row pressable" @click="$emit('clear-courses')">
				<view class="row-left">
					<view class="row-icon red-bg"><app-icon name="trash" size="32" color="danger" /></view>
					<view class="row-texts">
						<text class="row-title danger-text">清空本学期课程</text>
						<text class="row-desc">仅删除当前学期，不影响其他学期</text>
					</view>
				</view>
				<app-icon name="chevron-right" size="28" color="muted" />
			</view>
		</view>

		<!-- 关于软件 -->
		<text class="group-label">关于软件</text>
		<view class="group-card">
			<view class="setting-row pressable" @click="goAbout">
				<view class="row-left">
					<view class="row-icon lavender"><app-icon name="info" size="32" color="primary" /></view>
					<view class="row-texts">
						<text class="row-title">关于{{ appInfo.name }}</text>
						<text class="row-desc">软件简介、版本号、开发者与 AI 工具信息</text>
					</view>
				</view>
				<view class="row-right">
					<text class="about-ver-pill">{{ appInfo.versionLabel }}</text>
					<app-icon name="chevron-right" size="28" color="muted" />
				</view>
			</view>
		</view>

		<text class="footer-note">星序课表 · 数据保存在本机，安心记录每一天</text>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import { diffDays, getMonday, getWeekForDate, isCourseInWeek, SECTIONS, MIN_SECTIONS, MAX_SECTIONS, normalizeSectionTimes, timeToMinutes, clampSectionCount } from '../utils/timetable.js'
	import { APP_INFO } from '../utils/app-info.js'

	export default {
		name: 'SettingsView',
		components: { AppIcon },
		props: {
			term: { type: Object, required: true },
			courses: { type: Array, default: () => [] },
			settings: { type: Object, required: true },
			now: { type: Date, default: () => new Date() }
		},
		emits: ['open-term', 'update-term', 'update-settings', 'restore-defaults', 'clear-courses', 'export-data'],
		data() {
			return { scheduleExpanded: false, appInfo: APP_INFO }
		},
		computed: {
			totalSectionCount() {
				return clampSectionCount(this.settings.totalSections || this.settings.sectionTimes?.length || 10)
			},
			coursesAboveLimit() {
				return this.courses.filter((c) => Number(c.startSection) > this.totalSectionCount).length
			},
			sectionRows() {
				return normalizeSectionTimes(this.settings.sectionTimes, this.totalSectionCount)
			},
			isCustomSchedule() {
				if (this.totalSectionCount !== 10) return true
				return this.sectionRows.some((row, idx) => row.start !== SECTIONS[idx].start || row.end !== SECTIONS[idx].end)
			},
			sectionScheduleSummary() {
				const first = this.sectionRows[0]
				const last = this.sectionRows[this.sectionRows.length - 1]
				return `共 ${this.sectionRows.length} 节 · ${first.start} 上课 – ${last.end} 下课`
			},
			courseCount() {
				return this.courses.length
			},
			activeCoursesCount() {
				const week = getWeekForDate(this.term, this.now)
				return this.courses.filter((course) => isCourseInWeek(course, week)).length
			},
			semesterProgress() {
				const start = getMonday(this.term.startDate)
				const totalDays = Number(this.term.totalWeeks) * 7
				const passed = diffDays(this.now, start)
				const ratio = Math.max(0, Math.min(1, passed / totalDays))
				return Math.round(ratio * 100)
			}
		},
		methods: {
			goAbout() {
				uni.navigateTo({ url: '/pages/about/about' })
			},
			changeSectionTime(index, type, value) {
				const next = this.sectionRows.map((item) => ({ ...item }))
				if (type === 'start') next[index].start = value
				else next[index].end = value
				if (timeToMinutes(next[index].end) <= timeToMinutes(next[index].start)) {
					uni.showToast({ title: '下课时间需晚于上课时间', icon: 'none' })
					return
				}
				this.$emit('update-settings', { sectionTimes: next })
				uni.showToast({ title: `第${index + 1}节时间已更新`, icon: 'none' })
			},
			resetSectionTimes() {
				this.$emit('update-settings', { sectionTimes: SECTIONS.slice(0, this.totalSectionCount).map((item) => ({ section: item.section, start: item.start, end: item.end })) })
				uni.showToast({ title: '已恢复默认作息时间表', icon: 'none' })
			},
			changeTotalSections(delta) {
				const next = Math.min(MAX_SECTIONS, Math.max(MIN_SECTIONS, this.totalSectionCount + delta))
				if (next !== this.totalSectionCount) this.setTotalSections(next)
			},
			setTotalSections(count) {
				const next = clampSectionCount(count)
				if (next !== this.totalSectionCount) {
					this.$emit('update-settings', { totalSections: next })
				}
			},
			handleStartDateChange(e) {
				this.$emit('update-term', { startDate: e.detail.value })
			},
			changeTotalWeeks(delta) {
				const next = Math.min(30, Math.max(4, Number(this.term.totalWeeks) + delta))
				if (next !== Number(this.term.totalWeeks)) {
					this.$emit('update-term', { totalWeeks: next })
				}
			},
			updateSetting(key, value) {
				this.$emit('update-settings', { [key]: value })
			}
		}
	}
</script>

<style scoped>
	.settings-view {
		padding: 0 24rpx;
	}

	.brand-card {
		background: #FFFFFF;
		border-radius: 30rpx;
		padding: 30rpx 28rpx 26rpx;
		box-shadow: 0 8rpx 24rpx rgba(27, 36, 64, 0.04);
	}

	.brand-row {
		display: flex;
		align-items: center;
		gap: 22rpx;
	}

	.brand-logo {
		position: relative;
		width: 96rpx;
		height: 96rpx;
		border-radius: 28rpx;
		background: linear-gradient(135deg, #5B5BD6, #8B73F6);
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 12rpx 26rpx rgba(91, 91, 214, 0.28);
	}

	.logo-ring {
		position: absolute;
		right: 12rpx;
		top: 12rpx;
		width: 16rpx;
		height: 16rpx;
		border-radius: 50%;
		background: #7CE7C4;
		border: 3rpx solid #FFFFFF;
	}

	.brand-text {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.brand-name {
		font-size: 36rpx;
		font-weight: 750;
		color: #1B2440;
	}

	.brand-slogan {
		font-size: 23rpx;
		color: #8A93A6;
	}

	.brand-metrics {
		margin-top: 28rpx;
		background: #F7F7FC;
		border-radius: 22rpx;
		padding: 20rpx 10rpx;
		display: flex;
	}

	.metric-pill {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6rpx;
		border-right: 1rpx solid #E8EAF2;
	}

	.metric-pill:last-child {
		border-right: none;
	}

	.metric-value {
		font-size: 32rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.metric-label {
		font-size: 21rpx;
		color: #8A93A6;
	}

	.group-label {
		display: block;
		margin: 30rpx 8rpx 14rpx;
		font-size: 23rpx;
		font-weight: 600;
		color: #8A93A6;
	}

	.group-card {
		background: #FFFFFF;
		border-radius: 28rpx;
		padding: 0 24rpx;
		overflow: hidden;
	}

	.setting-row {
		min-height: 108rpx;
		padding: 18rpx 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
	}

	.row-left {
		display: flex;
		align-items: center;
		gap: 18rpx;
		flex: 1;
		min-width: 0;
	}

	.row-icon {
		width: 72rpx;
		height: 72rpx;
		border-radius: 22rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.row-icon.lavender { background: #F0EEFF; }
	.row-icon.blue { background: #EAF3FF; }
	.row-icon.mint { background: #E6F7F0; }
	.row-icon.amber-bg { background: #FFF4E2; }
	.row-icon.red-bg { background: #FFEBE8; }

	.row-texts {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	.row-title {
		font-size: 27rpx;
		font-weight: 600;
		color: #1B2440;
	}

	.row-desc {
		font-size: 21rpx;
		color: #98A2B3;
	}

	.row-right {
		display: flex;
		align-items: center;
		gap: 6rpx;
	}

	.row-value {
		font-size: 24rpx;
		color: #68748B;
		max-width: 280rpx;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.primary-text {
		color: #5B5BD6;
		font-weight: 600;
	}

	.danger-text {
		color: #E5484D;
	}

	.row-line {
		height: 1rpx;
		background: #F2F3F8;
	}

	.mini-stepper {
		display: flex;
		align-items: center;
		gap: 12rpx;
		background: #F5F6FA;
		border-radius: 18rpx;
		padding: 6rpx;
	}

	.step-btn {
		width: 56rpx;
		height: 56rpx;
		border-radius: 14rpx;
		background: #FFFFFF;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.step-value {
		font-size: 24rpx;
		font-weight: 600;
		color: #1B2440;
		min-width: 86rpx;
		text-align: center;
	}

	.term-progress-box {
		padding: 8rpx 0 24rpx;
	}

	.tp-labels {
		display: flex;
		justify-content: space-between;
		font-size: 22rpx;
		color: #8A93A6;
	}

	.tp-percent {
		color: #5B5BD6;
		font-weight: 650;
	}

	.tp-track {
		height: 10rpx;
		background: #F0F1F7;
		border-radius: 10rpx;
		margin-top: 12rpx;
		overflow: hidden;
	}

	.tp-bar {
		height: 100%;
		border-radius: 10rpx;
		background: linear-gradient(90deg, #5B5BD6, #8B73F6);
	}

	.about-ver-pill {
		font-size: 21rpx;
		font-weight: 800;
		color: #172033;
		background: #D5F552;
		padding: 4rpx 12rpx;
		border-radius: 10rpx;
		border: 1.5rpx solid #172033;
	}

	.chev-wrap {
		transition: transform 0.2s ease;
		display: flex;
	}

	.chev-wrap.open {
		transform: rotate(180deg);
	}

	.schedule-state-tag {
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 10rpx;
		background: #F1EDE2;
		border: 1.5rpx solid #172033;
		color: #556074;
		font-weight: 650;
	}

	.schedule-state-tag.custom {
		background: #D5F552;
		color: #172033;
	}

	.section-preset-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
		padding: 0 28rpx 22rpx;
	}

	.preset-label {
		font-size: 23rpx;
		font-weight: 600;
		color: #667085;
		flex-shrink: 0;
	}

	.preset-chips {
		display: flex;
		gap: 12rpx;
		flex-wrap: wrap;
		justify-content: flex-end;
	}

	.preset-chip {
		padding: 10rpx 20rpx;
		font-size: 23rpx;
		font-weight: 800;
		background: #F7F4EC;
		border: 2rpx solid #172033;
		border-radius: 12rpx;
		color: #172033;
	}

	.preset-chip.active {
		background: #2D4CFF;
		color: #FFFFFF;
		box-shadow: 3rpx 3rpx 0 #172033;
	}

	.section-hidden-hint {
		margin: 0 28rpx 22rpx;
		padding: 16rpx 20rpx;
		font-size: 22rpx;
		line-height: 1.45;
		background: #FFF4D6;
		border: 2rpx solid #172033;
		border-radius: 12rpx;
		color: #5C3D00;
	}

	.section-time-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16rpx 0;
		border-bottom: 1rpx dashed rgba(23, 32, 51, 0.14);
	}

	.sec-row-label {
		font-size: 25rpx;
		font-weight: 700;
		color: #172033;
	}

	.sec-picker-group {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.sec-time-pill {
		min-width: 132rpx;
		height: 66rpx;
		padding: 0 18rpx;
		border-radius: 16rpx;
		background: #FFFFFF;
		border: 2rpx solid #172033;
		box-shadow: 2rpx 3rpx 0 rgba(23, 32, 51, 0.18);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 27rpx;
		font-weight: 800;
		color: #172033;
	}

	.sec-time-dash {
		font-weight: 800;
		color: #172033;
	}

	.schedule-footer {
		padding: 20rpx 0 24rpx;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 14rpx;
	}

	.schedule-tip {
		font-size: 21rpx;
		color: #68748B;
	}

	.reset-schedule-btn {
		padding: 12rpx 24rpx;
		border-radius: 16rpx;
		background: #FFF0BF;
		border: 2rpx solid #172033;
		font-size: 23rpx;
		font-weight: 700;
		color: #172033;
	}

	.footer-note {
		display: block;
		text-align: center;
		font-size: 22rpx;
		color: #A6AEBD;
		margin-top: 36rpx;
	}
</style>

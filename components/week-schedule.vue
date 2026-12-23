<template>
	<view class="week-view">
		<!-- 学期与周次切换 -->
		<view class="term-bar">
			<view class="term-pill pressable" @click="$emit('open-term')">
				<view class="term-dot"></view>
				<text class="term-pill-text">{{ term.shortName || term.name }}</text>
				<app-icon name="chevron-down" size="22" color="default" />
			</view>

			<view class="week-switcher">
				<view class="week-arrow pressable" :class="{ disabled: selectedWeek <= 1 }" @click="stepWeek(-1)">
					<app-icon name="chevron-left" size="30" color="dark" />
				</view>
				<picker mode="selector" :range="weekOptions" :value="selectedWeek - 1" @change="onPickWeek">
					<view class="week-value">
						<text class="week-value-text">第 {{ selectedWeek }} 周</text>
						<app-icon name="chevron-down" size="20" color="muted" />
					</view>
				</picker>
				<view class="week-arrow pressable" :class="{ disabled: selectedWeek >= term.totalWeeks }" @click="stepWeek(1)">
					<app-icon name="chevron-right" size="30" color="dark" />
				</view>
			</view>
		</view>

		<!-- 搜索与筛选 -->
		<view class="search-area">
			<view class="search-bar" :class="{ focused: searchFocused || keyword }">
				<app-icon name="search" size="32" color="muted" />
				<input
					class="search-input"
					v-model="keyword"
					placeholder="搜索课程、教师或教室"
					placeholder-class="search-placeholder"
					confirm-type="search"
					@focus="searchFocused = true"
					@blur="searchFocused = false"
				/>
				<view v-if="keyword" class="clear-btn pressable" @click.stop="keyword = ''">
					<app-icon name="close" size="24" color="white" />
				</view>
			</view>
			<view class="filter-icon-btn pressable" :class="{ active: onlyReminders || !showNonCurrentWeek }" @click="filterPanelOpen = !filterPanelOpen">
				<app-icon name="sliders" :size="34" :color="filterPanelOpen || onlyReminders || !showNonCurrentWeek ? 'primary' : 'dark'" />
			</view>
		</view>

		<view class="scope-row">
			<view
				v-for="item in scopeOptions"
				:key="item.value"
				class="scope-chip pressable"
				:class="{ active: searchScope === item.value }"
				@click="searchScope = item.value"
			>
				{{ item.label }}
			</view>
			<view v-if="keyword || onlyReminders" class="scope-reset pressable" @click="resetFilters">重置</view>
		</view>

		<view v-if="filterPanelOpen" class="filter-panel">
			<view class="filter-row">
				<view class="filter-label-wrap">
					<text class="filter-title">显示非本周课程</text>
					<text class="filter-sub">单双周或指定周课程以浅色预览</text>
				</view>
				<switch :checked="showNonCurrentWeek" color="#2D4CFF" style="transform: scale(0.82)" @change="showNonCurrentWeek = $event.detail.value" />
			</view>
			<view class="filter-divider"></view>
			<view class="filter-row">
				<view class="filter-label-wrap">
					<text class="filter-title">只看已开启提醒</text>
					<text class="filter-sub">快速查看设置了上课提醒的课程</text>
				</view>
				<switch :checked="onlyReminders" color="#2D4CFF" style="transform: scale(0.82)" @change="onlyReminders = $event.detail.value" />
			</view>
		</view>

		<!-- 搜索 / 筛选结果列表 -->
		<view v-if="isSearching" class="search-results">
			<view class="result-summary">
				<text class="result-count">找到 <text class="result-count-strong">{{ filteredCourses.length }}</text> 门相关课程</text>
				<view class="back-grid pressable" @click="resetFilters">
					<app-icon name="grid" size="26" color="primary" />
					<text>返回周视图</text>
				</view>
			</view>

			<view v-if="filteredCourses.length" class="result-list">
				<view
					v-for="course in sortedFilteredCourses"
					:key="course.id"
					class="result-card pressable"
					:style="{ backgroundColor: getTheme(course.color).bg, borderColor: getTheme(course.color).border }"
					@click="$emit('open-course', course)"
				>
					<view class="result-accent" :style="{ backgroundColor: getTheme(course.color).accent }"></view>
					<view class="result-main">
						<view class="result-title-line">
							<text class="result-title">{{ course.name }}</text>
							<view v-if="course.reminder" class="mini-remind">
								<app-icon name="bell" size="22" :color="colorName(getTheme(course.color).accent)" />
							</view>
						</view>
						<view class="result-meta">
							<text class="day-badge" :style="{ color: getTheme(course.color).text }">{{ DAY_NAMES[course.day - 1] }}</text>
							<text class="meta-text">{{ getSectionLabel(course) }} · {{ courseTimes(course).start }}–{{ courseTimes(course).end }}</text>
						</view>
						<view class="result-sub">
							<text>{{ course.teacher }}</text>
							<text class="sub-dot">·</text>
							<text>{{ course.room }}</text>
						</view>
						<text class="result-weeks">{{ getWeekLabel(course, term.totalWeeks) }}</text>
					</view>
					<app-icon name="chevron-right" size="30" color="muted" />
				</view>
			</view>

			<view v-else class="empty-card">
				<empty-state
					icon="search"
					title="没有找到相关课程"
					description="换个关键词试试，比如课程简称、老师姓名或教学楼名称"
					action-text="清除筛选条件"
					secondary-text="新增课程"
					:show-plus="false"
					@action="resetFilters"
					@secondary="$emit('add-course', { day: 1 })"
				/>
			</view>
		</view>

		<template v-else>
			<!-- 日期范围与非本周开关 -->
			<view class="range-row">
				<view class="range-left">
					<text class="range-text">{{ weekRangeText }}</text>
					<view v-if="isCurrentWeek" class="this-week-tag">本周</view>
					<view v-else-if="termPhase === 'before'" class="phase-tag muted">未开学</view>
					<view v-else-if="termPhase === 'after'" class="phase-tag muted">已结束</view>
				</view>
				<view class="nonweek-toggle pressable" :class="{ active: showNonCurrentWeek }" @click="showNonCurrentWeek = !showNonCurrentWeek">
					<view class="nonweek-dot"></view>
					<text>{{ showNonCurrentWeek ? '含非本周' : '仅本周课' }}</text>
				</view>
			</view>

			<!-- 周课表网格 -->
			<view class="grid-card">
				<view class="grid-header">
					<view class="gutter-head">
						<text class="gutter-tip">节</text>
					</view>
					<view
						v-for="(dayLabel, index) in DAY_SHORT_LABELS"
						:key="dayLabel"
						class="day-head pressable"
						:class="{ today: isTodayCol(index), weekend: index > 4 }"
						@click="handleDayHeaderClick(index)"
					>
						<text class="day-name">周{{ dayLabel }}</text>
						<view class="date-circle" :class="{ today: isTodayCol(index) }">
							<text class="date-num">{{ weekDates[index].getDate() }}</text>
						</view>
					</view>
				</view>

				<view class="grid-body">
					<view class="time-gutter">
						<view v-for="item in visibleSections" :key="item.section" class="time-slot">
							<text class="section-num">{{ item.section }}</text>
							<text class="section-time">{{ item.start }}</text>
							<text class="section-time section-time-end">{{ item.end }}</text>
						</view>
					</view>

					<view class="grid-canvas" :style="{ height: gridHeightRpx + 'rpx' }">
						<view class="day-bg-layer">
							<view
								v-for="index in 7"
								:key="index"
								class="day-bg-cell"
								:class="{ today: isTodayCol(index - 1), weekend: index > 5 }"
							></view>
						</view>
						<view class="line-layer">
							<view v-for="item in visibleSections" :key="item.section" class="grid-h-line" :style="{ height: rowHeightRpx + 'rpx' }"></view>
						</view>

						<!-- 当前时间指示线 -->
						<view v-if="nowLineTop !== null" class="now-line" :style="{ top: nowLineTop + 'rpx' }">
							<view class="now-dot"></view>
						</view>

						<view
							v-for="item in positionedCourses"
							:key="item.course.id"
							class="course-block pressable"
							:class="{ 'not-this-week': !item.inWeek }"
							:style="item.style"
							@click="$emit('open-course', item.course)"
						>
							<view class="course-block-inner" :style="{ backgroundColor: getTheme(item.course.color).bg, borderLeftColor: getTheme(item.course.color).accent }">
								<text class="cb-title" :style="{ color: getTheme(item.course.color).text }">{{ item.course.name }}</text>
								<text class="cb-room" :style="{ color: getTheme(item.course.color).text }">{{ shortRoom(item.course.room) }}</text>
								<text v-if="item.course.endSection - item.course.startSection >= 2" class="cb-teacher">{{ item.course.teacher }}</text>
								<view v-if="item.course.reminder" class="cb-bell">
									<app-icon name="bell" size="18" :color="getTheme(item.course.color).accentHex ? 'primary' : 'soft'" />
								</view>
							</view>
						</view>

						<!-- 整周完全无课的空状态 -->
						<view v-if="positionedCourses.length === 0" class="grid-empty-overlay">
							<view class="grid-empty-pill">
								<text>本周暂无课程安排</text>
								<view class="grid-add-btn pressable" @click="$emit('add-course', { day: 1 })">+ 添加</view>
							</view>
						</view>
					</view>
				</view>
			</view>

			<!-- 本周统计 -->
			<view class="week-stats-card">
				<view class="stat-item">
					<text class="stat-value">{{ weekCourseCount }}</text>
					<text class="stat-label">本周课程</text>
				</view>
				<view class="stat-sep"></view>
				<view class="stat-item">
					<text class="stat-value">{{ weekSectionCount }}<text class="stat-unit"> 节</text></text>
					<text class="stat-label">本周学时</text>
				</view>
				<view class="stat-sep"></view>
				<view class="stat-item">
					<text class="stat-value">{{ reminderCount }}</text>
					<text class="stat-label">开启提醒</text>
				</view>
			</view>
			<view class="week-tip">
				<app-icon name="info" size="24" color="muted" />
				<text>点击日期可查看当日安排，点击色块查看课程详情</text>
			</view>
		</template>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import EmptyState from './empty-state.vue'
	import {
		DAY_NAMES,
		DAY_SHORT_LABELS,
		SECTIONS,
		getColorTheme,
		getCourseTimes,
		getSectionLabel,
		getWeekLabel,
		getWeekDates,
		isCourseInWeek,
		normalizeSectionTimes,
		formatMonthDay,
		timeToMinutes
	} from '../utils/timetable.js'

	export default {
		name: 'WeekSchedule',
		components: { AppIcon, EmptyState },
		props: {
			courses: { type: Array, default: () => [] },
			term: { type: Object, required: true },
			selectedWeek: { type: Number, default: 1 },
			termPhase: { type: String, default: 'during' },
			currentTermWeek: { type: Number, default: 1 },
			now: { type: Date, default: () => new Date() },
			showNonCurrentWeekSetting: { type: Boolean, default: true },
			sectionTimes: { type: Array, default: () => [] }
		},
		emits: ['update:selectedWeek', 'open-term', 'open-course', 'add-course', 'switch-today-date'],
		data() {
			return {
				DAY_NAMES,
				DAY_SHORT_LABELS,
				keyword: '',
				searchScope: 'all',
				searchFocused: false,
				onlyReminders: false,
				showNonCurrentWeek: true,
				filterPanelOpen: false,
				rowHeightRpx: 108,
				scopeOptions: [
					{ label: '全部范围', value: 'all' },
					{ label: '按课程名', value: 'name' },
					{ label: '按教师', value: 'teacher' },
					{ label: '按教室', value: 'room' }
				]
			}
		},
		watch: {
			showNonCurrentWeekSetting(val) {
				this.showNonCurrentWeek = val
			}
		},
		computed: {
			weekOptions() {
				return Array.from({ length: this.term.totalWeeks }, (_, index) => `第 ${index + 1} 周`)
			},
			weekDates() {
				return getWeekDates(this.term, this.selectedWeek)
			},
			isCurrentWeek() {
				return this.selectedWeek === this.currentTermWeek && this.termPhase === 'during'
			},
			weekRangeText() {
				const first = this.weekDates[0]
				const last = this.weekDates[6]
				return `${formatMonthDay(first)} – ${formatMonthDay(last)}`
			},
			normalizedSections() {
				return normalizeSectionTimes(this.sectionTimes)
			},
			visibleSections() {
				return this.normalizedSections
			},
			gridHeightRpx() {
				return this.visibleSections.length * this.rowHeightRpx
			},
			isSearching() {
				return Boolean(this.keyword.trim()) || this.onlyReminders || !this.showNonCurrentWeek && this.keyword
			},
			filteredCourses() {
				const query = this.keyword.trim().toLowerCase()
				return this.courses.filter((course) => {
					if (this.onlyReminders && !course.reminder) return false
					if (!query) return true
					const nameMatch = course.name.toLowerCase().includes(query)
					const teacherMatch = (course.teacher || '').toLowerCase().includes(query)
					const roomMatch = (course.room || '').toLowerCase().includes(query)
					if (this.searchScope === 'name') return nameMatch
					if (this.searchScope === 'teacher') return teacherMatch
					if (this.searchScope === 'room') return roomMatch
					return nameMatch || teacherMatch || roomMatch
				})
			},
			sortedFilteredCourses() {
				return [...this.filteredCourses].sort((a, b) => a.day - b.day || a.startSection - b.startSection)
			},
			positionedCourses() {
				const visible = []
				for (let day = 1; day <= 7; day++) {
					const dayCourses = this.courses
						.filter((course) => Number(course.day) === day && Number(course.startSection) <= this.visibleSections.length)
						.map((course) => ({ course, inWeek: isCourseInWeek(course, this.selectedWeek) }))
						.filter((item) => item.inWeek || this.showNonCurrentWeek)
						.sort((a, b) => a.course.startSection - b.course.startSection || a.course.endSection - b.course.endSection)

					// 为重叠课程分配并排泳道，避免互相遮挡
					const clusters = []
					dayCourses.forEach((item) => {
						let target = null
						for (const cluster of clusters) {
							const overlaps = cluster.items.some((existing) => this.rangesOverlap(existing.course, item.course))
							if (overlaps) {
								target = cluster
								break
							}
						}
						if (!target) {
							target = { items: [] }
							clusters.push(target)
						}
						target.items.push(item)
					})

					clusters.forEach((cluster) => {
						const lanes = []
						const itemsWithLane = cluster.items.map((item) => {
							let laneIndex = lanes.findIndex((end) => end <= Number(item.course.startSection))
							if (laneIndex === -1) {
								laneIndex = lanes.length
								lanes.push(Number(item.course.endSection))
							} else {
								lanes[laneIndex] = Number(item.course.endSection)
							}
							return { ...item, laneIndex }
						})
						const laneCount = Math.max(1, lanes.length)
						itemsWithLane.forEach((item) => {
							const dayIndex = day - 1
							const laneFraction = item.laneIndex / laneCount
							const laneSpan = 1 / laneCount
							const clampedEnd = Math.min(this.visibleSections.length, Number(item.course.endSection))
							const topRpx = (Number(item.course.startSection) - 1) * this.rowHeightRpx + 4
							const heightRpx = (clampedEnd - Number(item.course.startSection) + 1) * this.rowHeightRpx - 8
							visible.push({
								...item,
								style: {
									left: `calc(${dayIndex * 100 / 7}% + ${laneFraction * (100 / 7)}%)`,
									width: `calc(${laneSpan * 100 / 7}%)`,
									top: `${topRpx}rpx`,
									height: `${heightRpx}rpx`
								}
							})
						})
					})
				}
				return visible
			},
			nowLineTop() {
				const todayIndex = this.weekDates.findIndex((date) => this.sameDate(date, this.now))
				if (todayIndex === -1) return null
				const nowMinutes = this.now.getHours() * 60 + this.now.getMinutes()
				let offsetMinutes = 0
				for (let i = 0; i < this.visibleSections.length; i++) {
					const sec = this.visibleSections[i]
					const start = timeToMinutes(sec.start)
					const end = timeToMinutes(sec.end)
					if (nowMinutes < start) break
					if (nowMinutes <= end) {
						const ratio = (nowMinutes - start) / Math.max(1, end - start)
						offsetMinutes = i + ratio
						break
					}
					offsetMinutes = i + 1
				}
				if (nowMinutes < timeToMinutes('07:45') || nowMinutes > timeToMinutes('20:40')) return null
				return Math.round(offsetMinutes * this.rowHeightRpx)
			},
			weekActiveCourses() {
				return this.courses.filter((course) => isCourseInWeek(course, this.selectedWeek))
			},
			weekCourseCount() {
				return new Set(this.weekActiveCourses.map((item) => item.name)).size
			},
			weekSectionCount() {
				return this.weekActiveCourses.reduce((sum, item) => sum + (Number(item.endSection) - Number(item.startSection) + 1), 0)
			},
			reminderCount() {
				return this.weekActiveCourses.filter((item) => item.reminder).length
			}
		},
		methods: {
			courseTimes(course) {
				return getCourseTimes(course, this.normalizedSections)
			},
			getTheme: getColorTheme,
			getSectionLabel,
			getWeekLabel,
			colorName(hex) {
				return hex === '#3B82F6' ? 'primary' : 'soft'
			},
			rangesOverlap(a, b) {
				return Number(a.startSection) <= Number(b.endSection) && Number(b.startSection) <= Number(a.endSection)
			},
			shortRoom(room) {
				return String(room || '').replace(/楼\s?/, '').replace(/\s+/g, '')
			},
			isTodayCol(index) {
				const date = this.weekDates[index]
				return date && this.sameDate(date, new Date())
			},
			sameDate(a, b) {
				return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
			},
			stepWeek(delta) {
				const next = this.selectedWeek + delta
				if (next < 1 || next > this.term.totalWeeks) return
				this.$emit('update:selectedWeek', next)
			},
			onPickWeek(e) {
				this.$emit('update:selectedWeek', Number(e.detail.value) + 1)
			},
			resetFilters() {
				this.keyword = ''
				this.searchScope = 'all'
				this.onlyReminders = false
				this.showNonCurrentWeek = true
			},
			handleDayHeaderClick(index) {
				this.$emit('switch-today-date', this.weekDates[index])
			}
		}
	}
</script>

<style scoped>
	.week-view {
		padding: 0 24rpx;
	}

	.term-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 22rpx;
	}

	.term-pill {
		display: flex;
		align-items: center;
		gap: 10rpx;
		height: 72rpx;
		padding: 0 20rpx;
		border-radius: 22rpx;
		background: #FFFFFF;
		box-shadow: 0 6rpx 20rpx rgba(27, 36, 64, 0.04);
		max-width: 280rpx;
	}

	.term-dot {
		width: 14rpx;
		height: 14rpx;
		border-radius: 50%;
		background: #5B5BD6;
		box-shadow: 0 0 0 6rpx #EEEDFF;
		margin-right: 4rpx;
	}

	.term-pill-text {
		font-size: 25rpx;
		font-weight: 600;
		color: #1B2440;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 160rpx;
	}

	.week-switcher {
		display: flex;
		align-items: center;
		background: #FFFFFF;
		border-radius: 22rpx;
		height: 72rpx;
		padding: 0 6rpx;
		box-shadow: 0 6rpx 20rpx rgba(27, 36, 64, 0.04);
	}

	.week-arrow {
		width: 58rpx;
		height: 60rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.week-arrow.disabled {
		opacity: 0.28;
	}

	.week-value {
		display: flex;
		align-items: center;
		gap: 4rpx;
		padding: 0 6rpx;
	}

	.week-value-text {
		font-size: 28rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.search-area {
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.search-bar {
		flex: 1;
		height: 84rpx;
		background: #FFFFFF;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		padding: 0 24rpx;
		border: 2rpx solid transparent;
		box-shadow: 0 6rpx 20rpx rgba(27, 36, 64, 0.035);
		transition: border-color 0.2s ease;
	}

	.search-bar.focused {
		border-color: #C9C7FF;
	}

	.search-input {
		flex: 1;
		margin-left: 16rpx;
		font-size: 26rpx;
		color: #1B2440;
		height: 80rpx;
	}

	.search-placeholder {
		color: #A1A9B8;
		font-size: 26rpx;
	}

	.clear-btn {
		width: 36rpx;
		height: 36rpx;
		border-radius: 50%;
		background: #B8C0CE;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.filter-icon-btn {
		width: 84rpx;
		height: 84rpx;
		border-radius: 24rpx;
		background: #FFFFFF;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 6rpx 20rpx rgba(27, 36, 64, 0.035);
	}

	.filter-icon-btn.active {
		background: #EEEDFF;
	}

	.scope-row {
		display: flex;
		align-items: center;
		gap: 14rpx;
		margin: 20rpx 0 18rpx;
		overflow-x: auto;
	}

	.scope-chip {
		padding: 10rpx 22rpx;
		border-radius: 20rpx;
		font-size: 23rpx;
		color: #7A8498;
		background: #ECEEF5;
		white-space: nowrap;
	}

	.scope-chip.active {
		background: #ECEBFF;
		color: #5B5BD6;
		font-weight: 600;
	}

	.scope-reset {
		margin-left: auto;
		font-size: 23rpx;
		color: #5B5BD6;
		padding: 10rpx 12rpx;
	}

	.filter-panel {
		background: #FFFFFF;
		border-radius: 24rpx;
		padding: 10rpx 24rpx;
		margin-bottom: 20rpx;
		box-shadow: 0 10rpx 28rpx rgba(27, 36, 64, 0.06);
	}

	.filter-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 18rpx 0;
	}

	.filter-label-wrap {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	.filter-title {
		font-size: 26rpx;
		font-weight: 600;
		color: #1B2440;
	}

	.filter-sub {
		font-size: 22rpx;
		color: #98A2B3;
	}

	.filter-divider {
		height: 1rpx;
		background: #F1F3F8;
	}

	.range-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: 6rpx 2rpx 16rpx;
	}

	.range-left {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.range-text {
		font-size: 24rpx;
		color: #667085;
		font-weight: 500;
	}

	.this-week-tag, .phase-tag {
		font-size: 20rpx;
		padding: 4rpx 12rpx;
		border-radius: 10rpx;
		background: #ECEBFF;
		color: #5B5BD6;
		font-weight: 600;
	}

	.phase-tag.muted {
		background: #EBEDF2;
		color: #8A93A6;
	}

	.nonweek-toggle {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 8rpx 14rpx;
		border-radius: 16rpx;
		background: #FFFFFF;
		font-size: 21rpx;
		color: #98A2B3;
	}

	.nonweek-dot {
		width: 10rpx;
		height: 10rpx;
		border-radius: 50%;
		background: #CBD0DA;
	}

	.nonweek-toggle.active {
		color: #5B5BD6;
	}

	.nonweek-toggle.active .nonweek-dot {
		background: #5B5BD6;
	}

	.grid-card {
		background: #FFFFFF;
		border-radius: 28rpx;
		padding: 14rpx 12rpx 12rpx 0;
		box-shadow: 0 10rpx 30rpx rgba(27, 36, 64, 0.045);
		overflow: hidden;
	}

	.grid-header {
		display: flex;
		align-items: center;
		height: 104rpx;
		border-bottom: 1rpx solid #F1F3F8;
	}

	.gutter-head {
		width: 62rpx;
		flex-shrink: 0;
		display: flex;
		justify-content: center;
	}

	.gutter-tip {
		font-size: 20rpx;
		color: #B0B8C6;
	}

	.day-head {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6rpx;
	}

	.day-name {
		font-size: 20rpx;
		color: #7A8498;
	}

	.day-head.weekend .day-name {
		color: #A7AFBE;
	}

	.day-head.today .day-name {
		color: #5B5BD6;
		font-weight: 650;
	}

	.date-circle {
		width: 44rpx;
		height: 44rpx;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.date-circle.today {
		background: #5B5BD6;
		box-shadow: 0 6rpx 14rpx rgba(91, 91, 214, 0.28);
	}

	.date-num {
		font-size: 25rpx;
		font-weight: 600;
		color: #2A344F;
	}

	.date-circle.today .date-num {
		color: #FFFFFF;
	}

	.grid-body {
		position: relative;
		min-height: 1080rpx;
	}

	.time-gutter {
		position: absolute;
		left: 0;
		top: 0;
		width: 62rpx;
		z-index: 3;
		pointer-events: none;
	}

	.time-slot {
		height: 108rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2rpx;
	}

	.section-num {
		font-size: 24rpx;
		font-weight: 800;
		color: #172033;
		line-height: 1.1;
	}

	.section-time {
		font-size: 17rpx;
		font-weight: 700;
		color: #344054;
		line-height: 1.15;
		letter-spacing: -0.3rpx;
	}

	.section-time-end {
		color: #7B8496;
		font-weight: 600;
	}

	.grid-canvas {
		position: relative;
		margin-left: 62rpx;
	}

	.day-bg-layer, .line-layer {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.day-bg-layer {
		display: flex;
	}

	.day-bg-cell {
		flex: 1;
		border-left: 1rpx solid #F5F6FA;
	}

	.day-bg-cell.today {
		background: rgba(91, 91, 214, 0.045);
	}

	.day-bg-cell.weekend:not(.today) {
		background: rgba(248, 249, 252, 0.7);
	}

	.grid-h-line {
		border-bottom: 1rpx solid #EEF1F6;
	}

	.course-block {
		position: absolute;
		padding: 3rpx;
		z-index: 4;
	}

	.course-block.not-this-week {
		opacity: 0.42;
	}

	.course-block-inner {
		width: 100%;
		height: 100%;
		border-radius: 14rpx;
		border-left: 5rpx solid transparent;
		padding: 10rpx 7rpx;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		position: relative;
	}

	.cb-title {
		font-size: 20rpx;
		font-weight: 650;
		line-height: 1.3;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
		word-break: break-all;
	}

	.cb-room {
		font-size: 18rpx;
		opacity: 0.78;
		margin-top: 6rpx;
		line-height: 1.25;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.cb-teacher {
		font-size: 18rpx;
		color: #6D7690;
		margin-top: 5rpx;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.cb-bell {
		position: absolute;
		right: 5rpx;
		bottom: 6rpx;
		opacity: 0.75;
	}

	.now-line {
		position: absolute;
		left: 0;
		right: 0;
		height: 2rpx;
		background: rgba(229, 72, 77, 0.75);
		z-index: 5;
		pointer-events: none;
	}

	.now-dot {
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
		background: #E5484D;
		position: absolute;
		left: -4rpx;
		top: -5rpx;
	}

	.grid-empty-overlay {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 6;
		pointer-events: none;
	}

	.grid-empty-pill {
		pointer-events: auto;
		background: rgba(255, 255, 255, 0.95);
		border-radius: 28rpx;
		padding: 26rpx 32rpx;
		box-shadow: 0 12rpx 32rpx rgba(27, 36, 64, 0.1);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 18rpx;
		font-size: 26rpx;
		color: #5F697E;
	}

	.grid-add-btn {
		background: #5B5BD6;
		color: #FFFFFF;
		font-size: 24rpx;
		padding: 12rpx 30rpx;
		border-radius: 18rpx;
	}

	.week-stats-card {
		margin-top: 22rpx;
		background: #FFFFFF;
		border-radius: 26rpx;
		padding: 28rpx 16rpx;
		display: flex;
		align-items: center;
		justify-content: space-around;
		box-shadow: 0 8rpx 24rpx rgba(27, 36, 64, 0.035);
	}

	.stat-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8rpx;
	}

	.stat-value {
		font-size: 38rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.stat-unit {
		font-size: 23rpx;
		font-weight: 500;
		color: #7A8498;
	}

	.stat-label {
		font-size: 23rpx;
		color: #8A93A6;
	}

	.stat-sep {
		width: 1rpx;
		height: 56rpx;
		background: #EDEFF5;
	}

	.week-tip {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		margin-top: 20rpx;
		font-size: 22rpx;
		color: #A1A9B8;
	}

	.search-results {
		margin-top: 8rpx;
	}

	.result-summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 18rpx;
	}

	.result-count {
		font-size: 25rpx;
		color: #667085;
	}

	.result-count-strong {
		color: #5B5BD6;
		font-weight: 700;
	}

	.back-grid {
		display: flex;
		align-items: center;
		gap: 6rpx;
		font-size: 23rpx;
		color: #5B5BD6;
	}

	.result-list {
		display: flex;
		flex-direction: column;
		gap: 18rpx;
	}

	.result-card {
		position: relative;
		border-radius: 26rpx;
		padding: 24rpx 24rpx 24rpx 28rpx;
		display: flex;
		align-items: center;
		border: 1rpx solid transparent;
		overflow: hidden;
	}

	.result-accent {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		width: 8rpx;
	}

	.result-main {
		flex: 1;
		min-width: 0;
	}

	.result-title-line {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.result-title {
		font-size: 30rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.result-meta {
		display: flex;
		align-items: center;
		gap: 12rpx;
		margin-top: 12rpx;
	}

	.day-badge {
		font-size: 22rpx;
		font-weight: 650;
	}

	.meta-text {
		font-size: 23rpx;
		color: #4F5A73;
	}

	.result-sub {
		display: flex;
		align-items: center;
		gap: 8rpx;
		margin-top: 8rpx;
		font-size: 23rpx;
		color: #68748B;
	}

	.sub-dot {
		color: #A1A9B8;
	}

	.result-weeks {
		display: inline-block;
		margin-top: 12rpx;
		font-size: 20rpx;
		color: #68748B;
		background: rgba(255, 255, 255, 0.65);
		padding: 4rpx 12rpx;
		border-radius: 10rpx;
	}

	.empty-card {
		background: #FFFFFF;
		border-radius: 28rpx;
		margin-top: 20rpx;
	}
</style>

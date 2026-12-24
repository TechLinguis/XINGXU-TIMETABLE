<template>
	<view v-if="visible" class="overlay" @click="handleMaskClick">
		<view class="editor-sheet" :class="{ 'sheet-dragging': isDraggingSheet || dragOffsetY !== 0 }" :style="sheetDragStyle" @click.stop>
			<view class="drag-handle-zone" @touchstart="onHandleTouchStart" @touchmove.stop.prevent="onHandleTouchMove" @touchend="onHandleTouchEnd" @touchcancel="onHandleTouchEnd" @mousedown="onHandleMouseDown" @click.stop>
				<view class="drag-handle"></view>
			</view>
			<view class="editor-header">
				<text class="header-cancel pressable" @click="$emit('close')">取消</text>
				<text class="header-title">{{ course ? '编辑课程' : '新增课程' }}</text>
				<view class="header-save pressable" @click="submit">保存</view>
			</view>

			<scroll-view scroll-y class="editor-scroll">
				<!-- 基础信息 -->
				<view class="form-card">
					<view class="field-block">
						<text class="field-label">课程名称 <text class="required">*</text></text>
						<input
							v-model="draft.name"
							class="text-input large"
							placeholder="例如：数据结构与算法"
							placeholder-class="input-placeholder"
							maxlength="40"
						/>
					</view>
					<view class="field-divider"></view>
					<view class="two-col">
						<view class="field-block half">
							<text class="field-label">授课教师</text>
							<input v-model="draft.teacher" class="text-input" placeholder="教师姓名" placeholder-class="input-placeholder" maxlength="20" />
						</view>
						<view class="field-block half">
							<text class="field-label">上课教室</text>
							<input v-model="draft.room" class="text-input" placeholder="如 博学楼 A201" placeholder-class="input-placeholder" maxlength="30" />
						</view>
					</view>
					<view class="field-divider"></view>
					<view class="field-block">
						<text class="field-label">课程分类（可选）</text>
						<view class="category-wrap">
							<view
								v-for="cat in categories"
								:key="cat"
								class="cat-chip pressable"
								:class="{ active: draft.category === cat }"
								@click="draft.category = draft.category === cat ? '' : cat"
							>
								{{ cat }}
							</view>
						</view>
					</view>
				</view>

				<!-- 颜色选择 -->
				<view class="form-card">
					<text class="field-label">课程色卡</text>
					<view class="color-row">
						<view
							v-for="item in colors"
							:key="item.id"
							class="color-swatch pressable"
							:class="{ selected: draft.color === item.id }"
							:style="{ backgroundColor: item.bg, borderColor: draft.color === item.id ? item.accent : 'transparent' }"
							@click="draft.color = item.id"
						>
							<view class="swatch-inner" :style="{ backgroundColor: item.accent }">
								<app-icon v-if="draft.color === item.id" name="check" size="24" color="white" />
							</view>
						</view>
					</view>
				</view>

				<!-- 上课时间 -->
				<view class="form-card">
					<text class="field-label">星期与节次</text>
					<view class="day-grid">
						<view
							v-for="(label, index) in DAY_NAMES"
							:key="label"
							class="day-pill pressable"
							:class="{ active: draft.day === index + 1 }"
							@click="draft.day = index + 1"
						>
							{{ label }}
						</view>
					</view>

					<view class="stepper-pair">
						<view class="stepper-box">
							<text class="stepper-label">开始节次</text>
							<view class="stepper-control">
								<view class="sc-btn pressable" @click="changeStartSection(-1)">
									<app-icon name="minus" size="26" color="dark" />
								</view>
								<text class="sc-num">{{ draft.startSection }}</text>
								<view class="sc-btn pressable" @click="changeStartSection(1)">
									<app-icon name="plus" size="26" color="dark" />
								</view>
							</view>
						</view>
						<view class="stepper-box">
							<text class="stepper-label">结束节次</text>
							<view class="stepper-control">
								<view class="sc-btn pressable" @click="changeEndSection(-1)">
									<app-icon name="minus" size="26" color="dark" />
								</view>
								<text class="sc-num">{{ draft.endSection }}</text>
								<view class="sc-btn pressable" @click="changeEndSection(1)">
									<app-icon name="plus" size="26" color="dark" />
								</view>
							</view>
						</view>
					</view>

					<view class="custom-time-bar">
						<view class="ctb-text">
							<text class="ctb-title">自定义上下课时间</text>
							<text class="ctb-desc">单独指定这节课的时间，覆盖默认节次作息</text>
						</view>
						<switch :checked="draft.useCustomTime" color="#2D4CFF" style="transform: scale(0.88)" @change="toggleCustomTime($event.detail.value)" />
					</view>

					<view v-if="draft.useCustomTime" class="custom-time-box">
						<view class="ct-pickers">
							<picker class="ct-picker" mode="time" :value="draft.customStart" @change="onCustomTimeChange('start', $event.detail.value)">
								<view class="ct-field pressable">
									<text class="ct-field-label">上课时间</text>
									<view class="ct-value-row">
										<text class="ct-field-value">{{ draft.customStart }}</text>
										<app-icon name="clock" size="26" color="dark" />
									</view>
								</view>
							</picker>
							<text class="ct-arrow">→</text>
							<picker class="ct-picker" mode="time" :value="draft.customEnd" @change="onCustomTimeChange('end', $event.detail.value)">
								<view class="ct-field pressable">
									<text class="ct-field-label">下课时间</text>
									<view class="ct-value-row">
										<text class="ct-field-value">{{ draft.customEnd }}</text>
										<app-icon name="clock" size="26" color="dark" />
									</view>
								</view>
							</picker>
						</view>
						<view class="ct-sync-row">
							<text>节次位置仍按第 {{ draft.startSection }}-{{ draft.endSection }} 节排列</text>
							<text class="ct-sync-link pressable" @click="alignCustomTimeToSections">对齐节次时间</text>
						</view>
					</view>

					<view class="time-preview" :style="{ backgroundColor: selectedTheme.bg }">
						<view class="tp-icon" :style="{ backgroundColor: selectedTheme.accent }">
							<app-icon name="clock" size="28" color="white" />
						</view>
						<view class="tp-text">
							<text class="tp-title" :style="{ color: selectedTheme.text }">{{ timePreviewText }}</text>
							<text class="tp-sub">{{ draft.useCustomTime ? '今日状态、倒计时与上课提醒将使用自定义时间' : '根据节次自动匹配作息时间表' }}</text>
						</view>
					</view>
				</view>

				<!-- 周次规则 -->
				<view class="form-card">
					<text class="field-label">上课周次</text>
					<view class="preset-row">
						<view class="preset-chip pressable" :class="{ active: draft.weekType === 'all' }" @click="setParity('all')">每周</view>
						<view class="preset-chip pressable" :class="{ active: draft.weekType === 'odd' }" @click="setParity('odd')">单周</view>
						<view class="preset-chip pressable" :class="{ active: draft.weekType === 'even' }" @click="setParity('even')">双周</view>
						<view class="preset-chip ghost pressable" @click="setFullTerm">全学期 {{ term.totalWeeks }} 周</view>
					</view>

					<view class="stepper-pair">
						<view class="stepper-box">
							<text class="stepper-label">起始周</text>
							<view class="stepper-control">
								<view class="sc-btn pressable" @click="changeStartWeek(-1)">
									<app-icon name="minus" size="26" color="dark" />
								</view>
								<text class="sc-num">{{ draft.startWeek }}</text>
								<view class="sc-btn pressable" @click="changeStartWeek(1)">
									<app-icon name="plus" size="26" color="dark" />
								</view>
							</view>
						</view>
						<view class="stepper-box">
							<text class="stepper-label">结束周</text>
							<view class="stepper-control">
								<view class="sc-btn pressable" @click="changeEndWeek(-1)">
									<app-icon name="minus" size="26" color="dark" />
								</view>
								<text class="sc-num">{{ draft.endWeek }}</text>
								<view class="sc-btn pressable" @click="changeEndWeek(1)">
									<app-icon name="plus" size="26" color="dark" />
								</view>
							</view>
						</view>
					</view>
					<text class="rule-summary">规则预览：{{ weekRuleText }}</text>
				</view>

				<!-- 提醒与备注 -->
				<view class="form-card">
					<view class="switch-field">
						<view class="switch-texts">
							<text class="field-label no-margin">上课提醒</text>
							<text class="switch-desc">提前通知上课时间，从容准备</text>
						</view>
						<switch :checked="draft.reminder" color="#2D4CFF" style="transform: scale(0.88)" @change="draft.reminder = $event.detail.value" />
					</view>
					<view v-if="draft.reminder" class="advance-options">
						<view
							v-for="mins in advanceOptions"
							:key="mins"
							class="advance-chip pressable"
							:class="{ active: draft.reminderMinutes === mins }"
							@click="draft.reminderMinutes = mins"
						>
							提前{{ mins }}分钟
						</view>
					</view>

					<view class="field-divider"></view>
					<view class="field-block">
						<text class="field-label">备注信息</text>
						<textarea
							v-model="draft.note"
							class="note-input"
							placeholder="记录教材、作业、实验要求或温馨提示…"
							placeholder-class="input-placeholder"
							maxlength="200"
						/>
					</view>
				</view>
				<view style="height: 24rpx"></view>
			</scroll-view>

			<view class="editor-footer">
				<view v-if="course" class="delete-outline pressable" @click="$emit('delete', course)">删除</view>
				<view class="save-main pressable" @click="submit">{{ course ? '保存修改' : '添加到课表' }}</view>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import { DAY_NAMES, SECTIONS, COURSE_COLORS, getColorTheme, getWeekLabel, timeToMinutes, normalizeSectionTimes } from '../utils/timetable.js'
	import sheetDragMixin from '../utils/sheet-drag.js'

	export default {
		name: 'CourseEditorSheet',
		components: { AppIcon },
		mixins: [sheetDragMixin],
		props: {
			visible: { type: Boolean, default: false },
			course: { type: Object, default: null },
			term: { type: Object, required: true },
			initialDay: { type: Number, default: 1 },
			defaultReminderMinutes: { type: Number, default: 15 },
			sectionTimes: { type: Array, default: () => [] }
		},
		emits: ['close', 'save', 'delete'],
		data() {
			return {
				DAY_NAMES,
				colors: COURSE_COLORS,
				categories: ['专业核心', '专业基础', '公共必修', '通识选修', '实践必修'],
				advanceOptions: [5, 10, 15, 20, 30],
				draft: this.buildDefaultDraft()
			}
		},
		computed: {
			scheduleTable() {
				return normalizeSectionTimes(this.sectionTimes)
			},
			selectedTheme() {
				return getColorTheme(this.draft.color)
			},
			timePreviewText() {
				const count = Number(this.draft.endSection) - Number(this.draft.startSection) + 1
				if (this.draft.useCustomTime) {
					const duration = timeToMinutes(this.draft.customEnd) - timeToMinutes(this.draft.customStart)
					return `${this.draft.customStart} – ${this.draft.customEnd}（${duration > 0 ? duration : 0} 分钟 · 自定义）`
				}
				const start = this.scheduleTable[Number(this.draft.startSection) - 1] || SECTIONS[0]
				const end = this.scheduleTable[Math.min(this.scheduleTable.length, Number(this.draft.endSection)) - 1] || SECTIONS[0]
				return `第 ${this.draft.startSection}-${this.draft.endSection} 节 · ${start.start} – ${end.end}（${count} 节）`
			},
			weekRuleText() {
				return `${getWeekLabel(this.draft, this.term.totalWeeks)} · ${DAY_NAMES[this.draft.day - 1]}第${this.draft.startSection}-${this.draft.endSection}节`
			}
		},
		watch: {
			visible: {
				immediate: true,
				handler(val) {
					if (val) this.resetDraft()
				}
			},
			course() {
				if (this.visible) this.resetDraft()
			}
		},
		methods: {
			buildDefaultDraft() {
				return {
					name: '',
					teacher: '',
					room: '',
					day: 1,
					startSection: 1,
					endSection: 2,
					startWeek: 1,
					endWeek: 20,
					weekType: 'all',
					color: 'indigo',
					reminder: true,
					reminderMinutes: 15,
					category: '',
					note: '',
					useCustomTime: false,
					customStart: '08:00',
					customEnd: '09:40'
				}
			},
			resetDraft() {
				const totalWeeks = Number(this.term.totalWeeks) || 20
				if (this.course) {
					const table = this.scheduleTable
					this.draft = {
						...this.course,
						useCustomTime: Boolean(this.course.useCustomTime),
						customStart: this.course.customStart || table[Number(this.course.startSection) - 1]?.start || '08:00',
						customEnd: this.course.customEnd || table[Number(this.course.endSection) - 1]?.end || '09:40'
					}
				} else {
					this.draft = {
						...this.buildDefaultDraft(),
						day: Number(this.initialDay) || 1,
						endWeek: totalWeeks,
						reminderMinutes: this.defaultReminderMinutes || 15,
						color: COURSE_COLORS[this.draftSeedIndex()].id
					}
				}
			},
			draftSeedIndex() {
				const days = [1, 2, 3, 4, 5, 6, 7]
				return (days.indexOf(Number(this.initialDay)) + 2) % COURSE_COLORS.length
			},
			handleMaskClick() {
				this.$emit('close')
			},
			toggleCustomTime(val) {
				this.draft.useCustomTime = Boolean(val)
				if (this.draft.useCustomTime) this.alignCustomTimeToSections()
			this.lastKnownDuration = timeToMinutes(this.draft.customEnd) - timeToMinutes(this.draft.customStart)
			},
			alignCustomTimeToSections() {
				const table = this.scheduleTable
				const startItem = table[Math.min(table.length, Number(this.draft.startSection)) - 1] || table[0]
				const endItem = table[Math.min(table.length, Number(this.draft.endSection)) - 1] || table[table.length - 1]
				this.draft.customStart = startItem.start
				this.draft.customEnd = endItem.end
			},
			onCustomTimeChange(type, value) {
				if (type === 'start') {
					const startMinutes = timeToMinutes(value)
					const endMinutes = timeToMinutes(this.draft.customEnd)
					this.draft.customStart = value
					if (endMinutes <= startMinutes) {
						// 上课时间往后调到原下课之后时，自动顺延下课时间（默认保持原时长）
						const duration = Math.max(45, this.lastKnownDuration || 100)
						this.draft.customEnd = this.minutesToTimeString(startMinutes + duration)
						uni.showToast({ title: '已同步顺延下课时间', icon: 'none' })
					} else {
						this.lastKnownDuration = endMinutes - startMinutes
					}
					return
				}
				if (timeToMinutes(value) <= timeToMinutes(this.draft.customStart)) {
					uni.showToast({ title: '下课时间需要晚于上课时间', icon: 'none' })
					return
				}
				this.draft.customEnd = value
				this.lastKnownDuration = timeToMinutes(value) - timeToMinutes(this.draft.customStart)
			},
			minutesToTimeString(totalMinutes) {
				const clamped = Math.min(23 * 60 + 59, Math.max(0, totalMinutes))
				const h = String(Math.floor(clamped / 60)).padStart(2, '0')
				const m = String(clamped % 60).padStart(2, '0')
				return `${h}:${m}`
			},
			changeStartSection(delta) {
				const maxSec = this.scheduleTable.length
				const next = Math.min(maxSec, Math.max(1, Number(this.draft.startSection) + delta))
				this.draft.startSection = next
				if (next > Number(this.draft.endSection)) this.draft.endSection = Math.min(maxSec, next)
				if (!this.draft.useCustomTime) this.alignCustomTimeToSections()
			},
			changeEndSection(delta) {
				const next = Math.min(this.scheduleTable.length, Math.max(1, Number(this.draft.endSection) + delta))
				this.draft.endSection = next
				if (next < Number(this.draft.startSection)) this.draft.startSection = Math.max(1, next)
				if (!this.draft.useCustomTime) this.alignCustomTimeToSections()
			},
			changeStartWeek(delta) {
				const next = Math.min(Number(this.term.totalWeeks), Math.max(1, Number(this.draft.startWeek) + delta))
				this.draft.startWeek = next
				this.draft.customWeeks = []
				if (next > Number(this.draft.endWeek)) this.draft.endWeek = next
			},
			changeEndWeek(delta) {
				const next = Math.min(Number(this.term.totalWeeks), Math.max(1, Number(this.draft.endWeek) + delta))
				this.draft.endWeek = next
				this.draft.customWeeks = []
				if (next < Number(this.draft.startWeek)) this.draft.startWeek = next
			},
			setParity(type) {
				this.draft.weekType = type
				this.draft.customWeeks = []
			},
			setFullTerm() {
				this.draft.startWeek = 1
				this.draft.endWeek = Number(this.term.totalWeeks) || 20
				this.draft.weekType = 'all'
				this.draft.customWeeks = []
			},
			submit() {
				const name = String(this.draft.name || '').trim()
				if (!name) {
					uni.showToast({ title: '请填写课程名称', icon: 'none' })
					return
				}
				if (Number(this.draft.startSection) > Number(this.draft.endSection)) {
					uni.showToast({ title: '结束节次不能小于开始节次', icon: 'none' })
					return
				}
				if (this.draft.useCustomTime && timeToMinutes(this.draft.customEnd) <= timeToMinutes(this.draft.customStart)) {
					uni.showToast({ title: '下课时间需要晚于上课时间', icon: 'none' })
					return
				}
				const payload = {
					...this.draft,
					name,
					teacher: String(this.draft.teacher || '').trim(),
					room: String(this.draft.room || '').trim() || '待定教室',
					termId: this.term.id
				}
				this.$emit('save', payload)
			}
		}
	}
</script>

<style scoped>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 950;
		background: rgba(20, 26, 46, 0.52);
		backdrop-filter: blur(4px);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		animation: fadeIn 0.2s ease;
	}

	.editor-sheet {
		width: 100%;
		max-width: 520px;
		height: 92vh;
		max-height: 980px;
		background: #F5F6FA;
		border-radius: 36rpx 36rpx 0 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		animation: slideUp 0.28s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.drag-handle {
		width: 72rpx;
		height: 8rpx;
		border-radius: 8rpx;
		background: #D6DAE5;
		margin: 14rpx auto 6rpx;
		flex-shrink: 0;
	}

	.drag-handle-zone {
		position: relative;
		z-index: 5;
		width: 100%;
		height: 28rpx;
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
		top: 14rpx;
		transform: translateX(-50%);
		margin: 0;
	}

	.sheet-dragging {
		animation: none !important;
		will-change: transform;
	}

	.editor-header {
		height: 96rpx;
		padding: 0 28rpx;
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: #FFFFFF;
		border-bottom: 1rpx solid #EEF0F5;
		flex-shrink: 0;
	}

	.header-cancel {
		font-size: 27rpx;
		color: #68748B;
		width: 110rpx;
	}

	.header-title {
		font-size: 31rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.header-save {
		width: 110rpx;
		height: 64rpx;
		border-radius: 18rpx;
		background: #EEEDFF;
		color: #5B5BD6;
		font-size: 25rpx;
		font-weight: 650;
		display: flex;
		align-items: center;
		justify-content: center;
		text-align: center;
	}

	.editor-scroll {
		flex: 1;
		height: 0;
		padding: 22rpx 24rpx 0;
	}

	.form-card {
		background: #FFFFFF;
		border-radius: 28rpx;
		padding: 26rpx 24rpx;
		margin-bottom: 20rpx;
	}

	.field-block {
		display: flex;
		flex-direction: column;
	}

	.field-block.half {
		flex: 1;
		min-width: 0;
	}

	.two-col {
		display: flex;
		gap: 22rpx;
	}

	.field-label {
		font-size: 24rpx;
		font-weight: 600;
		color: #4F5A73;
		margin-bottom: 16rpx;
	}

	.field-label.no-margin {
		margin-bottom: 0;
	}

	.required {
		color: #E5484D;
	}

	.text-input {
		width: 100%;
		height: 80rpx;
		border-radius: 18rpx;
		background: #F6F7FB;
		padding: 0 20rpx;
		font-size: 26rpx;
		color: #1B2440;
	}

	.text-input.large {
		font-size: 30rpx;
		font-weight: 600;
		height: 92rpx;
	}

	.input-placeholder {
		color: #B0B8C6;
		font-weight: 400;
	}

	.field-divider {
		height: 1rpx;
		background: #F0F2F7;
		margin: 24rpx 0;
	}

	.category-wrap {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
	}

	.cat-chip {
		padding: 12rpx 20rpx;
		border-radius: 16rpx;
		background: #F4F5FA;
		font-size: 23rpx;
		color: #68748B;
	}

	.cat-chip.active {
		background: #ECEBFF;
		color: #5B5BD6;
		font-weight: 600;
	}

	.color-row {
		display: flex;
		justify-content: space-between;
		margin-top: 8rpx;
	}

	.color-swatch {
		width: 72rpx;
		height: 72rpx;
		border-radius: 24rpx;
		border: 3rpx solid transparent;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.swatch-inner {
		width: 40rpx;
		height: 40rpx;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.day-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
	}

	.day-pill {
		width: calc((100% - 72rpx) / 7);
		height: 68rpx;
		border-radius: 18rpx;
		background: #F4F5FA;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 23rpx;
		color: #4F5A73;
	}

	.day-pill.active {
		background: #5B5BD6;
		color: #FFFFFF;
		font-weight: 650;
		box-shadow: 0 8rpx 18rpx rgba(91, 91, 214, 0.22);
	}

	.stepper-pair {
		display: flex;
		gap: 20rpx;
		margin-top: 24rpx;
	}

	.stepper-box {
		flex: 1;
		background: #F7F8FC;
		border-radius: 22rpx;
		padding: 18rpx;
	}

	.stepper-label {
		display: block;
		font-size: 22rpx;
		color: #8A93A6;
		text-align: center;
		margin-bottom: 14rpx;
	}

	.stepper-control {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.sc-btn {
		width: 64rpx;
		height: 64rpx;
		border-radius: 18rpx;
		background: #FFFFFF;
		box-shadow: 0 4rpx 10rpx rgba(27, 36, 64, 0.05);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.sc-num {
		font-size: 36rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.custom-time-bar {
		margin-top: 22rpx;
		padding: 20rpx 22rpx;
		border-radius: 22rpx;
		background: #F7F4EB;
		border: 2rpx solid #172033;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
	}

	.ctb-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	.ctb-title {
		font-size: 26rpx;
		font-weight: 750;
		color: #172033;
	}

	.ctb-desc {
		font-size: 21rpx;
		color: #68748B;
	}

	.custom-time-box {
		margin-top: 16rpx;
		padding: 20rpx;
		border-radius: 22rpx;
		background: #EEF4FF;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 4rpx 0 rgba(23, 32, 51, 0.14);
	}

	.ct-pickers {
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.ct-picker {
		flex: 1;
	}

	.ct-field {
		background: #FFFFFF;
		border: 2rpx solid #172033;
		border-radius: 18rpx;
		padding: 14rpx 18rpx;
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	.ct-field-label {
		font-size: 20rpx;
		color: #68748B;
		font-weight: 600;
	}

	.ct-value-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.ct-field-value {
		font-size: 36rpx;
		font-weight: 900;
		color: #172033;
		letter-spacing: 1rpx;
	}

	.ct-arrow {
		font-size: 32rpx;
		font-weight: 800;
		color: #172033;
	}

	.ct-sync-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 16rpx;
		font-size: 20rpx;
		color: #556074;
	}

	.ct-sync-link {
		font-weight: 700;
		color: #2D4CFF;
		padding: 6rpx 12rpx;
		background: #FFFFFF;
		border-radius: 10rpx;
		border: 1.5rpx solid #172033;
	}

	.time-preview {
		margin-top: 22rpx;
		border-radius: 22rpx;
		padding: 20rpx;
		display: flex;
		align-items: center;
		gap: 16rpx;
	}

	.tp-icon {
		width: 58rpx;
		height: 58rpx;
		border-radius: 18rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.tp-text {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.tp-title {
		font-size: 25rpx;
		font-weight: 650;
	}

	.tp-sub {
		font-size: 20rpx;
		color: #7A8498;
	}

	.preset-row {
		display: flex;
		gap: 12rpx;
		flex-wrap: wrap;
	}

	.preset-chip {
		padding: 14rpx 24rpx;
		border-radius: 16rpx;
		background: #F4F5FA;
		font-size: 24rpx;
		color: #4F5A73;
	}

	.preset-chip.active {
		background: #ECEBFF;
		color: #5B5BD6;
		font-weight: 650;
	}

	.preset-chip.ghost {
		margin-left: auto;
		color: #5B5BD6;
		background: #F7F6FF;
	}

	.rule-summary {
		display: block;
		margin-top: 18rpx;
		font-size: 23rpx;
		color: #5B5BD6;
		text-align: center;
	}

	.switch-field {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.switch-texts {
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.switch-desc {
		font-size: 22rpx;
		color: #98A2B3;
	}

	.advance-options {
		display: flex;
		gap: 10rpx;
		margin-top: 20rpx;
	}

	.advance-chip {
		flex: 1;
		height: 62rpx;
		border-radius: 16rpx;
		background: #F4F5FA;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 21rpx;
		color: #68748B;
		white-space: nowrap;
	}

	.advance-chip.active {
		background: #ECEBFF;
		color: #5B5BD6;
		font-weight: 600;
	}

	.note-input {
		width: 100%;
		height: 150rpx;
		background: #F6F7FB;
		border-radius: 20rpx;
		padding: 20rpx;
		font-size: 25rpx;
		color: #1B2440;
		line-height: 1.55;
	}

	.editor-footer {
		flex-shrink: 0;
		display: flex;
		gap: 18rpx;
		padding: 20rpx 24rpx calc(22rpx + env(safe-area-inset-bottom));
		background: #FFFFFF;
		border-top: 1rpx solid #EEF0F5;
	}

	.delete-outline {
		width: 180rpx;
		height: 92rpx;
		border-radius: 24rpx;
		background: #FFF1EF;
		color: #E5484D;
		font-size: 27rpx;
		font-weight: 600;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.save-main {
		flex: 1;
		height: 92rpx;
		border-radius: 24rpx;
		background: #5B5BD6;
		color: #FFFFFF;
		font-size: 29rpx;
		font-weight: 650;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 10rpx 24rpx rgba(91, 91, 214, 0.24);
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

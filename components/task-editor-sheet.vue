<template>
	<view v-if="visible" class="overlay task-editor-overlay" @click="$emit('close')">
		<view class="editor-sheet task-editor-sheet" :class="{ 'sheet-dragging': isDraggingSheet || dragOffsetY !== 0 }" :style="sheetDragStyle" @click.stop>
			<view class="drag-handle-zone" @touchstart="onHandleTouchStart" @touchmove.stop.prevent="onHandleTouchMove" @touchend="onHandleTouchEnd" @touchcancel="onHandleTouchEnd" @mousedown="onHandleMouseDown" @click.stop>
				<view class="drag-handle"></view>
			</view>
			<view class="editor-header">
				<text class="header-cancel pressable" @click="$emit('close')">取消</text>
				<text class="header-title">{{ task ? '编辑待办' : '新建待办' }}</text>
				<view class="header-save pressable" @click="submit">保存</view>
			</view>

			<scroll-view scroll-y class="editor-scroll">
				<view class="form-card">
					<text class="field-label">待办类型</text>
					<view class="type-pills">
						<view
							v-for="item in taskTypes"
							:key="item"
							class="type-pill pressable"
							:class="[{ active: draft.type === item }, item === '考试' ? 'exam-pill' : '']"
							@click="selectType(item)"
						>
							{{ item }}
						</view>
					</view>

					<view class="field-divider"></view>
					<view class="field-block">
						<text class="field-label">待办内容 <text class="required">*</text></text>
						<input v-model="draft.title" class="text-input large" placeholder="例如：完成第三章习题 / 期中考试" placeholder-class="input-placeholder" maxlength="60" />
					</view>
					<view class="field-divider"></view>
					<view class="field-block">
						<text class="field-label">关联课程（可选）</text>
						<picker mode="selector" :range="courseOptions" :value="courseIndex" @change="onCourseChange">
							<view class="course-select-box pressable">
								<text class="cs-value">{{ draft.courseId ? (linkedCourseName || '已关联课程') : '不关联具体课程' }}</text>
								<app-icon name="chevron-down" size="24" color="dark" />
							</view>
						</picker>
					</view>
				</view>

				<view class="form-card">
					<text class="field-label">截止时间</text>
					<view class="date-time-row">
						<picker mode="date" :value="draft.dueDate" @change="draft.dueDate = $event.detail.value">
							<view class="dt-box pressable">
								<text class="dt-label">截止日期</text>
								<text class="dt-value">{{ draft.dueDate }}</text>
							</view>
						</picker>
						<picker mode="time" :value="draft.dueTime" @change="draft.dueTime = $event.detail.value">
							<view class="dt-box pressable">
								<text class="dt-label">具体时间</text>
								<text class="dt-value">{{ draft.dueTime }}</text>
							</view>
						</picker>
					</view>
					<view class="quick-time-row">
						<view class="qt-chip pressable" :class="{ active: draft.dueTime === '08:00' }" @click="draft.dueTime = '08:00'">早 8 点</view>
						<view class="qt-chip pressable" :class="{ active: draft.dueTime === '14:00' }" @click="draft.dueTime = '14:00'">下午 2 点</view>
						<view class="qt-chip pressable" :class="{ active: draft.dueTime === '23:59' }" @click="draft.dueTime = '23:59'">当晚 23:59</view>
					</view>

					<view class="field-divider"></view>
					<text class="field-label">优先级</text>
					<view class="priority-row">
						<view
							v-for="item in priorityOptions"
							:key="item.value"
							class="priority-chip pressable"
							:class="[{ active: draft.priority === item.value }, `p-${item.value}`]"
							@click="draft.priority = item.value"
						>
							{{ item.label }}
						</view>
					</view>

					<view class="field-divider"></view>
					<view class="remind-row">
						<view class="remind-texts">
							<text class="field-label no-mb">到期前提醒</text>
							<text class="remind-desc">开启后在截止前自动弹出应用内通知横幅</text>
						</view>
						<switch :checked="draft.reminder" color="#2D4CFF" style="transform: scale(0.88)" @change="draft.reminder = $event.detail.value" />
					</view>
					<view v-if="draft.reminder" class="quick-time-row">
						<view
							v-for="mins in remindOptions"
							:key="mins"
							class="qt-chip pressable"
							:class="{ active: draft.remindMinutes === mins }"
							@click="draft.remindMinutes = mins"
						>
							提前{{ mins }}分钟
						</view>
					</view>
				</view>

				<view class="form-card">
					<text class="field-label">备注要求</text>
					<textarea v-model="draft.note" class="note-input" placeholder="提交方式、页码、考试范围等…" placeholder-class="input-placeholder" maxlength="200" />
				</view>
				<view style="height: 20rpx"></view>
			</scroll-view>

			<view class="editor-footer">
				<view v-if="task" class="delete-outline pressable" @click="$emit('delete', task)">删除</view>
				<view class="save-main pressable" @click="submit">{{ task ? '保存修改' : '添加待办' }}</view>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import { TASK_TYPES, PRIORITY_OPTIONS } from '../utils/study-tools.js'
	import { formatDate, addDays } from '../utils/timetable.js'
	import sheetDragMixin from '../utils/sheet-drag.js'

	export default {
		name: 'TaskEditorSheet',
		components: { AppIcon },
		mixins: [sheetDragMixin],
		props: {
			visible: { type: Boolean, default: false },
			task: { type: Object, default: null },
			courses: { type: Array, default: () => [] },
			defaultCourseId: { type: String, default: '' },
			defaultDueDate: { type: String, default: '' }
		},
		emits: ['close', 'save', 'delete'],
		data() {
			return {
				taskTypes: TASK_TYPES,
				priorityOptions: PRIORITY_OPTIONS,
				remindOptions: [15, 30, 60, 120],
				draft: {}
			}
		},
		computed: {
			courseOptions() {
				return ['不关联具体课程', ...this.courses.map((course) => course.name)]
			},
			courseIndex() {
				const idx = this.courses.findIndex((c) => c.id === this.draft.courseId)
				return idx === -1 ? 0 : idx + 1
			},
			linkedCourseName() {
				const found = this.courses.find((c) => c.id === this.draft.courseId)
				return found ? found.name : ''
			}
		},
		watch: {
			visible: {
				immediate: true,
				handler(val) {
					if (val) this.resetDraft()
				}
			},
			task() {
				if (this.visible) this.resetDraft()
			}
		},
		methods: {
			resetDraft() {
				const tomorrow = formatDate(addDays(new Date(), 1))
				if (this.task) {
					this.draft = {
						reminder: true,
						remindMinutes: 30,
						priority: 'normal',
						...this.task
					}
				} else {
					this.draft = {
						title: '',
						courseId: this.defaultCourseId || '',
						type: '作业',
						dueDate: this.defaultDueDate || tomorrow,
						dueTime: '23:59',
						priority: 'normal',
						reminder: true,
						remindMinutes: 30,
						note: '',
						done: false
					}
				}
			},
			selectType(type) {
				this.draft.type = type
				if (type === '考试' && this.draft.dueTime === '23:59') this.draft.dueTime = '08:00'
			},
			onCourseChange(e) {
				const idx = Number(e.detail.value) - 1
				this.draft.courseId = idx >= 0 && this.courses[idx] ? this.courses[idx].id : ''
			},
			submit() {
				const title = String(this.draft.title || '').trim()
				if (!title) {
					uni.showToast({ title: '请填写待办内容', icon: 'none' })
					return
				}
				this.$emit('save', { ...this.draft, title })
			}
		}
	}
</script>

<style scoped>
	.task-editor-overlay {
		position: fixed;
		inset: 0;
		z-index: 975;
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}

	.task-editor-sheet {
		position: relative;
		z-index: 2;
		width: 100%;
		max-width: 520px;
		height: 90vh;
		max-height: 960px;
		background: #F4F0E6;
		border-radius: 36rpx 36rpx 0 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border-top: 3rpx solid #172033;
		box-shadow: 0 -12rpx 0 #D5F552;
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

	.task-editor-sheet .drag-handle-zone .drag-handle {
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

	.task-editor-sheet .drag-handle {
		width: 72rpx;
		height: 8rpx;
		border-radius: 8rpx;
		background: #C8C3B8;
		margin: 14rpx auto 6rpx;
		flex-shrink: 0;
	}

	.task-editor-sheet .editor-header {
		height: 96rpx;
		padding: 0 28rpx;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
	}

	.task-editor-sheet .header-cancel {
		font-size: 27rpx;
		width: 110rpx;
	}

	.task-editor-sheet .header-title {
		font-size: 31rpx;
		font-weight: 850;
		color: #172033;
	}

	.task-editor-sheet .header-save {
		width: 110rpx;
		height: 64rpx;
		border-radius: 18rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 750;
		font-size: 25rpx;
	}

	.task-editor-sheet .editor-scroll {
		flex: 1;
		height: 0;
		min-height: 0;
		padding: 22rpx 24rpx 0;
	}

	.task-editor-sheet .form-card {
		padding: 24rpx;
		margin-bottom: 20rpx;
		border-radius: 26rpx;
	}

	.task-editor-sheet .field-block {
		display: flex;
		flex-direction: column;
	}

	.task-editor-sheet .field-label {
		display: block;
		font-size: 24rpx;
		font-weight: 650;
		color: #3B465C;
		margin-bottom: 14rpx;
	}

	.task-editor-sheet .text-input {
		width: 100%;
		height: 80rpx;
		padding: 0 20rpx;
		border-radius: 16rpx;
		font-size: 26rpx;
	}

	.task-editor-sheet .text-input.large {
		height: 90rpx;
		font-size: 28rpx;
		font-weight: 650;
	}

	.task-editor-sheet .input-placeholder {
		color: #A6AEBD;
	}

	.task-editor-sheet .field-divider {
		height: 1rpx;
		background: #E6E1D6;
		margin: 22rpx 0;
	}

	.task-editor-sheet .note-input {
		width: 100%;
		height: 140rpx;
		padding: 18rpx;
		border-radius: 18rpx;
		font-size: 24rpx;
	}

	.task-editor-sheet .required {
		color: #FF5A36;
	}

	.task-editor-sheet .editor-footer {
		flex-shrink: 0;
		display: flex;
		gap: 16rpx;
		padding: 20rpx 24rpx calc(22rpx + env(safe-area-inset-bottom));
	}

	.task-editor-sheet .save-main {
		flex: 1;
		height: 90rpx;
		border-radius: 22rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 28rpx;
		font-weight: 750;
	}

	.task-editor-sheet .delete-outline {
		width: 170rpx;
		height: 90rpx;
		border-radius: 22rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 26rpx;
		font-weight: 700;
		color: #D43A28;
	}

	.type-pills {
		display: flex;
		gap: 12rpx;
	}

	.type-pill {
		flex: 1;
		height: 72rpx;
		border-radius: 18rpx;
		background: #F1EDE2;
		border: 2rpx solid rgba(23, 32, 51, 0.35);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 25rpx;
		font-weight: 700;
		color: #3B465C;
	}

	.type-pill.active {
		background: #2D4CFF;
		color: #FFFFFF;
		border-color: #172033;
		box-shadow: 3rpx 3rpx 0 #172033;
	}

	.type-pill.exam-pill.active {
		background: #FF5A36;
		color: #FFFFFF;
	}

	.course-select-box {
		height: 84rpx;
		padding: 0 22rpx;
		border-radius: 18rpx;
		background: #FFFFFF;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 rgba(23, 32, 51, 0.12);
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.cs-value {
		font-size: 27rpx;
		font-weight: 650;
		color: #172033;
	}

	.date-time-row {
		display: flex;
		gap: 16rpx;
	}

	.date-time-row picker {
		flex: 1;
	}

	.dt-box {
		padding: 18rpx 20rpx;
		border-radius: 18rpx;
		background: #FFFFFF;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 rgba(23, 32, 51, 0.14);
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.dt-label {
		font-size: 21rpx;
		color: #68748B;
		font-weight: 600;
	}

	.dt-value {
		font-size: 29rpx;
		font-weight: 850;
		color: #172033;
	}

	.quick-time-row {
		display: flex;
		gap: 10rpx;
		margin-top: 16rpx;
	}

	.qt-chip {
		flex: 1;
		height: 60rpx;
		border-radius: 14rpx;
		background: #F1EDE2;
		border: 1.5rpx solid rgba(23, 32, 51, 0.35);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 22rpx;
		font-weight: 650;
		color: #3B465C;
	}

	.qt-chip.active {
		background: #D5F552;
		color: #172033;
		border-color: #172033;
	}

	.priority-row {
		display: flex;
		gap: 12rpx;
	}

	.priority-chip {
		flex: 1;
		height: 68rpx;
		border-radius: 18rpx;
		background: #F1EDE2;
		border: 2rpx solid rgba(23, 32, 51, 0.3);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 24rpx;
		font-weight: 700;
	}

	.priority-chip.p-normal.active {
		background: #DCE3FF;
		border-color: #172033;
		box-shadow: 2rpx 3rpx 0 #172033;
	}

	.priority-chip.p-important.active {
		background: #FFF0BF;
		border-color: #172033;
		box-shadow: 2rpx 3rpx 0 #172033;
	}

	.priority-chip.p-urgent.active {
		background: #FF5A36;
		color: #FFFFFF;
		border-color: #172033;
		box-shadow: 2rpx 3rpx 0 #172033;
	}

	.remind-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16rpx;
	}

	.remind-texts {
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	.no-mb {
		margin-bottom: 0 !important;
	}

	.remind-desc {
		font-size: 21rpx;
		color: #7A8498;
	}
</style>

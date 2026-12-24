<template>
	<view v-if="visible" class="overlay" @click="$emit('close')">
		<view class="term-sheet" :class="{ 'sheet-dragging': isDraggingSheet || dragOffsetY !== 0 }" :style="sheetDragStyle" @click.stop>
			<view class="drag-handle-zone" @touchstart="onHandleTouchStart" @touchmove.stop.prevent="onHandleTouchMove" @touchend="onHandleTouchEnd" @touchcancel="onHandleTouchEnd" @mousedown="onHandleMouseDown" @click.stop>
				<view class="drag-handle"></view>
			</view>
			<view class="ts-header">
				<text class="ts-title">切换学期</text>
				<view class="ts-close pressable" @click="$emit('close')">
					<app-icon name="close" size="28" color="dark" />
				</view>
			</view>

			<scroll-view scroll-y class="ts-scroll">
				<view
					v-for="item in terms"
					:key="item.id"
					class="term-card pressable"
					:class="{ active: item.id === activeTermId }"
					@click="handleSelect(item.id)"
				>
					<view class="tc-left-icon" :style="{ backgroundColor: item.id === activeTermId ? '#5B5BD6' : '#F2F3F8' }">
						<app-icon name="calendar" size="34" :color="item.id === activeTermId ? 'white' : 'default'" />
					</view>
					<view class="tc-body">
						<view class="tc-name-line">
							<text class="tc-name">{{ item.name }}</text>
							<text v-if="item.id === activeTermId" class="current-tag">当前</text>
						</view>
						<text class="tc-date">{{ item.startDate }} 开学 · 共 {{ item.totalWeeks }} 周</text>
						<text class="tc-count">已添加 {{ countForTerm(item.id) }} 门课程</text>
					</view>
					<view class="radio-circle" :class="{ checked: item.id === activeTermId }">
						<app-icon v-if="item.id === activeTermId" name="check" size="22" color="white" />
					</view>
				</view>

				<view v-if="!showCreateForm" class="new-term-trigger pressable" @click="showCreateForm = true">
					<app-icon name="plus" size="30" color="primary" />
					<text>新建学期</text>
				</view>

				<view v-else class="create-box">
					<text class="cb-title">创建新学期</text>
					<input v-model="createForm.name" class="cb-input" placeholder="学期名称，如 2027 夏季小学期" placeholder-class="ph" maxlength="20" />
					<view class="cb-row">
						<view class="cb-picker-wrap">
							<text class="cb-label">开学日期</text>
							<picker mode="date" :value="createForm.startDate" @change="createForm.startDate = $event.detail.value">
								<view class="cb-picker">{{ createForm.startDate }}</view>
							</picker>
						</view>
						<view class="cb-picker-wrap narrow">
							<text class="cb-label">周数</text>
							<picker mode="selector" :range="weekRanges" :value="createForm.totalWeeks - 8" @change="createForm.totalWeeks = Number(weekRanges[$event.detail.value])">
								<view class="cb-picker">{{ createForm.totalWeeks }}周</view>
							</picker>
						</view>
					</view>
					<view class="cb-actions">
						<view class="cb-btn cancel pressable" @click="showCreateForm = false">取消</view>
						<view class="cb-btn confirm pressable" @click="submitCreate">创建并切换</view>
					</view>
				</view>
			</scroll-view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import { getMonday, addDays, formatDate } from '../utils/timetable.js'
	import sheetDragMixin from '../utils/sheet-drag.js'

	export default {
		name: 'TermSheet',
		components: { AppIcon },
		mixins: [sheetDragMixin],
		props: {
			visible: { type: Boolean, default: false },
			terms: { type: Array, default: () => [] },
			courses: { type: Array, default: () => [] },
			activeTermId: { type: String, default: '' }
		},
		emits: ['close', 'select', 'create'],
		data() {
			return {
				showCreateForm: false,
				createForm: {
					name: '',
					startDate: '2027-09-06',
					totalWeeks: 20
				}
			}
		},
		computed: {
			weekRanges() {
				return Array.from({ length: 25 }, (_, i) => String(i + 8))
			}
		},
		methods: {
			countForTerm(termId) {
				return this.courses.filter((course) => course.termId === termId).length
			},
			handleSelect(id) {
				this.$emit('select', id)
			},
			submitCreate() {
				const name = String(this.createForm.name || '').trim()
				if (!name) {
					uni.showToast({ title: '请填写学期名称', icon: 'none' })
					return
				}
				const monday = formatDate(getMonday(this.createForm.startDate))
				const totalWeeks = Number(this.createForm.totalWeeks) || 20
				const endText = formatDate(addDays(getMonday(monday), totalWeeks * 7 - 1))
				const term = {
					id: `term_${Date.now()}`,
					name,
					shortName: name.length > 7 ? name.slice(0, 7) : name,
					startDate: monday,
					endDate: endText,
					totalWeeks
				}
				this.$emit('create', term)
				this.showCreateForm = false
				this.createForm.name = ''
			}
		}
	}
</script>

<style scoped>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 920;
		background: rgba(20, 26, 46, 0.48);
		backdrop-filter: blur(4px);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		animation: fadeIn 0.2s ease;
	}

	.term-sheet {
		width: 100%;
		max-width: 520px;
		max-height: 84vh;
		background: #F7F8FC;
		border-radius: 36rpx 36rpx 0 0;
		padding-bottom: calc(26rpx + env(safe-area-inset-bottom));
		display: flex;
		flex-direction: column;
		animation: slideUp 0.26s ease;
	}

	.drag-handle {
		width: 72rpx;
		height: 8rpx;
		border-radius: 8rpx;
		background: #D6DAE5;
		margin: 14rpx auto 6rpx;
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

	.ts-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 20rpx 28rpx;
	}

	.ts-title {
		font-size: 33rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.ts-close {
		width: 60rpx;
		height: 60rpx;
		border-radius: 50%;
		background: #EAECF2;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.ts-scroll {
		max-height: calc(84vh - 130rpx);
		padding: 0 24rpx;
	}

	.term-card {
		background: #FFFFFF;
		border: 3rpx solid transparent;
		border-radius: 26rpx;
		padding: 24rpx;
		margin-bottom: 18rpx;
		display: flex;
		align-items: center;
		gap: 18rpx;
	}

	.term-card.active {
		border-color: #5B5BD6;
		background: #FDFDFF;
	}

	.tc-left-icon {
		width: 84rpx;
		height: 84rpx;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.tc-body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6rpx;
	}

	.tc-name-line {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.tc-name {
		font-size: 28rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.current-tag {
		font-size: 19rpx;
		color: #5B5BD6;
		background: #EEEDFF;
		padding: 2rpx 10rpx;
		border-radius: 8rpx;
	}

	.tc-date, .tc-count {
		font-size: 22rpx;
		color: #8A93A6;
	}

	.radio-circle {
		width: 40rpx;
		height: 40rpx;
		border-radius: 50%;
		border: 2rpx solid #D6DAE5;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.radio-circle.checked {
		background: #5B5BD6;
		border-color: #5B5BD6;
	}

	.new-term-trigger {
		height: 96rpx;
		border: 2rpx dashed #C8C6FA;
		border-radius: 24rpx;
		background: #F3F2FF;
		color: #5B5BD6;
		font-size: 26rpx;
		font-weight: 600;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10rpx;
	}

	.create-box {
		background: #FFFFFF;
		border-radius: 26rpx;
		padding: 26rpx;
	}

	.cb-title {
		font-size: 27rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.cb-input {
		height: 84rpx;
		border-radius: 18rpx;
		background: #F5F6FA;
		padding: 0 20rpx;
		margin-top: 20rpx;
		font-size: 26rpx;
	}

	.ph {
		color: #A6AEBD;
	}

	.cb-row {
		display: flex;
		gap: 16rpx;
		margin-top: 20rpx;
	}

	.cb-picker-wrap {
		flex: 1.6;
	}

	.cb-picker-wrap.narrow {
		flex: 1;
	}

	.cb-label {
		display: block;
		font-size: 22rpx;
		color: #8A93A6;
		margin-bottom: 10rpx;
	}

	.cb-picker {
		height: 78rpx;
		border-radius: 16rpx;
		background: #F5F6FA;
		padding: 0 18rpx;
		display: flex;
		align-items: center;
		font-size: 24rpx;
		color: #1B2440;
		font-weight: 500;
	}

	.cb-actions {
		display: flex;
		gap: 16rpx;
		margin-top: 26rpx;
	}

	.cb-btn {
		flex: 1;
		height: 82rpx;
		border-radius: 20rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 25rpx;
		font-weight: 600;
	}

	.cb-btn.cancel {
		background: #F2F3F8;
		color: #4F5A73;
	}

	.cb-btn.confirm {
		background: #5B5BD6;
		color: #FFFFFF;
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

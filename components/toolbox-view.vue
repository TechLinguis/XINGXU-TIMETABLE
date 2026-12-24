<template>
	<view class="toolbox-view">
		<!-- Excel 导入主卡 -->
		<view class="tb-hero tb-glass">
			<view class="tb-hero-top">
				<view class="tb-excel-badge">
					<app-icon name="table" size="44" color="success" />
				</view>
				<view class="tb-hero-titles">
					<view class="tb-title-line">
						<text class="tb-hero-title">Excel 课表导入</text>
						<view class="tb-hot-tag">智能识别</view>
					</view>
					<text class="tb-hero-desc">支持 .xlsx / .xls / .csv，自动识别清单与周课表矩阵</text>
				</view>
			</view>

			<!-- #ifdef H5 -->
			<div
				class="excel-drop-zone"
				:class="{ dragging: dropActive, parsing: parsing }"
				@click="chooseExcelFile"
				@dragover.prevent="dropActive = true"
				@dragleave.prevent="dropActive = false"
				@drop.prevent="handleDrop"
			>
				<view class="dz-icon-circle">
					<app-icon name="upload" size="38" :color="dropActive ? 'primary' : 'success'" />
				</view>
				<text class="dz-title">{{ parsing ? '正在解析表格…' : dropActive ? '松开鼠标立即导入' : '点击选择或拖拽 Excel 到这里' }}</text>
				<text class="dz-sub">支持教务系统导出的合并单元格表格，导入前可预览确认</text>
			</div>
			<!-- #endif -->
			<!-- #ifndef H5 -->
			<view class="excel-drop-zone" @click="chooseExcelFile">
				<view class="dz-icon-circle">
					<app-icon name="upload" size="38" color="success" />
				</view>
				<text class="dz-title">{{ picking ? '请在系统选择器中选择表格…' : parsing ? '正在解析表格…' : '从手机或聊天记录选择表格' }}</text>
				<text class="dz-sub">支持 .xlsx / .xls / .csv 格式</text>
			</view>
			<!-- #endif -->

			<view class="tb-format-chips">
				<view class="fmt-chip">课程清单表</view>
				<view class="fmt-chip">7 列周课表矩阵</view>
				<view class="fmt-chip">单双周 / 跨周</view>
				<view class="fmt-chip">合并单元格</view>
			</view>

			<view class="tb-action-row">
				<view class="tb-primary-btn pressable" @click="chooseExcelFile">
					<app-icon name="upload" size="28" color="white" />
					<text>选择表格导入</text>
				</view>
				<view class="tb-secondary-btn pressable" @click="handleDownloadTemplate">
					<app-icon name="download" size="28" color="primary" />
					<text>下载模板</text>
				</view>
			</view>

			<view v-if="importError" class="import-error-box">
				<app-icon name="alert" size="30" color="danger" />
				<view class="ie-text">
					<text class="ie-title">表格解析未完成</text>
					<text class="ie-desc">{{ importError }}</text>
				</view>
				<view class="ie-close" @click="importError = ''">
					<app-icon name="close" size="24" color="default" />
				</view>
			</view>

			<view v-if="lastSuccessMessage" class="import-success-box">
				<app-icon name="shield" size="30" color="success" />
				<text class="is-text">{{ lastSuccessMessage }}</text>
				<text class="is-link" @click="$emit('go-week')">查看课表</text>
			</view>
		</view>

		<!-- 撤销上次导入 -->
		<view v-if="lastImportBatch" class="undo-card pressable" @click="confirmUndo">
			<view class="undo-left">
				<view class="undo-icon"><app-icon name="undo" size="32" color="amber" /></view>
				<view class="undo-texts">
					<text class="undo-title">可撤销上次导入</text>
					<text class="undo-desc">最近导入了 {{ lastImportBatch.importedCount }} 门课程，点击还原导入前数据</text>
				</view>
			</view>
			<app-icon name="chevron-right" size="28" color="muted" />
		</view>

		<!-- 导入导出工具矩阵 -->
		<text class="tb-section-label">课表数据交换</text>
		<view class="export-grid">
			<view class="export-card tb-glass pressable" @click="handleExportExcel">
				<view class="exp-icon mint"><app-icon name="download" size="36" color="success" /></view>
				<text class="exp-title">导出 Excel</text>
				<text class="exp-desc">当前学期课程备份为 .xlsx，可直接再导入</text>
			</view>
			<view class="export-card tb-glass pressable" @click="handleExportIcs">
				<view class="exp-icon lavender"><app-icon name="calendar" size="36" color="primary" /></view>
				<text class="exp-title">系统日历 (.ics)</text>
				<text class="exp-desc">含原生提前闹钟，导入手机日历准时响铃</text>
			</view>
		</view>

		<!-- 日历导出说明 -->
		<view class="ics-tip-card tb-glass">
			<app-icon name="info" size="28" color="primary" />
			<text>在 iPhone「文件」或电脑中打开 .ics 文件，即可一键写入系统日历。相比应用内提醒，系统日历在锁屏与后台也能准时通知。</text>
		</view>

		<!-- 课表海报壁纸 -->
		<text class="tb-section-label">分享与美化</text>
		<view class="poster-card tb-glass">
			<view class="poster-preview-art">
				<view class="mini-poster">
					<view class="mp-bar"></view>
					<view class="mp-row"><view></view><view></view><view></view></view>
					<view class="mp-row"><view></view><view></view><view></view></view>
					<view class="mp-row"><view></view><view></view><view></view></view>
				</view>
			</view>
			<view class="poster-info">
				<text class="poster-title">课表海报壁纸</text>
				<text class="poster-desc">生成 1080×1920 高清竖版图，适合做手机壁纸或发给同学拼课</text>
				<view class="poster-btns">
					<view class="poster-chip primary pressable" @click="openPoster('week')">本周课表海报</view>
					<view class="poster-chip pressable" @click="openPoster('today')">今日课程卡片</view>
				</view>
			</view>
		</view>

		<!-- 自习空档速查 -->
		<view class="free-slot-card tb-glass">
			<view class="fs-head">
				<view class="fs-title-wrap">
					<view class="fs-icon"><app-icon name="clock" size="30" color="primary" /></view>
					<view>
						<text class="fs-title">自习空档速查</text>
						<text class="fs-sub">排除已排课程，一键找出当天的连空时间</text>
					</view>
				</view>
				<view class="fs-toggle pressable" @click="freeSlotOpen = !freeSlotOpen">{{ freeSlotOpen ? '收起' : '展开' }}</view>
			</view>

			<template v-if="freeSlotOpen">
				<view class="fs-week-row">
					<picker mode="selector" :range="freeWeekOptions" :value="activeFreeWeek - 1" @change="freeWeek = Number($event.detail.value) + 1">
						<view class="fs-week-pill pressable">
							<text>第 {{ activeFreeWeek }} 周</text>
							<app-icon name="chevron-down" size="22" color="primary" />
						</view>
					</picker>
					<text class="fs-busy-summary">当天 {{ freeSlotResult.courseCount }} 门课 · {{ freeSlotResult.slots.length }} 段空闲</text>
				</view>
				<view class="fs-day-row">
					<view v-for="(label, index) in DAY_NAMES" :key="label" class="fs-day-chip pressable" :class="{ active: freeDay === index + 1 }" @click="freeDay = index + 1">
						{{ label }}
					</view>
				</view>

				<view v-if="freeSlotResult.slots.length" class="fs-slot-list">
					<view v-for="(slot, idx) in freeSlotResult.slots" :key="idx" class="fs-slot-item">
						<view class="fs-slot-left">
							<text class="fs-slot-period">{{ slot.label }}</text>
							<text class="fs-slot-time">{{ slot.startTime }} – {{ slot.endTime }} · {{ slot.durationMinutes }}分钟</text>
						</view>
						<text class="fs-rec-tag" :class="{ muted: !slot.recommend }">{{ slot.recommend ? '推荐自习' : '短空档' }}</text>
					</view>
				</view>
				<view v-else class="fs-full-busy">
					<text>这一天从早到晚都有课，晚上留点时间休息吧。</text>
				</view>

				<view class="fs-copy-btn pressable" @click="copyFreeSlots">
					<app-icon name="copy" size="26" color="primary" />
					<text>复制这一天自习空档给同学</text>
				</view>
			</template>
		</view>

		<!-- 冲突检查 -->
		<text class="tb-section-label">实用工具</text>
		<view class="conflict-card tb-glass">
			<view class="cf-header">
				<view class="cf-left">
					<view class="cf-icon" :class="{ danger: conflicts.length }">
						<app-icon :name="conflicts.length ? 'alert' : 'shield'" size="34" :color="conflicts.length ? 'amber' : 'success'" />
					</view>
					<view class="cf-titles">
						<text class="cf-title">课程时间冲突检查</text>
						<text class="cf-sub">扫描相同学期重叠周次与节次的课程</text>
					</view>
				</view>
				<view class="cf-status-pill" :class="{ warn: conflicts.length }">{{ conflicts.length ? conflicts.length + ' 处冲突' : '无冲突' }}</view>
			</view>

			<view v-if="conflicts.length" class="conflict-list">
				<view v-for="(pair, index) in conflicts.slice(0, 5)" :key="index" class="cf-item">
					<text class="cf-meta">{{ DAY_NAMES[pair.courseA.day - 1] }} 第{{ pair.courseA.startSection }}-{{ pair.courseA.endSection }}节 · 第{{ pair.sharedWeek }}周起重叠</text>
					<view class="cf-names">
						<text class="cf-course-link" @click="$emit('open-course', pair.courseA)">{{ pair.courseA.name }}</text>
						<text class="cf-vs">与</text>
						<text class="cf-course-link" @click="$emit('open-course', pair.courseB)">{{ pair.courseB.name }}</text>
					</view>
				</view>
			</view>
			<view v-else class="cf-ok-row">
				<text>当前学期所有课程的上课周次与节次均无冲突，放心使用。</text>
			</view>
		</view>

		<!-- 放假倒数设置 -->
		<view class="holiday-card tb-glass">
			<view class="holiday-top">
				<view class="holiday-left">
					<app-icon name="flag" size="32" color="primary" />
					<text class="holiday-title">假期倒数日</text>
				</view>
				<view class="holiday-days-badge">{{ holidayDaysText }}</view>
			</view>
			<view class="holiday-edit-row">
				<input v-model="holidayNameDraft" class="holiday-name-input" placeholder="假期名称" maxlength="8" @blur="saveHolidayName" @confirm="saveHolidayName" />
				<picker mode="date" :value="term.holidayDate" @change="handleHolidayDateChange">
					<view class="holiday-date-pick">
						<text>{{ term.holidayDate }}</text>
						<app-icon name="chevron-down" size="22" color="primary" />
					</view>
				</picker>
			</view>
			<text class="holiday-note">设置后会同步显示在「今日课程」页顶部卡片，激励每一天。</text>
		</view>

		<!-- 学期出勤概览 -->
		<view class="att-overview-card tb-glass">
			<view class="ao-head">
				<view class="ao-title-wrap">
					<app-icon name="chart" size="30" color="primary" />
					<text class="ao-title">本学期出勤概览</text>
				</view>
				<text class="ao-rate">{{ attSummary.rate !== null ? attSummary.rate + '%' : '—' }}</text>
			</view>
			<view class="ao-bar">
				<view v-if="attSummary.present" class="ao-seg p" :style="{ flex: attSummary.present }"></view>
				<view v-if="attSummary.leave" class="ao-seg l" :style="{ flex: attSummary.leave }"></view>
				<view v-if="attSummary.absent" class="ao-seg a" :style="{ flex: attSummary.absent }"></view>
				<view v-if="!attSummary.totalMarked" class="ao-seg empty"></view>
			</view>
			<view class="ao-legend">
				<text><i class="dot p"></i>出勤 {{ attSummary.present }}</text>
				<text><i class="dot l"></i>请假 {{ attSummary.leave }}</text>
				<text><i class="dot a"></i>缺勤 {{ attSummary.absent }}</text>
			</view>
			<text class="ao-tip">打开任意课程详情页，即可按日期打卡「已出勤 / 请假 / 缺勤」。</text>
		</view>

		<!-- ==================== 导入预览弹层 ==================== -->
		<view v-if="showPreview && activeSheet" class="preview-overlay" @click="closePreview">
			<view class="preview-sheet" @click.stop>
				<view class="pv-handle"></view>
				<view class="pv-header">
					<view class="pv-header-icon"><app-icon name="file" size="34" color="primary" /></view>
					<view class="pv-header-text">
						<text class="pv-title">确认导入课程</text>
						<text class="pv-file">{{ parsedResult.fileName }}</text>
					</view>
					<view class="pv-close pressable" @click="closePreview">
						<app-icon name="close" size="28" color="dark" />
					</view>
				</view>

				<view class="pv-target-bar">
					<text class="pv-target-label">导入至</text>
					<picker mode="selector" :range="termNames" :value="targetTermIndex" @change="handleTargetTermChange">
						<view class="pv-term-picker">
							<text>{{ targetTerm.name }}</text>
							<app-icon name="chevron-down" size="22" color="primary" />
						</view>
					</picker>
					<view v-if="parsedResult.sheets.length > 1" class="pv-sheet-tabs">
						<view
							v-for="(sheet, index) in parsedResult.sheets"
							:key="sheet.sheetName"
							class="pv-sheet-tab pressable"
							:class="{ active: activeSheetIndex === index }"
							@click="switchSheet(index)"
						>
							{{ sheet.sheetName }}
						</view>
					</view>
				</view>

				<view class="pv-stats">
					<view class="pv-stat">
						<text class="pv-num">{{ activeSheet.items.length }}</text>
						<text class="pv-label">识别课程</text>
					</view>
					<view class="pv-stat accent">
						<text class="pv-num">{{ selectedCount }}</text>
						<text class="pv-label">本次选中</text>
					</view>
					<view class="pv-stat warn">
						<text class="pv-num">{{ warningCount }}</text>
						<text class="pv-label">重复/重叠</text>
					</view>
					<view class="pv-stat muted">
						<text class="pv-num">{{ activeSheet.invalidRows.length }}</text>
						<text class="pv-label">异常跳过</text>
					</view>
				</view>

				<scroll-view scroll-y class="pv-body">
					<text class="pv-block-title">重复课程处理方式</text>
					<view class="strategy-list">
						<view class="strategy-item pressable" :class="{ active: strategy === 'skip' }" @click="strategy = 'skip'">
							<view class="radio-dot" :class="{ checked: strategy === 'skip' }"></view>
							<view class="st-texts">
								<text class="st-title">合并追加（推荐）</text>
								<text class="st-desc">保留现有课程，追加已勾选的新课程（重复项默认未勾选）</text>
							</view>
						</view>
						<view class="strategy-item pressable" :class="{ active: strategy === 'overwrite' }" @click="strategy = 'overwrite'">
							<view class="radio-dot" :class="{ checked: strategy === 'overwrite' }"></view>
							<view class="st-texts">
								<text class="st-title">覆盖重叠时段</text>
								<text class="st-desc">保留现有不冲突课程，用新表替换时间重叠的课程</text>
							</view>
						</view>
						<view class="strategy-item pressable" :class="{ active: strategy === 'replace' }" @click="strategy = 'replace'">
							<view class="radio-dot" :class="{ checked: strategy === 'replace' }"></view>
							<view class="st-texts">
								<text class="st-title">替换目标学期全部课程</text>
								<text class="st-desc">清空目标学期原课表，完全以本次导入为准</text>
							</view>
						</view>
					</view>

					<view v-if="strategy === 'replace'" class="replace-warn-banner">
						<app-icon name="alert" size="26" color="amber" />
						<text>目标学期原有 {{ targetTermCourses.length }} 门课程将被替换（导入后仍可点击「撤销上次导入」恢复）。</text>
					</view>

					<view class="pv-list-head">
						<text class="pv-block-title">识别明细（点击勾选）</text>
						<text class="select-all-link" @click="toggleSelectAll">{{ selectedCount === activeSheet.items.length ? '全不选' : '全选' }}</text>
					</view>

					<view class="pv-course-list">
						<view
							v-for="item in decoratedItems"
							:key="item.localKey"
							class="pv-course-row"
							:class="{ unchecked: !isSelected(item.localKey), conflict: item.isDuplicate }"
							@click="toggleItem(item.localKey)"
						>
							<view class="pv-check" :class="{ checked: isSelected(item.localKey) }">
								<app-icon v-if="isSelected(item.localKey)" name="check" size="22" color="white" />
							</view>
							<view class="pv-course-bar" :style="{ backgroundColor: getTheme(item.course.color).accent }"></view>
							<view class="pv-course-main">
								<view class="pv-name-line">
									<text class="pv-course-name">{{ item.course.name }}</text>
									<text v-if="item.isDuplicate" class="dup-badge">{{ item.isExactDuplicate ? '疑似重复' : '时段重叠' }}</text>
								</view>
								<text class="pv-course-meta">{{ DAY_NAMES[item.course.day - 1] }} · {{ getSectionLabel(item.course) }} · {{ courseTimes(item.course).start }}–{{ courseTimes(item.course).end }}</text>
								<text class="pv-course-sub">{{ item.course.teacher || '未填教师' }} · {{ item.course.room }} · {{ getWeekLabel(item.course, targetTerm.totalWeeks) }}</text>
							</view>
						</view>
					</view>

					<view v-if="activeSheet.invalidRows.length" class="invalid-section">
						<text class="pv-block-title">已跳过的异常行（{{ activeSheet.invalidRows.length }}）</text>
						<view v-for="(row, idx) in activeSheet.invalidRows" :key="idx" class="invalid-row">
							<text class="ir-row-label">{{ row.sourceLabel }}</text>
							<text class="ir-row-reason">{{ row.reason }}</text>
						</view>
					</view>
					<view style="height: 20rpx"></view>
				</scroll-view>

				<view class="pv-footer">
					<view class="pv-cancel pressable" @click="closePreview">取消</view>
					<view class="pv-confirm pressable" :class="{ disabled: selectedCount === 0 }" @click="submitImport">
						确认导入 {{ selectedCount }} 门课程
					</view>
				</view>
			</view>
		</view>

		<!-- ==================== 海报预览弹层 ==================== -->
		<view v-if="posterModal" class="preview-overlay" @click="posterModal = false">
			<view class="poster-modal" @click.stop>
				<view class="pm-header">
					<text class="pm-title">{{ posterMode === 'today' ? '今日课程海报' : '本周课表海报' }}</text>
					<view class="pv-close pressable" @click="posterModal = false">
						<app-icon name="close" size="28" color="dark" />
					</view>
				</view>
				<scroll-view scroll-y class="pm-scroll">
					<view class="pm-img-frame">
						<image class="pm-image" :src="posterImageUrl" mode="aspectFit" show-menu-by-longpress />
					</view>
					<text class="pm-hint">{{ posterHintText }}</text>
				</scroll-view>
				<view class="pv-footer">
					<view class="pv-cancel pressable" @click="posterModal = false">关闭</view>
					<view class="pv-confirm pressable" @click="savePosterPng">
						{{ posterSaving ? '正在生成并保存…' : '保存高清 PNG 图片' }}
					</view>
				</view>
			</view>
		</view>

		<!-- App 海报原生 Canvas 导出层（保证原生画布在屏幕上可见绘制后导出） -->
		<view v-if="exportCanvasVisible" class="export-canvas-mask">
			<view class="export-canvas-card">
				<text class="export-canvas-title">正在绘制高清海报…</text>
				<view class="export-canvas-holder">
					<canvas
						canvas-id="posterExportCanvas"
						id="posterExportCanvas"
						class="poster-export-canvas"
						:style="{ width: posterCanvasW + 'px', height: posterCanvasH + 'px' }"
					></canvas>
				</view>
				<text class="export-canvas-tip">绘制完成后将自动存入手机相册</text>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'
	import { DAY_NAMES, getColorTheme, getCourseTimes, getSectionLabel, getWeekLabel, isCourseInWeek, findScheduleConflicts, diffDays, parseDate, getCurrentWeekInfo } from '../utils/timetable.js'
	import { computeFreeSlots, formatFreeSlotsText, summarizeAttendance } from '../utils/study-tools.js'
	// 注意：必须静态导入。动态 import() 会产生代码分包，导致 App 端 iife 格式打包失败
	import { parseExcelBuffer, buildTemplateExcelUint8, buildCoursesExcelUint8 } from '../utils/excel-tools.js'
	import { exportUint8File, exportTextFile, pickExcelFileNative, saveImageToAlbumOrDoc } from '../utils/app-file-io.js'
	import { drawPosterOnUniCanvas, POSTER_CANVAS_W, POSTER_CANVAS_H } from '../utils/poster-canvas.js'
	import { buildCourseIcs } from '../utils/ics-calendar.js'
	import { buildPosterSvg, svgToPngBlob } from '../utils/poster.js'

	export default {
		name: 'ToolboxView',
		components: { AppIcon },
		props: {
			term: { type: Object, required: true },
			terms: { type: Array, default: () => [] },
			allCourses: { type: Array, default: () => [] },
			now: { type: Date, default: () => new Date() },
			lastImportBatch: { type: Object, default: null },
			settings: { type: Object, default: () => ({}) },
			attendanceMap: { type: Object, default: () => ({}) }
		},
		emits: ['apply-import', 'undo-import', 'update-holiday', 'go-week', 'open-course'],
		data() {
			return {
				freeSlotOpen: true,
				freeWeek: null,
				freeDay: this.now.getDay() || 7,
				DAY_NAMES,
				importTermId: this.term.id,
				parsing: false,
				picking: false,
				dropActive: false,
				importError: '',
				lastSuccessMessage: '',
				parsedResult: null,
				activeSheetIndex: 0,
				selectedMap: {},
				strategy: 'skip',
				showPreview: false,
				posterModal: false,
				posterMode: 'week',
				posterSvg: '',
				posterImageUrl: '',
				posterSaving: false,
				exportCanvasVisible: false,
				posterCanvasW: POSTER_CANVAS_W,
				posterCanvasH: POSTER_CANVAS_H,
				holidayNameDraft: this.term.holidayName || '假期'
			}
		},
		computed: {
			posterHintText() {
				// #ifdef APP-PLUS
				return '尺寸 1080 × 1920 · 点击下方按钮直接保存到手机相册'
				// #endif
				// #ifndef APP-PLUS
				return '尺寸 1080 × 1920 · 可点击按钮下载 PNG 图片'
				// #endif
			},
			freeWeekOptions() {
				return Array.from({ length: Number(this.term.totalWeeks) || 20 }, (_, i) => `第 ${i + 1} 周`)
			},
			activeFreeWeek() {
				return this.freeWeek || getCurrentWeekInfo(this.term, this.now).currentWeek
			},
			freeSlotResult() {
				return computeFreeSlots(this.termCourses, this.term, this.activeFreeWeek, this.freeDay, this.settings.sectionTimes)
			},
			attSummary() {
				return summarizeAttendance(this.attendanceMap)
			},
			termCourses() {
				return this.allCourses.filter((course) => course.termId === this.term.id)
			},
			targetTerm() {
				return this.terms.find((item) => item.id === this.importTermId) || this.term
			},
			targetTermCourses() {
				return this.allCourses.filter((course) => course.termId === this.targetTerm.id)
			},
			termNames() {
				return this.terms.map((item) => item.name)
			},
			targetTermIndex() {
				const idx = this.terms.findIndex((item) => item.id === this.targetTerm.id)
				return idx === -1 ? 0 : idx
			},
			activeSheet() {
				return this.parsedResult?.sheets?.[this.activeSheetIndex] || null
			},
			decoratedItems() {
				if (!this.activeSheet) return []
				const existing = this.targetTermCourses
				return this.activeSheet.items.map((item) => {
					const isExactDuplicate = existing.some((ex) => this.isExactSame(ex, item.course))
					const isDuplicate = isExactDuplicate || existing.some((ex) => this.isTimeOverlap(ex, item.course))
					return { ...item, isExactDuplicate, isDuplicate }
				})
			},
			selectedCount() {
				return this.decoratedItems.filter((item) => this.isSelected(item.localKey)).length
			},
			warningCount() {
				return this.decoratedItems.filter((item) => item.isDuplicate).length
			},
			conflicts() {
				return findScheduleConflicts(this.termCourses, this.term.totalWeeks)
			},
			holidayDays() {
				if (!this.term.holidayDate) return null
				return diffDays(parseDate(this.term.holidayDate), this.now)
			},
			holidayDaysText() {
				if (this.holidayDays == null) return '未设置日期'
				if (this.holidayDays > 0) return `还有 ${this.holidayDays} 天`
				if (this.holidayDays === 0) return '今天就是！'
				return '已结束'
			}
		},
		watch: {
			term(newVal) {
				this.importTermId = newVal.id
				this.holidayNameDraft = newVal.holidayName || '假期'
			}
		},
		methods: {
			copyFreeSlots() {
				const text = formatFreeSlotsText(this.term, this.activeFreeWeek, this.freeDay, this.freeSlotResult.slots)
				uni.setClipboardData({
					data: text,
					success: () => uni.showToast({ title: '自习空档文案已复制', icon: 'none' })
				})
			},
			courseTimes(course) {
				return getCourseTimes(course, this.settings.sectionTimes)
			},
			getTheme: getColorTheme,
			getSectionLabel,
			getWeekLabel,
			isSelected(key) {
				return this.selectedMap[key] !== false
			},
			sectionsOverlap(a, b) {
				return Number(a.day) === Number(b.day) && Number(a.startSection) <= Number(b.endSection) && Number(b.startSection) <= Number(a.endSection)
			},
			weeksOverlap(a, b) {
				const maxWeek = Math.max(Number(this.targetTerm.totalWeeks) || 20, Number(a.endWeek) || 1, Number(b.endWeek) || 1)
				for (let w = 1; w <= maxWeek; w++) {
					if (isCourseInWeek(a, w) && isCourseInWeek(b, w)) return true
				}
				return false
			},
			isTimeOverlap(a, b) {
				return this.sectionsOverlap(a, b) && this.weeksOverlap(a, b)
			},
			isExactSame(a, b) {
				return a.name === b.name && this.sectionsOverlap(a, b) && this.weeksOverlap(a, b) && a.teacher === b.teacher
			},
			chooseExcelFile() {
				if (this.parsing || this.picking) return
				// 微信小程序使用聊天记录选文件
				// #ifdef MP
				if (uni.chooseMessageFile) {
					uni.chooseMessageFile({
						count: 1,
						type: 'file',
						extension: ['xlsx', 'xls', 'csv'],
						success: (res) => {
							if (res.tempFiles?.[0]) this.readUniFile(res.tempFiles[0].path, res.tempFiles[0].name)
						}
					})
				} else {
					uni.showToast({ title: '当前平台不支持选择表格文件', icon: 'none' })
				}
				return
				// #endif

				// App 端使用 Native.js 调系统文件管理器（uni.chooseFile 与 input[type=file] 在 App 端无法稳定选非媒体文件）
				// #ifdef APP-PLUS
				this.handlePickNativeExcel()
				return
				// #endif

				// #ifdef H5
				const input = document.createElement('input')
				input.type = 'file'
				input.accept = '.xlsx,.xls,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
				input.style.display = 'none'
				input.onchange = (event) => {
					const files = event.target.files
					if (files && files.length) this.readBrowserFile(files[0])
					if (input.parentNode) input.parentNode.removeChild(input)
				}
				document.body.appendChild(input)
				input.click()
				// #endif
			},
			async handlePickNativeExcel() {
				this.picking = true
				this.importError = ''
				try {
					const picked = await pickExcelFileNative()
					if (!picked) return // 用户取消选择，不报错
					if (!/\.(xlsx|xls|csv)$/i.test(picked.name || '')) {
						this.importError = `不支持「${picked.name}」格式，请选择 .xlsx、.xls 或 .csv 表格文件`
						uni.showToast({ title: '请选择 Excel 或 CSV 表格文件', icon: 'none' })
						return
					}
					if (picked.uint8.length > 20 * 1024 * 1024) {
						this.importError = '文件超过 20MB，请精简后重试'
						return
					}
					this.parsing = true
					await this.parseBuffer(picked.uint8, picked.name)
				} catch (e) {
					this.importError = e && e.message ? e.message : '选择文件失败，请重试'
					uni.showToast({ title: this.importError.slice(0, 40), icon: 'none', duration: 3000 })
				} finally {
					this.picking = false
					this.parsing = false
				}
			},
			handleDrop(event) {
				this.dropActive = false
				if (this.parsing) return
				const files = event.dataTransfer?.files
				if (files && files.length) {
					if (files.length > 1) uni.showToast({ title: '已读取第一个文件', icon: 'none' })
					this.readBrowserFile(files[0])
				}
			},
			readBrowserFile(file) {
				const extOk = /\.(xlsx|xls|csv)$/i.test(file.name)
				if (!extOk) {
					this.importError = '请选择 .xlsx、.xls 或 .csv 格式的表格文件'
					return
				}
				if (file.size > 20 * 1024 * 1024) {
					this.importError = '文件超过 20MB，请精简后重试'
					return
				}
				this.importError = ''
				this.lastSuccessMessage = ''
				this.parsing = true
				const reader = new FileReader()
				reader.onload = async () => {
					await this.parseBuffer(reader.result, file.name)
					this.parsing = false
				}
				reader.onerror = () => {
					this.parsing = false
					this.importError = '文件读取失败，请重试'
				}
				reader.readAsArrayBuffer(file)
			},
			readUniFile(filePath, fileName) {
				this.parsing = true
				this.importError = ''
				try {
					uni.getFileSystemManager().readFile({
						filePath,
						success: async (res) => {
							await this.parseBuffer(res.data, fileName)
							this.parsing = false
						},
						fail: () => {
							this.parsing = false
							this.importError = '文件读取失败，请检查文件权限'
						}
					})
				} catch (e) {
					this.parsing = false
					this.importError = '当前环境不支持读取该文件'
				}
			},
			async parseBuffer(buffer, fileName) {
				try {
					const result = parseExcelBuffer(buffer, fileName, {
						totalWeeks: this.targetTerm.totalWeeks,
						defaultReminderMinutes: 15,
						sectionTimes: this.settings.sectionTimes || null
					})
					this.parsedResult = result
					this.activeSheetIndex = 0
					this.strategy = 'skip'
					this.initSelectedMap()
					this.showPreview = true
				} catch (e) {
					console.error(e)
					this.importError = e.message || '解析失败，请参照模板格式调整后重试'
				}
			},
			initSelectedMap() {
				const map = {}
				for (const item of this.decoratedItems) {
					map[item.localKey] = !item.isExactDuplicate
				}
				this.selectedMap = map
			},
			switchSheet(index) {
				this.activeSheetIndex = index
				this.initSelectedMap()
			},
			handleTargetTermChange(e) {
				this.importTermId = this.terms[Number(e.detail.value)].id
				// 周次上限按目标学期重新规范化由后端合并处理，此处仅刷新重复标记
				this.initSelectedMap()
			},
			toggleItem(key) {
				this.selectedMap = { ...this.selectedMap, [key]: !this.isSelected(key) }
			},
			toggleSelectAll() {
				const selectAll = this.selectedCount !== this.decoratedItems.length
				const next = {}
				this.decoratedItems.forEach((item) => { next[item.localKey] = selectAll })
				this.selectedMap = next
			},
			closePreview() {
				this.showPreview = false
			},
			submitImport() {
				if (!this.selectedCount) {
					uni.showToast({ title: '请至少勾选一门要导入的课程', icon: 'none' })
					return
				}
				const chosen = this.decoratedItems
					.filter((item) => this.isSelected(item.localKey))
					.map((item) => ({ ...item.course, termId: this.targetTerm.id }))
				const payload = {
					termId: this.targetTerm.id,
					strategy: this.strategy,
					courses: chosen
				}
				this.showPreview = false
				this.lastSuccessMessage = `已提交导入 ${chosen.length} 门课程，支持一键撤销`
				this.$emit('apply-import', payload)
			},
			confirmUndo() {
				uni.showModal({
					title: '撤销上次导入',
					content: '将把目标学期还原到最近一次导入之前的状态（导入后新增的修改如已手动调整，请先确认）。是否继续？',
					confirmText: '撤销导入',
					confirmColor: '#5B5BD6',
					success: (res) => {
						if (res.confirm) {
							this.lastSuccessMessage = ''
							this.$emit('undo-import')
						}
					}
				})
			},
			async handleDownloadTemplate() {
				try {
					const uint8 = buildTemplateExcelUint8()
					const ok = await exportUint8File(uint8, '星序课表-Excel导入模板.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
					// #ifndef APP-PLUS
					if (ok) uni.showToast({ title: '模板已开始下载', icon: 'success' })
					else uni.showToast({ title: '当前环境不支持直接下载文件', icon: 'none' })
					// #endif
				} catch (e) {
					uni.showToast({ title: '导出失败：' + (e && e.message ? e.message : '请重试'), icon: 'none', duration: 3200 })
				}
			},
			async handleExportExcel() {
				if (!this.termCourses.length) {
					uni.showToast({ title: '当前学期还没有课程可导出', icon: 'none' })
					return
				}
				try {
					const uint8 = buildCoursesExcelUint8(this.termCourses, this.term, this.settings.sectionTimes || null)
					const ok = await exportUint8File(uint8, `${this.term.name}-课程表.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
					// #ifndef APP-PLUS
					if (ok) {
						uni.showToast({ title: 'Excel 课表已导出', icon: 'success' })
					} else {
						const tsv = this.termCourses.map((c) => `${c.name}\t${DAY_NAMES[c.day - 1]}\t${getSectionLabel(c)}\t${c.room}`).join('\n')
						uni.setClipboardData({ data: tsv })
						uni.showToast({ title: '已复制表格文本到剪贴板', icon: 'none' })
					}
					// #endif
				} catch (e) {
					uni.showToast({ title: '导出失败：' + (e && e.message ? e.message : '请重试'), icon: 'none', duration: 3200 })
				}
			},
			async handleExportIcs() {
				if (!this.termCourses.length) {
					uni.showToast({ title: '当前学期还没有课程可导出', icon: 'none' })
					return
				}
				try {
					const ics = buildCourseIcs(this.termCourses, this.term, this.now, this.settings.sectionTimes || null)
					const fileName = `${this.term.name}-上课日历.ics`
					const ok = await exportTextFile(ics, fileName, 'text/calendar;charset=utf-8')
					// #ifndef APP-PLUS
					if (ok) {
						uni.showToast({ title: '日历文件已导出，打开即可导入', icon: 'none', duration: 2500 })
					} else {
						uni.setClipboardData({
							data: ics,
							success: () => uni.showToast({ title: '日历数据已复制，可另存为 .ics', icon: 'none' })
						})
					}
					// #endif
				} catch (e) {
					uni.showToast({ title: '日历导出失败：' + (e && e.message ? e.message : '请重试'), icon: 'none', duration: 3200 })
				}
			},
			async openPoster(mode) {
				this.posterMode = mode
				try {
					const currentWeek = getCurrentWeekInfo(this.term, this.now).currentWeek
					const realSvg = buildPosterSvg({
						mode,
						courses: this.termCourses,
						term: this.term,
						week: currentWeek,
						now: this.now,
						sectionTimes: this.settings.sectionTimes || null
					})
					this.posterSvg = realSvg
					this.posterImageUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(realSvg)
					this.posterModal = true
				} catch (e) {
					uni.showToast({ title: '海报生成失败', icon: 'none' })
				}
			},
			async savePosterPng() {
				if (this.posterSaving) return
				// #ifdef APP-PLUS
				this.savePosterToAlbumNative()
				return
				// #endif

				// #ifndef APP-PLUS
				this.posterSaving = true
				try {
					const blob = await svgToPngBlob(this.posterSvg)
					const buf = await blob.arrayBuffer()
					const ok = await exportUint8File(new Uint8Array(buf), `星序课表-${this.term.shortName || this.term.name}.png`, 'image/png')
					if (ok) {
						uni.showToast({ title: '高清海报已下载', icon: 'success' })
						this.posterModal = false
					} else {
						uni.showToast({ title: '当前环境不支持下载图片', icon: 'none' })
					}
				} catch (e) {
					uni.showToast({ title: '海报生成失败：' + (e && e.message ? e.message : '请重试'), icon: 'none', duration: 3000 })
				} finally {
					this.posterSaving = false
				}
				// #endif
			},
			async savePosterToAlbumNative() {
				this.posterSaving = true
				this.exportCanvasVisible = true
				try {
					await this.$nextTick()
					await new Promise((resolve) => setTimeout(resolve, 380))
					const ctx = uni.createCanvasContext('posterExportCanvas', this)
					const currentWeek = getCurrentWeekInfo(this.term, this.now).currentWeek
					drawPosterOnUniCanvas(ctx, {
						mode: this.posterMode,
						courses: this.termCourses,
						term: this.term,
						week: currentWeek,
						now: this.now,
						sectionTimes: this.settings.sectionTimes || null
					})
					ctx.draw(false, () => {
						setTimeout(() => this.exportCanvasToAlbum(), 180)
					})
				} catch (e) {
					this.exportCanvasVisible = false
					this.posterSaving = false
					uni.showToast({ title: '海报绘制失败：' + (e && e.message ? e.message : '请重试'), icon: 'none', duration: 3000 })
				}
			},
			exportCanvasToAlbum() {
				uni.canvasToTempFilePath({
					canvasId: 'posterExportCanvas',
					x: 0,
					y: 0,
					width: POSTER_CANVAS_W,
					height: POSTER_CANVAS_H,
					destWidth: 1080,
					destHeight: 1920,
					fileType: 'png',
					quality: 1,
					success: async (res) => {
						try {
							const fileName = `星序课表-${this.term.shortName || this.term.name}-${Date.now()}.png`
							const where = await saveImageToAlbumOrDoc(res.tempFilePath, fileName)
							if (where === 'album') this.posterModal = false
						} catch (err) {
							uni.showToast({ title: err.message || '保存到相册失败', icon: 'none', duration: 3200 })
						} finally {
							this.exportCanvasVisible = false
							this.posterSaving = false
						}
					},
					fail: (err) => {
						this.exportCanvasVisible = false
						this.posterSaving = false
						uni.showToast({ title: '海报图片编码失败，请重试', icon: 'none', duration: 3000 })
					}
				}, this)
			},
			handleHolidayDateChange(e) {
				this.$emit('update-holiday', { holidayName: this.holidayNameDraft.trim() || '假期', holidayDate: e.detail.value })
			},
			saveHolidayName() {
				this.$emit('update-holiday', { holidayName: this.holidayNameDraft.trim() || '假期', holidayDate: this.term.holidayDate })
			}
		}
	}
</script>

<style scoped>
	.toolbox-view {
		padding: 0 24rpx;
	}

	.tb-glass {
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.64) 0%, rgba(255, 255, 255, 0.38) 100%);
		backdrop-filter: blur(28px) saturate(180%);
		-webkit-backdrop-filter: blur(28px) saturate(180%);
		border: 1rpx solid rgba(255, 255, 255, 0.85);
		box-shadow:
			10rpx 12rpx 28rpx rgba(94, 102, 158, 0.11),
			-10rpx -10rpx 24rpx rgba(255, 255, 255, 0.78),
			inset 0 2rpx 0 rgba(255, 255, 255, 0.96);
	}

	.tb-hero {
		border-radius: 32rpx;
		padding: 28rpx 26rpx 26rpx;
	}

	.tb-hero-top {
		display: flex;
		align-items: center;
		gap: 20rpx;
	}

	.tb-excel-badge {
		width: 88rpx;
		height: 88rpx;
		border-radius: 26rpx;
		background: linear-gradient(135deg, rgba(226, 249, 238, 0.9), rgba(255, 255, 255, 0.7));
		border: 1rpx solid rgba(255, 255, 255, 0.95);
		box-shadow: 0 10rpx 22rpx rgba(22, 166, 122, 0.16), inset 0 2rpx 0 #FFFFFF;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.tb-hero-titles {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.tb-title-line {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.tb-hero-title {
		font-size: 33rpx;
		font-weight: 750;
		color: #1B2440;
	}

	.tb-hot-tag {
		font-size: 20rpx;
		font-weight: 600;
		padding: 4rpx 12rpx;
		border-radius: 12rpx;
		color: #0E825F;
		background: rgba(216, 247, 233, 0.85);
	}

	.tb-hero-desc {
		font-size: 22rpx;
		color: #68748B;
		line-height: 1.4;
	}

	.excel-drop-zone {
		margin-top: 24rpx;
		border-radius: 26rpx;
		padding: 30rpx 20rpx 26rpx;
		background: rgba(239, 247, 244, 0.48);
		border: 2rpx dashed rgba(22, 166, 122, 0.42);
		box-shadow: inset 3rpx 4rpx 12rpx rgba(22, 166, 122, 0.06), inset -3rpx -3rpx 10rpx rgba(255, 255, 255, 0.8);
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.excel-drop-zone.dragging {
		background: rgba(210, 245, 230, 0.72);
		border-color: #16A67A;
		transform: scale(1.01);
	}

	.excel-drop-zone.parsing {
		opacity: 0.7;
	}

	.dz-icon-circle {
		width: 80rpx;
		height: 80rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.85);
		box-shadow: 0 8rpx 18rpx rgba(22, 166, 122, 0.14);
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 14rpx;
	}

	.dz-title {
		font-size: 26rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.dz-sub {
		margin-top: 8rpx;
		font-size: 21rpx;
		color: #7A8498;
	}

	.tb-format-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 10rpx;
		margin-top: 20rpx;
	}

	.fmt-chip {
		font-size: 20rpx;
		color: #4F5A73;
		background: rgba(255, 255, 255, 0.5);
		border: 1rpx solid rgba(255, 255, 255, 0.75);
		padding: 6rpx 14rpx;
		border-radius: 12rpx;
	}

	.tb-action-row {
		display: flex;
		gap: 16rpx;
		margin-top: 24rpx;
	}

	.tb-primary-btn, .tb-secondary-btn {
		height: 86rpx;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		font-size: 26rpx;
		font-weight: 650;
	}

	.tb-primary-btn {
		flex: 1.2;
		color: #FFFFFF;
		background: linear-gradient(135deg, #19AE82, #159A72);
		box-shadow: 0 12rpx 24rpx rgba(22, 166, 122, 0.26), inset 0 2rpx 2rpx rgba(255, 255, 255, 0.38);
	}

	.tb-secondary-btn {
		flex: 1;
		color: #5B5BD6;
		background: rgba(255, 255, 255, 0.64);
		border: 1rpx solid rgba(255, 255, 255, 0.9);
		box-shadow: 4rpx 6rpx 14rpx rgba(94, 102, 158, 0.1), inset 0 1rpx 0 #FFFFFF;
	}

	.import-error-box, .import-success-box {
		margin-top: 20rpx;
		padding: 18rpx 20rpx;
		border-radius: 20rpx;
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.import-error-box {
		background: rgba(255, 232, 228, 0.72);
		border: 1rpx solid rgba(255, 190, 184, 0.8);
	}

	.ie-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.ie-title {
		font-size: 23rpx;
		font-weight: 650;
		color: #C2493B;
	}

	.ie-desc {
		font-size: 21rpx;
		color: #A35B52;
		line-height: 1.4;
	}

	.ie-close {
		width: 48rpx;
		height: 48rpx;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.import-success-box {
		background: rgba(220, 247, 235, 0.72);
		border: 1rpx solid rgba(170, 234, 206, 0.9);
	}

	.is-text {
		flex: 1;
		font-size: 22rpx;
		color: #0F825F;
	}

	.is-link {
		font-size: 22rpx;
		font-weight: 700;
		color: #5B5BD6;
		padding: 6rpx 10rpx;
	}

	.undo-card {
		margin-top: 20rpx;
		padding: 20rpx 24rpx;
		border-radius: 24rpx;
		background: linear-gradient(135deg, rgba(255, 244, 222, 0.78), rgba(255, 255, 255, 0.54));
		backdrop-filter: blur(20px);
		border: 1rpx solid rgba(255, 232, 186, 0.92);
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.undo-left {
		display: flex;
		align-items: center;
		gap: 16rpx;
		flex: 1;
	}

	.undo-icon {
		width: 64rpx;
		height: 64rpx;
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.75);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.undo-texts {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.undo-title {
		font-size: 24rpx;
		font-weight: 650;
		color: #8E5A0B;
	}

	.undo-desc {
		font-size: 20rpx;
		color: #A97938;
	}

	.tb-section-label {
		display: block;
		font-size: 24rpx;
		font-weight: 650;
		color: #7A8498;
		margin: 32rpx 8rpx 16rpx;
	}

	.export-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 18rpx;
	}

	.export-card {
		border-radius: 28rpx;
		padding: 26rpx 24rpx;
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.exp-icon {
		width: 76rpx;
		height: 76rpx;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 6rpx;
		border: 1rpx solid rgba(255, 255, 255, 0.9);
		box-shadow: inset 0 2rpx 0 #FFFFFF;
	}

	.exp-icon.mint { background: rgba(222, 247, 236, 0.85); }
	.exp-icon.lavender { background: rgba(235, 232, 255, 0.88); }

	.exp-title {
		font-size: 29rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.exp-desc {
		font-size: 21rpx;
		color: #7A8498;
		line-height: 1.45;
	}

	.ics-tip-card {
		margin-top: 16rpx;
		border-radius: 22rpx;
		padding: 18rpx 22rpx;
		display: flex;
		align-items: flex-start;
		gap: 12rpx;
		font-size: 21rpx;
		color: #68748B;
		line-height: 1.55;
	}

	.poster-card {
		border-radius: 28rpx;
		padding: 24rpx;
		display: flex;
		gap: 24rpx;
		align-items: center;
	}

	.poster-preview-art {
		width: 138rpx;
		flex-shrink: 0;
		display: flex;
		justify-content: center;
	}

	.mini-poster {
		width: 124rpx;
		height: 212rpx;
		border-radius: 22rpx;
		padding: 20rpx 12rpx;
		background: linear-gradient(160deg, #6B5FE8, #8F7FF5 55%, #7DD3D8);
		box-shadow: 0 12rpx 24rpx rgba(91, 91, 214, 0.24), inset 0 2rpx 0 rgba(255, 255, 255, 0.4);
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.mp-bar {
		height: 16rpx;
		width: 66rpx;
		border-radius: 8rpx;
		background: rgba(255, 255, 255, 0.88);
		margin-bottom: 6rpx;
	}

	.mp-row {
		display: flex;
		gap: 6rpx;
		height: 40rpx;
	}

	.mp-row view {
		flex: 1;
		border-radius: 8rpx;
		background: rgba(255, 255, 255, 0.78);
	}

	.mp-row:nth-child(2) view:nth-child(2) { background: rgba(255, 227, 210, 0.9); }
	.mp-row:nth-child(3) view:nth-child(1) { background: rgba(210, 246, 232, 0.9); }
	.mp-row:nth-child(4) view:nth-child(3) { background: rgba(255, 220, 235, 0.9); }

	.poster-info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.poster-title {
		font-size: 29rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.poster-desc {
		font-size: 21rpx;
		color: #68748B;
		line-height: 1.45;
	}

	.poster-btns {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		margin-top: 8rpx;
	}

	.poster-chip {
		padding: 12rpx 18rpx;
		border-radius: 16rpx;
		font-size: 21rpx;
		font-weight: 600;
		color: #5B5BD6;
		background: rgba(236, 233, 255, 0.8);
	}

	.poster-chip.primary {
		color: #FFFFFF;
		background: linear-gradient(135deg, #7B73F6, #5B5BD6);
	}

	.free-slot-card, .att-overview-card {
		border-radius: 28rpx;
		padding: 24rpx;
		margin-bottom: 18rpx;
	}

	.fs-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.fs-title-wrap {
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.fs-icon {
		width: 68rpx;
		height: 68rpx;
		border-radius: 20rpx;
		background: #DCE3FF;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 #172033;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.fs-title {
		display: block;
		font-size: 28rpx;
		font-weight: 800;
		color: #172033;
	}

	.fs-sub {
		display: block;
		font-size: 20rpx;
		color: #68748B;
		margin-top: 4rpx;
	}

	.fs-toggle {
		padding: 8rpx 20rpx;
		border-radius: 14rpx;
		background: #F1EDE2;
		border: 2rpx solid #172033;
		font-size: 22rpx;
		font-weight: 700;
		color: #172033;
	}

	.fs-week-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 20rpx;
	}

	.fs-week-pill {
		display: flex;
		align-items: center;
		gap: 8rpx;
		padding: 10rpx 18rpx;
		border-radius: 16rpx;
		background: #D5F552;
		border: 2rpx solid #172033;
		font-size: 24rpx;
		font-weight: 800;
		color: #172033;
	}

	.fs-busy-summary {
		font-size: 21rpx;
		color: #556074;
		font-weight: 600;
	}

	.fs-day-row {
		display: flex;
		gap: 8rpx;
		margin-top: 16rpx;
	}

	.fs-day-chip {
		flex: 1;
		height: 62rpx;
		border-radius: 14rpx;
		background: #F1EDE2;
		border: 1.5rpx solid rgba(23, 32, 51, 0.3);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 20rpx;
		font-weight: 650;
		color: #3B465C;
	}

	.fs-day-chip.active {
		background: #2D4CFF;
		color: #FFFFFF;
		border-color: #172033;
		box-shadow: 2rpx 2rpx 0 #172033;
	}

	.fs-slot-list {
		margin-top: 18rpx;
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.fs-slot-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 16rpx 18rpx;
		border-radius: 18rpx;
		background: #F6F3EB;
		border: 1.5rpx solid #172033;
	}

	.fs-slot-left {
		display: flex;
		flex-direction: column;
		gap: 5rpx;
	}

	.fs-slot-period {
		font-size: 25rpx;
		font-weight: 800;
		color: #172033;
	}

	.fs-slot-time {
		font-size: 21rpx;
		color: #556074;
	}

	.fs-rec-tag {
		font-size: 20rpx;
		font-weight: 750;
		padding: 6rpx 12rpx;
		border-radius: 12rpx;
		background: #D5F552;
		border: 1.5rpx solid #172033;
		color: #172033;
	}

	.fs-rec-tag.muted {
		background: #E8E3D7;
		color: #68748B;
	}

	.fs-full-busy {
		margin-top: 18rpx;
		padding: 22rpx;
		border-radius: 18rpx;
		background: #FFF0BF;
		font-size: 23rpx;
		color: #6B4A08;
		text-align: center;
	}

	.fs-copy-btn {
		margin-top: 18rpx;
		height: 76rpx;
		border-radius: 20rpx;
		background: #FFFDF8;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 #172033;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		font-size: 24rpx;
		font-weight: 750;
		color: #172033;
	}

	.ao-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.ao-title-wrap {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.ao-title {
		font-size: 27rpx;
		font-weight: 800;
		color: #172033;
	}

	.ao-rate {
		font-size: 36rpx;
		font-weight: 900;
		color: #2D4CFF;
	}

	.ao-bar {
		display: flex;
		height: 28rpx;
		border-radius: 12rpx;
		overflow: hidden;
		border: 2rpx solid #172033;
		margin-top: 18rpx;
		background: #ECE7DC;
	}

	.ao-seg.p { background: #2D4CFF; }
	.ao-seg.l { background: #FFD43B; }
	.ao-seg.a { background: #FF5A36; }
	.ao-seg.empty { flex: 1; background: #ECE7DC; }

	.ao-legend {
		display: flex;
		justify-content: space-around;
		margin-top: 14rpx;
		font-size: 22rpx;
		font-weight: 650;
		color: #172033;
	}

	.dot {
		display: inline-block;
		width: 12rpx;
		height: 12rpx;
		border-radius: 4rpx;
		margin-right: 6rpx;
	}
	.dot.p { background: #2D4CFF; }
	.dot.l { background: #FFD43B; border: 1px solid #172033; }
	.dot.a { background: #FF5A36; }

	.ao-tip {
		display: block;
		margin-top: 14rpx;
		font-size: 21rpx;
		color: #7A8498;
	}

	.conflict-card, .holiday-card {
		border-radius: 28rpx;
		padding: 24rpx;
		margin-bottom: 18rpx;
	}

	.cf-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12rpx;
	}

	.cf-left {
		display: flex;
		align-items: center;
		gap: 16rpx;
		flex: 1;
	}

	.cf-icon {
		width: 68rpx;
		height: 68rpx;
		border-radius: 22rpx;
		background: rgba(222, 247, 236, 0.8);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.cf-icon.danger {
		background: rgba(255, 235, 205, 0.9);
	}

	.cf-titles {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.cf-title {
		font-size: 26rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.cf-sub {
		font-size: 20rpx;
		color: #8A93A6;
	}

	.cf-status-pill {
		font-size: 21rpx;
		font-weight: 650;
		padding: 6rpx 14rpx;
		border-radius: 14rpx;
		color: #0F825F;
		background: rgba(216, 247, 233, 0.85);
	}

	.cf-status-pill.warn {
		color: #B66E0B;
		background: rgba(255, 234, 196, 0.9);
	}

	.cf-ok-row {
		margin-top: 16rpx;
		font-size: 22rpx;
		color: #68748B;
	}

	.conflict-list {
		margin-top: 16rpx;
		border-top: 1rpx solid rgba(255, 255, 255, 0.7);
		padding-top: 12rpx;
	}

	.cf-item {
		padding: 12rpx 0;
		border-bottom: 1rpx solid rgba(235, 237, 246, 0.7);
	}

	.cf-meta {
		font-size: 21rpx;
		color: #A66A10;
	}

	.cf-names {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 10rpx;
		margin-top: 6rpx;
	}

	.cf-course-link {
		font-size: 24rpx;
		font-weight: 650;
		color: #5B5BD6;
		text-decoration: underline;
	}

	.cf-vs {
		font-size: 22rpx;
		color: #8A93A6;
	}

	.holiday-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.holiday-left {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.holiday-title {
		font-size: 27rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.holiday-days-badge {
		font-size: 24rpx;
		font-weight: 700;
		color: #5B5BD6;
		background: rgba(236, 233, 255, 0.82);
		padding: 8rpx 18rpx;
		border-radius: 18rpx;
	}

	.holiday-edit-row {
		display: flex;
		gap: 16rpx;
		margin-top: 20rpx;
	}

	.holiday-name-input {
		width: 190rpx;
		height: 74rpx;
		border-radius: 20rpx;
		padding: 0 20rpx;
		font-size: 24rpx;
		font-weight: 600;
		color: #1B2440;
		background: rgba(232, 235, 249, 0.5);
		box-shadow: inset 3rpx 4rpx 10rpx rgba(98, 105, 165, 0.08), inset -3rpx -3rpx 8rpx rgba(255, 255, 255, 0.85);
	}

	.holiday-date-pick {
		flex: 1;
		height: 74rpx;
		border-radius: 20rpx;
		padding: 0 20rpx;
		background: rgba(232, 235, 249, 0.5);
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 25rpx;
		font-weight: 600;
		color: #1B2440;
		box-shadow: inset 3rpx 4rpx 10rpx rgba(98, 105, 165, 0.08), inset -3rpx -3rpx 8rpx rgba(255, 255, 255, 0.85);
	}

	.holiday-note {
		display: block;
		font-size: 20rpx;
		color: #8A93A6;
		margin-top: 16rpx;
	}

	/* 弹层 */
	.preview-overlay {
		position: fixed;
		inset: 0;
		z-index: 980;
		background: rgba(43, 49, 88, 0.3);
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		display: flex;
		align-items: flex-end;
		justify-content: center;
	}

	.preview-sheet, .poster-modal {
		width: 100%;
		max-width: 520px;
		height: 90vh;
		max-height: 980px;
		background: linear-gradient(155deg, rgba(250, 250, 255, 0.9), rgba(240, 243, 255, 0.8));
		backdrop-filter: blur(38px) saturate(185%);
		-webkit-backdrop-filter: blur(38px) saturate(185%);
		border-radius: 36rpx 36rpx 0 0;
		border-top: 1rpx solid rgba(255, 255, 255, 0.95);
		box-shadow: 0 -20rpx 60rpx rgba(52, 58, 110, 0.2), inset 0 2rpx 0 #FFFFFF;
		padding-bottom: env(safe-area-inset-bottom);
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	.pv-handle {
		width: 72rpx;
		height: 8rpx;
		border-radius: 8rpx;
		background: #D0D5E2;
		margin: 14rpx auto 6rpx;
	}

	.pv-header {
		display: flex;
		align-items: center;
		gap: 16rpx;
		padding: 18rpx 24rpx;
	}

	.pv-header-icon {
		width: 72rpx;
		height: 72rpx;
		border-radius: 22rpx;
		background: rgba(236, 233, 255, 0.85);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.pv-header-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.pv-title {
		font-size: 31rpx;
		font-weight: 750;
		color: #1B2440;
	}

	.pv-file {
		font-size: 22rpx;
		color: #7A8498;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.pv-close {
		width: 60rpx;
		height: 60rpx;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.75);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.pv-target-bar {
		display: flex;
		align-items: center;
		gap: 14rpx;
		padding: 0 24rpx 16rpx;
		flex-wrap: wrap;
	}

	.pv-target-label {
		font-size: 23rpx;
		color: #68748B;
	}

	.pv-term-picker {
		display: flex;
		align-items: center;
		gap: 6rpx;
		font-size: 23rpx;
		font-weight: 650;
		color: #5B5BD6;
		background: rgba(236, 233, 255, 0.78);
		padding: 8rpx 16rpx;
		border-radius: 14rpx;
	}

	.pv-sheet-tabs {
		display: flex;
		gap: 8rpx;
	}

	.pv-sheet-tab {
		font-size: 21rpx;
		padding: 8rpx 14rpx;
		border-radius: 12rpx;
		color: #68748B;
		background: rgba(255, 255, 255, 0.55);
	}

	.pv-sheet-tab.active {
		background: #5B5BD6;
		color: #FFFFFF;
	}

	.pv-stats {
		margin: 0 24rpx 16rpx;
		padding: 18rpx 8rpx;
		border-radius: 22rpx;
		background: rgba(255, 255, 255, 0.58);
		border: 1rpx solid rgba(255, 255, 255, 0.85);
		display: flex;
		justify-content: space-around;
	}

	.pv-stat {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4rpx;
	}

	.pv-num {
		font-size: 32rpx;
		font-weight: 750;
		color: #1B2440;
	}

	.pv-stat.accent .pv-num { color: #5B5BD6; }
	.pv-stat.warn .pv-num { color: #D9820B; }
	.pv-stat.muted .pv-num { color: #98A2B3; }

	.pv-label {
		font-size: 20rpx;
		color: #7A8498;
	}

	.pv-body {
		flex: 1;
		height: 0;
		min-height: 200rpx;
		max-height: 52vh;
		padding: 0 24rpx;
	}

	.pv-block-title {
		display: block;
		font-size: 24rpx;
		font-weight: 650;
		color: #4F5A73;
		margin: 12rpx 0 14rpx;
	}

	.strategy-list {
		display: flex;
		flex-direction: column;
		gap: 10rpx;
	}

	.strategy-item {
		padding: 18rpx 20rpx;
		border-radius: 20rpx;
		background: rgba(255, 255, 255, 0.52);
		border: 2rpx solid transparent;
		display: flex;
		align-items: center;
		gap: 14rpx;
	}

	.strategy-item.active {
		background: rgba(236, 233, 255, 0.72);
		border-color: rgba(91, 91, 214, 0.55);
	}

	.radio-dot {
		width: 32rpx;
		height: 32rpx;
		border-radius: 50%;
		border: 2rpx solid #C6CBD8;
	}

	.radio-dot.checked {
		border: 8rpx solid #5B5BD6;
	}

	.st-texts {
		display: flex;
		flex-direction: column;
		gap: 4rpx;
	}

	.st-title {
		font-size: 25rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.st-desc {
		font-size: 21rpx;
		color: #7A8498;
	}

	.replace-warn-banner {
		margin-top: 14rpx;
		padding: 16rpx 18rpx;
		border-radius: 18rpx;
		background: rgba(255, 236, 203, 0.8);
		font-size: 22rpx;
		color: #9A5B0B;
		display: flex;
		align-items: center;
		gap: 10rpx;
		line-height: 1.45;
	}

	.pv-list-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 18rpx;
	}

	.select-all-link {
		font-size: 23rpx;
		font-weight: 600;
		color: #5B5BD6;
	}

	.pv-course-list {
		display: flex;
		flex-direction: column;
		gap: 12rpx;
	}

	.pv-course-row {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14rpx;
		padding: 20rpx 18rpx;
		border-radius: 22rpx;
		background: rgba(255, 255, 255, 0.7);
		border: 1rpx solid rgba(255, 255, 255, 0.9);
	}

	.pv-course-row.unchecked {
		opacity: 0.5;
	}

	.pv-check {
		width: 40rpx;
		height: 40rpx;
		border-radius: 12rpx;
		border: 2rpx solid #C7CDDB;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.pv-check.checked {
		background: #5B5BD6;
		border-color: #5B5BD6;
	}

	.pv-course-bar {
		width: 6rpx;
		height: 68rpx;
		border-radius: 6rpx;
		flex-shrink: 0;
	}

	.pv-course-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 5rpx;
	}

	.pv-name-line {
		display: flex;
		align-items: center;
		gap: 10rpx;
	}

	.pv-course-name {
		font-size: 27rpx;
		font-weight: 650;
		color: #1B2440;
	}

	.dup-badge {
		font-size: 19rpx;
		padding: 2rpx 10rpx;
		border-radius: 8rpx;
		color: #B66E0B;
		background: #FFF0D6;
	}

	.pv-course-meta {
		font-size: 22rpx;
		color: #4F5A73;
	}

	.pv-course-sub {
		font-size: 21rpx;
		color: #8A93A6;
	}

	.invalid-section {
		margin-top: 20rpx;
	}

	.invalid-row {
		display: flex;
		gap: 14rpx;
		padding: 14rpx 16rpx;
		border-radius: 16rpx;
		background: rgba(255, 235, 230, 0.68);
		margin-bottom: 8rpx;
		font-size: 22rpx;
	}

	.ir-row-label {
		color: #B54B3E;
		font-weight: 600;
		white-space: nowrap;
	}

	.ir-row-reason {
		color: #8A5A55;
	}

	.pv-footer {
		flex-shrink: 0;
		display: flex;
		gap: 16rpx;
		padding: 20rpx 24rpx 24rpx;
		background: rgba(255, 255, 255, 0.64);
		border-top: 1rpx solid rgba(255, 255, 255, 0.85);
	}

	.pv-cancel {
		width: 180rpx;
		height: 90rpx;
		border-radius: 24rpx;
		background: rgba(255, 255, 255, 0.75);
		color: #4F5A73;
		font-size: 26rpx;
		font-weight: 600;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.pv-confirm {
		flex: 1;
		height: 90rpx;
		border-radius: 24rpx;
		background: linear-gradient(135deg, #7B73F6, #5B5BD6);
		color: #FFFFFF;
		font-size: 27rpx;
		font-weight: 650;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 12rpx 24rpx rgba(91, 91, 214, 0.28);
	}

	.pv-confirm.disabled {
		opacity: 0.45;
	}

	.pm-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 24rpx 28rpx 12rpx;
	}

	.pm-title {
		font-size: 32rpx;
		font-weight: 700;
		color: #1B2440;
	}

	.pm-scroll {
		flex: 1;
		height: 0;
		min-height: 0;
	}

	.pm-img-frame {
		margin: 16rpx auto;
		width: 390rpx;
		height: 693rpx;
		border-radius: 30rpx;
		overflow: hidden;
		box-shadow: 0 18rpx 36rpx rgba(91, 91, 214, 0.24);
		background: #ECEBFF;
	}

	.pm-image {
		width: 100%;
		height: 100%;
	}

	.pm-hint {
		display: block;
		text-align: center;
		font-size: 21rpx;
		color: #8A93A6;
		padding: 6rpx 24rpx 20rpx;
	}

	.export-canvas-mask {
		position: fixed;
		left: 0;
		top: 0;
		right: 0;
		bottom: 0;
		z-index: 1250;
		background: rgba(23, 32, 51, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.export-canvas-card {
		width: 300px;
		background: #FFFDF8;
		border: 3rpx solid #172033;
		border-radius: 24rpx;
		box-shadow: 8rpx 8rpx 0 #172033;
		padding: 24rpx 20rpx 22rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14rpx;
	}

	.export-canvas-title {
		font-size: 28rpx;
		font-weight: 900;
		color: #172033;
	}

	.export-canvas-holder {
		width: 226px;
		height: 402px;
		overflow: hidden;
		border-radius: 8px;
		background: #2D4CFF;
	}

	.poster-export-canvas {
		display: block;
		transform: scale(0.418);
		transform-origin: top left;
	}

	.export-canvas-tip {
		font-size: 22rpx;
		color: #667085;
	}
</style>

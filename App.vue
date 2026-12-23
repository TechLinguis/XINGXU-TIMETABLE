<script>
	export default {
		onLaunch: function() {
			console.log('星序课表启动')
		},
		onShow: function() {},
		onHide: function() {}
	}
</script>

<style>
	/* =========================================================
	   全局基础 · New Bauhaus 编辑室视觉系统
	   ========================================================= */
	page {
		--ink: #172033;
		--paper: #F4F0E6;
		--card: #FFFDF8;
		--cobalt: #2D4CFF;
		--coral: #FF5A36;
		--lime: #D5F552;
		--butter: #FFD43B;
		background-color: #F4F0E6;
		color: #172033;
		font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", Helvetica, "Microsoft YaHei", sans-serif;
		font-size: 28rpx;
		-webkit-font-smoothing: antialiased;
	}

	view, text, input, textarea, button, scroll-view, image {
		box-sizing: border-box;
	}

	button {
		margin: 0;
		padding: 0;
		background: transparent;
		border-radius: 0;
		line-height: inherit;
		font-size: inherit;
	}

	button::after {
		border: none;
	}

	input, textarea {
		font-family: inherit;
	}

	.pressable {
		transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.16s ease, background-color 0.2s ease, opacity 0.16s ease;
	}

	@media (hover: hover) and (pointer: fine) {
		.pressable:hover {
			transform: translate(-2px, -3px);
		}
	}

	.pressable:active {
		transform: translate(2px, 3px) !important;
		opacity: 1 !important;
	}

	/* =========================================================
	   应用画布与几何图形装饰（蓝图网格 + 蒙德里安色块 + 棋盘格）
	   ========================================================= */
	.app-shell {
		max-width: 520px;
		background: #F4F0E6 !important;
		box-shadow: 0 0 0 2rpx rgba(23, 32, 51, 0.06) !important;
	}

	.ambient-stage {
		position: fixed;
		left: 50%;
		top: 0;
		transform: translateX(-50%);
		width: 100%;
		max-width: 520px;
		height: 100vh;
		overflow: hidden;
		pointer-events: none;
		z-index: 0;
		background-color: #F4F0E6;
		background-image:
			linear-gradient(rgba(23, 32, 51, 0.06) 1px, transparent 1px),
			linear-gradient(90deg, rgba(23, 32, 51, 0.06) 1px, transparent 1px);
		background-size: 32px 32px;
	}

	.orb {
		position: absolute;
		filter: none !important;
		border: 2rpx solid #172033;
		opacity: 0.92;
	}

	.orb-violet {
		width: 210rpx;
		height: 210rpx;
		border-radius: 30rpx;
		top: 160rpx;
		right: -64rpx;
		background: linear-gradient(135deg, #2D4CFF, #4E6BFF) !important;
		transform: rotate(-18deg);
		box-shadow: 8rpx 8rpx 0 rgba(23, 32, 51, 0.16) !important;
		animation: tileFloat 11s ease-in-out infinite alternate;
	}

	.orb-cyan {
		width: 230rpx;
		height: 230rpx;
		border-radius: 50%;
		top: 700rpx;
		left: -145rpx;
		background: #FF6B4A !important;
		box-shadow: 0 0 0 14rpx rgba(255, 107, 74, 0.1) !important;
	}

	.orb-peach {
		width: 250rpx;
		height: 128rpx;
		border-radius: 64rpx;
		top: 1180rpx;
		right: -70rpx;
		background: #FFD43B !important;
		transform: rotate(32deg);
	}

	.orb-mint {
		width: 210rpx;
		height: 170rpx;
		border-radius: 28rpx;
		bottom: 300rpx;
		left: -118rpx;
		background: #D5F552 !important;
		transform: rotate(-20deg);
	}

	.orb-pink {
		width: 160rpx;
		height: 160rpx;
		border-radius: 50%;
		top: 1860rpx;
		right: -30rpx;
		background: #FF9EC5 !important;
	}

	.glass-ring {
		position: absolute;
		border-radius: 50%;
		background: transparent !important;
		border: 3rpx solid rgba(23, 32, 51, 0.24) !important;
		box-shadow: none !important;
	}

	.ring-one {
		width: 132rpx;
		height: 132rpx;
		top: 450rpx;
		left: 24rpx;
	}

	.ring-two {
		width: 104rpx;
		height: 104rpx;
		top: 980rpx;
		right: 28rpx;
	}

	.prism {
		position: absolute;
		width: 86rpx;
		height: 86rpx;
		border-radius: 14rpx !important;
		background-color: #FFFDF8 !important;
		background-image: conic-gradient(#172033 90deg, #FFFDF8 90deg 180deg, #172033 180deg 270deg, #FFFDF8 270deg) !important;
		background-size: 22rpx 22rpx !important;
		border: 2rpx solid #172033 !important;
		box-shadow: 4rpx 4rpx 0 rgba(23, 32, 51, 0.18) !important;
	}

	.prism-one {
		top: 1350rpx;
		left: 32rpx;
		transform: rotate(12deg);
	}

	.prism-two {
		bottom: 220rpx;
		right: 34rpx;
		transform: rotate(-14deg);
	}

	@keyframes tileFloat {
		from { transform: rotate(-18deg) translateY(0); }
		to { transform: rotate(-12deg) translateY(16rpx); }
	}

	/* =========================================================
	   页头与编辑刊头层级
	   ========================================================= */
	page .app-shell .mini-logo,
	page .app-shell .brand-logo {
		background: #2D4CFF !important;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 4rpx 0 #172033 !important;
		border-radius: 16rpx;
	}

	page .app-shell .brand-name {
		font-size: 26rpx;
		font-weight: 850;
		color: #172033;
		letter-spacing: 2rpx;
	}

	page .app-shell .icon-action {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033;
		border-radius: 22rpx;
		backdrop-filter: none !important;
		box-shadow: 4rpx 4rpx 0 #172033 !important;
	}

	page .app-shell .add-action {
		background: #2D4CFF !important;
		border: 2rpx solid #172033;
		border-radius: 22rpx;
		box-shadow: 4rpx 4rpx 0 #172033 !important;
	}

	page .app-shell .badge-dot {
		background: #FF5A36 !important;
		border: 2rpx solid #FFFDF8;
		color: #FFFFFF;
		font-weight: 800;
	}

	page .app-shell .headline-row {
		margin-top: 22rpx;
		margin-bottom: 22rpx;
		align-items: flex-end;
	}

	page .app-shell .headline-texts {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10rpx;
	}

	page .app-shell .editorial-kicker {
		font-family: "Courier New", Courier, monospace;
		font-size: 19rpx;
		font-weight: 800;
		letter-spacing: 2rpx;
		padding: 5rpx 14rpx;
		border-radius: 8rpx;
		background: #172033;
		color: #D5F552;
		border: 1.5rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 rgba(45, 76, 255, 0.28);
	}

	page .app-shell .page-title {
		font-size: 66rpx;
		font-weight: 900;
		letter-spacing: -2rpx;
		line-height: 1.06;
		color: #172033;
	}

	page .app-shell .page-subtitle {
		font-size: 23rpx;
		color: #556074;
		font-weight: 500;
	}

	page .app-shell .term-mini-tag {
		background: #D5F552 !important;
		color: #172033 !important;
		border: 2rpx solid #172033 !important;
		border-radius: 16rpx !important;
		transform: rotate(-3deg);
		box-shadow: 4rpx 4rpx 0 #172033 !important;
		backdrop-filter: none !important;
		padding: 12rpx 16rpx;
		font-weight: 800;
	}

	/* =========================================================
	   通用纸感卡片与硬边组件
	   ========================================================= */
	page .app-shell .term-pill,
	page .app-shell .week-switcher,
	page .app-shell .search-bar,
	page .app-shell .filter-icon-btn,
	page .app-shell .filter-panel,
	page .app-shell .week-stats-card,
	page .app-shell .date-nav-card,
	page .app-shell .rhythm-card,
	page .app-shell .reminder-card,
	page .app-shell .tips-card,
	page .app-shell .brand-card,
	page .app-shell .group-card,
	page .app-shell .quick-actions,
	page .app-shell .info-card,
	page .app-shell .form-card,
	page .app-shell .term-card,
	page .app-shell .empty-card,
	page .app-shell .today-empty-card {
		background: #FFFDF8 !important;
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border: 2rpx solid #172033 !important;
		box-shadow: 4rpx 5rpx 0 rgba(23, 32, 51, 0.14) !important;
	}

	page .app-shell .search-bar.focused {
		background: #FFFFFF !important;
		border-color: #2D4CFF !important;
		box-shadow: 4rpx 5rpx 0 #2D4CFF !important;
	}

	page .app-shell .filter-icon-btn.active,
	page .app-shell .nonweek-toggle.active {
		background: #D5F552 !important;
	}

	page .app-shell .nonweek-toggle {
		background: #FFFDF8;
		border: 2rpx solid #172033;
		border-radius: 14rpx;
		font-weight: 650;
	}

	page .app-shell .nonweek-dot {
		background: #172033;
	}

	/* 小胶囊按钮：平时纸感，激活荧光绿 */
	page .app-shell .scope-chip,
	page .app-shell .preset-chip,
	page .app-shell .cat-chip,
	page .app-shell .day-pill,
	page .app-shell .advance-chip,
	page .app-shell .fmt-chip {
		background: #F3EFE6 !important;
		border: 2rpx solid rgba(23, 32, 51, 0.35) !important;
		box-shadow: none !important;
		color: #3B465C;
		font-weight: 600;
	}

	page .app-shell .scope-chip.active,
	page .app-shell .cat-chip.active,
	page .app-shell .preset-chip.active,
	page .app-shell .advance-chip.active {
		background: #D5F552 !important;
		color: #172033 !important;
		border-color: #172033 !important;
		box-shadow: 3rpx 3rpx 0 #172033 !important;
		font-weight: 750;
	}

	page .app-shell .day-pill.active {
		background: #2D4CFF !important;
		color: #FFFFFF !important;
		border-color: #172033 !important;
		box-shadow: 3rpx 3rpx 0 #172033 !important;
	}

	/* 输入槽：清晰白纸框 + 硬边轻影 */
	page .app-shell .text-input,
	page .app-shell .note-input,
	page .app-shell .cb-input,
	page .app-shell .cb-picker,
	page .app-shell .holiday-name-input {
		background: #FFFFFF !important;
		border: 2rpx solid #172033 !important;
		box-shadow: 3rpx 3rpx 0 rgba(23, 32, 51, 0.12) !important;
		color: #172033;
	}

	/* =========================================================
	   周课表：硬边图纸框 + 平面色砖贴纸
	   ========================================================= */
	page .app-shell .grid-card {
		background: #FFFDF8 !important;
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border: 2.5rpx solid #172033 !important;
		border-radius: 28rpx !important;
		box-shadow: 7rpx 8rpx 0 #172033 !important;
		padding-top: 14rpx;
	}

	page .app-shell .grid-header {
		border-bottom: 2rpx solid #172033 !important;
		background: #FBF8F0;
	}

	page .app-shell .day-name {
		font-weight: 700;
		color: #4F5B71;
	}

	page .app-shell .day-head.today .day-name {
		color: #2D4CFF !important;
		font-weight: 900;
	}

	page .app-shell .date-circle.today {
		background: #FF5A36 !important;
		border: 2rpx solid #172033;
		box-shadow: 2rpx 2rpx 0 #172033;
	}

	page .app-shell .day-bg-cell {
		border-left: 1rpx solid rgba(23, 32, 51, 0.07);
	}

	page .app-shell .day-bg-cell.today {
		background: rgba(255, 212, 59, 0.17) !important;
	}

	page .app-shell .day-bg-cell.weekend:not(.today) {
		background: rgba(23, 32, 51, 0.025) !important;
	}

	page .app-shell .grid-h-line {
		border-bottom: 1rpx dashed rgba(23, 32, 51, 0.12) !important;
	}

	page .app-shell .course-block-inner {
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border-radius: 14rpx;
		border-style: solid;
		border-width: 2rpx;
		border-color: #172033;
		border-left-width: 7rpx !important;
		box-shadow: 3rpx 3rpx 0 rgba(23, 32, 51, 0.9) !important;
		padding: 10rpx 7rpx;
	}

	page .app-shell .cb-title {
		font-weight: 800 !important;
		font-size: 20rpx;
		line-height: 1.28;
	}

	page .app-shell .cb-room {
		font-weight: 600;
		font-size: 18rpx;
		opacity: 0.88;
	}

	page .app-shell .course-block.not-this-week {
		opacity: 0.32;
	}

	page .app-shell .course-block.not-this-week .course-block-inner {
		box-shadow: none !important;
		border-style: dashed;
		border-left-style: solid;
	}

	page .app-shell .now-line {
		height: 4rpx !important;
		background: #FF5A36 !important;
	}

	page .app-shell .now-dot {
		background: #FF5A36 !important;
		border: 2rpx solid #172033;
	}

	page .app-shell .range-text {
		font-weight: 700;
		color: #172033;
	}

	page .app-shell .this-week-tag {
		background: #2D4CFF !important;
		color: #FFFFFF !important;
		border: 1.5rpx solid #172033;
	}

	page .app-shell .stat-value {
		font-weight: 900 !important;
		color: #172033 !important;
	}

	page .app-shell .stat-sep {
		background: #172033;
		opacity: 0.15;
		width: 2rpx;
	}

	/* 搜索结果卡片 */
	page .app-shell .result-card {
		border: 2rpx solid #172033 !important;
		border-radius: 24rpx !important;
		backdrop-filter: none !important;
		box-shadow: 4rpx 5rpx 0 rgba(23, 32, 51, 0.86) !important;
	}

	/* =========================================================
	   今日课程：钴蓝大块面 + 柠檬黄强调
	   ========================================================= */
	page .app-shell .date-arrow {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 #172033;
	}

	page .app-shell .strip-day.selected {
		background: #F2EDE2;
		border: 1.5rpx solid rgba(23, 32, 51, 0.18);
	}

	page .app-shell .strip-day.selected .strip-num-wrap {
		background: #2D4CFF !important;
		border: 2rpx solid #172033;
		box-shadow: 2rpx 2rpx 0 #172033 !important;
	}

	page .app-shell .strip-day.selected .strip-num {
		color: #FFFFFF !important;
	}

	page .app-shell .strip-dot.visible {
		background: #FF5A36 !important;
	}

	page .app-shell .hero-card {
		background: #2D4CFF !important;
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border: 2.5rpx solid #172033;
		border-radius: 32rpx;
		box-shadow: 7rpx 8rpx 0 #172033 !important;
	}

	page .app-shell .hero-count {
		color: #D5F552 !important;
		font-weight: 900;
		font-size: 86rpx;
		letter-spacing: -2rpx;
	}

	page .app-shell .hero-week-tag {
		background: #D5F552 !important;
		color: #172033 !important;
		border: 2rpx solid #172033;
		font-weight: 800;
	}

	page .app-shell .hero-progress-track {
		background: rgba(18, 27, 74, 0.38) !important;
		box-shadow: none !important;
	}

	page .app-shell .hero-progress-bar {
		background: #D5F552 !important;
	}

	page .app-shell .hero-next-box {
		background: rgba(16, 25, 70, 0.26) !important;
		border: 2rpx solid rgba(255, 255, 255, 0.5);
		backdrop-filter: none !important;
		box-shadow: none !important;
	}

	page .app-shell .hero-next-icon {
		background: #D5F552 !important;
		border: 2rpx solid #172033;
	}


	page .app-shell .holiday-strip {
		background: #FFF0BF !important;
		backdrop-filter: none !important;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 5rpx 0 #172033 !important;
	}

	page .app-shell .hs-icon {
		background: #FFFFFF;
		border: 1.5rpx solid #172033;
	}

	page .app-shell .hs-days {
		color: #2D4CFF !important;
		font-weight: 900;
	}

	page .app-shell .hs-btn {
		background: #172033 !important;
		color: #D5F552 !important;
		font-weight: 700;
	}

	page .app-shell .timeline-card {
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border: 2rpx solid #172033;
		border-radius: 24rpx;
		box-shadow: 4rpx 5rpx 0 rgba(23, 32, 51, 0.86) !important;
	}

	page .app-shell .timeline-card.ongoing {
		box-shadow: 5rpx 6rpx 0 #2D4CFF, 0 0 0 4rpx #D5F552 !important;
	}

	page .app-shell .timeline-card.done {
		opacity: 0.62;
	}

	page .app-shell .status-chip.upcoming {
		background: #FFFFFF !important;
		border: 1.5rpx solid #172033;
		color: #172033 !important;
	}

	page .app-shell .status-chip.ongoing {
		background: #2D4CFF !important;
		color: #FFFFFF !important;
		border: 1.5rpx solid #172033;
	}

	page .app-shell .bell-toggle,
	page .app-shell .qa-icon,
	page .app-shell .ir-icon,
	page .app-shell .rh-icon-box {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033 !important;
		backdrop-filter: none !important;
		box-shadow: 3rpx 3rpx 0 rgba(23, 32, 51, 0.88) !important;
		border-radius: 18rpx;
	}

	page .app-shell .bell-toggle.active,
	page .app-shell .qa-icon.active {
		background: #D5F552 !important;
	}

	page .app-shell .axis-dot {
		border: 2rpx solid #172033;
		border-radius: 5rpx;
		box-shadow: none !important;
	}

	page .app-shell .axis-line {
		background: rgba(23, 32, 51, 0.22) !important;
	}

	page .app-shell .tc-footer {
		border-top: 1.5rpx dashed rgba(23, 32, 51, 0.2);
	}

	page .app-shell .rhythm-track {
		background: #ECE7DB !important;
		border: 2rpx solid #172033;
		box-shadow: none !important;
		border-radius: 10rpx;
	}

	page .app-shell .rhythm-bar {
		background: #A7B5FF !important;
	}

	page .app-shell .rhythm-bar.active {
		background: #2D4CFF !important;
	}

	/* =========================================================
	   提醒中心：荧光黄绿主视觉卡
	   ========================================================= */
	page .app-shell .reminder-hero {
		background: linear-gradient(135deg, #D5F552 0%, #E5F987 56%, #FFE46B 100%) !important;
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border: 2.5rpx solid #172033 !important;
		border-radius: 32rpx !important;
		box-shadow: 7rpx 8rpx 0 #172033 !important;
	}

	page .app-shell .rh-divider {
		background: rgba(23, 32, 51, 0.18);
	}

	page .app-shell .rh-desc,
	page .app-shell .rh-time-tip,
	page .app-shell .test-hint {
		color: #3B465C !important;
	}

	page .app-shell .rh-state-text {
		color: #172033 !important;
	}

	page .app-shell .rh-time-chip {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033;
		box-shadow: 2rpx 2rpx 0 #172033 !important;
		color: #172033;
		font-weight: 600;
	}

	page .app-shell .rh-time-chip.active {
		background: #2D4CFF !important;
		color: #FFFFFF !important;
		border-color: #172033 !important;
		box-shadow: 3rpx 4rpx 0 #172033 !important;
	}

	page .app-shell .test-btn {
		background: #172033 !important;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 4rpx 0 rgba(23, 32, 51, 0.22) !important;
	}

	page .app-shell .tab-pills {
		background: #E8E3D7;
		border: 2rpx solid #172033;
		border-radius: 20rpx;
		box-shadow: none !important;
	}

	page .app-shell .tab-pill.active {
		background: #2D4CFF !important;
		color: #FFFFFF !important;
		border-radius: 14rpx;
		box-shadow: 2rpx 2rpx 0 #172033 !important;
	}

	page .app-shell .tab-pill.active .pill-count {
		background: #D5F552 !important;
		color: #172033 !important;
	}

	page .app-shell .rc-day-box {
		border: 2rpx solid #172033;
		border-radius: 18rpx;
	}

	page .app-shell .rc-advance {
		background: #D5F552 !important;
		color: #172033 !important;
		border: 1rpx solid #172033;
		font-weight: 650;
	}

	/* =========================================================
	   设置页与工具箱卡片
	   ========================================================= */
	page .app-shell .brand-logo {
		width: 98rpx;
		height: 98rpx;
		background: #FF5A36 !important;
		border-radius: 24rpx;
	}

	page .app-shell .brand-metrics {
		background: #F1EDE2 !important;
		border: 2rpx solid #172033 !important;
		box-shadow: none !important;
	}

	page .app-shell .row-icon {
		border: 2rpx solid #172033 !important;
		border-radius: 20rpx;
		box-shadow: 2rpx 2rpx 0 #172033 !important;
	}

	page .app-shell .mini-stepper {
		background: #F1EDE2 !important;
		border: 2rpx solid #172033;
		box-shadow: none !important;
	}

	page .app-shell .step-btn {
		background: #FFFDF8 !important;
		border: 1.5rpx solid #172033;
		box-shadow: none !important;
	}

	page .app-shell .tp-track {
		background: #E8E3D6 !important;
		border: 2rpx solid #172033;
		box-shadow: none !important;
	}

	page .app-shell .tp-bar {
		background: #2D4CFF !important;
	}

	/* 工具箱专属类（覆盖其 scoped 毛玻璃样式） */
	page .app-shell .tb-glass {
		background: #FFFDF8 !important;
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border: 2rpx solid #172033 !important;
		box-shadow: 5rpx 6rpx 0 rgba(23, 32, 51, 0.16) !important;
	}

	page .app-shell .tb-hero {
		background: #FFFDF8 !important;
		border-width: 2.5rpx !important;
		box-shadow: 7rpx 8rpx 0 #172033 !important;
	}

	page .app-shell .tb-excel-badge {
		background: #D5F552 !important;
		border: 2rpx solid #172033 !important;
		border-radius: 22rpx;
		box-shadow: 4rpx 4rpx 0 #172033 !important;
	}

	page .app-shell .tb-hot-tag {
		background: #172033 !important;
		color: #D5F552 !important;
		font-weight: 800;
	}

	page .app-shell .excel-drop-zone {
		background-color: #F7F4EB !important;
		background-image: radial-gradient(rgba(23, 32, 51, 0.12) 1.5rpx, transparent 1.5rpx) !important;
		background-size: 16rpx 16rpx !important;
		border: 2.5rpx dashed #172033 !important;
		box-shadow: none !important;
	}

	page .app-shell .excel-drop-zone.dragging {
		background-color: #E9F7B8 !important;
	}

	page .app-shell .dz-icon-circle {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 #172033 !important;
	}

	page .app-shell .tb-primary-btn {
		background: #2D4CFF !important;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 5rpx 0 #172033 !important;
	}

	page .app-shell .tb-secondary-btn {
		background: #D5F552 !important;
		color: #172033 !important;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 5rpx 0 #172033 !important;
	}

	page .app-shell .undo-card {
		background: #FFF0BF !important;
		border: 2rpx solid #172033 !important;
		box-shadow: 4rpx 5rpx 0 #172033 !important;
	}

	page .app-shell .exp-icon {
		border: 2rpx solid #172033 !important;
		border-radius: 20rpx;
		box-shadow: 3rpx 3rpx 0 #172033 !important;
	}

	page .app-shell .exp-icon.mint { background: #D4F5E3 !important; }
	page .app-shell .exp-icon.lavender { background: #DCE3FF !important; }

	page .app-shell .poster-chip {
		border: 2rpx solid #172033;
		background: #FFFDF8 !important;
		color: #172033 !important;
	}

	page .app-shell .poster-chip.primary {
		background: #2D4CFF !important;
		color: #FFFFFF !important;
	}

	page .app-shell .holiday-days-badge {
		background: #D5F552 !important;
		color: #172033 !important;
		border: 2rpx solid #172033;
	}

	page .app-shell .holiday-date-pick {
		background: #FFFFFF !important;
		border: 2rpx solid #172033;
		box-shadow: none !important;
	}

	page .app-shell .cf-status-pill:not(.warn) {
		background: #D5F552 !important;
		color: #172033 !important;
		border: 1.5rpx solid #172033;
	}

	/* =========================================================
	   悬浮按钮与底部 Dock
	   ========================================================= */
	page .app-shell .fab {
		background: #FF5A36 !important;
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border: 2.5rpx solid #172033;
		border-radius: 24rpx !important;
		box-shadow: 5rpx 6rpx 0 #172033 !important;
	}

	page .app-shell .fab-text {
		font-weight: 800;
	}

	page .app-shell .bottom-tabbar {
		width: calc(100% - 32rpx);
		max-width: 504px;
		bottom: calc(16rpx + env(safe-area-inset-bottom));
		padding: 10rpx 10rpx;
		border-radius: 28rpx;
		background: #FFFDF8 !important;
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border: 2.5rpx solid #172033 !important;
		box-shadow: 5rpx 6rpx 0 #172033 !important;
	}

	page .app-shell .tab-item {
		border-radius: 18rpx;
	}

	page .app-shell .tab-icon-wrap.active {
		background: #2D4CFF !important;
		border: 2rpx solid #172033;
		box-shadow: 2rpx 3rpx 0 #172033 !important;
	}

	page .app-shell .tab-label {
		color: #556074;
		font-weight: 600;
	}

	page .app-shell .tab-label.active {
		color: #2D4CFF !important;
		font-weight: 850;
	}

	/* =========================================================
	   弹层：纸面编辑卡 + 墨线切边
	   ========================================================= */
	page .app-shell .overlay,
	page .app-shell .preview-overlay {
		background: rgba(23, 32, 51, 0.48) !important;
		backdrop-filter: blur(4px) !important;
		-webkit-backdrop-filter: blur(4px) !important;
	}

	page .app-shell .detail-sheet,
	page .app-shell .editor-sheet,
	page .app-shell .term-sheet,
	page .app-shell .preview-sheet,
	page .app-shell .poster-modal {
		background: #F4F0E6 !important;
		backdrop-filter: none !important;
		-webkit-backdrop-filter: none !important;
		border-top: 3rpx solid #172033 !important;
		box-shadow: 0 -12rpx 0 rgba(213, 245, 82, 0.85) !important;
	}

	page .app-shell .detail-hero {
		backdrop-filter: none !important;
		border: 2rpx solid #172033 !important;
		border-radius: 26rpx !important;
		box-shadow: 5rpx 6rpx 0 #172033 !important;
	}

	page .app-shell .close-btn,
	page .app-shell .ts-close,
	page .app-shell .pv-close {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033 !important;
		box-shadow: 2rpx 2rpx 0 #172033 !important;
	}

	page .app-shell .category-badge,
	page .app-shell .dh-tag {
		border: 1.5rpx solid #172033;
		color: #172033 !important;
	}

	page .app-shell .editor-header,
	page .app-shell .editor-footer,
	page .app-shell .sheet-footer {
		background: #FFFDF8 !important;
		backdrop-filter: none !important;
		border-bottom: 2rpx solid #172033;
		border-top: 2rpx solid #172033 !important;
	}

	page .app-shell .header-save {
		background: #D5F552 !important;
		color: #172033 !important;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 #172033;
	}

	page .app-shell .stepper-box {
		background: #F1EDE2 !important;
		border: 2rpx solid #172033;
		box-shadow: none !important;
	}

	page .app-shell .sc-btn {
		background: #FFFFFF !important;
		border: 2rpx solid #172033;
		box-shadow: 2rpx 2rpx 0 #172033 !important;
	}

	page .app-shell .time-preview {
		border: 2rpx solid #172033 !important;
		backdrop-filter: none !important;
	}

	page .app-shell .color-swatch {
		border: 2.5rpx solid rgba(23, 32, 51, 0.25);
		box-shadow: none !important;
	}

	page .app-shell .footer-btn.secondary,
	page .app-shell .pv-cancel,
	page .app-shell .cb-btn.cancel {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033 !important;
		box-shadow: 3rpx 4rpx 0 #172033 !important;
		color: #172033;
	}

	page .app-shell .save-main,
	page .app-shell .footer-btn.primary,
	page .app-shell .cb-btn.confirm,
	page .app-shell .pv-confirm {
		background: #2D4CFF !important;
		color: #FFFFFF !important;
		border: 2rpx solid #172033;
		box-shadow: 4rpx 5rpx 0 #172033 !important;
	}

	page .app-shell .delete-outline {
		background: #FFDDD4 !important;
		border: 2rpx solid #172033;
	}

	page .app-shell .term-card.active {
		background: #E9F6BF !important;
		border-color: #172033 !important;
	}

	page .app-shell .radio-circle {
		border: 2rpx solid #172033;
		background: #FFFFFF;
	}

	page .app-shell .radio-circle.checked {
		background: #2D4CFF !important;
		border-color: #172033 !important;
	}

	page .app-shell .new-term-trigger {
		background: #EEF8CF !important;
		border: 2rpx dashed #172033 !important;
		color: #172033;
		backdrop-filter: none !important;
	}

	/* 导入预览与海报弹层内部组件 */
	page .app-shell .pv-stats,
	page .app-shell .pv-course-row {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033 !important;
		box-shadow: 3rpx 3rpx 0 rgba(23, 32, 51, 0.12) !important;
	}

	page .app-shell .strategy-item {
		background: #FFFDF8 !important;
		border: 2rpx solid rgba(23, 32, 51, 0.35) !important;
	}

	page .app-shell .strategy-item.active {
		background: #E9F6BF !important;
		border-color: #172033 !important;
		box-shadow: 3rpx 3rpx 0 #172033 !important;
	}

	page .app-shell .radio-dot {
		border: 2rpx solid #172033;
	}

	page .app-shell .radio-dot.checked {
		border: 8rpx solid #2D4CFF;
	}

	page .app-shell .pv-check {
		border: 2rpx solid #172033 !important;
		background: #FFFFFF;
	}

	page .app-shell .pv-check.checked {
		background: #2D4CFF !important;
	}

	page .app-shell .pv-term-picker {
		background: #D5F552 !important;
		color: #172033 !important;
		border: 2rpx solid #172033;
	}

	page .app-shell .pv-sheet-tab {
		background: #FFFDF8 !important;
		border: 1.5rpx solid #172033;
		color: #172033 !important;
	}

	page .app-shell .pv-sheet-tab.active {
		background: #2D4CFF !important;
		color: #FFFFFF !important;
	}

	page .app-shell .pm-img-frame {
		border: 2.5rpx solid #172033;
		box-shadow: 6rpx 8rpx 0 #172033 !important;
	}

	page .app-shell .notification-banner {
		background: #172033 !important;
		backdrop-filter: none !important;
		border: 2.5rpx solid #172033;
		box-shadow: 6rpx 7rpx 0 #D5F552 !important;
	}

	page .app-shell .nb-icon {
		background: #FF5A36 !important;
	}

	/* 裸区文字加纸面小标签底，既防背景色块干扰又强化组件细节 */
	page .app-shell .timeline-time {
		background: #FFFDF8;
		border: 1.5rpx solid rgba(23, 32, 51, 0.22);
		border-radius: 14rpx;
		padding: 12rpx 8rpx;
		height: 88rpx;
		margin-top: 22rpx;
		box-shadow: 2rpx 3rpx 0 rgba(23, 32, 51, 0.12);
	}

	page .app-shell .section-hint,
	page .app-shell .head-count-text,
	page .app-shell .group-label,
	page .app-shell .tb-section-label {
		background: rgba(255, 253, 248, 0.92);
		border: 1.5rpx solid rgba(23, 32, 51, 0.2);
		border-radius: 10rpx;
		padding: 5rpx 12rpx;
		color: #3B465C !important;
	}

	page .app-shell .tb-section-label,
	page .app-shell .group-label {
		display: inline-block;
	}

	page .app-shell .week-tip {
		background: #FFFDF8;
		border: 1.5rpx solid rgba(23, 32, 51, 0.18);
		border-radius: 16rpx;
		padding: 10rpx 18rpx;
		color: #556074;
	}

	/* 工具箱海报小插画同步新配色 */
	page .app-shell .mini-poster {
		background: linear-gradient(160deg, #2D4CFF 0%, #3F5BFF 65%, #FF6B4A 100%) !important;
		border: 2.5rpx solid #172033;
		box-shadow: 6rpx 7rpx 0 #172033 !important;
	}

	page .app-shell .mp-bar {
		background: #D5F552 !important;
	}

	page .app-shell .mp-row view {
		background: #FFFDF8 !important;
		border: 1rpx solid #172033;
	}

	page .app-shell .mp-row:nth-child(2) view:nth-child(2) { background: #FFD43B !important; }
	page .app-shell .mp-row:nth-child(3) view:nth-child(1) { background: #D5F552 !important; }
	page .app-shell .mp-row:nth-child(4) view:nth-child(3) { background: #FF9E85 !important; }

	/* 空状态插画 */
	page .app-shell .icon-orb {
		background: #D5F552 !important;
		border: 2rpx solid #172033 !important;
		backdrop-filter: none !important;
		box-shadow: 5rpx 6rpx 0 #172033 !important;
	}

	page .app-shell .mini-card {
		background: #FFFDF8 !important;
		border: 2rpx solid #172033;
		box-shadow: 3rpx 3rpx 0 rgba(23, 32, 51, 0.3) !important;
	}

	/* =========================================================
	   电脑端宽屏适配（≥900px）：左侧导航工作台 + 宽版网格
	   ========================================================= */
	@media (min-width: 900px) {
		.app-shell {
			max-width: 1280px !important;
			min-height: 100vh;
			border-left: 2rpx solid rgba(23, 32, 51, 0.14);
			border-right: 2rpx solid rgba(23, 32, 51, 0.14);
		}

		.ambient-stage {
			max-width: 1280px;
		}

		page .app-shell .bottom-tabbar {
			position: fixed;
			left: calc(50% - min(50vw, 640px) + 24px);
			top: 110px;
			bottom: auto;
			transform: none !important;
			width: 214px;
			max-width: none;
			padding: 22px 16px 18px;
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: 8px;
			border-radius: 24px !important;
			box-shadow: 7px 8px 0 #172033 !important;
		}

		page .app-shell .bottom-tabbar::before {
			content: 'XINGXU\A 星序编辑室';
			white-space: pre;
			font-family: "Courier New", "PingFang SC", monospace;
			font-weight: 900;
			font-size: 16px;
			line-height: 1.3;
			letter-spacing: 1px;
			color: #172033;
			padding: 4px 10px 18px;
			margin-bottom: 8px;
			border-bottom: 2px solid #172033;
			background: linear-gradient(transparent 70%, #D5F552 70%);
		}

		page .app-shell .bottom-tabbar .tab-item {
			flex: none;
			width: 100%;
			height: 54px;
			flex-direction: row;
			justify-content: flex-start;
			gap: 12px;
			padding: 0 12px;
			border-radius: 14px;
			border: 2rpx solid transparent;
		}

		page .app-shell .bottom-tabbar .tab-item:has(.tab-icon-wrap.active) {
			background: #EEF1FF;
			border-color: rgba(23, 32, 51, 0.22);
		}

		page .app-shell .bottom-tabbar .tab-icon-wrap {
			width: 40px;
			height: 36px;
			border-radius: 11px;
			flex-shrink: 0;
		}

		page .app-shell .bottom-tabbar .tab-label {
			font-size: 15px !important;
		}

		page .app-shell .header-wrap,
		page .app-shell .page-body {
			margin-left: 258px;
			margin-right: 36px;
			max-width: 960px;
			padding-left: 24rpx;
			padding-right: 24rpx;
		}

		page .app-shell .headline-row {
			margin-top: 14rpx;
		}

		page .app-shell .page-title {
			font-size: 48px !important;
		}

		page .app-shell .page-subtitle {
			font-size: 14px !important;
		}

		page .app-shell .editorial-kicker {
			font-size: 11px !important;
		}

		page .app-shell .fab {
			right: calc(50% - min(50vw, 640px) + 40px) !important;
			bottom: 34px !important;
		}

		page .app-shell .cb-title {
			font-size: 13px !important;
			line-height: 1.3 !important;
		}

		page .app-shell .cb-room,
		page .app-shell .cb-teacher {
			font-size: 11px !important;
		}

		page .app-shell .day-name {
			font-size: 12px !important;
		}

		page .app-shell .date-num {
			font-size: 14px !important;
		}

		page .app-shell .day-head {
			height: 76px;
		}

		page .app-shell .grid-header {
			height: auto !important;
			min-height: 82px;
		}

		page .app-shell .week-stats-card .stat-value {
			font-size: 28px !important;
		}

		page .app-shell .term-pill,
		page .app-shell .week-switcher,
		page .app-shell .search-bar,
		page .app-shell .filter-icon-btn {
			box-shadow: 4px 4px 0 #172033 !important;
		}
	}
</style>

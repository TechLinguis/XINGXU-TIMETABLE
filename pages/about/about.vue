<template>
	<view class="about-page">
		<!-- 顶部导航 -->
		<view class="about-nav-wrap">
			<view :style="{ height: statusBarHeight + 'px' }"></view>
			<view class="about-nav">
				<view class="back-btn pressable" @click="goBack" aria-label="返回">
					<app-icon name="chevron-left" size="34" color="dark" />
				</view>
				<text class="nav-title">关于软件</text>
				<view class="nav-ver-tag">{{ appInfo.versionLabel }}</view>
			</view>
		</view>
		<view class="nav-space" :style="{ height: navTotalHeight + 'px' }"></view>

		<view class="about-content">
			<!-- 品牌主视觉卡 -->
			<view class="hero-card">
				<view class="hero-deco-ring"></view>
				<view class="hero-deco-square"></view>
				<view class="hero-top">
					<image class="app-logo" src="/static/app-logo.svg" mode="aspectFit" />
					<view class="hero-texts">
						<text class="hero-english">{{ appInfo.englishName }}</text>
						<text class="hero-name">{{ appInfo.name }}</text>
						<text class="hero-slogan">{{ appInfo.slogan }}</text>
					</view>
				</view>
				<view class="hero-badges">
					<view class="hb-chip lime">Version {{ appInfo.version }}</view>
					<view class="hb-chip">Build {{ appInfo.versionCode }}</view>
					<view class="hb-chip">uni-app · Vue 3</view>
				</view>
			</view>

			<!-- 软件核心信息卡（严格对应展示项） -->
			<text class="section-kicker">01 / SOFTWARE PROFILE</text>
			<view class="info-card">
				<view class="info-row">
					<text class="ir-label">软件名</text>
					<text class="ir-value strong">{{ appInfo.name }}</text>
				</view>
				<view class="row-line"></view>
				<view class="info-row">
					<text class="ir-label">软件版本号</text>
					<view class="ir-value-right">
						<text class="version-pill">{{ appInfo.versionLabel }}</text>
						<text class="build-text">Build {{ appInfo.versionCode }}</text>
					</view>
				</view>
				<view class="row-line"></view>
				<view class="info-row">
					<text class="ir-label">软件开发者</text>
					<text class="ir-value strong">{{ appInfo.developer }}</text>
				</view>
				<view class="row-line"></view>
				<view class="info-row">
					<text class="ir-label">辅助AI工具</text>
					<view class="ai-badge">
						<view class="ai-dot"></view>
						<text>{{ appInfo.aiTool }}</text>
					</view>
				</view>
				<view class="row-line"></view>
				<view class="info-block">
					<text class="ir-label">软件简介</text>
					<text class="intro-text">{{ appInfo.description }}</text>
				</view>
			</view>

			<!-- 核心能力标签 -->
			<text class="section-kicker">02 / HIGHLIGHTS</text>
			<view class="hl-card">
				<view class="hl-tags">
					<view v-for="tag in featureTags" :key="tag" class="hl-tag">{{ tag }}</view>
				</view>
			</view>

			<!-- 快捷操作 -->
			<view class="action-row">
				<view class="action-btn secondary pressable" @click="checkUpdate">
					<app-icon name="refresh" size="30" color="dark" />
					<text>检查更新</text>
				</view>
				<view class="action-btn primary pressable" @click="copyInfo">
					<app-icon name="copy" size="28" color="white" />
					<text>复制软件信息</text>
				</view>
			</view>

			<!-- 底部版权与隐私 -->
			<view class="about-footer">
				<text class="af-line">{{ appInfo.name }} · {{ appInfo.developer }}</text>
				<text class="af-sub">辅助AI工具：{{ appInfo.aiTool }}  ·  数据仅保存在本机，隐私由你掌控</text>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from '../../components/app-icon.vue'
	import { APP_INFO } from '../../utils/app-info.js'

	export default {
		name: 'AboutPage',
		components: { AppIcon },
		data() {
			return {
				statusBarHeight: 0,
				appInfo: APP_INFO,
				featureTags: [
					'周 / 日课表', '单双周跨周', '自定义时间', 'Excel 导入导出',
					'系统日历提醒', '作业考试 DDL', '课堂考勤', '高清课表海报'
				]
			}
		},
		onLoad() {
			try {
				this.statusBarHeight = uni.getSystemInfoSync().statusBarHeight || 0
			} catch (e) {
				this.statusBarHeight = 0
			}
		},
		computed: {
			navTotalHeight() {
				return this.statusBarHeight + uni.upx2px(100)
			}
		},
		methods: {
			goBack() {
				uni.navigateBack({
					delta: 1,
					fail: () => {
						uni.redirectTo({ url: '/pages/index/index' })
					}
				})
			},
			checkUpdate() {
				uni.showModal({
					title: '检查更新',
					content: `当前版本 ${this.appInfo.versionLabel}（Build ${this.appInfo.versionCode}）\n\n${this.appInfo.versionLabel} 更新内容：\n${(this.appInfo.releaseNotes || []).map((item, i) => `${i + 1}. ${item}`).join('\n')}`,
					showCancel: false,
					confirmText: '知道了',
					confirmColor: '#2D4CFF'
				})
			},
			copyInfo() {
				const a = this.appInfo
				const text = `软件名：${a.name}\n软件简介：${a.description}\n软件版本号：${a.versionLabel}\n软件开发者：${a.developer}\n辅助AI工具：${a.aiTool}`
				uni.setClipboardData({
					data: text,
					success: () => uni.showToast({ title: '软件信息已复制', icon: 'none' })
				})
			}
		}
	}
</script>

<style scoped>
	.about-page {
		min-height: 100vh;
		background-color: #F4F0E6;
		background-image:
			linear-gradient(rgba(23, 32, 51, 0.06) 1px, transparent 1px),
			linear-gradient(90deg, rgba(23, 32, 51, 0.06) 1px, transparent 1px);
		background-size: 32px 32px;
		padding-bottom: 60rpx;
	}

	.about-nav-wrap {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 120;
		background: #F4F0E6;
		border-bottom: 2rpx solid #172033;
		transform: translateZ(0);
	}

	.nav-space {
		width: 100%;
		flex-shrink: 0;
	}

	.about-nav {
		height: 100rpx;
		padding: 0 28rpx;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.back-btn {
		width: 76rpx;
		height: 76rpx;
		border-radius: 22rpx;
		background: #FFFDF8;
		border: 2.5rpx solid #172033;
		box-shadow: 4rpx 4rpx 0 #172033;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.nav-title {
		font-size: 31rpx;
		font-weight: 850;
		color: #172033;
	}

	.nav-ver-tag {
		min-width: 76rpx;
		text-align: center;
		padding: 8rpx 14rpx;
		border-radius: 14rpx;
		background: #D5F552;
		border: 2rpx solid #172033;
		box-shadow: 2rpx 2rpx 0 #172033;
		font-size: 21rpx;
		font-weight: 800;
		color: #172033;
	}

	.about-content {
		max-width: 820px;
		margin: 0 auto;
		padding: 32rpx 24rpx 0;
	}

	.hero-card {
		position: relative;
		overflow: hidden;
		background: #2D4CFF;
		border: 3rpx solid #172033;
		border-radius: 34rpx;
		padding: 38rpx 32rpx 32rpx;
		box-shadow: 8rpx 9rpx 0 #172033;
	}

	.hero-deco-ring {
		position: absolute;
		right: -50rpx;
		top: -50rpx;
		width: 220rpx;
		height: 220rpx;
		border-radius: 50%;
		border: 24rpx solid rgba(213, 245, 82, 0.28);
	}

	.hero-deco-square {
		position: absolute;
		right: 70rpx;
		bottom: 60rpx;
		width: 90rpx;
		height: 90rpx;
		border-radius: 18rpx;
		background: rgba(255, 90, 54, 0.85);
		border: 3rpx solid #172033;
		transform: rotate(24deg);
	}

	.hero-top {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 26rpx;
	}

	.app-logo {
		width: 144rpx;
		height: 144rpx;
		border-radius: 32rpx;
		border: 3rpx solid #172033;
		box-shadow: 5rpx 6rpx 0 #172033;
		flex-shrink: 0;
	}

	.hero-texts {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8rpx;
	}

	.hero-english {
		font-family: "Courier New", Courier, monospace;
		font-size: 21rpx;
		font-weight: 800;
		letter-spacing: 3rpx;
		color: #D5F552;
	}

	.hero-name {
		font-size: 58rpx;
		font-weight: 900;
		color: #FFFFFF;
		letter-spacing: 2rpx;
		line-height: 1.15;
	}

	.hero-slogan {
		font-size: 25rpx;
		color: #E8ECFF;
		font-weight: 600;
	}

	.hero-badges {
		position: relative;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
		margin-top: 32rpx;
	}

	.hb-chip {
		padding: 8rpx 16rpx;
		border-radius: 12rpx;
		background: rgba(255, 255, 255, 0.16);
		border: 1.5rpx solid rgba(255, 255, 255, 0.5);
		color: #FFFFFF;
		font-size: 21rpx;
		font-weight: 700;
	}

	.hb-chip.lime {
		background: #D5F552;
		color: #172033;
		border-color: #172033;
	}

	.section-kicker {
		display: block;
		font-family: "Courier New", monospace;
		font-size: 21rpx;
		font-weight: 800;
		letter-spacing: 2rpx;
		color: #556074;
		margin: 38rpx 8rpx 16rpx;
	}

	.info-card, .hl-card {
		background: #FFFDF8;
		border: 2.5rpx solid #172033;
		border-radius: 28rpx;
		box-shadow: 5rpx 6rpx 0 #172033;
		overflow: hidden;
	}

	.info-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 26rpx 26rpx;
		gap: 20rpx;
	}

	.row-line {
		height: 2rpx;
		background: rgba(23, 32, 51, 0.1);
		margin: 0 26rpx;
	}

	.ir-label {
		font-size: 25rpx;
		font-weight: 650;
		color: #68748B;
		flex-shrink: 0;
	}

	.ir-value {
		font-size: 28rpx;
		color: #172033;
		text-align: right;
	}

	.ir-value.strong {
		font-weight: 850;
	}

	.ir-value-right {
		display: flex;
		align-items: center;
		gap: 12rpx;
	}

	.version-pill {
		padding: 6rpx 18rpx;
		border-radius: 14rpx;
		background: #2D4CFF;
		color: #FFFFFF;
		border: 2rpx solid #172033;
		font-size: 24rpx;
		font-weight: 850;
	}

	.build-text {
		font-size: 22rpx;
		color: #68748B;
		font-family: "Courier New", monospace;
	}

	.ai-badge {
		display: flex;
		align-items: center;
		gap: 10rpx;
		padding: 8rpx 20rpx;
		border-radius: 16rpx;
		background: #D5F552;
		border: 2rpx solid #172033;
		box-shadow: 2rpx 3rpx 0 #172033;
		font-size: 26rpx;
		font-weight: 850;
		color: #172033;
	}

	.ai-dot {
		width: 12rpx;
		height: 12rpx;
		border-radius: 50%;
		background: #2D4CFF;
	}

	.info-block {
		padding: 24rpx 26rpx 28rpx;
		display: flex;
		flex-direction: column;
		gap: 14rpx;
	}

	.intro-text {
		font-size: 26rpx;
		line-height: 1.75;
		color: #2B344A;
	}

	.hl-card {
		padding: 24rpx;
	}

	.hl-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 12rpx;
	}

	.hl-tag {
		padding: 10rpx 20rpx;
		border-radius: 14rpx;
		background: #F1EDE2;
		border: 1.5rpx solid #172033;
		font-size: 23rpx;
		font-weight: 700;
		color: #172033;
	}

	.hl-tag:nth-child(3n + 1) { background: #DCE3FF; }
	.hl-tag:nth-child(3n + 2) { background: #D4F5E3; }
	.hl-tag:nth-child(3n) { background: #FFF0BF; }

	.action-row {
		display: flex;
		gap: 18rpx;
		margin-top: 32rpx;
	}

	.action-btn {
		height: 92rpx;
		border-radius: 24rpx;
		border: 2.5rpx solid #172033;
		box-shadow: 4rpx 5rpx 0 #172033;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		font-size: 27rpx;
		font-weight: 800;
	}

	.action-btn.secondary {
		width: 240rpx;
		background: #FFFDF8;
		color: #172033;
	}

	.action-btn.primary {
		flex: 1;
		background: #2D4CFF;
		color: #FFFFFF;
	}

	.about-footer {
		margin-top: 42rpx;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10rpx;
		text-align: center;
	}

	.af-line {
		font-size: 24rpx;
		font-weight: 750;
		color: #172033;
	}

	.af-sub {
		font-size: 20rpx;
		color: #7A8498;
	}

	@media (min-width: 900px) {
		.about-content {
			padding-top: 44rpx;
		}

		.hero-name {
			font-size: 44px;
		}
	}
</style>

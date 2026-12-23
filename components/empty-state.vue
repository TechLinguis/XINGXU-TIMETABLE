<template>
	<view class="empty-wrap" :class="{ compact }">
		<view class="empty-art">
			<view class="halo halo-outer"></view>
			<view class="halo halo-inner"></view>
			<view class="mini-card mini-left"></view>
			<view class="mini-card mini-right"></view>
			<view class="icon-orb">
				<app-icon :name="icon" size="54" color="primary" />
			</view>
		</view>
		<text class="empty-title">{{ title }}</text>
		<text class="empty-desc">{{ description }}</text>
		<view class="empty-actions" v-if="actionText || secondaryText">
			<view v-if="secondaryText" class="btn secondary pressable" @click="$emit('secondary')">
				{{ secondaryText }}
			</view>
			<view v-if="actionText" class="btn primary pressable" @click="$emit('action')">
				<app-icon v-if="showPlus" name="plus" size="28" color="white" />
				<text>{{ actionText }}</text>
			</view>
		</view>
	</view>
</template>

<script>
	import AppIcon from './app-icon.vue'

	export default {
		name: 'EmptyState',
		components: { AppIcon },
		props: {
			icon: { type: String, default: 'book' },
			title: { type: String, default: '暂无课程' },
			description: { type: String, default: '' },
			actionText: { type: String, default: '' },
			secondaryText: { type: String, default: '' },
			showPlus: { type: Boolean, default: false },
			compact: { type: Boolean, default: false }
		},
		emits: ['action', 'secondary']
	}
</script>

<style scoped>
	.empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 56rpx 36rpx 48rpx;
		text-align: center;
	}

	.empty-wrap.compact {
		padding: 36rpx 24rpx 32rpx;
	}

	.empty-art {
		position: relative;
		width: 220rpx;
		height: 190rpx;
		margin-bottom: 26rpx;
	}

	.halo {
		position: absolute;
		border-radius: 50%;
	}

	.halo-outer {
		width: 190rpx;
		height: 190rpx;
		left: 15rpx;
		top: 0;
		background: #F0EFFF;
	}

	.halo-inner {
		width: 138rpx;
		height: 138rpx;
		left: 41rpx;
		top: 26rpx;
		background: #E5E3FF;
	}

	.icon-orb {
		position: absolute;
		left: 71rpx;
		top: 46rpx;
		width: 78rpx;
		height: 78rpx;
		border-radius: 26rpx;
		background: #FFFFFF;
		box-shadow: 0 12rpx 28rpx rgba(91, 91, 214, 0.16);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 2;
	}

	.mini-card {
		position: absolute;
		width: 58rpx;
		height: 74rpx;
		border-radius: 14rpx;
		background: #FFFFFF;
		box-shadow: 0 8rpx 20rpx rgba(27, 36, 64, 0.08);
	}

	.mini-card::after {
		content: '';
		position: absolute;
		left: 10rpx;
		top: 14rpx;
		width: 34rpx;
		height: 6rpx;
		border-radius: 6rpx;
		background: #B9E8D9;
		box-shadow: 0 16rpx 0 #ECEBFF, 0 30rpx 0 #FFE8C2;
	}

	.mini-left {
		left: 12rpx;
		top: 68rpx;
		transform: rotate(-14deg);
	}

	.mini-right {
		right: 10rpx;
		top: 54rpx;
		transform: rotate(13deg);
	}

	.empty-title {
		font-size: 32rpx;
		font-weight: 650;
		color: #1B2440;
		margin-bottom: 12rpx;
	}

	.empty-desc {
		font-size: 25rpx;
		line-height: 1.65;
		color: #8A93A6;
		max-width: 500rpx;
	}

	.empty-actions {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20rpx;
		margin-top: 32rpx;
	}

	.btn {
		height: 80rpx;
		padding: 0 34rpx;
		border-radius: 24rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8rpx;
		font-size: 26rpx;
		font-weight: 600;
	}

	.btn.primary {
		background: #5B5BD6;
		color: #FFFFFF;
		box-shadow: 0 10rpx 24rpx rgba(91, 91, 214, 0.24);
	}

	.btn.secondary {
		background: #F2F3F8;
		color: #4A5568;
	}
</style>

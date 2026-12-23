<template>
	<view class="app-icon-box" :style="boxStyle">
		<image class="app-icon" :src="iconSrc" mode="aspectFit" />
	</view>
</template>

<script>
	export default {
		name: 'AppIcon',
		props: {
			name: {
				type: String,
				required: true
			},
			color: {
				type: String,
				default: 'default'
			},
			size: {
				type: [Number, String],
				default: 36
			}
		},
		computed: {
			iconSrc() {
				return `/static/icons/${this.name}-${this.color}.svg`
			},
			boxStyle() {
				const numericSize = parseFloat(this.size) || 36
				const pxValue = uni.upx2px(numericSize)
				return {
					width: `${pxValue}px`,
					height: `${pxValue}px`
				}
			}
		}
	}
</script>

<style scoped>
	.app-icon-box {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.app-icon {
		width: 100%;
		height: 100%;
		display: block;
	}
</style>

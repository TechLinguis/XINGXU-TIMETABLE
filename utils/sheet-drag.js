// 底部弹层把手通用拖拽 mixin：下拉实时跟随手指，松手按距离/速度决定关闭或回弹
// 兼容触屏（touch）与桌面浏览器鼠标（mouse），外部通过 :style="sheetDragStyle" 与把手事件接入

export default {
	data() {
		return {
			dragOffsetY: 0,
			isDraggingSheet: false,
			isClosingByDrag: false
		}
	},
	computed: {
		sheetDragStyle() {
			return {
				transform: `translate3d(0, ${this.dragOffsetY || 0}px, 0)`,
				transition: this.isDraggingSheet
					? 'none'
					: 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)'
			}
		}
	},
	watch: {
		visible(val) {
			if (val) {
				this.resetSheetDrag()
			}
		}
	},
	beforeUnmount() {
		this.clearSheetDragTimers()
		this.unbindSheetMouseMove()
	},
	methods: {
		clearSheetDragTimers() {
			if (this._sheetCloseTimer) {
				clearTimeout(this._sheetCloseTimer)
				this._sheetCloseTimer = null
			}
		},
		resetSheetDrag() {
			this.clearSheetDragTimers()
			this.unbindSheetMouseMove()
			this.isDraggingSheet = false
			this.isClosingByDrag = false
			this.dragOffsetY = 0
		},
		beginSheetDrag(clientY) {
			if (this.isClosingByDrag) return false
			this.clearSheetDragTimers()
			this.isDraggingSheet = true
			this._dragStartY = clientY
			this._dragStartOffset = this.dragOffsetY || 0
			this._lastDragY = clientY
			this._lastDragTime = Date.now()
			this._dragVelocityY = 0
			return true
		},
		moveSheetDrag(clientY) {
			if (!this.isDraggingSheet) return
			const rawDy = clientY - this._dragStartY
			let nextOffset = this._dragStartOffset + rawDy
			// 向上拖动给轻微橡皮筋阻尼，避免把整个弹层推出屏幕
			if (nextOffset < 0) {
				nextOffset = -Math.min(48, Math.pow(Math.abs(nextOffset), 0.75) * 0.6)
			}
			const now = Date.now()
			const dt = Math.max(8, now - this._lastDragTime)
			const instantV = (clientY - this._lastDragY) / dt
			this._dragVelocityY = this._dragVelocityY * 0.5 + instantV * 0.5
			this._lastDragY = clientY
			this._lastDragTime = now
			this.dragOffsetY = Math.round(nextOffset * 10) / 10
		},
		endSheetDrag() {
			if (!this.isDraggingSheet) return
			this.isDraggingSheet = false
			const offset = this.dragOffsetY
			const velocity = this._dragVelocityY || 0
			// 下拉超过 110px，或下拉超过 56px 且下滑速度较快时关闭；其余回弹
			if (offset > 110 || (offset > 56 && velocity > 0.6)) {
				this.closeSheetByDrag()
			} else {
				this.dragOffsetY = 0
			}
		},
		closeSheetByDrag() {
			this.isClosingByDrag = true
			const winH = (uni.getSystemInfoSync() && uni.getSystemInfoSync().windowHeight) || 800
			this.dragOffsetY = Math.max(420, winH)
			this._sheetCloseTimer = setTimeout(() => {
				this._sheetCloseTimer = null
				this.$emit('close')
			}, 180)
		},
		onHandleTouchStart(e) {
			this._lastTouchAt = Date.now()
			const touch = e.touches && e.touches[0]
			if (!touch) return
			this.beginSheetDrag(touch.clientY)
		},
		onHandleTouchMove(e) {
			const touch = e.touches && e.touches[0]
			if (!touch) return
			this.moveSheetDrag(touch.clientY)
		},
		onHandleTouchEnd() {
			this.endSheetDrag()
		},
		onHandleMouseDown(e) {
			// 触屏设备在 touch 之后会模拟 mouse 事件，过滤掉避免重复触发
			if (this._lastTouchAt && Date.now() - this._lastTouchAt < 700) return
			if (typeof window === 'undefined') return
			if (!this.beginSheetDrag(e.clientY)) return
			this._boundMouseMove = (ev) => {
				if (ev.cancelable) ev.preventDefault()
				this.moveSheetDrag(ev.clientY)
			}
			this._boundMouseUp = () => {
				this.unbindSheetMouseMove()
				this.endSheetDrag()
			}
			window.addEventListener('mousemove', this._boundMouseMove, { passive: false })
			window.addEventListener('mouseup', this._boundMouseUp)
		},
		unbindSheetMouseMove() {
			if (typeof window === 'undefined') return
			if (this._boundMouseMove) window.removeEventListener('mousemove', this._boundMouseMove)
			if (this._boundMouseUp) window.removeEventListener('mouseup', this._boundMouseUp)
			this._boundMouseMove = null
			this._boundMouseUp = null
		}
	}
}

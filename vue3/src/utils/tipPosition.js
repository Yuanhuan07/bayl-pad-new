/*
 * utils/tipPosition.js —— 说明气泡定位工具
 * 职责：getTipPosition 计算气泡相对锚点的位置与展开方向；getTipBounds 取锚/视口边界；
 *       isTipAnchorVisible 判断锚点是否仍在可见区域（滚动后用于关闭气泡）。
 * 被引用：TipsPopover.vue（定位）、FilterDropdown.vue（锚点可见性判断）。
 */
export function getTipPosition ({ anchor, bounds, width, height, gap = 10, margin = 12 }) {
  const leftEdge = bounds.left + margin
  const rightEdge = bounds.right - margin
  const topEdge = bounds.top + margin
  const bottomEdge = bounds.bottom - margin
  const availableWidth = rightEdge - leftEdge
  if (availableWidth <= 0 || bottomEdge <= topEdge) return null

  const bubbleWidth = Math.min(width, availableWidth)
  const above = Math.max(0, anchor.top - gap - topEdge)
  const below = Math.max(0, bottomEdge - anchor.bottom - gap)
  const placement = height <= above ? 'top' : height <= below ? 'bottom' : above >= below ? 'top' : 'bottom'
  const maxHeight = placement === 'top' ? above : below
  if (maxHeight <= 0) return null

  const bubbleHeight = Math.min(height, maxHeight)
  const center = (anchor.left + anchor.right) / 2
  const left = Math.min(Math.max(center - bubbleWidth / 2, leftEdge), rightEdge - bubbleWidth)
  const top = placement === 'top' ? anchor.top - gap - bubbleHeight : anchor.bottom + gap

  return { left, top, width: bubbleWidth, maxHeight, placement, arrowLeft: center - left }
}

export function getTipBounds (anchor) {
  const viewport = window.visualViewport
  const left = viewport ? viewport.offsetLeft : 0
  const top = viewport ? viewport.offsetTop : 0
  const bounds = {
    left,
    top,
    right: left + (viewport ? viewport.width : document.documentElement.clientWidth),
    bottom: top + (viewport ? viewport.height : window.innerHeight)
  }
  const shell = anchor.closest('.app-shell')
  if (shell) {
    const header = shell.querySelector('.topbar')
    const footer = shell.querySelector('.actions')
    if (header) bounds.top = Math.max(bounds.top, header.getBoundingClientRect().bottom)
    if (footer) bounds.bottom = Math.min(bounds.bottom, footer.getBoundingClientRect().top)
  }
  return bounds
}

export function isTipAnchorVisible (anchor, bounds) {
  if (!anchor || !anchor.isConnected || !anchor.getClientRects().length) return false
  const rectangle = anchor.getBoundingClientRect()
  if (!rectangle.width || !rectangle.height) return false
  const visible = { ...bounds }
  let parent = anchor.parentElement
  while (parent && parent !== document.body) {
    const style = window.getComputedStyle(parent)
    const clip = parent.getBoundingClientRect()
    if (/auto|scroll|hidden|clip/.test(style.overflowX)) {
      visible.left = Math.max(visible.left, clip.left)
      visible.right = Math.min(visible.right, clip.right)
    }
    if (/auto|scroll|hidden|clip/.test(style.overflowY)) {
      visible.top = Math.max(visible.top, clip.top)
      visible.bottom = Math.min(visible.bottom, clip.bottom)
    }
    parent = parent.parentElement
  }
  const centerX = (rectangle.left + rectangle.right) / 2
  const centerY = (rectangle.top + rectangle.bottom) / 2
  return centerX > visible.left && centerX < visible.right && centerY > visible.top && centerY < visible.bottom
}

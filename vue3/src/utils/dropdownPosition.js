/*
 * utils/dropdownPosition.js —— 下拉浮层定位工具
 * 职责：根据锚点元素与可用空间，计算浮层的 left/top/width/maxHeight 与展开方向(placement)，
 *       空间不足时翻转到上方并限制最大高度，避免超出视口。
 * 被引用：FilterDropdown.vue、PublicHeader.vue（更多操作菜单）。
 */
export function getDropdownPosition ({ anchor, bounds, width, height, gap = 6, margin = 8 }) {
  const leftEdge = bounds.left + margin
  const rightEdge = bounds.right - margin
  const topEdge = bounds.top + margin
  const bottomEdge = bounds.bottom - margin
  if (rightEdge <= leftEdge || bottomEdge <= topEdge) return null
  const above = Math.max(0, anchor.top - gap - topEdge)
  const below = Math.max(0, bottomEdge - anchor.bottom - gap)
  const placement = height <= below ? 'bottom' : height <= above ? 'top' : below >= above ? 'bottom' : 'top'
  const maxHeight = placement === 'bottom' ? below : above
  if (!maxHeight) return null
  const menuWidth = Math.min(width, rightEdge - leftEdge)
  return {
    placement, width: menuWidth, maxHeight,
    left: Math.min(Math.max(anchor.left, leftEdge), rightEdge - menuWidth),
    top: placement === 'bottom' ? anchor.bottom + gap : anchor.top - gap - Math.min(height, maxHeight)
  }
}

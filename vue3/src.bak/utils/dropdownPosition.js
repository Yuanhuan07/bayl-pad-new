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

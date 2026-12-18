import type { Layout } from '../world/layout.ts'
import type { Box, Position } from './collision.ts'

import { onProfileSide } from './stations.ts'

type Desk = Layout['desks'][number]
const entryRadius = 1.1
const exitMargin = .2
const switchMargin = .1

// Clip the sightline from the desk's front edge to the visitor by each box's Z span.
function blocked(desk: Desk, visitor: Position, obstacles: readonly Box[]) {
  const front = desk.z + .5
  if (visitor.z <= front) return true
  const slope = (visitor.x - desk.x) / (visitor.z - front)
  for (const box of obstacles) {
    if (box.maxZ <= front || box.minZ > visitor.z) continue
    const start = desk.x + (Math.max(front,box.minZ) - front) * slope
    const end = desk.x + (Math.min(visitor.z,box.maxZ) - front) * slope
    if (Math.min(start,end) <= box.maxX && Math.max(start,end) >= box.minX) return true
  }
  return false
}

export function nearestDesk(layout: Layout, position: Position, activeId?: string): Desk | undefined {
  if (onProfileSide(layout,position.z)) return
  let nearest: Desk | undefined
  let best = Infinity
  for (const desk of layout.desks) {
    const distance = Math.hypot(position.x - desk.approach.x, position.z - desk.approach.z)
    const active = desk.project.id === activeId
    if (distance > entryRadius + (active ? exitMargin : 0)) continue
    if (blocked(desk,position,layout.obstacles)) continue
    const score = distance - (active ? switchMargin : 0)
    if (score < best || (score === best && nearest && desk.project.id < nearest.project.id)) {
      nearest = desk
      best = score
    }
  }
  return nearest
}

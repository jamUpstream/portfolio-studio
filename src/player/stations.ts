import type { Layout } from '../world/layout.ts'
import type { Position } from './collision.ts'

// Numbers select the two framed timeline entries. The tray faces the entrance.
export type Station = 'about' | 'contact' | 0 | 1

// Split the narrow aisle between the project desks and the backs of the side tables.
export function onProfileSide(layout: Layout, z: number) {
  return layout.index===0 && z>=layout.timeline.z-1.56
}

export function nearestStation(layout: Layout, {x,z}: Position, entries: number): Station | undefined {
  if (!onProfileSide(layout,z)) return
  const {about,timeline} = layout
  if (Math.hypot(x-about.x,z-about.z) <= 1.94) return 'about'
  if (Math.hypot(x-timeline.x,z-timeline.z) > 1.94) return
  if (z >= timeline.z-.45) return 'contact'
  return entries > 1 && x > timeline.x-.23 ? 1 : 0
}

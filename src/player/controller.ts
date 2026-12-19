import type { createGate } from './terrace.ts'
import { slide, type Box, type Position } from './collision.ts'

export type { Box } from './collision.ts'

export function walkSpeed(garden:boolean) {
  return garden ? 3.7 : 2.15
}

export function movePlayer(
  position: Position, right: number, forward: number, yaw: number, seconds: number,
  obstacles: readonly Box[] = [], halfWidth = 6, gate?:ReturnType<typeof createGate>, halfDepth=4.5,
): Position {
  const length = Math.hypot(right, forward)
  if (!length || seconds <= 0) return { ...position }

  const scale = walkSpeed(halfDepth>4.5) * seconds / Math.max(1, length)
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  return slide(position,
    (right * cos - forward * sin) * scale,
    (-right * sin - forward * cos) * scale,
    gate ? [...obstacles,...gate.walls] : obstacles, halfWidth, gate ? 7.02 : undefined, halfDepth,
  )
}

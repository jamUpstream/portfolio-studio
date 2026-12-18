import { slide, type Box, type Position } from './collision.ts'

export type { Box } from './collision.ts'

const walkSpeed = 2.15

export function movePlayer(
  position: Position, right: number, forward: number, yaw: number, seconds: number,
  obstacles: readonly Box[] = [], halfWidth = 6,
): Position {
  const length = Math.hypot(right, forward)
  if (!length || seconds <= 0) return { ...position }

  const scale = walkSpeed * seconds / Math.max(1, length)
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  return slide(position,
    (right * cos - forward * sin) * scale,
    (-right * sin - forward * cos) * scale,
    obstacles, halfWidth,
  )
}

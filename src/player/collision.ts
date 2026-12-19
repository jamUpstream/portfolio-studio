export type Box = { minX: number, maxX: number, minZ: number, maxZ: number }
export type Position = { x: number, z: number }

const radius = .39
const wallInset = .51 // Includes the skirting and room for the daypack.

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(value, high))
}

// Start from a clear point. Substeps shorter than the radius keep the centre
// outside each box, even when a frame covers an entire obstacle.
export function slide(position: Position, dx: number, dz: number, obstacles: readonly Box[], halfWidth = 6, south?:number, halfDepth = 4.5): Position {
  const limitZ=halfDepth-wallInset
  south ??= limitZ
  const limitX = halfWidth - wallInset
  const steps = obstacles.length ? Math.max(1, Math.ceil(Math.hypot(dx, dz) / (radius / 3))) : 1
  let { x, z } = position
  for (let step = 0; step < steps; step++) {
    let nextX = clamp(x + dx / steps, -limitX, limitX)
    let nextZ = clamp(z + dz / steps, -limitZ, south)
    for (const box of obstacles) {
      const nx = nextX - clamp(nextX, box.minX, box.maxX)
      const nz = nextZ - clamp(nextZ, box.minZ, box.maxZ)
      const distance = Math.hypot(nx, nz)
      if (distance >= radius || distance === 0) continue
      // Remove only penetration along the contact normal, preserving sliding.
      const correction = (radius - distance) / distance
      nextX += nx * correction
      nextZ += nz * correction
    }
    // A second contact can push the candidate back through a wall or desk.
    if (Math.abs(nextX) > limitX || nextZ < -limitZ || nextZ > south) break
    if (obstacles.some(box => Math.hypot(
      nextX - clamp(nextX, box.minX, box.maxX),
      nextZ - clamp(nextZ, box.minZ, box.maxZ),
    ) < radius - 1e-9)) break
    if (nextX === x && nextZ === z) break
    x = nextX
    z = nextZ
  }
  return { x, z }
}

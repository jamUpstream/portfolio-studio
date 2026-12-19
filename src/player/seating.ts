import { cinemaId, cafeId } from '../data/content.ts'
import type { Layout } from '../world/layout.ts'
import type { Position } from './collision.ts'

// Top of the upholstery, in metres, for both the GLB and procedural furniture.
export const benchHeight=.648
export const seatHeight=(room?:number)=>room===cinemaId || room===cafeId ? .4 : benchHeight

export type Bench = Layout['benches'][number]

export function nearBench(layout:Layout, {x,z}:Position): Bench | undefined {
  return layout.benches.find(bench =>
    Math.abs(x-bench.x)<=bench.width/2 && z<=bench.z-.47 && z>=bench.z-1.75)
}

const radius = .39 // Same footprint as the walking visitor.
// Prefer the middle, then check beside it and one step farther onto the rug.
const landings = [[0,0],[-.64,0],[.64,0],[0,.64],[-.64,.64],[.64,.64],[-1.06,0],[1.06,0]] as const

export function standSpot(layout:Layout, bench:Bench, balls:readonly (Position & {radius:number})[]): Position | undefined {
  for (const [dx,forward] of landings) {
    const x = bench.x+dx, z = bench.z-1.06-forward
    if (Math.abs(x)>layout.halfWidth-.2-radius || z < -4.13+radius || z>4.5-.51) continue
    if (layout.obstacles.some(box=>Math.hypot(
      Math.max(box.minX-x,0,x-box.maxX),
      Math.max(box.minZ-z,0,z-box.maxZ),
    )<radius)) continue
    if (balls.some(ball=>Math.hypot(x-ball.x,z-ball.z)<radius+ball.radius)) continue
    return {x,z}
  }
}

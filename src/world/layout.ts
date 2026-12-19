import type { Project } from '../data/content.ts'
import type { Box, Position } from '../player/collision.ts'

const capacity = 5
export const doorZ = .86

export function createRooms(projects: readonly Project[]): Layout[] {
  const count = Math.max(1, Math.ceil(projects.length/capacity))
  return Array.from({length:count}, (_,index) => {
    const start = index*capacity
    return createLayout(projects.slice(start,start+capacity),index,count)
  })
}

export function createLayout(projects: readonly Project[], index = 0, count = 1) {
  if (projects.length > capacity) throw new RangeError('Use createRooms for more than five projects')
  const previous = index > 0
  const next = index+1 < count
  const spacing = 2.96
  const halfWidth = 6
  const obstacles: Box[] = []
  function place(x: number, z: number, width: number, depth = 1, solid = true) {
    if (solid) obstacles.push({minX:x-width/2, maxX:x+width/2, minZ:z-depth/2, maxZ:z+depth/2})
    return {x, z, width, approach:{x, z:z+1.35}}
  }

  // The door trim projects into the room. Stop the player at the frame.
  if (previous) place(-5.67,doorZ,.24,1.9)
  if (next) place(5.67,doorZ,.24,1.9)
  const desks = projects.map((project, i) => {
    const edge = i === 0 || i === projects.length-1
    const side = projects.length >= 4 && edge
    const x = side ? (i === 0 ? -1 : 1) * (halfWidth-1.66)
                   : (i - (projects.length-1)/2) * spacing
    const desk = place(x, side ? -.75 : -3.58, project.device === 'phone' ? 2.28 : 2.74)
    return { ...desk, number:index*capacity+i+1, project }
  })
  const about = place(2.08-halfWidth,2.51,1.96,1,index===0)
  const timeline = place(halfWidth-2.08,2.51,1.96,1,index===0)
  const easel = place(-1.73,3.12,1.83,.55,index===0)
  const counter = index===0 ? place(2.18,3.14,1.34,.52) : undefined
  const heart = index===0 ? place(1.08,3.24,.69,.45) : undefined
  const benches = index === 0 ? [] : [-3.75,3.75].map(x => ({
    ...place(x,3.64,2.36,.94), approach:{x,z:2.29},
  }))
  const pots = [-1,1].flatMap(side => {
    const corner = { ...place(side*(halfWidth-.84),-3.19,.88,.9), height:2.74 }
    if (index !== 0) return [corner]
    const front = { ...place(side*(halfWidth-2.11),3.06,.46,.46), height:.84 }
    if (side === 1 && next) return [corner,front]
    const window = { ...place(side*(halfWidth-1.07),1.41,.6,.64), height:1.66 }
    return [corner,window,front]
  })
  return { index, count, previous, next, desks, halfWidth, about, timeline, easel, counter, heart, benches, pots, obstacles }
}

export type Layout = ReturnType<typeof createLayout>

export function doorSide({x,z}: Position, layout: Layout): -1 | 0 | 1 {
  if (Math.abs(z-doorZ) > .52) return 0
  if (layout.previous && x <= -5.1) return -1
  if (layout.next && x >= 5.1) return 1
  return 0
}

import { golfTees, cabinetXs } from '../player/arcade.ts'
import { trophyId, golfId, bowlingId, cinemaId, arcadeId, workshopId, cafeId, courtId, partyId, type Project } from '../data/content.ts'
import type { Box, Position } from '../player/collision.ts'

const capacity = 5
export const doorZ = .86

export function createRooms(projects: readonly Project[]): Layout[] {
  const count = Math.max(2, Math.ceil(projects.length/capacity))
  return Array.from({length:count}, (_,index) => {
    const start = index*capacity
    return createLayout(projects.slice(start,start+capacity),index,count)
  })
}

export function createLayout(projects: readonly Project[], index = 0, count = 1) {
  if (projects.length > capacity) throw new RangeError('Use createRooms for more than five projects')
  const trophy=index===trophyId
  const golf=index===golfId
  const bowling=index===bowlingId
  const cinema=index===cinemaId
  const arcade=index===arcadeId
  const workshop=index===workshopId
  const cafe=index===cafeId
  const court=index===courtId
  const party=index===partyId
  const partyDoor=index===0 && count>1
  const previous = index > 0 && !trophy
  const next = trophy || golf || bowling || cinema || arcade || workshop || cafe || party || court || index+1 < count
  const spacing = 2.96
  const halfDepth = golf ? 11 : 4.5
  const halfWidth = trophy ? 7 : golf ? 15 : party || court ? 9 : 6
  const obstacles: Box[] = []
  function place(x: number, z: number, width: number, depth = 1, solid = true) {
    if (solid) obstacles.push({minX:x-width/2, maxX:x+width/2, minZ:z-depth/2, maxZ:z+depth/2})
    return {x, z, width, approach:{x, z:z+1.35}}
  }

  // The door trim projects into the room. Stop the player at the frame.
  if (previous || partyDoor) place(.33-halfWidth,doorZ,.24,1.9)
  if (next) place(halfWidth-.33,doorZ,.24,1.9)
  const desks = projects.map((project, i) => {
    const edge = i === 0 || i === projects.length-1
    const side = projects.length >= 4 && edge
    const x = side ? (i === 0 ? -1 : 1) * (halfWidth-1.66)
                   : (i - (projects.length-1)/2) * spacing
    const desk = place(x, side ? -.75 : -3.58, project.device === 'phone' ? 2.28 : 2.74)
    return { ...desk, number:index*capacity+i+1, project }
  })
  // Mirror the desks. The conservative bounds include all four rotated corners.
  function writingDesk(side:number) {
    const yaw=-side*Math.PI/6
    const x=side*4.12, width=1.96
    const c=Math.cos(yaw), s=Math.abs(Math.sin(yaw))
    const desk=place(x,2.77,width*c+s,c+width*s,index===0)
    return {...desk,width,yaw,approach:{x:side*2.59,z:3.84}}
  }
  const about=writingDesk(-1)
  const timeline=writingDesk(1)
  const easel = place(-1.73,3.12,1.83,.55,index===0)

  // Keep projects 06–10 on their usual desks. When the window fills up,
  // the two stands share the open wall between the benches instead.
  const south=desks.length>=2
  const gap=desks.length===1?2.54:1.02
  function stand(side:number,width:number,depth:number) {
    const slot=place(side*gap,south?3.74:-3.44,width,depth)
    return {...slot,yaw:south?Math.PI:0}
  }
  const counter=index===1?stand(1,1.34,.52):undefined
  const heart=index===1?stand(-1,.69,.45):undefined
  if (party) place(0,-3.5,8.5,1.7)
  if(court) {
    place(0,-3.87,1.12,.8)
    for(const x of [-5.8,5.8])place(x,-3.65,2.5,1)
  }
  const cases=trophy ? [
    {...place(0,-3.57,6.4,1.08),section:'records' as const},
    {...place(-4.88,-1.76,2.4,1.08),section:'personal' as const},
    {...place(4.88,-1.76,2.4,1.08),section:'milestones' as const},
  ] : []
  if(golf){
    for(const tee of golfTees)place(tee.x,tee.z-4.45,5.68,6.88)
    place(0,-10.1,3.4,2.7)
    for(const s of [-1,1]){
      for(const z of [-6,6])place(14*s,z,.68,.68)
      for(const z of [-3.9,3.85,-8.5,8.5])place(14.38*s,z,.66,1.6)
      for(const x of [-12,-6,6,12])place(x,s*10.65,1.6,.66)
      for(const x of [-9,-3,3,9])place(x,s*10.62,.46,.46)
    }
  }
  if(bowling){
    place(0,-1.5,3.2,5.76)
    for(const side of [-1,1])place(side*3.55,-2.95,1.9,1.15)
  }
  if(cinema)place(0,-3.84,12,1.32)
  if(arcade){
    for(const x of cabinetXs)place(x,-2.95,1.86,1.5)
    for(const x of [-4.35,4.35])place(x,3.22,1.8,1.46)
  }
  if(workshop){
    place(0,-3.645,4.64,.81)
    for(const side of [-1,1]){
      place(side*4.08,-2.85,2.78,1.62)
      place(side*4.36,3.22,1.82,1.46)
    }
  }
  if(cafe){
    place(-3.15,-2.75,3.65,1.65)
    place(3.45,-2.86,3.1,1.85)
    place(0,-4.08,11,.52)
    for(const x of [-2.7,2.7])place(x,3.45,.76,.76)
  }
  const seats=cinema || cafe ? [-2,-1,1,2] : court || workshop || arcade || bowling || golf || trophy ? [] : party ? [-4,-3,-2,-1,1,2,3,4] : index===0 ? [] : [-1,1]
  const benches=seats.map(seat=>{
    const x=cinema || cafe ? Math.sign(seat)*(Math.abs(seat)===1?1.6:3.8) : party ? Math.sign(seat)*(1.7+1.8*(Math.abs(seat)-1)) : 3.75*seat
    return {...place(x,3.64,cinema?1.4:cafe?1.24:party?1.72:2.36,.94),seat,approach:{x,z:2.29}}
  })
  const pots = trophy ? [-1,1].map(side=>({...place(side*3.79,-3.54,.82,.84),height:2.65})) : golf || bowling || cinema || arcade || workshop || cafe ? [] : [-1,1].flatMap(side => {
    const corner = { ...place(side*(halfWidth-.84),-3.19,.88,.9), height:2.74 }
    if (index !== 0) return [corner]
    const front = { ...place(side*(halfWidth-.53),3.79,.46,.46), height:.84 }
    if (side === 1 ? next : partyDoor) return [corner,front]
    const window = { ...place(side*(halfWidth-.78),1.25,.6,.64), height:1.66 }
    return [corner,window,front]
  })
  return { index, count, party, court, cafe, workshop, arcade, cinema, bowling, partyDoor, previous, next, desks, halfWidth, halfDepth, trophy, cases, golf, about, timeline, easel, counter, heart, benches, pots, obstacles }
}

export type Layout = ReturnType<typeof createLayout>

export function createPartyLayout(count:number) {
  return createLayout([],partyId,count)
}
export function createCourtLayout(count:number) {
  return createLayout([],courtId,count)
}
export function createTrophyLayout(count:number) {
  return createLayout([],trophyId,count)
}
export function createGolfLayout(count:number) {
  return createLayout([],golfId,count)
}
export function createBowlingLayout(count:number) {
  return createLayout([],bowlingId,count)
}
export function createCinemaLayout(count:number) {
  return createLayout([],cinemaId,count)
}
export function createArcadeLayout(count:number) {
  return createLayout([],arcadeId,count)
}
export function createWorkshopLayout(count:number) {
  return createLayout([],workshopId,count)
}
export function createCafeLayout(count:number) {
  return createLayout([],cafeId,count)
}
export function connectingRoom(layout:Layout,side:number) {
  if(layout.trophy) return golfId
  if(layout.golf) return side<0 ? trophyId : bowlingId
  if(layout.bowling) return side<0 ? golfId : cinemaId
  if(layout.cinema) return side<0 ? bowlingId : arcadeId
  if(layout.arcade) return side<0 ? cinemaId : workshopId
  if(layout.workshop) return side<0 ? arcadeId : cafeId
  if(layout.cafe) return side<0 ? workshopId : courtId
  if(layout.court) return side<0 ? cafeId : partyId
  if(layout.party) return side<0 ? courtId : 0
  return layout.partyDoor && side<0 ? partyId : layout.index+side
}

export function doorSide({x,z}: Position, layout: Layout): -1 | 0 | 1 {
  if (Math.abs(z-doorZ) > .52) return 0
  if ((layout.previous || layout.partyDoor) && x <= -layout.halfWidth+.9) return -1
  if (layout.next && x >= layout.halfWidth-.9) return 1
  return 0
}

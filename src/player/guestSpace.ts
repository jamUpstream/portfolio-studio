import { doorSide, type Layout } from '../world/layout.ts'
import { slide, type Position } from './collision.ts'
import { nearestStation } from './stations.ts'
import { nearestDesk } from './triggers.ts'

type Guest=Position & {id:string,room:number}
const spacing=.8 // Two .39 m bodies plus tolerance for rounded network positions.
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)

// The local player can move up to .108 m in one frame. Project only the
// penetrating part of that move, preserving travel along the contact tangent.
export function avoidGuests(from:Position,desired:Position,guests:readonly Guest[],id:string,
  dt:number,room:Layout,obstacles=room.obstacles):Position {
  let next=desired
  for(const peer of guests) {
    if(peer.room!==room.index || peer.id===id) continue
    const gap=distance(next,peer)
    if(gap>=spacing) continue
    const prior=distance(from,peer)
    // A late packet can place two visitors inside one another. Ease out of
    // that overlap even at rest. Opposite normals break a tie at equal centers.
    const limit=Math.min(spacing,prior+1.4*dt)
    if(gap>=limit) continue
    const nx=prior>1e-6 ? (from.x-peer.x)/prior : id<peer.id ? -1 : 1
    const nz=prior>1e-6 ? (from.z-peer.z)/prior : 0
    const dx=next.x-from.x,dz=next.z-from.z
    const push=limit-prior-(dx*nx+dz*nz)
    next=slide(from,dx+nx*push,dz+nz*push,obstacles,room.halfWidth)
  }
  // A correction beside a second guest must never squeeze through them.
  if(next!==desired && guests.some(p=>p.room===room.index && p.id!==id &&
    distance(next,p)<Math.min(spacing,distance(from,p))-1e-8)) return from
  return next
}

// A room switch can target the same door, desk or seat exit as another guest.
// Prefer a position that still opens the requested station before widening out.
export function guestLanding(target:Position,guests:readonly Guest[],room:Layout,
  balls:readonly (Position & {radius:number})[]=[]):Position {
  const occupied=(p:Position)=>guests.some(g=>g.room===room.index && distance(p,g)<.84) ||
    balls.some(ball=>distance(p,ball)<.39+ball.radius)
  if(!occupied(target)) return target
  const desk=nearestDesk(room,target)
  const station=nearestStation(room,target,2)
  let fallback:Position|undefined
  for(let r=.9;r<14;r+=.45) {
    const samples=Math.ceil(r*4)*4
    for(let i=0;i<samples;i++){
      const angle=2*Math.PI*i/samples
      const p={x:target.x+r*Math.cos(angle),z:target.z+r*Math.sin(angle)}
      if(Math.abs(p.x)>room.halfWidth-.6 || p.z< -3.73 || p.z>3.98 ||
        doorSide(p,room) || occupied(p)) continue
      if(room.obstacles.some(b=>Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),
        Math.max(b.minZ-p.z,0,p.z-b.maxZ))<.4)) continue
      if(nearestDesk(room,p)===desk && nearestStation(room,p,2)===station) return p
      fallback??=p
    }
    if(fallback && r>1.5) return fallback
  }
  return target
}

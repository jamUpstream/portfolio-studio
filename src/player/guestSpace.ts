import { doorSide, type Layout } from '../world/layout.ts'
import type { Position } from './collision.ts'
import { nearestStation } from './stations.ts'
import { nearestDesk } from './triggers.ts'

type Guest=Position & {room:number}
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)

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
      if(Math.abs(p.x)>room.halfWidth-.6 || p.z< .77-room.halfDepth || p.z>room.halfDepth-.52 ||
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

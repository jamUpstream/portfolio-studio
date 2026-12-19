import { trophyId, golfId, bowlingId, cinemaId, arcadeId, workshopId, cafeId, courtId, partyId, danceCopy, welcome } from '../data/content.ts'
import type { Layout } from '../world/layout.ts'
import { entry } from './travel.ts'
import { terracePosition } from './terrace.ts'
import { readLook, type Look } from './look.ts'

export type Player = {
  id:string, name:string, owner:boolean, look:Look, room:number,
  x:number, z:number, yaw:number, seat:number, dance?:number, arcade?:number, updated_at:string
}

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
export function readTicket(hash:string) {
  const ticket = hash.slice('#studio-ticket='.length)
  if (hash.startsWith('#studio-ticket=') && uuid.test(ticket)) return ticket
}

export function readPlayer(value:unknown): Player|undefined {
  if (!value || typeof value!=='object') return
  const {id,name,owner,room,x,z,yaw,seat,dance,arcade=0,updated_at,look:raw} = value as Player
  const look = readLook(raw)
  if (!Number.isInteger(arcade) || arcade<0 || arcade>5 || (arcade && room!==(arcade===5?golfId:arcade===4?bowlingId:arcadeId))) return
  if (dance!==undefined && (!Number.isInteger(dance) || dance<0 || dance>danceCopy.moves.length)) return
  if (!look || typeof id!=='string' || !uuid.test(id) ||
      typeof name!=='string' || !name || name.length>48 || owner!==(name===welcome.name) ||
      !Number.isInteger(room) || room<0 || room>trophyId || ((room===courtId || room===workshopId || room===arcadeId || room===bowlingId || room===golfId || room===trophyId) && seat!==0) || !Number.isInteger(seat) || Math.abs(seat)>(room===partyId?4:room===cinemaId || room===cafeId?2:1) ||
      ![x,z,yaw].every(Number.isFinite) || Math.abs(x)>(room===trophyId?6.5:room===golfId?14.5:room===partyId || room===courtId?8.5:room>=cafeId?5.5:6) || (room===golfId ? Math.abs(z)>10.5 : ((room===courtId || room>=cafeId) && Math.abs(z)>4) || z< -4.5 || (room===0 ? !terracePosition(x,z) : z>4.5)) ||
      typeof updated_at!=='string' || !Number.isFinite(Date.parse(updated_at))) return
  return {id,name,owner,room,x,z,yaw,seat,updated_at,look,...(arcade?{arcade}:{}),...(dance===undefined?{}:{dance:seat?0:dance})}
}

export type Pose = Pick<Player,'room'|'x'|'z'|'yaw'|'seat'|'look'|'dance'>
const round = (value:number)=>Math.round(value*1000)/1000
export function movement({room,x,z,yaw,seat,look,dance=0}:Pose) {
  return {p_room:room,p_x:round(x),p_z:round(z),
    p_yaw:round(Math.atan2(Math.sin(yaw),Math.cos(yaw))),p_seat:seat,p_look:look,p_dance:seat?0:dance}
}

// Try the entrance first, then work out across the rug.
export function entranceSpot(others:readonly Player[], layout:Layout) {
  const here = others.filter(p=>p.room===0)
  // Concurrent joiners can select the same alternate, too. Reserve another
  // position for each earlier guest who still shares a reported location.
  let reserved=here.length-new Set(here.map(p=>p.x+','+p.z)).size
  for (const z of [entry.z,3.55,1.66,.76,-.15,-1.06,-1.97]) {
    for (const x of [0,.96,-.96,1.92,-1.92,2.88,-2.88,3.84,-3.84]) {
      if (layout.obstacles.some(b=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),
        Math.max(b.minZ-z,0,z-b.maxZ))<.43)) continue
      if (Math.hypot(x-.72,z-1.15)<.8 || Math.hypot(x+.94,z+.38)<.8) continue
      if (here.some(p=>Math.hypot(p.x-x,p.z-z)<.84)) continue
      if (reserved>0) { reserved--; continue }
      return {x,z}
    }
  }
  return {x:entry.x,z:entry.z}
}

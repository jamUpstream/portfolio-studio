import type { Position } from './collision.ts'
import type { Player } from './presence.ts'
import { doorZ, type Layout } from '../world/layout.ts'

const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)
const center={x:0,z:0}

// Stay on the rug side of the doors, including their landing spots.
function clear(room:Layout,x:number,z:number) {
  if (Math.abs(x)>room.halfWidth-.64 || z< -3.7 || z>3.95) return false
  if (Math.abs(z-doorZ)<.88 && ((room.previous && x< -4) || (room.next && x>4))) return false
  return !room.obstacles.some(b=>Math.hypot(
    Math.max(0,b.minX-x,x-b.maxX), Math.max(0,b.minZ-z,z-b.maxZ)
  )<.42)
}

// Prefer a shoulder, leaving the axis behind the visitor clear for the camera.
// A seated guest needs room to stand and a clear view from the rug.
function shoulder(room:Layout,target:Player,guests:readonly Player[]) {
  const sin=Math.sin(target.yaw), cos=Math.cos(target.yaw)
  const side=target.seat || (Math.abs(sin)>.7 ? -Math.sign(sin) : 1)
  for(const radius of [1.46,1.87,2.1,2.65]) {
    for(const offset of [1,-1,1.4,-1.4,1.9,-1.9,2.4,-2.4,.6,-.6,2.8,-2.8]) {
      const angle=offset*side
      const lateral=radius*Math.sin(angle)
      const behind=radius*Math.cos(angle)*(target.seat ? -1 : 1)
      const x=target.x+cos*lateral+sin*behind
      const z=target.z-sin*lateral+cos*behind
      // Reject pockets behind desks that cannot be entered from the rug.
      if (clear(room,x,z) && guests.every(p=>Math.hypot(x-p.x,z-p.z)>.96) && path(room,center,{x,z},[])) return {x,z}
    }
  }
}

// A tenth-metre sample interval plus the clearance above keeps the .39 m
// footprint off furniture, even on a diagonal across a rounded corner.
function path(room:Layout,a:Position,b:Position,guests:readonly Player[]) {
  const dx=b.x-a.x, dz=b.z-a.z
  for (const p of guests) {
    const dot=(p.x-a.x)*dx+(p.z-a.z)*dz
    if (dot<=0) continue // Allow the guide to leave a newly occupied spot.
    const t=Math.min(1,dot/(dx*dx+dz*dz))
    if (Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)<.84) return false
  }
  const steps=Math.ceil(Math.hypot(dx,dz)*10)
  for(let i=1;i<=steps;i++) if(!clear(room,a.x+dx*i/steps,a.z+dz*i/steps)) return false
  return true
}

function waypoint(room:Layout,from:Position,goal:Position,guests:readonly Player[]) {
  if (path(room,from,goal,guests)) return goal
  // Detour around a visitor or a desk. Cache this turn until the next
  // snapshot, rather than steering back toward the obstacle every frame.
  let best:Position|undefined, length=Infinity
  for(let x=-5;x<=5;x+=.5) for(let z=-3.5;z<=3.5;z+=.5) {
    const point={x,z}
    const total=distance(from,point)+distance(point,goal)
    if (total>=length || !clear(room,x,z) || !path(room,from,point,guests) || !path(room,point,goal,guests)) continue
    length=total
    best=point
  }
  return best
}

export function createTrail() {
  let room:Layout|undefined, turn:Position|undefined, goal:Position|undefined
  let position:Position={x:0,z:0}, yaw=Math.PI, previous:Player|undefined, refresh=0
  function step(layout:Layout,target:Player,others:readonly Player[],dt:number) {
    refresh-=dt
    // The local visitor updates every render frame, peers at network cadence.
    // Replan only after a meaningful step or turn, or to yield to new arrivals.
    if (layout!==room || !previous || target.id!==previous.id || target.seat!==previous.seat ||
        distance(previous,target)>.15 || Math.abs(previous.yaw-target.yaw)>.4 || refresh<=0) {
      const guests=others.filter(p=>p.room===layout.index && p.id!==target.id)
      goal=shoulder(layout,target,guests)
      guests.push(target)
      if (layout!==room) {
        const welcome=!room && layout.index===0 && guests.every(p=>distance(center,p)>.9)
        position=welcome ? center : goal ?? center
        yaw=welcome ? Math.PI : Math.atan2(position.x-target.x,position.z-target.z)
        room=layout
      }
      turn=goal && waypoint(layout,position,goal,guests)
      previous=target
      refresh=.2
    }
    const end=turn ?? position
    const remaining=distance(position,end)
    const moved=Math.min(3.25*dt,remaining*(turn===goal ? 1-Math.exp(-7*dt) : 1))
    const dx=end.x-position.x,dz=end.z-position.z
    if (moved>0) position={x:position.x+dx*moved/remaining,z:position.z+dz*moved/remaining}
    if (turn && remaining-moved<.015 && turn!==goal) turn=goal
    const speed=dt>0 ? moved/dt : 0
    const facing=speed>.45 ? Math.atan2(-dx,-dz) : Math.atan2(position.x-target.x,position.z-target.z)
    const delta=facing-yaw
    yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-12*dt))
    return {...position,yaw,speed}
  }
  return {step,reset(){room=undefined}}
}

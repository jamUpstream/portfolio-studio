import { trophyId,partyId } from '../data/content.ts'
import { activityRoute } from './guideRoute.ts'
import { occupiedStop,soloBreaks,type GuideActivity } from './guideActivities.ts'
import type { Position } from './collision.ts'
import type { Player } from './presence.ts'
import { doorZ, type Layout } from '../world/layout.ts'

const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)
const center={x:0,z:0}
const aisle=(room:Layout)=>room.bowling ? {x:0,z:2.68} : center

// Stay on the rug side of the doors, including their landing spots.
function clear(room:Layout,x:number,z:number,crossing=false) {
  if (Math.abs(x)>room.halfWidth-.64 || z<.8-room.halfDepth || z>room.halfDepth-.55) return false
  const doorBuffer=room.golf ? room.halfWidth-2 : 4
  if (!crossing && Math.abs(z-doorZ)<.88 && (((room.previous || room.partyDoor) && x< -doorBuffer) || (room.next && x>doorBuffer))) return false
  return !room.obstacles.some(b=>Math.hypot(
    Math.max(0,b.minX-x,x-b.maxX), Math.max(0,b.minZ-z,z-b.maxZ)
  )<.42)
}

// Prefer a shoulder, leaving the axis behind the visitor clear for the camera.
// A seated guest needs room to stand and a clear view from the rug.
function shoulder(room:Layout,target:Player,guests:readonly Player[],from:Position) {
  const sin=Math.sin(target.yaw), cos=Math.cos(target.yaw)
  const side=Math.sign(target.seat) || (Math.abs(sin)>.7 ? -Math.sign(sin) : 1)
  for(const radius of [1.46,1.87,2.1,2.65]) {
    let nearest:Position|undefined
    for(const offset of [1,-1,1.4,-1.4,1.9,-1.9,2.4,-2.4,.6,-.6,2.8,-2.8]) {
      const angle=offset*side
      const lateral=radius*Math.sin(angle)
      const behind=radius*Math.cos(angle)*(target.seat ? -1 : 1)
      const x=target.x+cos*lateral+sin*behind
      const z=target.z-sin*lateral+cos*behind
      if(!clear(room,x,z) || guests.some(p=>Math.hypot(x-p.x,z-p.z)<=.96))continue
      // On the narrow garden paths, stay on the near side of the visitor.
      if(room.golf){
        if(!nearest || distance(from,{x,z})<distance(from,nearest))nearest={x,z}
      }else if(path(room,aisle(room),{x,z},[]))return {x,z}
    }
    if(nearest)return nearest
  }
}

// A tenth-metre sample interval plus the clearance above keeps the .39 m
// footprint off furniture, even on a diagonal across a rounded corner.
function path(room:Layout,a:Position,b:Position,guests:readonly Player[],crossing=false) {
  const dx=b.x-a.x, dz=b.z-a.z
  for (const p of guests) {
    const dot=(p.x-a.x)*dx+(p.z-a.z)*dz
    if (dot<=0) continue // Allow the guide to leave a newly occupied spot.
    const t=Math.min(1,dot/(dx*dx+dz*dz))
    if (Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)<.84) return false
  }
  const steps=Math.ceil(Math.hypot(dx,dz)*10)
  for(let i=1;i<=steps;i++) if(!clear(room,a.x+dx*i/steps,a.z+dz*i/steps,crossing)) return false
  return true
}

// A tee on the far side can take two or more turns. Work back from the
// destination across the garden intersections until one is in sight.
const crossings=[-12.4,-4.2,4.2,12.4].flatMap(x=>[-9.4,-.72,.72,9.4].map(z=>({x,z})))
function gardenTurn(room:Layout,from:Position,goal:Position,guests:readonly Player[]){
  const queue=[goal]
  const remaining=new Set(crossings)
  for(const end of queue){
    for(const point of remaining){
      if(!path(room,point,end,guests,true))continue
      if(path(room,from,point,guests,true))return point
      remaining.delete(point)
      queue.push(point)
    }
  }
}

function waypoint(room:Layout,from:Position,goal:Position,guests:readonly Player[]) {
  if (path(room,from,goal,guests,room.golf)) return goal
  if (room.golf) return gardenTurn(room,from,goal,guests)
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

// One shared clock takes the guide through each connecting door, then back.
// The two end rooms turn around on the rug, away from the side desks.
const stops=[[-5.08,doorZ],[-2.25,doorZ],[-1.4,-1.3],[1.45,-1.3],[2.25,doorZ],[5.08,doorZ]] as const
type Pose=Position & {speed:number,yaw:number,activity?:GuideActivity}

export function roam(room:Layout,ms:number,exiting=false):Pose|undefined {
  // The west wing runs from Party (-1) to Trophy Room (-9).
  const west=trophyId-partyId+1
  const span=room.count+west-1
  const beat=ms/3000+5*west
  const section=Math.floor((beat+2.5)/5)%(span*2)
  const index=(section>span ? span*2-section : section)-west
  const local=room.index>=partyId ? partyId-1-room.index : room.index
  if (index!==local) {
    if (!exiting) return
    const side=Math.sign(index-local)
    return {x:side*(room.halfWidth-.92),z:doorZ,speed:0,yaw:-side*Math.PI/2}
  }
  const time=(beat+2.5)%5
  const reverse=section>span || (section===span && time>2.5) || (section===0 && time<2.5)
  const stop=activityRoute(room,time*3,reverse,Math.floor((beat+2.5)/(10*span)))
  if(stop)return stop
  const t=reverse ? 5-time : time
  const i=Math.min(4,Math.floor(t))
  const [x,z]=stops[i]!, [ex,ez]=stops[i+1]!
  const u=t-i, smooth=u*u*(3-2*u)
  const scale=room.court||room.party ? 8.08/5.08 : 1
  const dx=(ex-x)*scale,dz=ez-z
  return {x:x*scale+smooth*dx,z:z+smooth*dz,speed:2*u*(1-u)*Math.hypot(dx,dz),
    yaw:reverse ? Math.atan2(dx,dz) : Math.atan2(-dx,-dz)}
}

export function createTrail() {
  let room:Layout|undefined, turn:Position|undefined, goal:Position|undefined
  let position:Position={x:0,z:0}, yaw=Math.PI, previous:Player|undefined, refresh=0
  const breaks=soloBreaks()
  let stop:ReturnType<typeof breaks.plan>
  function step(layout:Layout,target:Player,others:readonly Player[],dt:number,solo=false):Pose {
    if(layout!==room || !solo)breaks.reset()
    const plan=solo?breaks.plan(layout,target,dt):undefined
    if(plan!==stop)refresh=0
    stop=plan
    refresh-=dt
    // The local visitor updates every render frame, peers at network cadence.
    // Replan only after a meaningful step or turn, or to yield to new arrivals.
    if (layout!==room || !previous || target.id!==previous.id || target.seat!==previous.seat ||
        distance(previous,target)>.15 || Math.abs(previous.yaw-target.yaw)>.4 || refresh<=0) {
      const guests=others.filter(p=>p.room===layout.index && p.id!==target.id)
      goal=stop ?? shoulder(layout,target,guests,position)
      guests.push(target)
      if (layout!==room) {
        const welcome=!room && layout.index===0 && guests.every(p=>distance(center,p)>.9)
        position=welcome ? center : goal ?? aisle(layout)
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
    if (turn && remaining-moved<.015 && turn!==goal) refresh=0
    const speed=dt>0 ? moved/dt : 0
    const facing=speed>.45 ? Math.atan2(-dx,-dz) : stop?.yaw ?? Math.atan2(position.x-target.x,position.z-target.z)
    const delta=facing-yaw
    yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-12*dt))
    const settled=stop && distance(position,stop)<.012 && speed<.1 && Math.cos(yaw-stop.yaw)>.995
    return {...position,yaw,speed:settled?0:speed,activity:settled?breaks.perform(dt):undefined}
  }
  // Join the shared stroll from the current shoulder or greeting. If the
  // shared route is already in another room, walk out through the right door.
  function wander(layout:Layout,ms:number,dt:number,greeting:boolean,guests:readonly Player[]=[]):Pose|undefined {
    breaks.reset()
    stop=undefined
    if (greeting) {
      room=layout
      position=aisle(layout)
      yaw=Math.PI
    }
    previous=undefined
    const route=roam(layout,ms)
    let end=route ?? (room===layout ? roam(layout,ms,true) : undefined)
    if (!end) {room=undefined;return}
    // Paused guests always have priority over a demonstration. Wait a step
    // back from a busy chair, cabinet or shooting circle without reserving it.
    const activity=end.activity
    if(activity && guests.some(p=>occupiedStop(layout,end!,activity,p))){
      end=layout.golf ? {x:end.x+1.8,z:end.z,yaw:end.yaw,speed:0}
        : {x:end.x,z:end.z+(layout.cafe||layout.cinema?-1.18:1.18),yaw:end.yaw,speed:0}
    }
    if (room!==layout) {
      room=layout
      position={x:end.x,z:end.z}
      yaw=end.yaw
    }
    // Approach the door along its clear lane, and detour around furniture
    // only during the transition from following to wandering.
    let aim:Position=end
    if(!path(layout,position,end,[],true)){
      const lane=layout.halfWidth-2.2
      if(Math.abs(end.x)>lane)aim={x:Math.sign(end.x)*lane,z:doorZ}
      aim=waypoint(layout,position,aim,[]) ?? position
    }
    const gap=distance(position,aim)
    const moved=Math.min(2.6*dt,gap)
    const dx=aim.x-position.x,dz=aim.z-position.z
    if (moved) position={x:position.x+dx*moved/gap,z:position.z+dz*moved/gap}
    if (!route && distance(position,end)<.01) {
      room=undefined
      return
    }
    const delta=(gap>.1 ? Math.atan2(-dx,-dz) : end.yaw)-yaw
    yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-11*dt))
    const performing=gap<.015 && distance(position,end)<.015 && Math.cos(end.yaw-yaw)>.995
    return {...position,yaw,speed:dt ? moved/dt : 0,activity:performing?end.activity:undefined}
  }
  return {step,wander,reset(){room=undefined}}
}

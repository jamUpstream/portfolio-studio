import { doorZ, type Layout } from '../world/layout.ts'
import { activityStop } from './guideActivities.ts'
import type { GuideActivity } from './guideActivities.ts'

type Pose={x:number,z:number,yaw:number,speed:number,activity?:GuideActivity}

// Cubic easing gives a peak speed of 2.55 m/s and a gentle stop before each turn.
const pace=1.7
function walk(x:number,z:number,toX:number,toZ:number,seconds:number):Pose {
  const dx=toX-x,dz=toZ-z
  const t=Math.min(1,Math.max(0,seconds*pace/Math.hypot(dx,dz)))
  const progress=t*t*(3-2*t)
  return {x:x+dx*progress,z:z+dz*progress,yaw:Math.atan2(-dx,-dz),speed:6*pace*t*(1-t)}
}

// The gallery is the western endpoint. Its tour returns to the east door.
export function activityRoute(room:Layout,time:number,reverse:boolean,lap:number):Pose|undefined {
  const stop=activityStop(room,lap,reverse)
  if(!stop)return
  const {x,z,yaw,kind,slot}=stop
  const from=room.trophy||reverse ? 1 : -1
  const to=room.trophy ? 1 : -from
  const door=room.halfWidth-.92,lane=room.halfWidth-2.2
  // The long garden crossing needs a constant walking pace to fit a dance
  // into the shared 15-second turn. Ease to rest at the middle tee.
  if(room.golf){
    const duration=5.85, ease=.5
    const t=Math.min(time,15-time)
    if(t>=duration)return {x,z,yaw,speed:0,activity:{kind,slot,seconds:time-duration}}
    const side=time<duration?from:to
    const remaining=duration-t
    const u=(remaining<ease?remaining**2/(2*ease):remaining-ease/2)/(duration-ease/2)
    const speed=Math.min(1,remaining/ease)*Math.hypot(door,doorZ-z)/(duration-ease/2)
    return {x:side*door*u,z:doorZ+(z-doorZ)*(1-u),yaw:from*Math.PI/2,speed}
  }
  // Turn in front of the bowling lane.
  const laneZ=room.bowling ? 2.15 : doorZ
  const crossing=Math.hypot(door-lane,laneZ-doorZ)/pace
  if(time<crossing)return walk(from*door,doorZ,from*lane,laneZ,time)
  if(time>=15-crossing)return walk(to*lane,laneZ,to*door,doorZ,time-(15-crossing))
  const arrive=crossing+Math.hypot(x-from*lane,z-laneZ)/pace
  const leave=15-crossing-Math.hypot(x-to*lane,z-laneZ)/pace
  if(time<arrive)return walk(from*lane,laneZ,x,z,time-crossing)
  if(time>=leave)return walk(x,z,to*lane,laneZ,time-leave)
  return {x,z,yaw,speed:0,activity:{kind,slot,seconds:time-arrive}}
}

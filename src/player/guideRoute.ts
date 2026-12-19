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

// Keep the same 15-second clock in both directions. The garden is the
// western endpoint, so both halves of that visit use its east door.
export function activityRoute(room:Layout,time:number,reverse:boolean,lap:number):Pose|undefined {
  const stop=activityStop(room,lap,reverse)
  if(!stop)return
  const {x,z,yaw,kind,slot}=stop
  const from=room.golf||reverse ? 1 : -1
  const to=room.golf ? 1 : -from
  const door=room.halfWidth-.92,lane=room.halfWidth-2.2
  // Turn in front of the bowling lane and down the middle garden path.
  const laneZ=room.bowling ? 2.15 : room.golf ? z : doorZ
  const crossing=Math.hypot(door-lane,laneZ-doorZ)/pace
  if(time<crossing)return walk(from*door,doorZ,from*lane,laneZ,time)
  if(time>=15-crossing)return walk(to*lane,laneZ,to*door,doorZ,time-(15-crossing))
  const arrive=crossing+Math.hypot(x-from*lane,z-laneZ)/pace
  const leave=15-crossing-Math.hypot(x-to*lane,z-laneZ)/pace
  if(time<arrive)return walk(from*lane,laneZ,x,z,time-crossing)
  if(time>=leave)return walk(x,z,to*lane,laneZ,time-leave)
  return {x,z,yaw,speed:0,activity:{kind,slot,seconds:time-arrive}}
}

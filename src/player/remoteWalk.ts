import { cafeId, partyId } from '../data/content.ts'
import type { Player } from './presence.ts'

// Play each step over its server interval. The first step leaves a little
// time in reserve for late packets. Never predict motion beyond a report.
export function remoteWalk(first:Player) {
  let last=first
  const steps:{target:Player,remaining:number}[]=[]
  const pose={x:first.x,z:first.z,yaw:first.yaw}
  function reset() {
    steps.length=0
    pose.x=last.seat && last.room!==partyId && last.room!==cafeId ? last.seat*3.75 : last.x
    pose.z=last.seat ? 3.4 : last.z
    pose.yaw=last.seat ? 0 : last.yaw
  }
  reset()
  function receive(next:Player) {
    const prev=last
    last=next
    if (next.seat || prev.seat || Math.hypot(next.x-prev.x,next.z-prev.z)>2.4) {
      reset()
      return
    }
    if (prev.x===next.x && prev.z===next.z && prev.yaw===next.yaw) return
    const gap=(Date.parse(next.updated_at)-Date.parse(prev.updated_at))/1000
    const interval=gap>0 && gap<=.65 ? gap : .2
    // After a paused tab or modal, discard stale steps instead of replaying a backlog.
    if (steps.length>=3) steps.length=0
    steps.push({target:next,remaining:interval+(steps.length ? 0 : .12)})
  }
  function advance(dt:number,reduced:boolean) {
    if (reduced) reset()
    let moved=0
    while (steps.length && dt>0) {
      const step=steps[0]!
      const {target,remaining}=step
      // Ease only at the very end of an empty buffer. This covers short
      // network stalls without drifting through a wall or past a stopped guest.
      const waiting=steps.length===1 && remaining<.075 && remaining>.0015
      const fraction=waiting ? 1-Math.exp(-dt/.075) : Math.min(1,dt/remaining)
      const dx=target.x-pose.x, dz=target.z-pose.z, angle=target.yaw-pose.yaw
      pose.x+=dx*fraction
      pose.z+=dz*fraction
      pose.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*fraction
      moved+=Math.hypot(dx,dz)*fraction
      if (fraction<1) {
        step.remaining*=1-fraction
        break
      }
      steps.shift()
      dt-=remaining
    }
    return moved
  }
  return {pose,receive,advance}
}

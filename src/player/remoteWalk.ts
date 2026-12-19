import { golfId, partyId } from '../data/content.ts'
import { walkSpeed } from './controller.ts'
import type { Player } from './presence.ts'

// Match the movement sender's 200 ms minimum, with a short reserve for jitter.
const cadence=.2, reserve=.15, ease=.09

// Never predict motion beyond the most recent confirmed position.
export function remoteWalk(first:Player) {
  let last=first
  let previousSlow=false
  const steps:{target:Player,remaining:number}[]=[]
  const pose={x:first.x,z:first.z,yaw:first.yaw}
  function reset() {
    steps.length=0
    previousSlow=false
    pose.x=last.seat && last.room<partyId ? last.seat*3.75 : last.x
    pose.z=last.seat ? 3.4 : last.z
    pose.yaw=last.seat ? 0 : last.yaw
  }
  reset()
  function receive(next:Player) {
    const prev=last
    last=next
    if (next.room!==prev.room) return reset()
    if (!next.seat && !prev.seat && prev.x===next.x && prev.z===next.z && prev.yaw===next.yaw) return
    // A modal can pause rendering while the network keeps receiving. When
    // skipping old steps measure the whole distance from the visible pose.
    if (steps.length>=3) steps.length=0
    const start=steps.length ? prev : pose
    const distance=Math.hypot(next.x-start.x,next.z-start.z)
    if (next.seat || prev.seat || distance>2.4) {
      reset()
      return
    }
    const gap=(Date.parse(next.updated_at)-Date.parse(prev.updated_at))/1000
    // A server timestamp measures the end of an upload. Two equally spaced
    // strides can consequently arrive 60 ms and 340 ms apart. Recover the
    // nominal duration from the distance when near full walking speed.
    const stride=distance/walkSpeed(next.room===golfId)
    const nominal=Math.min(.6,Math.max(cadence,stride))
    // A single slow upload can be followed by a very short gap. Extending
    // only the slow steps adds delay on every pair. Require two slow reports.
    const slow=gap>nominal+reserve && gap<=.65
    const interval=slow && previousSlow ? gap : nominal
    previousSlow=slow
    steps.push({target:next,remaining:interval+(steps.length ? 0 : reserve)})
  }
  function advance(dt:number,reduced:boolean) {
    if (reduced) reset()
    let moved=0
    while (steps.length && dt>0) {
      const step=steps[0]!
      const {target,remaining}=step
      // Ease only at the very end of an empty buffer. This covers short
      // network stalls without drifting through a wall or past a stopped guest.
      const waiting=steps.length===1 && remaining<ease && remaining>.0025
      const fraction=waiting ? 1-Math.exp(-dt/ease) : Math.min(1,dt/remaining)
      const dx=target.x-pose.x, dz=target.z-pose.z, angle=target.yaw-pose.yaw
      pose.x+=dx*fraction
      pose.z+=dz*fraction
      if(angle)pose.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*fraction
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

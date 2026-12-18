import { MathUtils } from 'three'
import { createLuminaries } from './luminaries.ts'

export function createOrbit(light:(night:number)=>void) {
  const {sun,moon} = createLuminaries()
  let night = false
  let target = false
  let elapsed = 0

  // Negative phase rises above the left ridge. The resting pane is left of the pendant.
  function position(body:typeof sun, phase:number) {
    const angle = -.405 + (phase<0 ? -1.25*phase*phase : 2.25*phase)
    // Flatten the crest to clear the window rail, then drop behind the hills.
    const drop = 1-Math.cos(angle)
    body.position.set(11.25*Math.sin(angle),4.2-3.25*drop-2.25*drop*drop,-33)
    body.material.opacity = MathUtils.smoothstep(body.position.y,-.9,1.1)
    body.visible = body.material.opacity>0
  }

  function draw() {
    const t = MathUtils.smoothstep(elapsed,0,1)
    position(night ? moon : sun,t)
    position(night ? sun : moon,t-1)
    light(night ? 1-t : t)
  }
  function setNight(next:boolean,transition=false) {
    target = next
    if (transition) return
    night = target
    elapsed = 0
    draw()
  }
  function step(dt:number,reduced:boolean) {
    if (!elapsed && night===target) return
    if (reduced) return setNight(target)
    // A second click finishes this arc quickly before continuing clockwise.
    elapsed += dt/(night===target ? .45 : 1.8)
    if (elapsed>=1) {
      night = !night
      elapsed = 0
    }
    draw()
  }
  draw()
  return {sun,moon,setNight,step}
}

import { MathUtils, type PerspectiveCamera } from 'three'

type Point = { x: number, z: number }
const entryPitch = Math.atan2(4.3 - 1.61, 10.1)
const feetOffset = Math.atan2(4.3, 7.42) - entryPitch

/** Orbit a ground point, independent of any movement in the visitor's animated rig. */
export function createFollowCamera(camera: PerspectiveCamera, spawn: Point, halfWidth = 6) {
  let { x, z } = spawn
  let yaw = 0, targetYaw = 0
  let pitch = halfWidth===15 ? .35 : entryPitch, targetPitch = pitch
  let arm = 7.42
  return {
    get yaw() { return yaw },
    aim(angle:number,reduced:boolean){
      targetYaw=yaw+Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
      targetPitch=.20
      if(reduced){yaw=targetYaw;pitch=targetPitch}
    },
    turn(horizontal: number, vertical: number, dt: number, reduced: boolean) {
      targetYaw += horizontal
      targetPitch = MathUtils.clamp(targetPitch + vertical, .13, .52)
      yaw = reduced ? targetYaw : MathUtils.damp(yaw, targetYaw, 22, dt)
      pitch = reduced ? targetPitch : MathUtils.damp(pitch, targetPitch, 22, dt)
    },
    update(player: Point, dt: number, reduced: boolean, hasPrint = true, hasDoors = false) {
      x = reduced ? player.x : MathUtils.damp(x, player.x, 11, dt)
      z = reduced ? player.z : MathUtils.damp(z, player.z, 11, dt)
      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      // Frame the whole studio at the entrance, then move closer as the visitor explores.
      const garden=halfWidth===15
      const terrace = garden ? 0 : MathUtils.smoothstep(z, 3.15, 5.85)
      const entry = (1-terrace) * MathUtils.smoothstep(z, -.5, 2.58)
        * (1 - MathUtils.smoothstep(Math.abs(x), 0, 4))
        * MathUtils.smoothstep(cos, .5, 1)
      const clearance = Math.min(
        (halfWidth - Math.sign(sin) * x) / Math.max(.001, Math.abs(sin)),
        (4.5 - Math.sign(cos) * z) / Math.max(.001, Math.abs(cos)),
      )
      const distance = MathUtils.lerp(4.35, 5.65, MathUtils.smoothstep(clearance, 1, 6))
      const desired = garden ? 8.6 : MathUtils.lerp(MathUtils.lerp(distance, 7.42, entry), 4.35, terrace)
      arm = reduced ? desired : MathUtils.damp(arm, desired, 6, dt)
      // Keep the camera below the beams and the feet in frame even at the pitch limits.
      const slope = Math.tan(pitch + feetOffset)
      const reach = Math.min(arm, (garden?8:4.58) / slope)
      camera.position.set(x + sin * reach, reach * slope, z + cos * reach)
      camera.rotation.set(-pitch, yaw, 0, 'YXZ')

      // Offset the portrait crop at the door so the print and visitor share the frame.
      const portrait = Number(hasPrint) * entry * (1-MathUtils.smoothstep(camera.aspect,.58,1))
      const offset = -.29 * portrait * camera.aspect
      const wide = hasDoors && !garden ? entry*MathUtils.smoothstep(camera.aspect,1.05,1.4) : 0
      const zoom = garden ? MathUtils.lerp(.95,.843,MathUtils.smoothstep(camera.aspect,.75,1.2)) : MathUtils.lerp(1,MathUtils.clamp(camera.aspect*1.72,.65,1),portrait) - wide*.17
      const changed = camera.zoom !== zoom
      camera.zoom = zoom
      if (portrait) {
        if (changed || camera.view?.offsetX !== offset || !camera.view.enabled) {
          camera.setViewOffset(camera.aspect,1,offset,0,camera.aspect,1)
        }
      } else if (camera.view?.enabled) camera.clearViewOffset()
      else if (changed) camera.updateProjectionMatrix()
    },
  }
}

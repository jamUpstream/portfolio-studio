import type { Object3D,Vector3 } from 'three'

// Both rigs pivot at the shoulder. The ball rests against the palm, measured
// in arm space, so breathing, turning and the lift move them together.
export function holdBasketball(player:Object3D,center:Vector3,lift:number){
  const arm=player.getObjectByName('Right arm')!
  arm.rotation.set(1.12+.9*lift,0,.30+.09*lift)
  // Roll back across the palm as the arm rises, keeping the fingers underneath.
  const roll=.64*lift
  arm.localToWorld(center.set(.067,-.382-.231*Math.sin(roll),-.006-.231*Math.cos(roll)))
}

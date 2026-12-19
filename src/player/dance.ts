import { MathUtils, Quaternion, Vector3, type Object3D } from 'three'

type Side={s:number,arm:Object3D,leg:Object3D,shin:Object3D,shoe:Object3D}
const down=new Vector3(0,-1,0), up=new Vector3(0,1,0)
const periods=[0,1.3,1.6,.96,1.9,1.12,1.36,1.8,2.2]

/** Both visitors have rigid garment layers on the same shoulder, waist and leg pivots. */
export function createDance(coat:Object3D,head:Object3D,joints:Side[]) {
  const ankle=new Vector3(), knee=new Vector3(), direction=new Vector3()
  const heading=new Quaternion()
  let current=0, elapsed=0

  function segment(node:Object3D,from:Vector3,to:Vector3) {
    direction.subVectors(to,from)
    node.scale.set(1,direction.length()/.385,1)
    node.position.copy(from)
    node.quaternion.setFromUnitVectors(down,direction.normalize()).multiply(heading)
  }

  return function dance(move:number,dt:number,reduced:boolean) {
    const period=periods[move]
    if (!period) {
      if (current) {
        // Restore all axes before handing control back to the stride or seat.
        for(const part of [head,coat]) {
          part.rotation.set(0,0,0,'XYZ')
          part.position.set(0,0,0)
        }
        for(const {s,arm,leg,shin,shoe} of joints) {
          arm.position.set(.244*s,.825,0)
          leg.position.set(.128*s,.485,0)
          shin.position.copy(leg.position)
          shoe.position.set(.128*s,0,0)
          for(const part of [arm,leg,shin,shoe]) part.rotation.set(0,0,0,'XYZ')
        }
        current=0
      }
      return false
    }
    if (current!==move) {
      current=move
      elapsed=0
    }
    elapsed+=dt
    const weight=reduced ? 1 : MathUtils.smoothstep(elapsed,0,.22)
    const t=reduced ? .18 : elapsed%period/period
    const phase=2*Math.PI*t
    const beat=Math.sin(phase), sway=Math.cos(phase), pulse=beat*beat
    const snap=Math.tanh(4*beat), lock=Math.tanh(4*sway)
    let shift=0, sink=.036*pulse, turn=0, lean=0, pitch=0, nod=.08*pulse
    let pivot=0
    switch(move) {
      case 1: // Groove. Rock over the planted foot, letting the shoulders trail.
        shift=.103*beat; lean=-.16*sway; turn=.28*beat; pitch=-.1*pulse
        break
      case 2: // Disco. Diagonal reaches on opposite beats.
        shift=.084*beat; lean=-.25*beat; turn=-.32*beat; sink=.063*(1-pulse)
        break
      case 3: // Shuffle. Alternate front kicks with quick dips.
        shift=-.052*beat; lean=.085*beat; turn=.21*beat; pitch=-.15; sink=.05*(1-pulse)
        break
      case 4: // Wave. Pass a ripple from shoulder to shoulder.
        shift=-.07*sway; lean=.21*beat; turn=.18*sway; nod=.14*sway
        break
      case 5: // Twist. The hips lead, shoulders turn back across them.
        shift=.086*sway; lean=.13*sway; turn=-.63*beat; pitch=-.09
        break
      case 6: // Bounce. Crouch into each beat and reach up on the rebound.
        sink=.12*pulse; pitch=-.31*pulse; lean=.1*beat; nod=.17*pulse
        break
      case 7: // Robot. Ease quickly between angular holds.
        shift=.065*snap; pitch=-.12*(1-lock); lean=.12*lock; turn=.31*snap; nod=.14*lock
        break
      case 8: // Spin. Wind up, pivot over one shoe, settle into a bow.
        pivot=reduced ? 0 : 2*Math.PI*MathUtils.smoothstep(t,.14,.86)
        shift=.08*(1-sway); turn=-.34*beat; pitch=-.18*pulse; lean=.07*beat
        break
    }
    heading.setFromAxisAngle(up,pivot)
    coat.position.set(shift*weight-.128,-sink*weight,0).applyQuaternion(heading)
    coat.position.x+=.128
    coat.position.y+=.46
    coat.rotation.set(pitch*weight,pivot+turn*weight,lean*weight,'YXZ')
    head.position.set(0,.46,0).applyQuaternion(coat.quaternion).add(coat.position)
    head.rotation.set((pitch*.4+nod)*weight,pivot+.64*turn*weight,.7*lean*weight,'YXZ')

    for(const {s,arm,leg,shin,shoe} of joints) {
      const step=Math.max(0,s*beat)**2
      let spread=0, swing=0, lift=0, side=0, forward=0, toe=0
      switch(move) {
        case 1:
          spread=.59+.48*s*sway; swing=.36-.54*s*beat
          lift=.058*Math.max(0,-s*beat)**2; side=lift*1.9
          break
        case 2:
          spread=1.16+1.08*s*beat; swing=.31*sway
          toe=.25*s*step
          break
        case 3:
          spread=.32; swing=.35-.94*s*beat
          lift=.13*step; forward=.23*step; side=.034*step
          break
        case 4:
          spread=1.42+.85*Math.sin(phase+s*1.1); swing=.32*sway
          break
        case 5:
          spread=.65-.5*s*sway; swing=.6+.69*s*beat
          toe=.48*beat; lift=.045*step
          break
        case 6:
          spread=2.22-2*pulse; swing=.82*pulse
          break
        case 7:
          spread=.77+.64*s*lock; swing=.75+.78*s*snap; lift=.075*step
          break
        case 8:
          spread=1.45-.38*sway; swing=.4*s*beat
          if(s<0){lift=.074*(1-sway);forward=-lift}
          break
      }
      arm.position.set(.244*s,.365,0).applyQuaternion(coat.quaternion).add(coat.position)
      arm.rotation.set(swing*weight,0,s*spread*weight,'ZXY')
      arm.quaternion.premultiply(coat.quaternion)
      shoe.position.set(.128*(s-1)+s*side*weight,lift*weight,-forward*weight).applyQuaternion(heading)
      shoe.position.x+=.128
      shoe.rotation.set(0,pivot+toe*weight,0)

      // Solve each knee towards the visitor's front. Shortening the reach
      // bends the knee instead of sinking a supporting shoe through the floor.
      shin.visible=true
      const hip=leg.position.set(.128*s,.025,0).applyQuaternion(heading).add(coat.position)
      ankle.copy(shoe.position).y+=.1
      direction.subVectors(ankle,hip)
      const bend=Math.sqrt(Math.max(0,.385**2-direction.lengthSq()))*.5
      knee.set(0,0,-1).applyQuaternion(heading).projectOnPlane(direction).setLength(bend)
      knee.addScaledVector(direction,.5).add(hip)
      segment(leg,hip,knee)
      segment(shin,knee,ankle)
    }
    return true
  }
}

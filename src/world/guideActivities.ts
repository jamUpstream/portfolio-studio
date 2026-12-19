import { MathUtils, Vector3, type Group, type Object3D, type Scene } from 'three'
import { holdBasketball } from '../player/courtPose.ts'
import { flight, launch, path, type Shot } from '../player/shots.ts'
import type { GuideActivity } from '../player/guideActivities.ts'

type RoomProps={scene:Scene,bowling?:{demo:(time:number)=>void},court?:{ball:Object3D},cafe?:{cup:Object3D}}

// The guide borrows the room's artwork only. Its props have independent
// transforms, and are detached before the room disposes its geometry.
export function createGuideActivities(root:Group,studio:RoomProps){
  const right=root.getObjectByName('Right arm')!,left=root.getObjectByName('Left arm')!
  const hand=new Vector3()
  let source:Object3D|undefined,prop:Object3D|undefined,shot:Shot|undefined
  let playing=false

  function basketball(ball:Object3D,seconds:number,reduced:boolean){
    const release=.72,ground=flight+.42,cycle=release+ground+1.04
    const t=reduced?0:seconds%cycle
    const lift=MathUtils.smoothstep(t,.15,release)
    holdBasketball(root,hand,lift)
    left.rotation.x=1.12*lift
    left.rotation.z=.48*lift
    ball.rotation.set(0,root.rotation.y,0,'YXZ')
    if(t<release){
      shot=undefined
      ball.position.copy(hand)
      return
    }
    shot??=launch(root.position,.5,undefined,hand)
    const elapsed=t-release
    const pos=path(shot,Math.min(elapsed,ground))
    ball.position.set(pos.x,pos.y,pos.z)
    ball.rotation.x=-4*Math.PI*elapsed/(cycle-release)
    const drop=MathUtils.smoothstep(elapsed,.13,.68)
    holdBasketball(root,hand,1-drop)
    left.rotation.x*=1-drop
    left.rotation.z*=1-drop
    // One bounce sends the ball back to the waiting hand for the next shot.
    if(elapsed>ground){
      const duration=cycle-release-ground
      const u=(elapsed-ground)/duration
      ball.position.lerp(hand,u)
      ball.position.y+=4.905*duration*duration*u*(1-u)
    }
  }

  function coffee(cup:Object3D,seconds:number,reduced:boolean){
    const pulse=Math.min(1,Math.max(0,((seconds%4)-.65)/2))
    const sip=reduced?0:Math.sin(Math.PI*pulse)**2
    right.rotation.x=1.26+.85*sip
    right.rotation.z=-.47*sip
    right.localToWorld(cup.position.set(.043,-.382,-.006))
    cup.position.y+=.068
    cup.position.z-=.053
    cup.rotation.set(.58*sip,root.rotation.y,0,'YXZ')
  }

  function releaseControls(){
    if(!playing)return
    // The normal stride animation restores rotations, but not the reach.
    for(const arm of [left,right]){
      arm.position.z=0
      arm.scale.y=1
    }
    playing=false
  }
  function step(activity:GuideActivity|undefined,reduced:boolean){
    const kind=activity?.kind
    const next=kind==='basketball'?studio.court?.ball:kind==='cafe'?studio.cafe?.cup:undefined
    if(source!==next){
      prop?.removeFromParent()
      source=next
      shot=undefined
      prop=source?.clone()
      if(prop){
        prop.name=kind==='basketball'?'Guide basketball':'Guide cup'
        prop.visible=true
        studio.scene.add(prop)
      }
    }
    if(kind!=='arcade')releaseControls()
    studio.bowling?.demo(activity?.kind==='bowling' && !reduced ? activity.seconds : 0)
    if(!activity)return
    const t=activity.seconds
    if(kind==='bowling' && !reduced){
      const phase=t%3.2
      const swing=MathUtils.smoothstep(phase,.25,.76)-MathUtils.smoothstep(phase,.8,1.46)
      right.rotation.x=1.8*swing-.58*(1-MathUtils.smoothstep(phase,.15,.4))
      left.rotation.z=.64*swing
    }
    if(kind==='basketball' && prop)basketball(prop,t,reduced)
    if(kind==='cafe' && prop)coffee(prop,t,reduced)
    if(kind==='arcade'){
      playing=true
      const reach=reduced?1:MathUtils.smoothstep(t,0,.32)
      const steer=reduced?0:Math.sin(4*t)
      const tap=reduced?0:Math.sin(15*t)*Math.cos(3*t)
      for(const arm of [left,right]){
        arm.position.z=-.085*reach
        arm.scale.y=1+.16*reach
      }
      left.rotation.set(2.44*reach,0,(-.32+.13*steer)*reach)
      right.rotation.set((2.24+.12*tap)*reach,0,.08*steer*reach)
    }
  }
  return {step,dispose(){step(undefined,true)}}
}

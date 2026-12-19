import type { Layout } from '../world/layout.ts'
import type { Position } from './collision.ts'
import type { Player } from './presence.ts'
import { cabinetXs,golfTees } from './arcade.ts'

export type GuideActivity={kind:'basketball'|'bowling'|'cinema'|'arcade'|'cafe'|'dance'|'browse',seconds:number,slot:number}

type Stop=Position & {yaw:number,kind:GuideActivity['kind'],slot:number}

export function activityStop(room:Layout,lap:number,reverse:boolean):Stop|undefined {
  // Both passes on a lap use the same cinema chair.
  const side=(lap%2===0 ? 1 : -1)*(reverse && !room.cinema ? -1 : 1)
  let kind:GuideActivity['kind'],slot:number,x:number,z:number,yaw=0
  if(room.trophy)return {kind:'browse',slot:lap%2+1,x:lap%2?-1:1,z:-1.8,yaw:0}
  if(room.golf)return {...golfTees[3]!,kind:'dance',slot:1+lap%8,yaw:Math.PI}
  if(room.bowling){
    kind='bowling'
    slot=lap%2?1:-1
    x=1.36
    z=2.46
    yaw=.51
  }else if(room.arcade){
    kind='arcade'
    slot=lap%cabinetXs.length+1
    x=cabinetXs[slot-1]!
    z=-1.76
  }else if(room.cafe || room.cinema){
    kind=room.cinema?'cinema':'cafe'
    slot=side
    x=side*1.6
    z=2.58
  }else if(room.court){
    kind='basketball'
    slot=side
    x=side*3.5
    z=.1
    yaw=Math.atan2(x,z+2.95)
  }else if(room.party){
    kind='dance'
    slot=1+(lap*2+Number(reverse))%8
    x=side*1.6
    z=-.6
    yaw=Math.PI
  }else return

  return {x,z,yaw,slot,kind}
}

export function occupiedStop(room:Layout,point:Position,activity:Pick<GuideActivity,'slot'|'kind'>,guest:Player){
  if(guest.room!==room.index)return false
  const {slot,kind}=activity
  if(kind==='bowling' && guest.arcade===4)return true
  if((kind==='cafe'||kind==='cinema') && guest.seat===slot || kind==='arcade' && guest.arcade===slot)return true
  return Math.hypot(guest.x-point.x,guest.z-point.z)<1.08
}

// Solo breaks use the same destinations as the shared route. The guide can
// also stop to look at a project or the workshop board between games.
function destination(room:Layout,n:number):Stop|undefined {
  if(room.golf)return {...golfTees[4]!,kind:'dance',slot:1+n%8,yaw:Math.PI}
  if(room.workshop)return {kind:'browse',x:n%2?-1:1,z:-2.28,yaw:0,slot:0}
  if(room.desks.length){
    const desk=room.desks[n%room.desks.length]!
    // Side desks face the door lane. Stop just inside it and turn to the screen.
    const x=Math.max(-3.54,Math.min(3.54,desk.x))
    return {x,z:desk.approach.z,yaw:Math.atan2(x-desk.x,1.35),kind:'browse',slot:desk.number}
  }
  return activityStop(room,n,false)
}

export function soloBreaks(){
  let waiting=2.8,visit:Stop|undefined,elapsed=0,playing=0,next=0
  function reset(delay=2.8){
    waiting=delay
    visit=undefined
    elapsed=playing=0
  }
  function plan(room:Layout,guest:Player,dt:number){
    if(visit){
      elapsed+=dt
      if(occupiedStop(room,visit,visit,guest) || playing>=7 || elapsed>12)reset(7)
    }else if((waiting-=dt)<=0){
      for(let i=0;i<Math.max(3,room.desks.length);i++){
        const spot=destination(room,next++)
        if(spot && !occupiedStop(room,spot,spot,guest)){
          visit=spot
          break
        }
      }
      if(!visit)reset(4)
    }
    return visit
  }
  function perform(dt:number):GuideActivity|undefined{
    if(!visit)return
    playing+=dt
    return {kind:visit.kind,slot:visit.slot,seconds:playing}
  }
  return {plan,perform,reset}
}

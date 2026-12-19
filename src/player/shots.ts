import type { Position } from './collision.ts'

export const spots=[{x:0,z:1.7},{x:-3.5,z:.1},{x:3.5,z:.1}]
export function nearSpot(p:Position) {
  return spots.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<=.95)
}

// The meter takes 1.2 seconds to cross, then reflects without a jump.
export const aimLevel=(seconds:number)=>1-Math.abs(seconds%2.4/1.2-1)
export const flight=1.16
const gravity=9.81, rim=2.65, hoopZ=-2.95, floor=.164
type Release=Position & {y:number}
const standard={center:.5,width:.24}
function target(streak:number,seconds:number,reduced:boolean){
  if(streak<2)return standard
  // Give the player a regular breather even on very long streaks.
  const phase=(streak-2)%4
  if(phase===3)return standard
  if(phase===0)return {center:.5,width:.18}
  const drift=reduced?.17:.22*Math.sin(seconds*1.8)
  return phase===1 ? {center:.5+drift,width:.22} : {center:.5-drift,width:.16}
}
export function launch(p:Position,level:number,zone=standard,release?:Release) {
  const yaw=Math.atan2(p.x,p.z-hoopZ)
  const delta=level-zone.center
  const made=Math.abs(delta)<=zone.width/2+Number.EPSILON
  return {x:release?.x??(p.x-.35*Math.sin(yaw)+.39*Math.cos(yaw)),y:release?.y??1.28,
    z:release?.z??(p.z-.35*Math.cos(yaw)-.39*Math.sin(yaw)),
    offset:made?0:Math.sign(delta)*.34,made}
}
export type Shot=ReturnType<typeof launch>

// Ballistic arc through the rim. After contact, a miss kicks sideways
// off the iron and a basket drops through the net with less lateral speed.
export function path(s:Shot,t:number) {
  const start=s.y
  const contact=rim+(s.made?0:.17)
  const vy=(contact-start)/flight+gravity*flight/2
  if(t<flight)return {
    x:s.x+(s.offset-s.x)*t/flight,z:s.z+(hoopZ-s.z)*t/flight,
    y:start+vy*t-gravity*t*t/2,
  }
  const speed=s.made?-4:1.65
  const hit=(speed+Math.sqrt(speed*speed+2*gravity*(contact-floor)))/gravity
  const elapsed=t-flight, bounce=Math.max(0,elapsed-hit)
  return {x:s.offset+(s.made?-.13*s.x:s.offset*5)*elapsed,
    z:hoopZ+(s.made?.12:1.3)*elapsed+bounce*.8,
    y:elapsed<hit?contact+speed*elapsed-gravity*elapsed*elapsed/2:
      floor+Math.max(0,(gravity*hit-speed)*.46*bounce-gravity*bounce*bounce/2)}
}

export function practice(best:number,reduced=false) {
  let streak=0, aim:number|undefined, shot:Shot|undefined, elapsed=0, result:'made'|'early'|'late'|undefined
  const level=()=>aimLevel(aim??0)
  const zone=()=>target(streak,aim??0,reduced)
  return {
    get zone(){return zone()},
    get level(){return level()}, get shot(){return shot},get elapsed(){return elapsed},
    get streak(){return streak},get best(){return best},get result(){return result},
    get aiming(){return aim!==undefined},
    press(p:Position,release?:Release){
      if(shot||!nearSpot(p))return
      if(aim===undefined){
        result=undefined
        aim=0
        return
      }
      shot=launch(p,level(),zone(),release)
      elapsed=0
      aim=undefined
    },
    cancel(){aim=undefined},
    step(dt:number){
      if(aim!==undefined)aim+=dt
      if(!shot)return
      elapsed+=dt
      if(elapsed>=flight && !result){
        streak=shot.made?streak+1:0
        best=Math.max(streak,best)
        result=shot.made?'made':shot.offset<0?'early':'late'
        return result
      }
      if(elapsed>=2.2)shot=undefined
    },
  }
}

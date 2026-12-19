import type { Position } from './collision.ts'

export const spots=[{x:0,z:1.7},{x:-3.5,z:.1},{x:3.5,z:.1}]
export function nearSpot(p:Position) {
  return spots.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<=.95)
}

// The meter takes 1.2 seconds to cross, then reflects without a jump.
export const aimLevel=(seconds:number)=>1-Math.abs(seconds%2.4/1.2-1)
export const flight=1.16
const gravity=9.81, rim=2.65, hoopZ=-2.95, floor=.164
export function launch(p:Position,level:number) {
  const yaw=Math.atan2(p.x,p.z-hoopZ)
  const made=Math.abs(level-.5)<=.12
  return {x:p.x-.35*Math.sin(yaw)+.39*Math.cos(yaw),z:p.z-.35*Math.cos(yaw)-.39*Math.sin(yaw),
    offset:made?0:Math.sign(level-.5)*.34,made}
}
export type Shot=ReturnType<typeof launch>

// Ballistic arc through the rim. After contact, a miss kicks sideways
// off the iron and a basket drops through the net with less lateral speed.
export function path(s:Shot,t:number) {
  const start=1.28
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

export function practice(best:number) {
  let streak=0, aim:number|undefined, shot:Shot|undefined, elapsed=0, result:'made'|'early'|'late'|undefined
  const level=()=>aimLevel(aim??0)
  return {
    get level(){return level()}, get shot(){return shot},get elapsed(){return elapsed},
    get streak(){return streak},get best(){return best},get result(){return result},
    get aiming(){return aim!==undefined},
    press(p:Position){
      if(shot||!nearSpot(p))return
      if(aim===undefined){
        result=undefined
        aim=0
        return
      }
      shot=launch(p,level())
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

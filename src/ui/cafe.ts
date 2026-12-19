import { Vector3 } from 'three'
import { cafeCopy } from '../data/content.ts'
import { atCounter } from '../player/coffee.ts'
import type { createWalk } from '../player/walk.ts'
import type { createStudio } from '../world/studio.ts'
import { element } from './projectPanel.ts'
import './cafe.css'

export function bindCafe(controls:HTMLElement,studio:ReturnType<typeof createStudio>,walk:ReturnType<typeof createWalk>){
  const label=element('span',cafeCopy.counter,'coffee-bar')
  const tip=element('div',cafeCopy.tip,'coffee-tip')
  tip.setAttribute('role','status')
  label.hidden=tip.hidden=true
  controls.append(label,tip)
  const player=walk.root
  const point=new Vector3()
  let current:typeof studio.cafe,carrying=false,notice=0,seated=0
  function action(){
    if(!current||current!==studio.cafe||walk.move||!atCounter(studio.layout!.index,player.position))return
    return carrying?'returnCup' as const:'coffee' as const
  }
  function press(){
    if(!action())return
    carrying=!carrying
    notice=carrying?3:0
  }
  function step(dt:number,reduced:boolean){
    const art=studio.cafe
    if(art!==current){
      current=art
      carrying=false
      notice=seated=0
      label.hidden=tip.hidden=true
    }
    if(!art)return
    notice=Math.max(0,notice-dt)
    tip.hidden=notice<=0||!!walk.seatSide
    point.set(-3.15,2.14,-1.89).project(studio.camera)
    label.hidden=carrying||!!action()||!art.bar.visible||Math.abs(point.z)>1||
      Math.abs(point.x)*innerWidth>innerWidth-125||point.y>1-270/innerHeight||point.y<-.52
    if(!label.hidden){
      label.style.left=50*(1+point.x)+'%'
      label.style.top=50*(1-point.y)+'%'
    }
    const cup=art.cup
    cup.visible=carrying&&!walk.move
    if(!cup.visible)return
    seated=walk.seatSide?seated+dt:0
    const pulse=Math.min(1,Math.max(0,((seated%6)-.65)/1.9))
    const sip=reduced?0:Math.sin(Math.PI*pulse)**2
    const arm=player.getObjectByName('Right arm')!
    arm.rotation.x=1.26+.85*sip
    arm.rotation.y=.42*sip
    point.set(.32-.2*sip,arm.position.y-.365*Math.cos(arm.rotation.x)+.065,-.365*Math.sin(arm.rotation.x)-.052)
    player.localToWorld(point)
    cup.position.copy(point)
    cup.rotation.set(.58*sip,player.rotation.y,0,'YXZ')
  }
  return {action,press,step,dispose(){label.remove();tip.remove()}}
}

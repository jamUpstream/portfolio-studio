import { MathUtils, Vector3, type PerspectiveCamera, type Scene } from 'three'
import { createGuideActivities } from './guideActivities.ts'
import type { GuideActivity } from '../player/guideActivities.ts'
import { seatHeight } from '../player/seating.ts'
import { cafeId, chatCopy, guideCopy } from '../data/content.ts'
import type { Look } from '../player/look.ts'
import type { createVisitor } from '../player/visitor.ts'
import { contactShadow } from '../player/walk.ts'
import { element } from '../ui/projectPanel.ts'
import { disposeModels } from './studio.ts'

type Pose={x:number,z:number,yaw:number,speed:number,activity?:GuideActivity}

// The guide illustrates a shared turn without occupying a player or seat slot.
export function createGuide(scene:Scene,camera:PerspectiveCamera,controls:HTMLElement,
  make:(look:Look)=>ReturnType<typeof createVisitor>,toggle?:()=>void,
  studio:Parameters<typeof createGuideActivities>[1]={scene}) {
  const label=element('button',guideCopy.name)
  label.id='studio-guide'
  const bubble=element('button')
  const line=element('span',guideCopy.greeting), by=element('small',guideCopy.automatic)
  bubble.id='guide-welcome'
  bubble.append(line,by)
  let speech='', until=0
  label.onclick=bubble.onclick=toggle??null
  label.hidden=bubble.hidden=true
  const announcement=element('div','','visually-hidden')
  announcement.setAttribute('role','status')
  controls.append(label,bubble,announcement)

  function dress(look:Look) {
    const {root,animate}=make(look)
    root.name='Studio guide'
    const shadow=contactShadow()
    root.add(shadow)
    scene.add(root)
    return {root,animate,shadow,activities:createGuideActivities(root,studio),look,arm:root.getObjectByName('Right arm')}
  }
  let rig:ReturnType<typeof dress>|undefined
  const point=new Vector3()
  let seated=0,chairX=0
  let elapsed=0,checkIn=0,offset=0
  let lastX=NaN,lastY=NaN
  function project(welcome:boolean,dt:number) {
    const {clientWidth:w,clientHeight:h}=document.documentElement
    point.y+=1.81-.34*seated
    point.project(camera)
    const x=Math.round((1+point.x)*w/2)
    const y=Math.round((1-point.y)*h/2)
    if (point.z<0 || point.z>1 || x<0 || x>w || y<62 || y>h-55) {
      if (!label.hidden) label.hidden=bubble.hidden=true
      checkIn=0
      return
    }
    const half=welcome ? (speech ? 121 : 98) : 78
    const height=welcome ? (speech ? 142 : 100) : 34
    const bottom=Math.max(62+height,y)
    const center=(shift:number)=>MathUtils.clamp(x+shift,half+6,w-half-6)
    // Anchor to the avatar every frame, but sample nearby HUD boxes sparingly.
    // A guest name or a project button takes priority over the guide.
    checkIn-=dt
    if (checkIn<=0 || welcome===bubble.hidden) {
      checkIn=.12
      const hud=controls.querySelectorAll('#people > :not([hidden]),.desk-label:not([hidden]),#stations button:enabled,#live-status:not([hidden]),#rooms')
      const boxes=Array.from(hud,node=>node.getBoundingClientRect()).filter(r=>
        r.width && r.bottom>bottom-height-3 && r.top<bottom+3)
      offset=[0,-half-50,half+50].find(shift=>
        boxes.every(r=>r.right<center(shift)-half || r.left>center(shift)+half)) ?? 0
    }
    const left=center(offset)
    if (!label.hidden && bubble.hidden!==welcome && left===lastX && bottom===lastY) return
    lastX=left
    lastY=bottom
    if (label.hidden) label.hidden=false
    if (bubble.hidden===welcome) bubble.hidden=!welcome
    label.style.transform='translate('+left+'px,'+bottom+'px) translate(-50%,-100%)'
    if (welcome) bubble.style.transform='translate('+left+'px,'+(bottom-39)+'px) translate(-50%,-100%)'
  }

  function step(look:Look,pose:Pose,welcome:boolean,dt:number,reduced:boolean,move=0) {
    if (!rig || (rig.look!==look && JSON.stringify(look)!==JSON.stringify(rig.look))) {
      if (rig) {
        rig.activities.dispose()
        rig.root.removeFromParent()
        disposeModels(rig.root)
      }
      rig=dress(look)
    }
    rig.look=look
    const {root,animate,arm}=rig
    const {x,z,yaw,speed,activity}=pose
    const sitting=activity?.kind==='cafe'||activity?.kind==='cinema'
    if(sitting)chairX=x
    seated=reduced?Number(sitting):MathUtils.clamp(seated+(sitting?1:-1)*dt/.38,0,1)
    const blend=MathUtils.smoothstep(seated,0,1)
    root.position.set(MathUtils.lerp(x,chairX,blend),0,MathUtils.lerp(z,3.4,blend*blend))
    root.rotation.y=blend ? Math.atan2(Math.sin(yaw),Math.cos(yaw))*(1-blend) : yaw
    rig.shadow.visible=blend<.5
    const dance=activity ? activity.kind==='dance' && !reduced ? activity.slot : 0 : move
    animate(dt,speed*dt,reduced,0,0,blend,dance,seatHeight(cafeId))
    rig.activities.step(activity,reduced)
    if (welcome && !elapsed) announcement.textContent=guideCopy.name+'. '+guideCopy.automatic+'. '+guideCopy.greeting
    if (!welcome && elapsed) announcement.textContent=''
    elapsed=welcome ? elapsed+dt : 0
    // Both rigs pivot their arms at the shoulder. Lift, wave twice and
    // ease back into the ordinary walking pose produced by animate().
    if (arm && welcome && !reduced && elapsed<2.2) {
      const lift=MathUtils.smoothstep(elapsed,0,.48)*(1-MathUtils.smoothstep(elapsed,1.72,2.2))
      arm.rotation.z+=lift*(2.3+.28*Math.sin((elapsed-.48)*10))
      arm.rotation.x-=lift*.38
    }
    const data=label.dataset
    if(activity && data.activity!==activity.kind)data.activity=activity.kind
    if(!activity && data.activity)delete data.activity
    const sx=root.position.x.toFixed(2),sz=root.position.z.toFixed(2),sy=root.rotation.y.toFixed(2)
    if (data.worldX!==sx) data.worldX=sx
    if (data.worldZ!==sz) data.worldZ=sz
    if (data.yaw!==sy) data.yaw=sy
    point.copy(root.position)
    if (speech && performance.now()>=until) say('')
    project(welcome || !!speech,dt)
  }

  function say(text:string) {
    speech=text
    until=performance.now()+6500
    line.textContent=text || guideCopy.greeting
    by.textContent=text ? chatCopy.automatic : guideCopy.automatic
  }

  function state(paused:boolean,near:boolean,roaming:boolean) {
    if (label.dataset.paused!==String(paused)) {
      label.dataset.paused=String(paused)
      for(const button of [label,bubble]) {
        button.title=paused ? guideCopy.resume : guideCopy.pause
        button.setAttribute('aria-description',button.title)
      }
    }
    const mode=roaming?'roam':'follow'
    if (label.dataset.mode!==mode) label.dataset.mode=mode
    if (label.dataset.near!==String(near)) {
      label.dataset.near=String(near)
      if (near) label.setAttribute('aria-keyshortcuts','E')
      else label.removeAttribute('aria-keyshortcuts')
    }
  }
  function hide() {
    if (!rig) return
    rig.activities.dispose()
    seated=0
    delete label.dataset.activity
    rig.root.removeFromParent()
    disposeModels(rig.root)
    rig=undefined
    elapsed=checkIn=0
    label.hidden=bubble.hidden=true
    announcement.textContent=''
  }
  return {step,hide,state,say,dispose() {
    hide()
    label.remove()
    bubble.remove()
    announcement.remove()
  }}
}

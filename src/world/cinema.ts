import { CanvasTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Vector3 } from 'three'
import { cinemaCopy } from '../data/content.ts'
import { joinery } from './desks.ts'
import { cinemaArt } from './cinemaArt.ts'
import { drawFilm, filmDuration } from './cinemaFilm.ts'

function auditorium(root:Group){
  const plum=0x381f32, mahogany=0x512636, gold=0xb97e3b
  const walls:Group[]=[]
  for(const side of [-1,1,0]){
    const wall=new Group()
    const span=side?9:12
    wall.position.set(side*6,0,side?0:4.5)
    wall.rotation.y=side?-side*Math.PI/2:Math.PI
    const panel=joinery(),glow=joinery()
    panel.box(0,2.8,-.1,span,5.6,.2,plum)
    panel.box(0,.54,0,span,1.08,.06,mahogany)
    for(const y of [.15,1,1.1,4.52,4.66])panel.box(0,y,.04,span,.045,.055,gold)
    for(let i=0;i<span/1.5;i++){
      const x=-span/2+.75+1.5*i
      if(side===1 && Math.abs(x-.86)<1.53)continue
      panel.box(x,2.8,0,1.38,3.28,.09,mahogany,.04)
      for(const d of [-1,1])panel.box(x+.58*d,2.8,.06,.027,3.04,.02,gold)
      if(i%2===0){
        panel.box(x,2.76,.1,.45,.45,.11,gold,.02,Math.PI/4)
        glow.box(x,2.79,.18,.18,.72,.12,0xffdb86,.045)
        for(const d of [-1,1])glow.box(x+.136*d,2.79,.17,.056,.48,.1,0xffab55,.02)
      }
    }
    const bulbs=glow.finish()
    bulbs.material.dispose()
    wall.add(panel.finish(),new Mesh(bulbs.geometry,new MeshBasicMaterial({vertexColors:true})))
    root.add(wall)
    walls.push(wall)
  }
  const carpet=joinery()
  carpet.box(0,0,0,32,.018,28,0x341b32)
  carpet.box(0,.01,.45,2.02,.006,8.1,0x752336)
  for(const sign of [-1,1]){
    for(const x of [.9,1,5.64])carpet.box(sign*x,.015,0,.025,.006,9,gold)
    for(let j=0;j<16;j++){
      carpet.box(sign*.78,.015,j*.5-3.5,.062,.062,.062,0xb67a44,0,Math.PI/4)
    }
  }
  const floor=carpet.finish()
  floor.castShadow=false
  root.add(floor)
  const ceiling=joinery()
  ceiling.box(0,5.36,0,12.25,.24,9.3,0x281928)
  ceiling.box(0,2.66,-4.55,12.2,5.32,.19,plum)
  for(let i=-3;i<=3;i++)ceiling.box(0,5.16,i*1.32,12,.2,.14,mahogany)
  const roof=ceiling.finish()
  root.add(roof)
  return (eye:Vector3)=>{
    walls[0]!.visible=eye.x> -5.76
    walls[1]!.visible=eye.x<5.76
    walls[2]!.visible=eye.z<4.25
    roof.visible=eye.y<5 && eye.z> -4.2
  }
}

export function createCinema(room:Group){
  const root=new Group()
  root.name=cinemaCopy.name
  room.add(root)
  const walls=auditorium(root)
  void cinemaArt(root)
  const canvas=document.createElement('canvas')
  canvas.width=960
  canvas.height=540
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',cinemaCopy.description)
  const ctx=canvas.getContext('2d')!
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.generateMipmaps=false
  map.minFilter=LinearFilter
  const screen=new Mesh(new PlaneGeometry(6.4,3.6),new MeshBasicMaterial({map,toneMapped:false}))
  screen.name=cinemaCopy.activity
  screen.position.set(0,2.46,-3.86)
  root.add(screen)
  let frame=-1
  function show(seconds:number){
    const next=Math.floor(seconds*18)
    if(next===frame)return
    frame=next
    drawFilm(ctx,next/18)
    map.needsUpdate=true
  }
  const liveTime=()=>Date.now()/1000%filmDuration
  function animate(reduced:boolean){show(reduced?24:liveTime())}
  function cutaway(eye:Vector3,visitor?:Vector3){
    walls(eye)
    screen.visible=eye.z> -3.1
    for(const part of root.children){
      if(part.name==='Cinema stage')part.visible=screen.visible
      if(part.name==='Cinema chair'){
        const t=visitor && eye.z>3.18 && visitor.z<3.18 ? (3.64-visitor.z)/(eye.z-visitor.z) : 0
        part.visible=!visitor || !t || Math.abs(visitor.x+(eye.x-visitor.x)*t-part.position.x)>.9
      }
    }
  }
  return {canvas,show,animate,cutaway,liveTime,duration:filmDuration}
}

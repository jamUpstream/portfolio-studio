import { AdditiveBlending, Box3, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Ray, SRGBColorSpace, Vector3 } from 'three'
import { galleryCopy as copy } from '../data/content.ts'
import type { Plaques } from '../ui/trophies.ts'
import type { Layout } from './layout.ts'
import { joinery } from './desks.ts'
import { trophyArt } from './trophyArt.ts'

// Keep the lettering independent of the Blender kit so every plaque can change.
function plate(parent:Group,x:number,y:number,w:number,h:number,background:string){
  const canvas=document.createElement('canvas')
  const width=canvas.width=Math.round(w*320),height=canvas.height=Math.round(h*320)
  const ctx=canvas.getContext('2d')!
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  const panel=new Mesh(new PlaneGeometry(w,h),new MeshBasicMaterial({map}))
  panel.position.set(x,y,.552)
  parent.add(panel)
  let last=''
  return (...lines:string[])=>{
    const text=lines.join('\n')
    if(last===text)return
    last=text
    panel.name=text
    ctx.fillStyle=background
    ctx.fillRect(0,0,width,height)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    const row=height/lines.length
    for(const [i,line] of lines.entries()){
      ctx.fillStyle=i===0?'#ffda86':'#fff8e6'
      ctx.font='700 '+Math.round(row*(lines.length===1?.62:.81))+'px Schibsted, sans-serif'
      ctx.fillText(line,width/2,row*(i+.51),width-16)
    }
    map.needsUpdate=true
  }
}

export async function createGallery(parent:Group,layout:Layout,valid:()=>boolean){
  const {Records,Personal,Milestones}=await trophyArt()
  if(!valid())return
  const root=new Group()
  root.name=copy.name
  parent.add(root)
  const groups={records:Records,personal:Personal,milestones:Milestones}
  const cases=layout.cases.map(({x,z,section})=>{
    const group=groups[section]
    group.position.set(x,0,z)
    root.add(group)
    const main=section==='records'
    const frame=joinery(),width=main?3.72:2.28,height=main?.64:.45
    const y=2.34+height/2
    frame.box(0,y,.39,width+.12,height+.08,.23,0x6a3723,.035)
    frame.box(0,y,.515,width+.035,height,.05,0xffc366,.018)
    group.add(frame.finish())
    // One light wash per cabinet, without extra lights in the render loop.
    const light=document.createElement('canvas')
    light.width=256
    light.height=96
    const ctx=light.getContext('2d')!
    const count=main?5:1
    ctx.scale(256/count,96)
    for(let i=0;i<count;i++){
      const glow=ctx.createRadialGradient(i+.5,.01,.015,i+.5,.01,.51)
      glow.addColorStop(0,'#ffe8a4bb')
      glow.addColorStop(.32,'#ffba5044')
      glow.addColorStop(1,'#ffb93b00')
      ctx.fillStyle=glow
      ctx.fillRect(i,0,1,1)
    }
    const wash=new Mesh(new PlaneGeometry(main?6.2:2.1,1.25),new MeshBasicMaterial({
      map:new CanvasTexture(light),transparent:true,blending:AdditiveBlending,depthWrite:false,
    }))
    wash.position.set(0,1.53,.48)
    group.add(wash)
    plate(group,0,y,width-.04,height-.06,main?'#153338':section==='personal'?'#642c38':'#154a42')(copy[section])
    const bounds=new Box3(new Vector3(x- (main?3.2:1.2),0,z-.54),new Vector3(x+(main?3.2:1.2),2.98,z+.56))
    return {group,bounds}
  })
  const records=Array.from({length:5},(_,i)=>plate(Records,(i-2)*1.24,.53,1.09,.44,'#152e35'))
  const personal=plate(Personal,0,.53,1.94,.44,'#512732')
  const milestones=plate(Milestones,0,.53,1.94,.44,'#103d36')
  const ray=new Ray(),hit=new Vector3()
  return {
    paint({records:rows,personal:bests}:Plaques){
      rows.forEach(({title,name,value},i)=>records[i]!(title,name,value))
      personal(copy.local,bests.filter(b=>b.value!=='—').length+' / '+bests.length)
    },
    totals(visits?:number,hearts?:number){
      milestones(copy.visits+'   '+(visits?.toLocaleString('en-US')??'—'),copy.hearts+'   '+(hearts?.toLocaleString('en-US')??'—'))
    },
    cutaway(eye:Vector3,visitor?:Vector3){
      if(!visitor)return
      ray.origin.copy(visitor).setY(.86)
      ray.direction.subVectors(eye,ray.origin).normalize()
      for(const {group,bounds} of cases){
        group.visible=!ray.intersectBox(bounds,hit) || hit.distanceTo(ray.origin)>eye.distanceTo(ray.origin)
      }
    },
  }
}

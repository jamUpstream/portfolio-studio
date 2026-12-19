import { CanvasTexture,Group,Mesh,MeshBasicMaterial,MeshLambertMaterial,PlaneGeometry,SRGBColorSpace,type Vector3 } from 'three'
import { arcadeCopy } from '../data/content.ts'
import { cabinetXs } from '../player/arcade.ts'
import { joinery } from './desks.ts'
import { arcadeArt } from './arcadeArt.ts'

const colors=['#74ffcf','#ff927b','#c6a4ff']
const ink='#151328',cream='#fff5cf'
function panel(parent:Group,w:number,h:number,x:number,y:number,z:number,pixels:number){
  const canvas=document.createElement('canvas')
  canvas.width=pixels
  canvas.height=Math.round(pixels*h/w)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  const material=y<.01?new MeshLambertMaterial({map}):new MeshBasicMaterial({map})
  const mesh=new Mesh(new PlaneGeometry(w,h),material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return {ctx:canvas.getContext('2d')!,map,mesh}
}
function marquee(parent:Group,x:number,i:number){
  const sign=i<0, tint=colors[i]??cream
  const {ctx:c}=sign?panel(parent,2.28,.46,0,3.431,-3.1,700):panel(parent,1.56,.36,x,2.795,-2.195,624)
  const {width:w,height:h}=c.canvas
  c.fillStyle=ink
  c.fillRect(0,0,w,h)
  c.strokeStyle=tint
  c.lineWidth=5
  c.beginPath()
  c.roundRect(7,7,w-14,h-14,18)
  c.stroke()
  c.font='900 '+(sign?94:71)+'px sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  const title=(sign?arcadeCopy.sign:arcadeCopy.games[i]!.title).toUpperCase()
  c.fillStyle='#85345c'
  c.fillText(title,w/2,h/2+10,w-132)
  c.fillStyle=tint
  c.fillText(title,w/2,h/2+3,w-132)
  for(const a of [40,w-40])for(let j=0;j<3;j++){
    c.fillStyle=colors[j]!
    c.fillRect(a-6,h/2-26+20*j,12,12)
  }
}

function screen(parent:Group,x:number,i:number){
  const {ctx:c,map}=panel(parent,1.38,1,x,1.84,-2.305,138)
  map.generateMipmaps=false
  const sky=c.createLinearGradient(0,0,0,100)
  sky.addColorStop(0,ink)
  sky.addColorStop(1,'#463265')
  function rect(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color
    c.fillRect(Math.round(x),Math.round(y),w,h)
  }
  return (t:number)=>{
    c.fillStyle=sky
    c.fillRect(0,0,138,100)
    for(let j=0;j<28;j++)rect((j*47)%137,(j*37+t*10)%100,1,1,cream)
    if(i===0){
      const axis=69+34*Math.sin(t*2)
      for(let j=0;j<6;j++){
        const x=(j*43+10)%125,y=(j*31+t*25)%110-9
        rect(x,y,11,7,'#ff6778')
        rect(x+2,y+1,7,2,cream)
      }
      for(let j=0;j<5;j++)rect(axis-2*j,64+4*j,4*j+3,4,colors[0]!)
      rect(axis-2,72,6,8,ink)
      rect(axis-1,84,4,4+Math.round(3*Math.sin(13*t)),colors[1]!)
    }else if(i===1){
      for(let j=0;j<7;j++){
        const x=31+3*j+(j===6?30*Math.sin(t*3):0),y=86-j*12
        rect(x+3,y+3,76-6*j,10,ink)
        rect(x,y,76-6*j,10,colors[(7-j)%3]!)
        rect(x+2,y+1,72-6*j,2,cream)
      }
    }else{
      for(let j=0;j<12;j++){
        const x=13+(j%4)*29,y=6+Math.floor(j/4)*30
        const up=(j+Math.floor(t))%6<2
        rect(x,y,24,26,up?cream:colors[2]!)
        rect(x+2,y+2,20,22,up?colors[j%3]!:'#63489a')
        c.fillStyle=up?ink:cream
        c.font='bold 16px sans-serif'
        c.textAlign='center'
        c.fillText(up?['♥','★','♦'][j%3]!:'?',x+12,y+19)
      }
    }
    map.needsUpdate=true
  }
}

export function createArcade(room:Group,art=arcadeArt()){
  const root=new Group()
  root.name=arcadeCopy.name
  root.add(art)
  const trim=art.getObjectByName('Neon')
  if(trim instanceof Mesh){
    trim.material.dispose()
    trim.material=new MeshBasicMaterial({vertexColors:true})
  }
  const faces=cabinetXs.map((x,i)=>{
    const face=new Group()
    root.add(face)
    marquee(face,x,i)
    return {face,draw:screen(face,x,i),body:art.getObjectByName(['Rush','Stack','Memory'][i]!)!}
  })
  const mount=joinery()
  mount.box(0,3.431,-3.18,2.36,.53,.14,0x462b2b,.035)
  for(const side of [-1,1])mount.box(side*.71,3.12,-3.17,.072,.27,.08,0x473237)
  root.add(mount.finish())
  marquee(root,0,-1)
  const {ctx:c,mesh}=panel(root,9.8,5.5,0,.009,.52,980)
  mesh.rotation.x=-Math.PI/2
  c.fillStyle='#312d46'
  c.fillRect(0,0,980,550)
  for(let j=0;j<500;j++){
    c.fillStyle=['#504364','#4b415e','#413959'][j%3]!
    c.fillRect((j*149)%980,(j*233)%550,6,3)
  }
  for(let i=0;i<3;i++){
    c.lineWidth=3
    c.strokeStyle=['#709f91','#be8178','#9883b0'][i]!
    c.strokeRect(12+i*8,12+i*8,956-16*i,526-16*i)
    const x=150+i*340
    for(let j=0;j<3;j++){
      c.beginPath()
      c.moveTo(x-12,98-j*12)
      c.lineTo(x,90-j*12)
      c.lineTo(x+12,98-j*12)
      c.stroke()
    }
  }
  mesh.receiveShadow=true
  room.add(root)
  let time=0,frame=0
  for(const f of faces)f.draw(0)
  return {
    animate(dt:number,reduced:boolean){
      if(reduced)return
      time+=dt
      if(Math.floor(time*10)===frame)return
      frame=Math.floor(time*10)
      for(const f of faces)f.draw(time)
    },
    cutaway(eye:Vector3){
      for(const f of faces)f.body.visible=f.face.visible=eye.z> -2.2
      const decor=art.getObjectByName('Decor')!
      decor.visible=eye.z<2.55 || Math.abs(eye.x)<3.3
      if(trim)trim.visible=faces[0]!.body.visible && decor.visible
    }
  }
}

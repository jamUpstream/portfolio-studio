import { Box3, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Ray, SRGBColorSpace, Vector3 } from 'three'
import { workshopCopy, type Project } from '../data/content.ts'
import { blank, inks, papers, type Note } from '../player/notes.ts'
import { createDisplay } from './desks.ts'
import { workshopArt } from './workshopArt.ts'

// Clear cork between notes lets the original board material show through.
function pinboard(){
  const canvas=document.createElement('canvas')
  canvas.width=1200
  canvas.height=636
  const c=canvas.getContext('2d')!
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  const face=new Mesh(new PlaneGeometry(4,2.12),new MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  face.name='Pins'
  face.position.set(0,2.1,-3.465)
  function pin(x:number,y:number){
    c.fillStyle='#743f31'
    c.beginPath();c.arc(x,y+5,13,0,2*Math.PI);c.fill()
    c.fillStyle='#d65d41'
    c.beginPath();c.arc(x,y,13,0,2*Math.PI);c.fill()
    c.fillStyle='#ffa373'
    c.beginPath();c.arc(x-4,y-4,4,0,2*Math.PI);c.fill()
  }
  function paint(notes:Note[]){
    c.clearRect(0,0,1200,636)
    c.textAlign='center'
    c.fillStyle='#314c42'
    c.beginPath();c.roundRect(250,7,700,111,15);c.fill()
    c.font='bold 66px Schibsted, sans-serif'
    c.fillStyle='#ffefcd'
    c.fillText(workshopCopy.title,600,84,598)
    pin(280,54);pin(920,54)
    for(let i=0;i<6;i++){
      const note=notes[i]
      c.save()
      c.translate(185+415*(i%3),253+245*Math.floor(i/3))
      c.rotate([-.065,.043,-.04,.05,-.055,.071][i]!)
      c.fillStyle='#56351655';c.fillRect(-155,-91,320,204)
      c.fillStyle=papers[note?.paper??[1,0,2,3,2,1][i]!]!
      c.fillRect(-160,-102,320,204)
      if(!note){
        // Decorative studies, never attributed to a visitor.
        c.fillStyle=['#38715c','#d58432','#af4737','#325c80','#a35540','#38715c'][i]!
        c.font='bold 128px sans-serif'
        c.fillText(['✿','☀','♥','✈','♫','✎'][i]!,0,51)
      }else if(note.drawing!==blank){
        for(let j=0;j<160;j++){
          const ink=Number(note.drawing[j])
          if(!ink)continue
          c.fillStyle=inks[ink]!
          c.fillRect((j%16-8)*16,Math.floor(j/16)*16-76,16,16)
        }
      }else{
        const text=Array.from(note.body.replace(/\s+/g,' '))
        c.font='bold 34px Schibsted,sans-serif'
        c.fillStyle='#392f27'
        for(let j=0;j<3;j++)c.fillText(text.slice(j*14,j*14+14).join('')+(j===2&&text.length>42?'…':''),0,-28+j*45,280)
      }
      pin(0,-86)
      c.restore()
    }
    map.needsUpdate=true
  }
  return {face,paint}
}

export function createWorkshop(room:Group,art=workshopArt()){
  art.name=workshopCopy.name
  const board=art.getObjectByName('Board')!
  const {face,paint}=pinboard()
  board.add(face)
  room.add(art)
  const props=['Board','LeftBench','RightBench','Supplies'].map(name=>{
    const mesh=art.getObjectByName(name)!
    const box=new Box3().setFromObject(mesh)
    if(name!=='Supplies')return {mesh,boxes:[box]}
    // Both supply carts share one draw, but the center aisle is empty.
    const left=box.clone(),right=box.clone()
    left.max.x=-3.45
    right.min.x=3.45
    return {mesh,boxes:[left,right]}
  })
  const ray=new Ray(),hit=new Vector3(),target=new Vector3()
  function cutaway(eye:Vector3,visitor?:Vector3){
    if(!visitor)return
    target.copy(visitor).y+=1.03
    ray.origin.copy(eye)
    ray.direction.subVectors(target,eye).normalize()
    const distance=eye.distanceToSquared(target)
    for(const {mesh,boxes} of props){
      mesh.visible=!boxes.some(box=>ray.intersectBox(box,hit)&&eye.distanceToSquared(hit)<distance)
    }
  }
  function display(projects:readonly Project[]){
    const featured=projects.slice(0,6)
    const split=Math.ceil(featured.length/2)
    featured.forEach((project,i)=>{
      const left=i<split
      const count=left?split:featured.length-split
      const offset=(left?i:i-split)-(count-1)/2
      const model=createDisplay(project.device,i+1,project.name)
      model.scale.setScalar(project.device==='phone'?.55:.43)
      model.position.set((left?-4.08:4.08)+offset*.86,1.03,-2.44)
      art.getObjectByName(left?'LeftBench':'RightBench')!.add(model)
    })
  }
  return {paint,display,cutaway}
}

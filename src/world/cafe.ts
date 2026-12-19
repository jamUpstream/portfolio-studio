import { Box3, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Ray, SphereGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cafeCopy } from '../data/content.ts'
import { joinery } from './desks.ts'
import { doorZ } from './layout.ts'
import { cafeArt } from './cafeArt.ts'

// Each edge drops out independently when the camera swings past it.
function railing(width:number,exit=false){
  const {box,finish}=joinery()
  const wood=0x885637,honey=0xd09858,iron=0x324b42
  const span=width/2
  function section(left:number,right:number){
    const length=right-left,mid=(right+left)/2
    box(mid,.17,0,length,.34,.19,0xc68656)
    box(mid,.34,0,length,.065,.21,honey)
    box(mid,.96,0,length,.086,.16,wood)
    box(mid,1.013,0,length,.035,.18,honey)
    const count=Math.round(length/.27)
    for(let i=0;i<=count;i++){
      const x=left+i*length/count
      if(i%6===0||i===count){
        box(x,.68,0,.106,.76,.105,wood)
        box(x,1.07,0,.136,.05,.136,honey)
      }else box(x,.63,0,.037,.62,.037,iron)
    }
  }
  if(exit){
    section(-span,doorZ-1)
    section(doorZ+1,span)
    box(doorZ,1.56,0,2.14,3.12,.21,wood)
    box(doorZ,3.15,0,2.33,.13,.46,honey)
    box(doorZ,3.26,0,2.48,.12,.55,iron)
  }else section(-span,span)
  const bulbs=[]
  const lamp=new SphereGeometry(.069,8,6)
  const n=Math.round(width/.66)
  const height=(i:number)=>4.03-.76*Math.sin(i/n*Math.PI)
  for(let i=0;i<n;i++){
    const dx=width/n,dy=height(i+1)-height(i),x=i*dx-span
    box(x+dx/2,height(i)+dy/2,0,Math.hypot(dx,dy),.019,.019,iron,0,Math.atan2(dy,dx))
    if(i){
      box(x,height(i)-.06,0,.03,.137,.03,iron)
      box(x,height(i)-.128,0,.065,.06,.066,honey)
      bulbs.push(lamp.clone().translate(x,height(i)-.204,0))
    }
  }
  const edge=finish()
  edge.add(new Mesh(mergeGeometries(bulbs),new MeshBasicMaterial({color:0xffe1a2})))
  return edge
}

export function createCafe(room:Group,art=cafeArt()){
  art.name=cafeCopy.name
  const cup=art.getObjectByName('Cup')!
  cup.visible=false
  const lamps=art.getObjectByName('Lanterns') as Mesh
  if(lamps.material instanceof MeshLambertMaterial) lamps.material.emissive.setHex(0xffbb59)
  const deck=joinery()
  deck.box(0,-1.69,0,11.95,3,9,0xb77952)
  for(const x of [-5.89,5.89])for(const z of [-4.4,4.4]){
    deck.box(x,2.05,z,.139,4.1,.139,0x885637)
    deck.box(x,4.12,z,.175,.09,.175,0xd09858)
  }
  const north=railing(11.78),south=railing(11.78),east=railing(8.8,true),west=railing(8.8,true)
  north.position.z=-4.4
  south.position.z=4.4
  east.rotation.y=west.rotation.y=-Math.PI/2
  east.position.x=5.89
  west.position.x=-5.89
  room.add(art,deck.finish(),north,south,east,west)

  const props=['Kiosk','Garden','Lounge'].map(name=>{
    const mesh=art.getObjectByName(name)!
    return {mesh,bounds:new Box3().setFromObject(mesh)}
  })
  const ray=new Ray(),hit=new Vector3(),head=new Vector3()
  function cutaway(eye:Vector3,visitor?:Vector3){
    north.visible=eye.z> -4.4
    south.visible=eye.z<4.4
    east.visible=eye.x<5.4
    west.visible=eye.x> -5.4
    if(!visitor)return
    head.copy(visitor).y+=1.18
    ray.origin.copy(eye)
    ray.direction.subVectors(head,eye).normalize()
    for(const {mesh,bounds} of props){
      mesh.visible=!ray.intersectBox(bounds,hit)||eye.distanceToSquared(hit)>=eye.distanceToSquared(head)
    }
    lamps.visible=props[0]!.mesh.visible
  }
  return {cup,bar:props[0]!.mesh,cutaway}
}

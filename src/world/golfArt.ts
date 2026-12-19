import { BufferAttribute, Color, CylinderGeometry, IcosahedronGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { joinery } from './desks.ts'

const cream=0xffedc6, honey=0xf5bc54, cedar=0x9f5638, bark=0x663d31
const pine=0x174b47, teal=0x277868, coral=0xe65958

// Bake all the colours into a single mesh per movable or repeatable part.
function part(){
  const wood=joinery(), pieces:BufferGeometry[]=[]
  function paint(shape:BufferGeometry,x:number,y:number,z:number,tint:number){
    const g=shape.index?shape.toNonIndexed():shape
    g.translate(x,y,z).computeVertexNormals()
    const rgb=new Color(tint), colours=new Float32Array(g.getAttribute('position').count*3)
    for(let i=0;i<colours.length;i+=3)rgb.toArray(colours,i)
    g.setAttribute('color',new BufferAttribute(colours,3))
    pieces.push(g)
  }
  function tier(y:number,top:number,base:number,h:number,tint:number,sides=12){
    paint(new CylinderGeometry(top,base,h,sides).rotateY(Math.PI/sides),0,y,0,tint)
  }
  function bud(x:number,y:number,z:number,r:number,tint:number){
    paint(new IcosahedronGeometry(r),x,y,z,tint)
  }
  function finish(name:string){
    const mesh=wood.finish()
    mesh.name=name
    mesh.geometry=mergeGeometries([mesh.geometry,...pieces])
    return mesh
  }
  return {box:wood.box,paint,tier,bud,finish}
}

function windmill(){
  const {box,paint,tier,bud,finish}=part()
  tier(1.68,.74,1.07,3.36,cream)
  tier(.17,1.08,1.11,.34,cedar)
  tier(2.34,.89,.91,.15,pine)
  tier(2.24,.91,.92,.055,honey)
  for(let i=0;i<3;i++){
    const r=1.07-i*.275
    tier(3.52+i*.33,r-.34,r,.36,i===1?teal:pine)
    tier(3.34+i*.33,r,r,.06,i===0?honey:teal)
  }
  tier(4.49,.1,.23,.29,honey)
  bud(0,4.64,0,.15,honey)
  // Arched entrance and two shuttered windows.
  for(const [r,z,colour] of [[.43,1.01,bark],[.37,1.07,teal]] as const){
    box(0,.43,z,r*2,.78,.16,colour)
    paint(new CylinderGeometry(r,r,.16,16).rotateX(Math.PI/2),0,.82,z,colour)
  }
  box(0,.055,1.14,.99,.11,.42,cream)
  box(0,.88,1.157,.19,.19,.025,honey,0,Math.PI/4)
  bud(.24,.49,1.17,.05,honey)
  for(const side of [-1,1]){
    const x=side*.55
    box(x,1.69,.64,.38,.55,.32,bark)
    box(x,1.69,.805,.31,.46,.03,0xffc975)
    box(x,1.69,.83,.034,.47,.03,cream)
    box(x,1.69,.83,.31,.034,.03,cream)
    box(x,1.39,.74,.54,.07,.34,cedar)
    box(side*.82,1.69,.58,.14,.51,.28,teal)
    bud(side*1.14,.553,.16,.65,0x478451)
    bud(side*.89,.366,.79,.43,0x89af52)
    bud(side*.79,.67,.94,.105,coral)
    bud(side*1.26,.89,.56,.125,coral)
  }
  paint(new CylinderGeometry(.105,.105,.6,10).rotateX(Math.PI/2),0,3.06,.92,bark)
  return finish('Mill')
}

function rotor(){
  const {box,paint,finish}=part()
  for(let arm=0;arm<4;arm++){
    const angle=arm*Math.PI/2,s=Math.sin(angle),c=Math.cos(angle)
    function spar(x:number,y:number,z:number,w:number,h:number,d:number,colour:number){
      box(x*c-y*s,x*s+y*c,z,w,h,d,colour,0,angle)
    }
    spar(0,.85,0,.088,1.71,.09,bark)
    spar(.19,1.07,-.017,.35,1.17,.044,cream)
    spar(.19,1.55,.009,.35,.21,.016,coral)
    spar(.37,1.07,.016,.04,1.2,.05,cedar)
    for(let i=0;i<=5;i++)spar(.19,.48+.235*i,.03,.37,.04,.04,cedar)
    spar(0,.32,.05,.092,.1,.018,honey)
  }
  paint(new CylinderGeometry(.18,.21,.17,12).rotateX(Math.PI/2),0,0,.035,pine)
  paint(new CylinderGeometry(.1,.15,.09,8).rotateX(Math.PI/2),0,0,.15,honey)
  return finish('Sails')
}

function blossomTree(){
  const {box,tier,bud,finish}=part()
  tier(.98,.113,.235,1.96,bark,8)
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7, x=Math.cos(a), z=Math.sin(a)
    const y=2.28+.17*Math.sin(3*a)
    box(.34*x,1.76,.24*z,.19,1.18,.19,cedar,0,-x*.58)
    bud(.66*x,y-.25,.62*z,.56,0x467a49)
    bud(.79*x,y,.72*z,.77,i%2?0xf59591:0xf67883)
    bud(1.28*x,y+.22,1.21*z,.125,0xffdfb9)
    bud(1.21*x,y-.19,1.2*z,.105,0xffbba2)
  }
  bud(0,2.89,0,.88,0xffb5a6)
  bud(-.46,2.84,.33,.64,0xff9e97)
  return finish('Tree')
}

function flowerBox(){
  const {box,bud,finish}=part()
  box(0,.16,0,1.5,.32,.55,cedar)
  box(0,.33,0,1.6,.09,.66,0xd18b51)
  for(const x of [-.62,.62])box(x,.16,0,.078,.31,.58,pine)
  for(let i=0;i<7;i++){
    const x=(i-3)*.2,y=.66+.08*(i%2),z=.085*Math.cos(i*Math.PI)
    bud(x,.45,z*.5,.228,i%2?0x507b45:0x729a50)
    box(x,.55,z,.035,.32,.035,pine)
    bud(x,y,z,.122,i%3===1?cream:i%3===2?honey:coral)
    bud(x,y,z+.088,.051,0xffc555)
  }
  return finish('Planter')
}

function lantern(){
  const {box,tier,bud,finish}=part()
  tier(.09,.14,.235,.18,pine,8)
  tier(.18,.142,.157,.04,honey,8)
  tier(.59,.052,.119,.82,teal,8)
  tier(1.02,.19,.07,.12,pine,8)
  tier(1.245,.225,.168,.36,0xffdb82,8)
  for(const x of [-.124,.124])for(const z of [-.124,.124])box(x,1.25,z,.036,.41,.036,pine)
  tier(1.49,.071,.292,.155,teal,8)
  bud(0,1.59,0,.088,honey)
  return finish('Lantern')
}

export async function golfArt(){
  return {Mill:windmill(),Sails:rotor(),Tree:blossomTree(),Planter:flowerBox(),Lantern:lantern()}
}

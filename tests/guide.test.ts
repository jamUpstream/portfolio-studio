import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, PerspectiveCamera } from 'three'
import { defaultLook } from '../src/player/look.ts'
import { createVisitor } from '../src/player/visitor.ts'
import { createGuide } from '../src/world/guide.ts'

class Node {
  hidden=false
  textContent=''
  style={transform:''}
  dataset:Record<string,string>={}
  id=''
  children:Node[]=[]
  parent?:Node
  removed=false
  attributes=new Map<string,string>()
  setAttribute(key:string,value:string){this.attributes.set(key,value)}
  append(...nodes:Node[]) {
    this.children.push(...nodes)
    for (const node of nodes) node.parent=this
  }
  remove(){this.removed=true}
  querySelectorAll(){return []}
}

const entry={x:0,z:0,yaw:Math.PI,speed:0}
function setup(t:test.TestContext) {
  const controls=new Node()
  const scene=new Scene()
  const camera=new PerspectiveCamera(45,1,.1,80)
  camera.position.set(0,2,8)
  camera.updateMatrixWorld()
  const nodes:Node[]=[]
  const doc={documentElement:{clientWidth:900,clientHeight:900},createElement:()=>{
    const node=new Node()
    nodes.push(node)
    return node
  }}
  Object.defineProperty(globalThis,'document',{value:doc,configurable:true})
  t.after(()=>{Reflect.deleteProperty(globalThis,'document')})
  const guide=createGuide(scene,camera,controls as unknown as HTMLElement,()=>createVisitor())
  const label=nodes.find(n=>n.id==='studio-guide')!
  const bubble=nodes.find(n=>n.id==='guide-welcome')!
  const announcement=nodes.find(n=>n.attributes.get('role')==='status')!
  return {scene,controls,guide,label,bubble,announcement,camera}
}

test('the automatic guide faces the door, waves once and relaxes without becoming a player', t=>{
  const {scene,guide,label,bubble,announcement}=setup(t)
  const angles:number[]=[]
  for(let i=0;i<160;i++){
    guide.step(defaultLook,entry,true,1/60,false)
    angles.push(scene.getObjectByName('Right arm')!.rotation.z)
  }
  assert.equal(scene.children.length,1)
  assert.equal(scene.children[0]!.rotation.y,Math.PI)
  assert.equal(scene.children[0]!.userData.playerId,undefined)
  assert.ok(Math.max(...angles)>2)
  assert.ok(angles.every((angle,i)=>!i || Math.abs(angle-angles[i-1]!)<.22))
  assert.equal(angles.at(-1),0)
  assert.equal(bubble.hidden,false)
  assert.match(announcement.textContent,/automatic/i)
  assert.equal(label.dataset.worldX,'0.00')
  guide.step(defaultLook,{...entry,x:1,speed:2},false,.05,false)
  assert.equal(label.dataset.worldX,'1.00')
  assert.equal(bubble.hidden,true)
  assert.equal(announcement.textContent,'')
})

test('reduced motion keeps the greeting, outfit changes replace the rig, and retiring removes overlays', t=>{
  const {scene,guide,label,bubble,controls,camera}=setup(t)
  guide.step(defaultLook,entry,true,.5,true)
  assert.equal(scene.getObjectByName('Right arm')!.rotation.z,0)
  assert.equal(bubble.hidden,false)
  const previous=scene.children[0]!
  guide.step({...defaultLook,shirt:3},entry,false,.05,true)
  assert.equal(previous.parent,null)
  assert.equal(scene.children.length,1)
  camera.position.x=12
  camera.updateMatrixWorld()
  guide.step({...defaultLook,shirt:3},entry,false,.05,true)
  assert.equal(label.hidden,true)
  guide.hide()
  assert.ok(!scene.children.some(node=>node.visible))
  guide.dispose()
  assert.equal(scene.children.length,0)
  assert.ok(controls.children.every(n=>n.removed))
})

test('a dance moves the guide rig in place then returns it to walking', t=>{
  const {scene,guide}=setup(t)
  guide.step(defaultLook,entry,false,1/60,false,6)
  const arm=scene.getObjectByName('Left arm')!
  const start=arm.quaternion.clone()
  for(let frame=0;frame<22;frame++)guide.step(defaultLook,entry,false,1/60,false,6)
  assert.ok(start.angleTo(arm.quaternion)>.03)
  assert.equal(scene.getObjectByName('Left shin')!.visible,true)
  assert.equal(scene.children[0]!.position.length(),0)
  guide.step(defaultLook,{...entry,x:1,speed:1},false,1/60,false)
  assert.equal(scene.getObjectByName('Left shin')!.visible,false)
  assert.equal(scene.children[0]!.position.x,1)
  guide.dispose()
})

test('the guide settles on the café cushion, stands again and leaves room for the player',t=>{
  const {guide,scene,label}=setup(t)
  const chair={x:1.6,z:2.58,yaw:0,speed:0,activity:{kind:'cafe' as const,slot:1,seconds:1}}
  for(let i=0;i<25;i++)guide.step(defaultLook,chair,false,.02,false)
  const root=scene.getObjectByName('Studio guide')!
  assert.equal(root.position.z,3.4)
  assert.ok(Math.abs(root.getObjectByName('Left leg')!.position.y-.511)<.008)
  assert.equal(label.dataset.activity,'cafe')
  for(let i=0;i<25;i++)guide.step(defaultLook,entry,false,.02,false)
  assert.equal(root.position.z,entry.z)
  assert.equal(label.dataset.activity,undefined)
  guide.dispose()
})

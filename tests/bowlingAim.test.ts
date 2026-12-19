import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3, type PerspectiveCamera, type WebGLRenderer } from 'three'
import { createAlley } from '../src/world/bowling.ts'

test('bowling taps follow the projected guide through phone rotation and desktop resizing',async t=>{
  const canvas={getContext:()=>new Proxy({},{get:()=>()=>{}})}
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>canvas},configurable:true})
  t.after(()=>{Reflect.deleteProperty(globalThis,'document')})
  const alley=await createAlley(new Group(),()=>true)
  const domElement={clientWidth:0,clientHeight:0}
  let camera:PerspectiveCamera
  const lane=alley!.play({domElement,render(_:unknown,c:PerspectiveCamera){
    c.updateMatrixWorld()
    camera=c
  }} as unknown as WebGLRenderer)
  t.after(lane.stop)
  for(const [w,h,x,y,width,height] of [
    [320,640,10,85,300,462],[844,390,200,15,420,292],[1440,900,14,83,1412,720],
  ] as const){
    domElement.clientWidth=w
    domElement.clientHeight=h
    lane.draw(0,{x,y,width,height} as DOMRect)
    function tap(x:number,z:number){
      const screen=new Vector3(x,.09,z).project(camera)
      return lane.point((screen.x+1)*w/2,(1-screen.y)*h/2)
    }
    assert.equal(tap(0,-2.5),0)
    assert.equal(tap(.15,-2.5),15)
    assert.equal(tap(-.175,1.05-3.55/2),-35)
    assert.equal(tap(1,0),150)
    assert.equal(tap(-1,0),-150)
    assert.equal(tap(0,1.05),undefined)
    assert.equal(tap(.1,1.25),undefined)
    lane.game.roll(0,1)
    assert.equal(tap(.15,-2.5),undefined)
    lane.game.reset()
  }
})

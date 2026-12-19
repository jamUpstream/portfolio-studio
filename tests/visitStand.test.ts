import test, {type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Mesh, Vector3 } from 'three'
import { visitCopy } from '../src/data/content.ts'
import { createVisitStand } from '../src/world/visitStand.ts'
import { disposeModels } from '../src/world/studio.ts'

function setup(t:TestContext) {
  const text:string[]=[]
  const context={fillRect(){},fillText(value:string){text.push(value)}}
  Object.defineProperty(globalThis,'document',{
    configurable:true,value:{createElement:()=>({getContext:()=>context})},
  })
  const stand=createVisitStand()
  t.after(()=>{
    disposeModels(stand.root)
    Reflect.deleteProperty(globalThis,'document')
  })
  return {...stand,text}
}

test('the entrance counter stands on its feet and has one frame and one readable face',t=>{
  const {root,text}=setup(t)
  const bounds=new Box3().setFromObject(root)
  const size=bounds.getSize(new Vector3())
  assert.ok(Math.abs(bounds.min.y)<.001)
  assert.ok(size.x<=1.341 && size.z<=.521 && size.y<=1.351)
  assert.equal(root.children.length,2)
  assert.ok(root.children.every(part=>part instanceof Mesh))
  assert.ok(text.includes(visitCopy.label))
  assert.ok(text.includes(visitCopy.unavailable))
  assert.ok(!text.some(value=>/\d/.test(value)))
})

test('flip cards reuse the texture and distinguish a verified zero from a missing total',t=>{
  const {root,update,text}=setup(t)
  const face=root.children.find(part=>part instanceof Mesh && part.material.map)
  assert.ok(face instanceof Mesh)
  const map=face.material.map
  for (const n of [0,9,12345,1000000,Number.MAX_SAFE_INTEGER]) {
    text.length=0
    const before=map.version
    update(n)
    assert.equal(text.filter(s=>/^\d+$/.test(s)).join(''),String(n).padStart(5,'0'))
    assert.equal(face.material.map,map)
    assert.equal(map.version,before+1)
    update(n)
    assert.equal(map.version,before+1)
  }
  for (const n of [undefined,-1,NaN,1.1,Number.MAX_SAFE_INTEGER+1]) {
    update(7)
    text.length=0
    update(n)
    assert.ok(text.includes(visitCopy.unavailable))
    assert.ok(!text.some(value=>/\d/.test(value)))
  }
})

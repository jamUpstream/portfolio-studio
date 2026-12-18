import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh } from 'three'
import { createVisitor } from '../src/player/visitor.ts'
import type { Look } from '../src/player/look.ts'

const base: Look = {
  hair:0, hat:0, top:0, glasses:0, bag:0,
  skin:0, hairColor:0, hatColor:0, shirt:0, pants:0, shoes:0,
}

function checkFit(make: (look: Look) => ReturnType<typeof createVisitor>) {
  for (let i=0; i<9; i++) {
    const look = {...base,hair:i%3,hat:Math.floor(i/3),top:(i+Math.floor(i/3))%3,
      bag:i%2, glasses:i%2, skin:i%6, hairColor:i%6, hatColor:i%8, shirt:i%8, pants:i%8, shoes:i%8}
    const {root,animate} = make(look)
    const box = new Box3().setFromObject(root,true)
    assert.ok(box.max.y>1.38 && box.max.y<1.75 && Math.abs(box.min.y)<.0001)
    assert.equal(box.max.y>1.6,look.hat===1)
    assert.equal(box.min.z<-.4,look.hat===2)
    assert.equal(new Box3().setFromObject(root.getObjectByName('Coat')!,true).max.z>.35,!!look.bag)
    for (const [height,dip] of [[.8,0],[0,.09],[0,0]] as const) {
      animate(.05,.12,false,height,dip)
      root.updateMatrixWorld()
      root.traverse(part=>assert.ok(part.matrixWorld.elements.every(Number.isFinite)))
      const feet = ['Left shoe','Right shoe'].map(name=>
        new Box3().setFromObject(root.getObjectByName(name)!,true).min.y)
      assert.ok(Math.abs(Math.min(...feet)-height)<.0001)
    }
  }
}

test('procedural wardrobe fits every hair and hat pairing during landing and walking',()=>{
  checkFit(look=>createVisitor(look))
})

test('every style produces distinct geometry and colors belong to each visitor',()=>{
  const sample = (patch:Partial<Look>) => {
    const {root} = createVisitor({...base,...patch})
    const counts: number[] = [], palette = new Set<number>()
    root.traverse(o=>{
      if (!(o instanceof Mesh)) return
      const attr = o.geometry.getAttribute('color')
      counts.push(attr.count)
      for (let i=0;i<attr.count;i++) palette.add(attr.getX(i)+attr.getY(i)*2+attr.getZ(i)*4)
    })
    return {counts,palette}
  }
  for (const key of ['hair','hat','top','glasses','bag']) {
    const options = ['glasses','bag'].includes(key)?2:3
    const shapes = Array.from({length:options},(_,i)=>sample({[key]:i}).counts.join(','))
    assert.equal(new Set(shapes).size,options,key)
  }
  for (const key of ['hairColor','skin','shirt','pants','shoes','hatColor']) {
    assert.notDeepEqual(sample({hat:1,[key]:1}).palette,sample({hat:1}).palette,key)
  }
})

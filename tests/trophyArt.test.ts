import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Mesh } from 'three'
import { trophyArt } from '../src/world/trophyArt.ts'

function checkKit(kit:Record<string,Group>,limit:number) {
  assert.deepEqual(Object.keys(kit),['Records','Personal','Milestones'])
  let faces=0
  for(const [name,part] of Object.entries(kit)){
    const {min,max}=new Box3().setFromObject(part)
    const radius=name==='Records'?3.2:1.2
    const expected=[-radius,0,-.54,radius,2.34,.54]
    ;[...min,...max].forEach((v,i)=>assert.ok(Math.abs(v-expected[i]!)<.0001,name+' bounds '+v))
    assert.equal(part.children.length,2)
    const [wood,glass]=part.children
    assert.ok(wood instanceof Mesh && glass instanceof Mesh)
    assert.ok(wood.geometry.hasAttribute('color'))
    assert.ok(glass.material.transparent && !glass.material.depthWrite && glass.material.opacity<.15)
    faces+=(wood.geometry.index?.count??wood.geometry.getAttribute('position').count)/3+12
  }
  assert.ok(faces<limit,String(faces))
}

test('trophy cases share clear panes and leave the plaque plane unobstructed',async()=>{
  checkKit(await trophyArt(),4200)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Mesh, Vector3 } from 'three'
import { defaultLook } from '../src/player/look.ts'
import { createVisitor } from '../src/player/visitor.ts'

for (const top of [0,1,2]) {
  test('seated outfit '+top+' rests on the cushion and clears the folded throw',()=>{
    const look = {...defaultLook,top,hair:top,hat:top,bag:Number(top!==1),glasses:1}
    const {root,animate} = createVisitor(look)
    const part = (name:string)=>root.getObjectByName(name)!
    const bounds = (name:string)=>new Box3().setFromObject(part(name),true)
    animate(.05,.1,false)
    animate(0,0,true,0,0,1)
    root.updateMatrixWorld()
    // Local space, facing -Z. The bench center is .24 behind the hips.
    const body = new Box3().setFromObject(root,true)
    assert.ok(body.min.x>-.43 && body.max.x<.43 && body.max.z<.54)
    assert.ok(bounds('Head').min.y>1.1 && bounds('Coat').min.y>.64)
    for (const side of ['Left','Right']) {
      const thigh = bounds(side+' leg'), shin = bounds(side+' shin'), foot = bounds(side+' shoe')
      assert.ok(thigh.min.y>.61 && thigh.min.y<.67)
      assert.ok(shin.intersectsBox(thigh) && shin.intersectsBox(foot))
      assert.ok(foot.min.y>.28 && foot.max.z<-.22)
      assert.ok(bounds(side+' arm').min.y>.64)
    }
    const pose = root.children.map(c=>c.matrixWorld.clone())
    animate(.05,0,true,0,0,1)
    root.updateMatrixWorld()
    assert.deepEqual(root.children.map(c=>c.matrixWorld),pose)
    const v = new Vector3()
    for (let i=20;i>=0;i--) {
      const t = i/20
      root.position.z = -.86 + .62*t*t
      animate(.016,0,false,0,0,t)
      root.updateMatrixWorld()
      root.traverseVisible(c=>{
        if (!(c instanceof Mesh)) return
        const vertices = c.geometry.getAttribute('position')
        for (let j=0;j<vertices.count;j++) {
          v.fromBufferAttribute(vertices,j).applyMatrix4(c.matrixWorld)
          assert.ok(v.z<-.42 || v.y>.625,'leg or clothing passed through the cushion at '+t)
        }
      })
    }
    for (const side of ['Left','Right']) {
      assert.ok(Math.abs(bounds(side+' shoe').min.y)<.0001)
      assert.equal(part(side+' shin').visible,false)
      assert.equal(part(side+' shoe').rotation.x,0)
    }
  })
}

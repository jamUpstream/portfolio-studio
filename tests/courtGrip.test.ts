import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, Vector3, type Object3D } from 'three'
import { createVisitor } from '../src/player/visitor.ts'
import { defaultLook } from '../src/player/look.ts'
import { holdBasketball } from '../src/player/courtPose.ts'

function nearest(part:Object3D,center:Vector3){
  const point=new Vector3()
  let distance=Infinity
  part.traverse(mesh=>{
    if(!(mesh instanceof Mesh))return
    const vertices=mesh.geometry.getAttribute('position')
    for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld)
      distance=Math.min(distance,point.distanceTo(center))
    }
  })
  return distance
}

test('the ball stays in contact with the palm and clears the face through the lift',async()=>{
  for(let hat=0;hat<3;hat++){
    const {root,animate}=createVisitor({...defaultLook,hat,glasses:1})
    const arm=root.getObjectByName('Right arm')!
    const center=new Vector3()
    root.position.set(-3.5,0,.1)
    for(let i=0;i<=10;i++){
      animate(.05,i<3?.04:0,false)
      root.rotation.y=-.84+i*.17
      holdBasketball(root,center,i/10)
      root.updateMatrixWorld(true)
      const palm=arm.localToWorld(new Vector3(.043,-.382,-.006))
      const contact=nearest(arm,center)
      assert.ok(contact>=.14 && contact<=.164,'hand surface '+contact)
      assert.ok(center.y>palm.y+.18 && center.distanceTo(palm)<.24)
      assert.ok(nearest(root.getObjectByName('Head')!,center)>.165)
    }
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Mesh, Raycaster, Vector3 } from 'three'
import { workshopArt } from '../src/world/workshopArt.ts'

const room=workshopArt()

test('workshop kit keeps the four named batches and the mobile geometry budget',()=>{
  assert.deepEqual(room.children.map(m=>m.name),['Board','LeftBench','RightBench','Supplies'])
  let triangles=0
  for(const mesh of room.children){
    assert.ok(mesh instanceof Mesh)
    mesh.updateMatrix()
    assert.ok(mesh.matrix.equals(new Matrix4()))
    assert.ok(mesh.material.vertexColors&&!mesh.material.transparent)
    const g=mesh.geometry, count=g.getAttribute('position').count
    for(const name of ['color','normal','position']){
      const attr=g.getAttribute(name)
      assert.equal(attr.count,count)
      assert.ok(attr.array.every(Number.isFinite))
    }
    triangles+=(g.index?.count??count)/3
  }
  assert.ok(triangles<16000,`${triangles} workshop triangles`)
})

test('equipment stays within collision footprints and carts leave the aisle clear',()=>{
  for(const [name,x,z,w,d,h] of [
    ['Board',0,-3.645,4.64,.81,3.55],['LeftBench',-4.08,-2.85,2.78,1.62,3.55],
    ['RightBench',4.08,-2.85,2.78,1.62,3.55],['Supplies',4.36,3.22,1.82,1.46,1.62],
  ] as const){
    const p=(room.getObjectByName(name) as Mesh).geometry.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const px=name==='Supplies'?Math.abs(p.getX(i)):p.getX(i)
      assert.ok(Math.abs(px-x)<=w/2+.0001,name+' width')
      assert.ok(Math.abs(p.getZ(i)-z)<=d/2+.0001,name+' depth')
      assert.ok(p.getY(i)>=-.0001&&p.getY(i)<=h+.0001,name+' height')
    }
  }
})

test('the flat cork face and both project display strips are unobstructed',()=>{
  for(const x of [-2,-1.5,-1,-.5,0,.5,1,1.5,2]){
    for(const y of [1.04,1.2,2.1,3,3.16]){
      const ray=new Raycaster(new Vector3(x,y,0),new Vector3(0,0,-1))
      assert.ok(Math.abs(ray.intersectObject(room.getObjectByName('Board')!)[0]!.point.z+3.48)<.001)
    }
  }
  for(const side of [-1,1]){
    for(const dx of [-1.31,-.88,-.42,0,.42,.88,1.31]){
      for(const z of [-3.02,-2.67,-2.2,-2.06]){
        const ray=new Raycaster(new Vector3(side*4.08+dx,4,z),new Vector3(0,-1,0))
        assert.ok(Math.abs(ray.intersectObject(room,true)[0]!.point.y-1.03)<.001)
      }
    }
  }
})

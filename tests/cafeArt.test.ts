import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Mesh, Raycaster, Vector3 } from 'three'
import { cafeArt } from '../src/world/cafeArt.ts'

const cafe=cafeArt()
const bounds=(name:string)=>new Box3().setFromObject(cafe.getObjectByName(name)!)

test('six opaque café draws use vertex colors and a movable, centered cup',()=>{
  assert.deepEqual(cafe.children.map(m=>m.name),['Kiosk','Garden','Lounge','Planters','Cup','Lanterns'])
  let triangles=0
  for(const mesh of cafe.children){
    assert.ok(mesh instanceof Mesh)
    mesh.updateMatrix()
    assert.ok(mesh.matrix.equals(new Matrix4()))
    assert.ok(mesh.material.vertexColors&&!mesh.material.transparent)
    const g=mesh.geometry
    const vertices=g.getAttribute('position').count
    for(const name of ['color','normal','position']){
      assert.equal(g.getAttribute(name).count,vertices)
      assert.ok(g.getAttribute(name).array.every(Number.isFinite))
    }
    triangles+=(g.index?.count??vertices)/3
  }
  assert.ok(triangles<18000,`${triangles} café triangles`)
  const cup=bounds('Cup')
  assert.ok(cup.getCenter(new Vector3()).length()<.001)
  assert.ok(cup.getSize(new Vector3()).distanceTo(new Vector3(.16,.23,.16))<.001)
})

test('coffee service, lights, parasol and northern flowers clear the walkable area',()=>{
  for(const [name,x,z,w,d] of [
    ['Kiosk',-3.15,-2.75,3.65,1.65],['Lanterns',-3.15,-2.75,3.65,1.65],
    ['Garden',3.45,-2.86,3.1,1.85],['Planters',0,-4.08,11,.52],
  ] as const){
    const mesh=cafe.getObjectByName(name) as Mesh
    const p=mesh.geometry.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const overhead=p.getY(i)>2
      assert.ok(Math.abs(p.getX(i)-x)<=w/2+(overhead?.32:0),name+' width')
      assert.ok(Math.abs(p.getZ(i)-z)<=d/2+(overhead?.47:0),name+' depth')
      assert.ok(p.getY(i)>=-.001&&p.getY(i)<=3.26,name+' height')
    }
  }
})

test('chair cushions support the four seated avatars, with tables clear of their knees',()=>{
  const lounge=cafe.getObjectByName('Lounge')!
  for(const x of [-3.8,-1.6,1.6,3.8]){
    const down=new Raycaster(new Vector3(x,1.8,3.4),new Vector3(0,-1,0))
    assert.ok(Math.abs(down.intersectObject(lounge)[0]!.point.y-.4)<.001)
    const clearance=new Raycaster(new Vector3(x,.63,2.8),new Vector3(0,0,1))
    assert.ok(clearance.intersectObject(lounge)[0]!.point.z>3.83)
  }
  for(const x of [-2.7,2.7]){
    const down=new Raycaster(new Vector3(x,1.8,3.45),new Vector3(0,-1,0))
    assert.ok(down.intersectObject(lounge).some(hit=>Math.abs(hit.point.y-.7)<.001))
  }
})

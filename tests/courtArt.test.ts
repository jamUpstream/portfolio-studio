import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Mesh, Raycaster, Vector3 } from 'three'
import { courtArt } from '../src/world/courtArt.ts'

test('the procedural court uses four opaque batches with a separate basketball pivot',()=>{
  const art=courtArt()
  assert.deepEqual(art.children.map(m=>m.name),['Court','Hoop','Equipment','Ball'])
  let triangles=0
  for(const mesh of art.children){
    assert.ok(mesh instanceof Mesh)
    mesh.updateMatrix()
    assert.ok(mesh.matrix.equals(new Matrix4()))
    assert.ok(mesh.material.vertexColors && !mesh.material.transparent)
    const geometry=mesh.geometry
    const position=geometry.getAttribute('position')
    assert.equal(position.count,geometry.getAttribute('color').count)
    for(const attr of ['position','normal','color'])assert.ok(geometry.getAttribute(attr).array.every(Number.isFinite))
    triangles+=(geometry.index?.count??position.count)/3
  }
  assert.ok(triangles<18000,`${triangles} court triangles`)
  const ball=new Box3().setFromObject(art.getObjectByName('Ball')!)
  assert.ok(ball.getCenter(new Vector3()).length()<.0001)
  for(const size of ball.getSize(new Vector3()).toArray())assert.ok(Math.abs(size-.326)<.001)
})

test('the marked floor clears the shooting spots and equipment fits the collision zones',()=>{
  const art=courtArt()
  const floor=new Box3().setFromObject(art.getObjectByName('Court')!)
  assert.ok(floor.min.y>=.009 && floor.max.y<=.022)
  assert.ok(floor.min.x>=-9 && floor.max.x<=9 && floor.min.z>=-4.5 && floor.max.z<=4.5)
  const equipment=art.getObjectByName('Equipment') as Mesh
  const p=equipment.geometry.getAttribute('position')
  for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(Math.abs(p.getX(i))-5.8)<=1.25)
    assert.ok(Math.abs(p.getZ(i)+3.65)<=.5)
    assert.ok(p.getY(i)>=0 && p.getY(i)<4.8)
  }
})

test('the rim is level at 2.65 m and the basketball can clear the tapered net',()=>{
  const hoop=courtArt().getObjectByName('Hoop') as Mesh
  const p=hoop.geometry.getAttribute('position')
  for(let i=0;i<p.count;i++){
    if(p.getY(i)<1.9)assert.ok(Math.abs(p.getX(i))<=.56 && Math.abs(p.getZ(i)+3.87)<=.4)
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const hits=(r:number)=>new Raycaster(new Vector3(r*Math.cos(a),3,-2.95+r*Math.sin(a)),new Vector3(0,-1,0)).intersectObject(hoop)
    assert.equal(hits(.163).length,0)
    assert.ok(hits(.34).some(hit=>Math.abs(hit.point.y-2.679)<.001))
  }
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { createLuminaries } from '../src/world/luminaries.ts'

test('luminaries use one fading, depth-tested draw each with a transparent outer halo', () => {
  for (const body of Object.values(createLuminaries())) {
    const { geometry, material } = body
    assert.equal(body.children.length,0)
    assert.equal(material.map,null)
    assert.ok(material.vertexColors && material.transparent && material.depthTest)
    assert.ok(!material.depthWrite && !material.fog)
    const positions = geometry.getAttribute('position')
    const colors = geometry.getAttribute('color')
    assert.equal(colors.itemSize,4)
    assert.equal(colors.count,positions.count)
    let radius = 0, solidRadius = 0
    for (let i=0; i<positions.count; i++) {
      const r = Math.hypot(positions.getX(i),positions.getY(i))
      radius = Math.max(r,radius)
      if (colors.getW(i)===1) solidRadius = Math.max(r,solidRadius)
      if (r>1.54) assert.equal(colors.getW(i),0)
    }
    assert.ok(Math.abs(solidRadius-1)<.001)
    assert.ok(Math.abs(radius-1.55)<.001)
  }
})

test('sun disc is solid and the crescent opens to the upper right', () => {
  const {sun,moon} = createLuminaries()
  const solid = (body:typeof sun,x:number,y:number) => {
    const ray = new Raycaster(new Vector3(x,y,2),new Vector3(0,0,-1))
    const rgba = body.geometry.getAttribute('color')
    return ray.intersectObject(body).some(hit=>hit.face && rgba.getW(hit.face.a)===1)
  }
  assert.ok(solid(sun,.35,.22))
  assert.ok(solid(moon,-.62,-.26))
  assert.ok(!solid(moon,.35,.22))
})

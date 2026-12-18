import assert from 'node:assert/strict'
import test from 'node:test'
import { createFloor } from '../src/world/floor.ts'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'

test('the floor covers the 12 × 9 m room at ground level, including its corners', () => {
  const floor = createFloor()
  const bounds = new Box3().setFromObject(floor)
  assert.ok(bounds.min.distanceTo(new Vector3(-6, 0, -4.5)) < 1e-6)
  assert.ok(bounds.max.distanceTo(new Vector3(6, 0, 4.5)) < 1e-6)

  const ray = new Raycaster()
  for (const x of [-5.99, 0, 5.99]) {
    for (const z of [-4.49, 0, 4.49]) {
      ray.set(new Vector3(x, 1, z), new Vector3(0, -1, 0))
      const [hit] = ray.intersectObject(floor)
      assert.ok(hit && Math.abs(hit.point.y) < 1e-6)
    }
  }
})

test('the floor receives shadows in one opaque mesh with a single material', () => {
  const meshes: Mesh[] = []
  createFloor().traverse(object => {
    if (object instanceof Mesh) meshes.push(object)
  })
  assert.equal(meshes.length, 1)
  const [surface] = meshes
  assert.ok(surface?.receiveShadow)
  assert.ok(!Array.isArray(surface.material))
  assert.equal(surface.material.transparent, false)
})

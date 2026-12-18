import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { createRug } from '../src/world/rug.ts'

for (const width of [6.9, 28]) {
  test(`the ${width} m rug lies between the oak floor and visitor shadow`, () => {
    const rug = createRug(width)
    const bounds = new Box3().setFromObject(rug)
    assert.ok(bounds.min.y > 0 && bounds.max.y < .004)
    assert.ok(bounds.max.distanceTo(new Vector3(width / 2, .0015, 3.42)) < 1e-6)
    assert.ok(bounds.min.distanceTo(new Vector3(-width / 2, .0015, -3.42)) < 1e-6)

    const ray = new Raycaster()
    for (const x of [-width / 2 + .05, 0, width / 2 - .12]) {
      for (const z of [-3.29, .5, 3.29]) {
        ray.set(new Vector3(x, 1, z), new Vector3(0, -1, 0))
        assert.ok(ray.intersectObject(rug).length > 0)
      }
    }
  })

  test(`the ${width} m rug batches its details into at most three opaque meshes`, () => {
    let meshes = 0
    let triangles = 0
    createRug(width).traverse(object => {
      if (!(object instanceof Mesh)) return
      meshes++
      assert.ok(object.receiveShadow && !Array.isArray(object.material))
      assert.equal(object.material.transparent, false)
      const geometry = object.geometry
      triangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3
      for (const key of ['position', 'normal', 'uv']) {
        assert.ok(geometry.getAttribute(key).array.every(Number.isFinite))
      }
    })
    assert.ok(meshes > 0 && meshes <= 3)
    assert.ok(triangles > 0 && triangles <= 5000)
  })
}

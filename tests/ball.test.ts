import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh } from 'three'
import { createBall } from '../src/world/ball.ts'

test('rolling turns only the patterned shell and keeps its contact patch on the floor', () => {
  for (const [index,radius] of [.16,.21].entries()) {
    const {root,sphere} = createBall(radius,index)
    assert.deepEqual(sphere.position.toArray(), [0,radius,0])
    const patch = root.children.find(child => child !== sphere)
    assert.ok(patch instanceof Mesh && patch.material.transparent && !patch.material.depthWrite)
    const floor = new Box3().setFromObject(patch,true)
    assert.ok(floor.min.y > .002 && floor.max.y <= .006)
    sphere.rotation.set(.72,1.37,-.52)
    const bounds = new Box3().setFromObject(sphere,true)
    assert.ok(bounds.min.y >= -1e-6 && bounds.min.y < radius * .02)
    assert.ok(bounds.max.y > radius * 1.98 && bounds.max.y <= radius * 2 + 1e-6)
    assert.ok(floor.equals(new Box3().setFromObject(patch,true)))
  }
})

test('each play ball fits two draws and 560 triangles including its contact patch', () => {
  for (const index of [0,1]) {
    let draws = 0, triangles = 0
    createBall(.2,index).root.traverse(part => {
      if (!(part instanceof Mesh)) return
      assert.ok(!Array.isArray(part.material))
      draws++
      triangles += (part.geometry.index?.count ?? part.geometry.getAttribute('position').count) / 3
    })
    assert.equal(draws,2)
    assert.ok(triangles <= 560)
  }
})

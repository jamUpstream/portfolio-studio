import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh } from 'three'
import { createBench } from '../src/world/bench.ts'

test('both reading benches fit the same centred footprint and rest on the floor', () => {
  for (const variant of [1, 2]) {
    const { min, max } = new Box3().setFromObject(createBench(variant), true)
    assert.ok(Math.abs(min.x + 1.18) < 1e-6 && Math.abs(max.x - 1.18) < 1e-6)
    assert.ok(min.z >= -.47 && max.z <= .47)
    assert.ok(Math.abs(min.y) < 1e-6 && max.y > .9 && max.y <= 1.22)
  }
})

test('benches keep materials independent for cutaways and batch their details', () => {
  const materials = new Set()
  for (const variant of [1, 2]) {
    let draws = 0, triangles = 0
    createBench(variant).traverse(part => {
      if (!(part instanceof Mesh)) return
      assert.ok(part.castShadow && part.receiveShadow)
      assert.ok(!Array.isArray(part.material) && !materials.has(part.material))
      materials.add(part.material)
      const geometry = part.geometry
      triangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3
      draws++
    })
    assert.ok(draws > 0 && draws <= 4)
    assert.ok(triangles <= 3500)
  }
})

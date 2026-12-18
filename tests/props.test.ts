import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, Vector3 } from 'three'
import { books, lamp, pencilCup, plant } from '../src/world/props.ts'

const props = [
  { build: () => plant(2), size: [1.35, 2, 1.21], limit: 1000 },
  { build: () => plant(.5, true), size: [.37, .5, .37], limit: 900 },
  { build: () => lamp(.8), size: [.58, .8, .33], limit: 1100 },
  { build: () => books(.7), size: [.7, .28, .47], limit: 650 },
  { build: pencilCup, size: [.22, .41, .20], limit: 500 },
] as const

test('props match the studio study and rest on their local floor', () => {
  for (const { build, size } of props) {
    const mesh = build()
    const box = new Box3().setFromObject(mesh, true)
    const { x, y, z } = box.getSize(new Vector3())
    assert.ok(Math.abs(box.min.y) < 1e-6, mesh.name)
    assert.ok(Math.abs(x - size[0]) < .04 && Math.abs(z - size[2]) < .04, mesh.name)
    assert.ok(Math.abs(y - size[1]) < .001, mesh.name)
  }
  const light = new Box3().setFromObject(lamp(1), true)
  assert.ok(light.min.x > -.18 && light.max.x > .54)
})

test('each prop has one independently fadeable mesh with finite, colored geometry', () => {
  for (const { build, limit } of props) {
    const mesh = build()
    assert.ok(mesh instanceof Mesh && !mesh.children.length)
    assert.ok(mesh.castShadow && mesh.receiveShadow && !Array.isArray(mesh.material))
    assert.notEqual(mesh.material, build().material)
    const geometry = mesh.geometry
    const count = geometry.getAttribute('position').count
    const triangles = (geometry.index?.count ?? count) / 3
    assert.ok(triangles > 0 && triangles <= limit, mesh.name)
    for (const key of ['position', 'normal', 'color']) {
      const attr = geometry.getAttribute(key)
      assert.equal(attr.count, count)
      assert.ok(attr.array.every(Number.isFinite))
    }
  }
})

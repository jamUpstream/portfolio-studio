import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, Raycaster, Vector3, type Material } from 'three'
import { createDoor } from '../src/world/door.ts'

test('doors fit the side-wall openings and show each destination from inside', t => {
  const printed: string[] = []
  const context = { fillRect() {}, fillText(text: string) { printed.push(text) } }
  Object.defineProperty(globalThis, 'document', {
    value: { createElement: () => ({ getContext: () => context }) }, configurable: true,
  })
  t.after(() => { Reflect.deleteProperty(globalThis, 'document') })

  const materials = new Set<Material>()
  for (const [destination, label] of [[2,'Studio 02'], [12,'Studio 12']] as const) {
    const door = createDoor(destination)
    assert.deepEqual(printed.splice(0), [label])
    const { min, max } = new Box3().setFromObject(door,true)
    assert.ok(Math.abs(min.x + .95) < 1e-6 && Math.abs(max.x - .95) < 1e-6)
    assert.ok(Math.abs(min.y) < 1e-6 && Math.abs(max.y - 3.15) < 1e-6)
    assert.ok(Math.abs(min.z) < 1e-6 && max.z <= .23)
    const ray = new Raycaster(new Vector3(0,2.08,2), new Vector3(0,0,-1))
    assert.equal(ray.intersectObject(door)[0]?.object.name, label)

    let draws = 0
    door.traverse(part => {
      if (!(part instanceof Mesh)) return
      assert.ok(part.castShadow && part.receiveShadow)
      assert.ok(!Array.isArray(part.material) && !materials.has(part.material))
      materials.add(part.material)
      draws++
    })
    assert.ok(draws > 0 && draws <= 4)
  }
})

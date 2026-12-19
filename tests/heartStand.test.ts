import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { createHeartStand } from '../src/world/heartStand.ts'
import { disposeModels } from '../src/world/studio.ts'

function setup(t: TestContext, mini: boolean) {
  const text: string[] = []
  const context = { fillRect(){}, fillText(value: string){ text.push(value) } }
  Object.defineProperty(globalThis, 'document', {
    configurable: true, value: { createElement: () => ({ getContext: () => context }) },
  })
  const stand = createHeartStand(mini)
  t.after(() => {
    disposeModels(stand.root)
    Reflect.deleteProperty(globalThis, 'document')
  })
  return { ...stand, text }
}

for (const mini of [false, true]) {
  test((mini ? 'desk' : 'portfolio') + ' heart fits its footprint and faces the visitor', t => {
    const { root } = setup(t, mini)
    const bounds = new Box3().setFromObject(root)
    const size = bounds.getSize(new Vector3())
    assert.ok(Math.abs(bounds.min.y) < .001)
    assert.ok(size.x <= (mini ? .351 : .691) && size.z <= (mini ? .201 : .451))
    assert.ok(Math.abs(size.y - (mini ? .44 : 1.35)) < .01)
    assert.equal(root.children.length, 3)
    const face = root.children.find(part => part instanceof Mesh && part.material.map)
    assert.ok(face instanceof Mesh)
    const eye = face.getWorldPosition(new Vector3()).setZ(2)
    const ray = new Raycaster(eye, new Vector3(0, 0, -1))
    assert.equal(ray.intersectObject(root)[0]?.object, face)
  })
}

test('a reversible fill changes independently of the reusable count display', t => {
  const { root, update, text } = setup(t, true)
  const heart = root.getObjectByName('Heart')
  const face = root.children.find(part => part instanceof Mesh && part.material.map)
  assert.ok(heart instanceof Mesh && face instanceof Mesh)
  const neutral = heart.material.color.getHex()
  const map = face.material.map
  assert.deepEqual(text, ['—'])
  for (const n of [0, 12, 100000, Number.MAX_SAFE_INTEGER]) {
    const before = map.version
    update(n, false)
    assert.equal(text.at(-1), String(n))
    update(n, true)
    assert.notEqual(heart.material.color.getHex(), neutral)
    update(n, false)
    assert.equal(heart.material.color.getHex(), neutral)
    assert.equal(face.material.map, map)
    assert.equal(map.version, before + 1)
  }
  for (const n of [undefined, -1, NaN, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    update(1, true)
    update(n, true)
    assert.equal(text.at(-1), '—')
  }
})

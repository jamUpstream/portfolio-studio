import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Group, Mesh, type Material } from 'three'
import { createDesk, createDisplay } from '../src/world/desks.ts'

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} should be ${expected}`)
}

test('desk surfaces agree with collision footprints and sit one metre above the floor', () => {
  for (const width of [1.96, 2.28, 2.74]) {
    const desk = createDesk(width)
    const { min, max } = new Box3().setFromObject(desk, true)
    close(min.x, -width / 2)
    close(max.x, width / 2)
    close(min.y, 0)
    close(max.y, 1)
    close(min.z, -.5)
    close(max.z, .5)
    const contact = desk.getObjectByName('Desk contact')!
    close(new Box3().setFromObject(contact, true).min.y, .002)
  }
})

test('numbered covers fit each device, with four or fewer independent draws per desk', t => {
  const text: string[] = []
  const context = {
    beginPath() {}, roundRect() {}, fill() {},
    fillText(value: string) { text.push(value) },
  }
  Object.defineProperty(globalThis, 'document', {
    value: { createElement: () => ({ getContext: () => context }) }, configurable: true,
  })
  t.after(() => { Reflect.deleteProperty(globalThis, 'document') })

  const materials = new Set<Material>()
  for (const device of ['phone', 'browser', 'window'] as const) {
    const phone = device === 'phone'
    const display = createDisplay(device, phone ? 1 : 12, 'Test')
    assert.deepEqual(text.splice(0), [phone ? '01' : '12', 'Test'])
    const { min, max } = new Box3().setFromObject(display, true)
    close(min.y, 0)
    close(max.y, phone ? 1.315 : 1.26)
    close(max.x - min.x, phone ? .639 : 1.76)
    assert.ok(min.z > -.5 && max.z < .5)
    const station = new Group().add(createDesk(phone ? 2.28 : 2.74), display)
    let draws = 0
    station.traverse(part => {
      if (!(part instanceof Mesh)) return
      assert.ok(!Array.isArray(part.material))
      assert.ok(!materials.has(part.material))
      materials.add(part.material)
      draws++
    })
    assert.ok(draws > 0 && draws <= 4)
  }
})

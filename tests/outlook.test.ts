import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, Raycaster, Vector3 } from 'three'
import { createOutlook } from '../src/world/outlook.ts'

test('landscape stays outside the studio and uses a single static mesh', () => {
  const outlook = createOutlook()
  assert.equal(outlook.children.length, 1)
  const mesh = outlook.children[0]
  assert.ok(mesh instanceof Mesh)
  assert.equal(mesh.castShadow, false)
  const points = mesh.geometry.getAttribute('position')
  const colors = mesh.geometry.getAttribute('color')
  assert.equal(points.count, colors.count)
  assert.ok(points.array.every(Number.isFinite))
  assert.ok(colors.array.every(Number.isFinite))
  for (let i = 0; i < points.count; i++) {
    assert.ok(Math.abs(points.getX(i)) > 6 || Math.abs(points.getZ(i)) > 4.5)
  }
})

test('the arrival camera sees hills below open sky across all three windows', () => {
  const outlook = createOutlook()
  const eye = new Vector3(0, 4.3, 10)
  for (const [x, z] of [[-6, 0], [-3, -4.5], [0, -4.5], [3, -4.5], [6, 0]] as const) {
    const through = (height: number) => {
      const direction = new Vector3(x, height, z).sub(eye).normalize()
      return new Raycaster(eye, direction, 0.1, 85).intersectObject(outlook).length
    }
    assert.ok(through(1.55) > 0, `missing hillside at x=${x}`)
    assert.equal(through(3.55), 0, `blocked skyline at x=${x}`)
  }
})

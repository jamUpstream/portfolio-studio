import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, type Object3D } from 'three'
import { createVisitor } from '../src/player/visitor.ts'

function bounds(part: Object3D) {
  return new Box3().setFromObject(part, true)
}

test('visitor fits the study, stands on both feet, and batches rigid parts', () => {
  const { root } = createVisitor()
  const box = bounds(root)
  assert.ok(Math.abs(box.max.y - 1.72) < .005)
  assert.ok(box.max.x < .38 && box.min.x > -.38)
  assert.ok(box.min.z > -.38 && box.max.z < .38)
  for (const name of ['Left shoe', 'Right shoe']) {
    assert.ok(Math.abs(bounds(root.getObjectByName(name)!).min.y) < 1e-6)
  }
  let meshes = 0
  root.traverse(part => {
    if (!(part instanceof Mesh)) return
    meshes++
    assert.ok(part.castShadow && part.receiveShadow && !Array.isArray(part.material))
  })
  assert.ok(meshes > 0 && meshes <= 10)
})

test('steps alternate foot lift and opposing arm swing without moving the root', () => {
  const { root, animate } = createVisitor()
  const left = root.getObjectByName('Left shoe')!
  const right = root.getObjectByName('Right shoe')!
  const arm = root.getObjectByName('Left arm')!
  root.position.set(1, 0, 2)
  root.rotation.y = .37
  let leftLift = 0, rightLift = 0, armSwing = 0
  for (let i = 0; i < 90; i++) {
    animate(1 / 60, 2.15 / 60, false)
    root.updateMatrixWorld()
    root.traverse(part => assert.ok(part.matrixWorld.elements.every(Number.isFinite)))
    leftLift = Math.max(leftLift, left.position.y)
    rightLift = Math.max(rightLift, right.position.y)
    armSwing = Math.max(armSwing, arm.rotation.x)
    assert.ok((left.position.z - right.position.z) * arm.rotation.x >= -1e-6)
    assert.ok(Math.abs(Math.min(bounds(left).min.y, bounds(right).min.y)) < 1e-5)
  }
  assert.ok(leftLift > .04 && rightLift > .04 && armSwing > .2)
  assert.deepEqual(root.position.toArray(), [1, 0, 2])
  assert.equal(root.rotation.y, .37)
  for (let i = 0; i < 60; i++) animate(1 / 60, 0, false)
  assert.ok(left.position.y + right.position.y < .001)
})

test('idle breathing and bob stop when reduced motion is requested', () => {
  const { root, animate } = createVisitor()
  const coat = root.getObjectByName('Coat')!
  const rest = coat.position.y
  for (let i = 0; i < 30; i++) animate(1 / 60, 0, false)
  assert.notEqual(coat.position.y, rest)
  for (let i = 0; i < 45; i++) {
    animate(1 / 60, i > 20 ? .03 : 0, true)
    assert.equal(coat.position.y, rest)
  }
})

test('a planted shoe stays in place as the controller advances over it', () => {
  const { root, animate } = createVisitor()
  // Start a second stride at cruising speed, with the left foot in stance.
  for (let i = 0; i < 58; i++) animate(.02 / 2.15, .02, false)
  const foot = root.getObjectByName('Left shoe')!
  const contact = foot.position.z
  for (let i = 0; i < 10; i++) {
    root.position.z -= .02
    animate(.02 / 2.15, .02, false)
    assert.ok(Math.abs(root.position.z + foot.position.z - contact) < .00001)
    assert.equal(foot.position.y, 0)
  }
})

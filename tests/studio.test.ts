import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DirectionalLight, Mesh, Raycaster, Vector2, Vector3 } from 'three'
import { createStudio, frameStudio } from '../src/world/studio.ts'

test('wall openings transmit daylight above solid sills on all three sides', () => {
  const { scene } = createStudio()
  scene.updateMatrixWorld()
  const shell = scene.getObjectByName('Studio shell')
  assert.ok(shell)
  for (const [x, z] of [[0, -1], [-1, 0], [1, 0]] as const) {
    const hits = (height: number): number => new Raycaster(
      new Vector3(.45, height, .6), new Vector3(x, 0, z), 0, 7,
    ).intersectObject(shell).length
    assert.ok(hits(.5) > 0)
    assert.equal(hits(2.4), 0)
    assert.ok(hits(5) > 0)
  }
})

test('the shell leaves the entry open with a single shadow-casting sun', () => {
  const { scene } = createStudio()
  scene.updateMatrixWorld()
  const sun = scene.children.filter(light => light instanceof DirectionalLight && light.castShadow)
  assert.equal(sun.length, 1)
  const ray = new Raycaster(new Vector3(0, 1, 0), new Vector3(0, 0, 1), 0, 6)
  assert.equal(ray.intersectObjects(scene.children).length, 0)
  let calls = 0
  const orbit = [scene.getObjectByName('Sun'),scene.getObjectByName('Moon')]
  assert.equal(orbit.filter(o=>o?.visible).length,1)
  scene.traverse(o => { if (o instanceof Mesh && !orbit.includes(o)) calls++ })
  assert.ok(calls <= 16, `Static scene has ${calls} meshes`)
})

test('entry framing keeps the floor and rear window visible on resize', () => {
  const { camera } = createStudio()
  for (const [width, height] of [[1440,900], [390,844], [844,390], [320,568]] as const) {
    frameStudio(camera, width, height)
    camera.updateMatrixWorld()
    assert.equal(camera.aspect, width / height)
    for (const point of [new Vector3(0, 0, 2.6), new Vector3(0, 3.8, -4.5)]) {
      const {x, y, z} = point.project(camera)
      assert.ok(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 1)
    }
  }
})

test('portrait framing hides the south edge of the floor below the screen', () => {
  const { camera, scene } = createStudio()
  frameStudio(camera, 390, 844)
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
  const ray = new Raycaster()
  ray.setFromCamera(new Vector2(0, -1), camera)
  const floor = scene.getObjectByName('Floor')
  assert.ok(floor)
  assert.equal(ray.intersectObject(floor).length, 1)
})

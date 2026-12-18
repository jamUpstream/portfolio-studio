import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { createFollowCamera } from '../src/player/camera.ts'
import { createStudio, frameStudio } from '../src/world/studio.ts'

const spawn = { x: 0, z: 2.58 }

test('arrival matches the locked camera and the first frame does not jump', () => {
  const { camera } = createStudio()
  const start = camera.clone()
  const follow = createFollowCamera(camera, spawn)
  follow.update(spawn, 0, false)
  assert.ok(start.position.distanceTo(camera.position) < .001)
  assert.ok(start.quaternion.angleTo(camera.quaternion) < .001)
})

test('portrait arrival keeps the whole print and visitor in view, then centres the walk', () => {
  const {camera} = createStudio()
  const follow = createFollowCamera(camera, spawn)
  for (const [width,height] of [[390,844],[360,800],[320,568],[430,932],[1440,900]] as const) {
    frameStudio(camera,width,height)
    follow.update(spawn,.016,true)
    camera.updateMatrixWorld()
    for (const point of [new Vector3(-2.58,2.25,3.18),new Vector3(.39,1.72,2.58)]) {
      assert.ok(Math.abs(point.project(camera).x)<.97, 'Edge of arrival cropped at '+width)
    }
    follow.update({x:0,z:-1},.016,true)
    camera.updateMatrixWorld()
    assert.ok(Math.abs(new Vector3(0,1,-1).project(camera).x)<.01)
  }
})

test('follow eases without overshooting and reduced motion removes lag', () => {
  const camera = new PerspectiveCamera()
  const follow = createFollowCamera(camera, spawn)
  const moved = { ...spawn, x: 1 }
  follow.update(moved, 1/60, false)
  assert.ok(camera.position.x > 0 && camera.position.x < 1)
  follow.update(moved, 1/60, true)
  assert.equal(camera.position.x, 1)
  follow.turn(1, 0, 1/60, true)
  assert.equal(follow.yaw, 1)
})

test('pitch limits and wall cutaways keep the full visitor visible in all corners', () => {
  const { camera, updateCutaway } = createStudio()
  const follow = createFollowCamera(camera, spawn)
  for (const x of [-5.49, 5.49]) for (const z of [-3.99, 3.99]) {
    for (const pitch of [-8, 8]) for (let i=0; i<16; i++) {
      follow.turn(Math.PI/8, pitch, .016, true)
      follow.update({x,z}, .016, true)
      updateCutaway(camera.position)
      camera.updateMatrixWorld()
      assert.ok(camera.position.y < 4.8)
      for (const [width, height] of [[390,844],[1440,900]] as const) {
        frameStudio(camera, width, height)
        for (const y of [0,1.75]) {
          const ndc = new Vector3(x,y,z).project(camera)
          assert.ok(Math.abs(ndc.x)<.9 && Math.abs(ndc.y)<.95 && Math.abs(ndc.z)<1)
        }
      }
    }
  }
})

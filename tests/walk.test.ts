import {test} from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, Raycaster, Vector3 } from 'three'
import { createStudio } from '../src/world/studio.ts'
import { createWalk } from '../src/player/walk.ts'

test('walk the four walls, sliding past trim, without losing sight of the visitor', () => {
  const studio = createStudio()
  const walk = createWalk(studio)
  const eye = studio.camera.position
  const root = walk.root
  const shell = studio.scene.getObjectByName('Studio shell')!
  const target = new Vector3()
  const checkSight = () => {
    studio.scene.updateMatrixWorld()
    for (const y of [.15, .85, 1.65]) {
      target.copy(root.position).setY(y)
      const ray = new Raycaster(eye, target.clone().sub(eye).normalize(), .1, eye.distanceTo(target))
      const block = ray.intersectObject(shell).find(hit =>
        hit.object instanceof Mesh && hit.object.material.opacity > .05)
      assert.ok(!block, `Obstruction ${block?.object.name} at ${root.position.toArray()} from ${eye.toArray()}`)
    }
  }
  for (const [right, forward] of [[1,0],[0,1],[-1,0],[0,-1],[1,0]] as const) {
    for (let i=0; i<125; i++) {
      walk.step(.05, right, forward, 0, 0, false)
      if (i%15 === 0) checkSight()
      const {x,z} = root.position
      assert.ok(Math.abs(x)<=5.5 && Math.abs(z)<=4)
      if (Math.abs(x)<4.27) assert.ok(z>=-3.75)
    }
    if (right) assert.ok(right*root.position.x > 5.25)
    if (forward) assert.ok(-forward*root.position.z > 3.6)
    for(let i=0; i<32; i++) {
      walk.step(.016,0,0,Math.PI/16,0,true)
      checkSight()
    }
  }
})

test('turning changes the forward direction and does not drift after input stops', () => {
  const walk = createWalk(createStudio())
  walk.step(.016, 0, 0, Math.PI/2, 0, true)
  for (let i=0;i<60;i++) walk.step(1/60, 0, 1, 0, 0, false)
  const stopped = walk.root.position.clone()
  assert.ok(Math.abs(stopped.x + 2.15)<.0001)
  assert.ok(Math.abs(stopped.z - 2.58)<.0001)
  for (let i=0;i<60;i++) walk.step(1/60, 0, 0, 0, 0, false)
  assert.ok(walk.root.position.equals(stopped))
})

test('high camera angles do not put a hanging lamp across the visitor', () => {
  const studio = createStudio()
  const walk = createWalk(studio)
  const eye = studio.camera.position
  studio.scene.updateMatrixWorld()
  for (const x of [-5,0,5]) for (const z of [0,2.6]) {
    walk.root.position.set(x,0,z)
    for (let i=0; i<16; i++) {
      walk.step(.016,0,0,Math.PI/8,1,true)
      const head = new Vector3(x,1.55,z)
      const ray = new Raycaster(eye,head.clone().sub(eye).normalize(),.1,eye.distanceTo(head))
      const blocker = ray.intersectObject(studio.scene.getObjectByName('Studio shell')!)
        .find(hit => hit.object instanceof Mesh && hit.object.material.opacity > .05)
      assert.equal(blocker?.object.name, undefined)
    }
  }
})

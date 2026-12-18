import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh } from 'three'
import { createWalk } from '../src/player/walk.ts'
import { destinations } from '../src/player/travel.ts'
import { createLayout } from '../src/world/layout.ts'
import { createStudio, disposeModels } from '../src/world/studio.ts'

function soles({root}: ReturnType<typeof createWalk>) {
  root.updateMatrixWorld()
  return ['Left shoe','Right shoe'].map(name =>
    new Box3().setFromObject(root.getObjectByName(name)!,true).min.y)
}

test('both feet descend once, absorb impact and settle without moving the camera or shadow', () => {
  const studio = createStudio()
  const walk = createWalk(studio)
  const {root} = walk
  const shadow = root.children.find(child => child instanceof Mesh && !child.castShadow)!
  const coat = root.getObjectByName('Coat')!
  const rest = coat.position.y
  walk.startLanding()
  walk.step(0,0,0,0,0,false)
  const eye = studio.camera.position.clone()
  const direction = studio.camera.quaternion.clone()
  let previous = soles(walk)[0]!
  assert.ok(previous > .5)
  let lowest = rest
  for (let i=1; i<=80; i++) {
    walk.step(.01,0,0,0,0,false)
    const feet = soles(walk)
    assert.ok(feet.every(y => y >= -1e-6 && y <= previous+1e-6))
    previous = feet[0]!
    if (i === 30) assert.ok(previous > .05)
    if (i >= 46) {
      assert.ok(previous < 1e-6)
      lowest = Math.min(lowest,coat.position.y)
    }
    assert.equal(root.position.y,0)
    assert.ok(Math.abs(shadow.position.y) < .01)
    assert.ok(studio.camera.position.distanceTo(eye) < 1e-8)
    assert.ok(studio.camera.quaternion.angleTo(direction) < 1e-6)
  }
  assert.ok(lowest < rest-.02 && Math.abs(coat.position.y-rest) < .01)
  walk.startLanding()
  walk.step(.01,0,0,0,0,false)
  assert.ok(soles(walk).every(y => Math.abs(y) < 1e-6))
})

test('reduced motion skips the drop or cancels it permanently', () => {
  for (const immediate of [true,false]) {
    const walk = createWalk(createStudio())
    walk.startLanding()
    if (!immediate) walk.step(.05,0,0,0,0,false)
    for (const reduced of [true,false]) {
      walk.step(0,0,0,0,0,reduced)
      assert.ok(soles(walk).every(y => Math.abs(y) < 1e-6))
    }
  }
})

test('held forward input works from the first frame and stops on release', () => {
  const walk = createWalk(createStudio())
  walk.startLanding()
  for (let frame=0; frame<50; frame++) {
    const z = walk.root.position.z
    walk.step(.02,0,1,0,0,false)
    assert.ok(walk.root.position.z < z)
    assert.ok(soles(walk).every(y => y >= -1e-6))
  }
  const stop = walk.root.position.clone()
  walk.step(.02,0,0,0,0,false)
  assert.deepEqual(walk.root.position,stop)
})

test('room changes and fast travel during the drop arrive grounded', t => {
  const context = {beginPath(){},roundRect(){},fill(){},fillRect(){},fillText(){}}
  Object.defineProperty(globalThis,'document',{
    value:{createElement:()=>({getContext:()=>context})},configurable:true,
  })
  t.after(()=>{Reflect.deleteProperty(globalThis,'document')})
  const rooms = [createLayout([],0,2),createLayout([],1,2)]
  for (const travel of [true,false]) {
    const studio = createStudio(rooms[0]!)
    t.after(()=>disposeModels(studio.scene))
    const walk = createWalk(studio,rooms)
    walk.startLanding()
    walk.step(.05,0,0,0,0,false)
    if (travel) walk.travel(destinations(rooms)[0]!)
    else walk.visit(1)
    assert.ok(soles(walk).every(y => Math.abs(y) < 1e-6))
    walk.visit(0)
    walk.step(.05,0,0,0,0,false)
    assert.ok(soles(walk).every(y => Math.abs(y) < 1e-6))
  }
})

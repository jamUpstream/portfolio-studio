import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Color, Light, PointLight, Points } from 'three'
import { createStudio, disposeModels } from '../src/world/studio.ts'

test('evening keeps one shadow caster, illuminates the pendants and restores daylight exactly', () => {
  const { scene, setNight, sun } = createStudio()
  const lightState = () => {
    const lights: Light[] = []
    scene.traverseVisible(o => { if (o instanceof Light) lights.push(o) })
    return lights
  }
  const palette = () => lightState().map(o => [o.color.getHex(), o.intensity])
  const day = palette()
  assert.ok(scene.background instanceof Color)
  const paper = scene.background.getHex()
  const stars = scene.getObjectByName('Stars')
  assert.ok(stars instanceof Points && !stars.visible)
  setNight(true)
  assert.ok(stars.visible)
  assert.notEqual(scene.background.getHex(), paper)
  assert.equal(scene.fog?.color.getHex(), scene.background.getHex())
  assert.deepEqual(lightState().filter(l => l.castShadow), [sun])
  assert.equal(lightState().filter(l => l instanceof PointLight).length, 3)
  const night = palette()
  setNight(true)
  assert.deepEqual(palette(), night)
  setNight(false)
  assert.deepEqual(palette(), day)
  assert.equal(scene.background.getHex(), paper)
  assert.equal(scene.fog?.color.getHex(), paper)
  assert.equal(stars.visible, false)
})

test('window motes respond to reduced motion at runtime and release their geometry', () => {
  const { scene, animate } = createStudio()
  const motes = scene.getObjectByName('Window motes')
  assert.ok(motes instanceof Points)
  const positions = () => Array.from(motes.geometry.getAttribute('position').array)
  const start = positions()
  animate(.05, false)
  const moved = positions()
  assert.notDeepEqual(moved, start)
  animate(.05, true)
  assert.equal(motes.visible, false)
  assert.deepEqual(positions(), moved)
  animate(.05, false)
  assert.equal(motes.visible, true)
  let disposed = false
  motes.geometry.addEventListener('dispose', () => { disposed = true })
  disposeModels(scene)
  assert.ok(disposed)
})

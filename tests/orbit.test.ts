import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, Raycaster, Vector3 } from 'three'
import { createStudio, frameStudio } from '../src/world/studio.ts'
import { createFollowCamera } from '../src/player/camera.ts'

function setup() {
  const studio = createStudio()
  const sun = studio.scene.getObjectByName('Sun')
  const moon = studio.scene.getObjectByName('Moon')
  assert.ok(sun instanceof Mesh && moon instanceof Mesh)
  return {studio,sun,moon}
}

test('each toggle sets to the right and rises from the left, with blended lighting', () => {
  const {studio,sun,moon} = setup()
  const rest = sun.position.clone()
  assert.ok(rest.z < -25 && sun.visible && !moon.visible)
  for (const night of [true,false]) {
    const [outgoing,incoming] = night ? [sun,moon] : [moon,sun]
    studio.setNight(night,true)
    let last = rest.x, rising = -Infinity, overlap = false, apex = false
    for (let i=0;i<120;i++) {
      studio.animate(.02,false)
      if (outgoing.visible) {
        assert.ok(outgoing.position.x>=last)
        last = outgoing.position.x
        if (outgoing.position.y > rest.y+.25) apex = true
      }
      if (incoming.visible) {
        assert.ok(incoming.position.x>=rising)
        rising = incoming.position.x
        if (outgoing.visible && incoming.position.x < -5 && outgoing.position.x>4) {
          assert.ok(studio.sun.intensity>.95 && studio.sun.intensity<2.3)
          overlap = true
        }
      }
    }
    assert.ok(apex && overlap && last>8)
    assert.ok(!outgoing.visible && incoming.visible && incoming.position.equals(rest))
    assert.equal(studio.sun.intensity,night ? .95 : 2.3)
  }
})

test('restore and reduced motion skip the arc, fast toggles stay continuous and settle', () => {
  const {studio,sun,moon} = setup()
  const rest = sun.position.clone()
  studio.setNight(true)
  assert.ok(moon.visible && !sun.visible && moon.position.equals(rest))
  studio.setNight(false,true)
  studio.animate(.4,false)
  const midway = moon.position.clone()
  assert.ok(midway.x>rest.x)
  studio.setNight(true,true)
  assert.deepEqual(moon.position,midway)
  for (let i=0;i<160;i++) studio.animate(.02,false)
  assert.ok(moon.visible && !sun.visible && moon.position.equals(rest))
  studio.setNight(false,true)
  studio.animate(.2,false)
  studio.animate(.01,true)
  assert.ok(!moon.visible && sun.visible && sun.position.equals(rest))
})

test('the resting sky fits the rear pane on desktop and portrait entry cameras', () => {
  const {studio,sun} = setup()
  const {camera,scene} = studio
  const entrance = {x:0,z:2.58}
  scene.updateMatrixWorld()
  const obstacles = [scene.getObjectByName('Studio shell')!,scene.getObjectByName('Sage hills')!]
  for (const [w,h] of [[2560,1080],[1440,900],[390,844],[320,655]] as const) {
    frameStudio(camera,w,h)
    createFollowCamera(camera,entrance,6).update(entrance,0,true,true,true)
    camera.updateMatrixWorld()
    for (let i=0;i<24;i++) {
      const point = new Vector3(Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12),0).add(sun.position)
      const screen = point.clone().project(camera)
      assert.ok(Math.abs(screen.x)<1 && Math.abs(screen.y)<1)
      const ray = new Raycaster(camera.position,point.sub(camera.position).normalize(),0,42)
      assert.ok(!ray.intersectObjects(obstacles).some(h=>h.object instanceof Mesh && h.object.material.colorWrite))
    }
  }
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, Raycaster, Vector3 } from 'three'
import { landscapeChoice } from '../src/data/content.ts'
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

test('saved scenery only accepts the three built-in views',()=>{
  for(const value of ['city','coast','hills'])assert.equal(landscapeChoice(value),value)
  for(const value of [null,{},false,'constructor','/custom.glb'])assert.equal(landscapeChoice(value),'hills')
})

test('three different panoramas leave the celestial path open and keep meshes outside',()=>{
  const counts=new Set<number>()
  for(const id of ['hills','coast','city'] as const){
    const view=createOutlook(id)
    assert.ok(view.children.length<=2)
    let vertices=0
    for(const part of view.children){
      assert.ok(part instanceof Mesh)
      const pos=part.geometry.getAttribute('position')
      assert.equal(pos.count,part.geometry.getAttribute('color').count)
      for(let i=0;i<pos.count;i++)assert.ok(Math.hypot(pos.getX(i),pos.getZ(i))>8)
      vertices+=pos.count
    }
    counts.add(vertices)
    assert.ok(vertices<36000)
    const eye=new Vector3(0,2.6,6)
    const sun=new Vector3(-4.43,3.92,-33)
    assert.equal(new Raycaster(eye,sun.sub(eye).normalize(),.1,38).intersectObject(view).length,0)
  }
  assert.equal(counts.size,3)
})

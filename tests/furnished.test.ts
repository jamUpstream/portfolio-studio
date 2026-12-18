import test, {type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { projects, studioLabel } from '../src/data/content.ts'
import { createRooms, doorZ } from '../src/world/layout.ts'
import { createStudio, frameStudio } from '../src/world/studio.ts'
import { createWalk } from '../src/player/walk.ts'

function setup(t: TestContext, count: number) {
  const context = { beginPath(){}, roundRect(){}, fill(){}, fillRect(){}, fillText(){} }
  Object.defineProperty(globalThis, 'document', {
    value:{ createElement:() => ({ getContext:() => context }) }, configurable:true,
  })
  t.after(() => { Reflect.deleteProperty(globalThis,'document') })
  const rooms = createRooms(Array.from({length:count}, (_,i) => ({
    ...projects[i%5]!, id:String(i),
  })))
  const studio = createStudio(rooms[0]!)
  return { rooms, studio, walk:createWalk(studio,rooms) }
}

for (const count of [0,1,5,6,12]) {
  test(count + ' projects keep desks, walking limits and sightlines in sync in every studio', t => {
    const {rooms,studio,walk} = setup(t,count)
    const {scene,camera} = studio
    for (const layout of rooms) {
      walk.visit(layout.index)
      assert.equal(studio.layout,layout)
      assert.equal(scene.getObjectsByProperty('name','Furniture').length,1)
      assert.equal(Boolean(scene.getObjectByName('About')),layout.index===0)
      assert.equal(Boolean(scene.getObjectByName('Experience and contact')),layout.index===0)
      assert.equal(Boolean(scene.getObjectByName(studioLabel(layout.index+2))),layout.next)
      assert.equal(Boolean(scene.getObjectByName(studioLabel(layout.index))),layout.previous)
      const contents = scene.getObjectByName('Furniture')!
      const covers = contents.getObjectsByProperty('name','Project cover')
      assert.equal(covers.length,layout.desks.length)
      const floor = new Box3().setFromObject(scene.getObjectByName('Floor')!)
      assert.ok(Math.abs(floor.max.x-layout.halfWidth)<.001)
      walk.step(.016,0,0,0,0,true)
      for (const object of covers) assert.ok(object instanceof Mesh && object.material.opacity===1)
      walk.root.position.set(0,0,-1.95)
      for (let i=0;i<180;i++) walk.step(.05,1,0,0,0,true)
      assert.ok(Math.abs(walk.root.position.x - (layout.halfWidth-.59))<.001)
      scene.updateMatrixWorld()
      const sideStations = layout.index===0 ? [layout.about,layout.timeline] : layout.benches
      for (const {approach} of [...sideStations,...layout.desks]) {
        walk.root.position.set(approach.x,0,approach.z)
        for (let i=0;i<8;i++) {
          walk.step(.016,0,0,Math.PI/4,0,true)
          const target = walk.root.position.clone().setY(.95)
          const eye = camera.position
          const ray = new Raycaster(eye,new Vector3().subVectors(target,eye).normalize(),.1,eye.distanceTo(target))
          const block = ray.intersectObject(contents).find(h => h.object instanceof Mesh && h.object.material.opacity>.1)
          assert.ok(!block, 'Blocked view at ' + target.toArray() + ' from ' + eye.toArray())
        }
      }
    }
  })
}

test('only exterior sides have windows, including the return trip and single studio', t => {
  const {studio,rooms} = setup(t,12)
  const shell = studio.scene.getObjectByName('Studio shell')!
  const single = createRooms(projects)[0]!
  for (const layout of [...rooms, rooms[1]!, rooms[0]!, single]) {
    studio.setRoom(layout)
    studio.scene.updateMatrixWorld()
    for (const side of [-1,1]) {
      const connected = side===1 ? layout.next : layout.previous
      const direction = side===1 ? 'East' : 'West'
      const ray = (y:number,z:number) => new Raycaster(
        new Vector3(0,y,z),new Vector3(side,0,0),0,7)
      for (const z of [-2.16,-.6,1.97]) {
        for (const y of [1.65,2.6,4.12]) {
          assert.equal(ray(y,z).intersectObject(shell).length>0,connected,
            direction+' wall in room '+layout.index+' at '+y+','+z)
        }
      }
      if (connected) {
        const hit = ray(2.08,doorZ).intersectObject(studio.scene)[0]!
        assert.equal(hit.object.name, studioLabel(layout.index+1+side))
      }
    }
  }
})

test('walk east twice and back through the west doors without bouncing, leaking or crossing a closed wall', t => {
  const {walk,studio,rooms} = setup(t,12)
  frameStudio(studio.camera,1440,900)
  walk.step(.016,0,0,0,0,true)
  studio.camera.updateMatrixWorld()
  const plaque = new Vector3(5.60,2.08,doorZ+.43).project(studio.camera)
  assert.ok(plaque.x < .97, 'Door plaque cropped at desktop arrival')
  const first = studio.scene.getObjectByName('Project cover') as Mesh
  let disposed = 0
  first.geometry.addEventListener('dispose',()=>disposed++)
  walk.root.position.set(0,0,doorZ)
  for (const [direction, index] of [[1,1],[1,2],[-1,1],[-1,0]] as const) {
    for(let i=0;i<130 && studio.layout!==rooms[index];i++) walk.step(.05,direction,0,0,0,false)
    assert.equal(studio.layout,rooms[index])
    const arrival = walk.root.position
    assert.ok(arrival.x*direction < -4 && Math.abs(arrival.z-doorZ)<.01)
    assert.ok(Math.abs(studio.camera.position.x-arrival.x)<.01)
    for(let i=0;i<15;i++) walk.step(.05,0,0,0,0,false)
    assert.equal(studio.layout,rooms[index])
    if(index===2) {
      for(let i=0;i<120;i++) walk.step(.05,1,0,0,0,true)
      assert.equal(studio.layout,rooms[2])
    }
  }
  assert.equal(disposed,1)
  // Sliding down the jamb must not leave the visitor pinned at the threshold.
  walk.root.position.set(5.16,0,1.51)
  for(let i=0;i<6;i++) walk.step(.05,0,1,0,0,true)
  assert.equal(studio.layout,rooms[1])
  walk.visit(0)
  walk.visit(-1)
  walk.visit(3)
  assert.equal(studio.layout,rooms[0])
})

test('entry places each furnishing once without lifting desk shadows or moving collision', t => {
  const {studio,walk,rooms} = setup(t,6)
  const items = studio.scene.getObjectByName('Furniture')!.children
  const shadows = studio.scene.getObjectsByProperty('name','Desk contact')
  const obstacles = structuredClone(rooms[0]!.obstacles)
  const heights = items.map(()=>[] as number[])
  assert.ok(shadows.length >= 5)
  walk.startLanding()
  for (let frame=0;frame<=84;frame++) {
    walk.step(frame ? .01 : 0,0,0,0,0,false)
    items.forEach((item,i)=>heights[i]!.push(item.position.y))
    for (const shadow of shadows) assert.ok(Math.abs(shadow.position.y+shadow.parent!.position.y-.002)<1e-6)
  }
  const firstBounce = heights.map(samples=>{
    assert.ok(samples[0]! > .3 && Math.min(...samples)===0)
    assert.ok(samples.slice(-8).every(y=>y===0))
    const up = samples.findIndex((y,i)=>i>0 && y>samples[i-1]!)
    assert.ok(up>0 && Math.max(...samples.slice(up))<.10)
    return up
  })
  assert.ok(new Set(firstBounce).size>3)
  assert.deepEqual(rooms[0]!.obstacles,obstacles)
})

test('reduced motion cancels furniture placement even during a drop', t => {
  const {studio,walk} = setup(t,5)
  const items = studio.scene.getObjectByName('Furniture')!.children
  walk.startLanding()
  walk.step(.05,0,0,0,0,false)
  assert.ok(items.every(item=>item.position.y>0))
  for (const reduced of [true,false]) {
    walk.step(.05,0,0,0,0,reduced)
    assert.ok(items.every(item=>item.position.y===0))
  }
})

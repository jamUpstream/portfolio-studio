import test, {type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { cafeId, projects, studioLabel } from '../src/data/content.ts'
import { connectingRoom, createRooms, doorZ } from '../src/world/layout.ts'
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
      const connected = side===1 ? layout.next : layout.previous || layout.partyDoor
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
        assert.equal(hit.object.name, studioLabel(connectingRoom(layout,side)+1))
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

test('loose balls roll, settle and reset on travel without changing the walking path', t => {
  const {studio,walk,rooms} = setup(t,6)
  const balls = () => studio.scene.getObjectsByProperty('name','Play ball')
  assert.equal(balls().length,2)
  const ball = balls()[0]!
  const start = ball.position.clone()
  const sphere = ball.getObjectByName('Rolling panels')!
  walk.startLanding()
  walk.step(.05,0,0,0,0,false)
  assert.ok(sphere.position.y > .4)
  for(let i=0;i<20;i++) walk.step(.05,0,0,0,0,false)
  assert.equal(sphere.position.y,.16)
  walk.root.position.x = start.x
  for(let i=0;i<11;i++) walk.step(.05,0,1,0,0,false)
  assert.ok(start.z-ball.position.z > .2)
  assert.ok(sphere.quaternion.angleTo(sphere.quaternion.clone().identity()) > .1)
  assert.ok(Math.abs(walk.root.position.z-(2.58-11*.05*2.15))<1e-6)
  const contact = ball.position.z
  for(let i=0;i<100;i++) walk.step(.05,0,0,0,0,false)
  assert.ok(ball.position.z < contact)
  const rest = ball.position.clone()
  walk.step(.05,0,0,0,0,false)
  assert.deepEqual(ball.position,rest)
  walk.travel({id:'entry',label:'Entrance',kind:'entry',room:0,x:0,z:2.58,yaw:0})
  assert.deepEqual(ball.position,start)
  assert.equal(sphere.quaternion.w,1)
  walk.root.position.x = start.x
  for(let i=0;i<11;i++) walk.step(.05,0,1,0,0,true)
  assert.ok(ball.position.z < start.z)
  const direct = ball.position.clone()
  walk.step(.05,0,0,0,0,true)
  assert.deepEqual(ball.position,direct)
  walk.visit(1)
  assert.equal(studio.layout,rooms[1])
  assert.deepEqual(balls()[0]!.position,start)
  walk.visit(0)
  assert.equal(balls().length,2)
  assert.deepEqual(balls()[0]!.position,start)
})

test('both balls are in frame and clear of the welcome sign at the entrance', t => {
  const {studio:{scene,camera},walk} = setup(t,6)
  for (const [width,height] of [[1440,900],[390,844],[320,568]] as const) {
    frameStudio(camera,width,height)
    walk.step(.016,0,0,0,0,true)
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    for (const ball of scene.getObjectsByProperty('name','Play ball')) {
      const center = ball.getObjectByName('Rolling panels')!.getWorldPosition(new Vector3())
      for (const side of [-1,1]) {
        const edge = center.clone()
        edge.x += center.y*side
        assert.ok(Math.abs(edge.project(camera).x)<1,'clipped at '+width)
      }
      const eye = camera.position
      const ray = new Raycaster(eye,center.clone().sub(eye).normalize(),.1,eye.distanceTo(center))
      assert.equal(ray.intersectObject(scene.getObjectByName('Furniture')!).length,0,'hidden at '+width)
    }
  }
})

test('each gallery bench stays visible while seated, through a change of clothes and a camera turn', t => {
  const {studio,walk,rooms} = setup(t,12)
  assert.equal(walk.seatAction,undefined)
  for (const room of rooms.slice(1)) {
    walk.visit(room.index)
    for (const bench of room.benches) {
      const advance = (moving=0)=>walk.step(.05,moving,0,0,0,false)
      walk.root.position.set(bench.x-.65,0,2.58)
      assert.equal(walk.seatAction,'sit')
      walk.toggleSeat()
      advance()
      assert.ok(walk.root.position.x < bench.x)
      for(let i=0;i<24;i++) advance()
      assert.equal(walk.seatAction,'stand')
      assert.ok(Math.abs(walk.root.position.x-bench.x)<.001)
      assert.ok(Math.abs(walk.root.position.z-bench.z+.24)<.001)
      assert.ok(Math.abs(Math.sin(walk.root.rotation.y/2))<1e-6)
      assert.ok(studio.camera.position.z < bench.z)
      walk.dress({hair:2,hat:2,top:1,glasses:1,bag:1,skin:2,hairColor:1,hatColor:1,shirt:1,pants:1,shoes:1})
      assert.ok(walk.root.getObjectByName('Left shoe')!.position.y>.2)
      for(let i=0;i<8;i++) {
        walk.step(.016,0,0,Math.PI/4,0,true)
        const model=studio.scene.getObjectsByProperty('name','Reading bench').find(o=>o.position.x===bench.x)!
        model.traverse(o=>{if (o instanceof Mesh) assert.equal(o.material.opacity,1)})
      }
      walk.toggleSeat()
      for(let i=0;i<14;i++) advance()
      assert.equal(walk.seatAction,'sit')
      assert.ok(walk.root.position.z<=bench.z-.86)
      assert.equal(walk.root.getObjectByName('Left shoe')!.position.y,0)
    }
  }
})

test('reduced motion sits instantly, movement stands and travel cancels the pose', t => {
  const {walk,rooms} = setup(t,6)
  const bench=rooms[1]!.benches[0]!
  walk.visit(1)
  walk.root.position.set(bench.x,0,2.58)
  walk.toggleSeat()
  walk.step(.016,0,0,0,0,true)
  assert.equal(walk.seatAction,'stand')
  assert.equal(walk.root.position.z,bench.z-.24)
  walk.step(.016,0,1,0,0,true)
  assert.equal(walk.seatAction,'sit')
  assert.ok(walk.root.position.z<=2.78)
  walk.toggleSeat()
  walk.step(.05,0,0,0,0,false)
  walk.visit(0)
  assert.equal(walk.seatAction,undefined)
  assert.equal(walk.root.position.z,2.58)
  assert.equal(walk.root.getObjectByName('Left shoe')!.position.y,0)
})

test('the approach keeps its bench visible and an interrupted sit returns without a sideways snap', t => {
  const {studio,walk,rooms} = setup(t,6)
  walk.visit(1)
  const bench = rooms[1]!.benches[0]!
  const start = bench.x+.8
  walk.root.position.set(start,0,2.58)
  walk.step(.016,0,0,0,0,true)
  const seat = studio.scene.getObjectsByProperty('name','Reading bench')[0]!
  seat.traverse(o=>{if(o instanceof Mesh) assert.equal(o.material.opacity,1)})
  walk.toggleSeat()
  walk.step(.05,0,0,0,0,false)
  walk.step(.05,1,0,0,0,false)
  assert.ok(Math.abs(walk.root.position.x-start)<.01)
})

test('both animated and instant sit land on the café upholstery and stand back on the floor',t=>{
  const {studio,walk}=setup(t,5)
  walk.visit(cafeId)
  for(const chair of studio.layout!.benches){
    const reduced=chair.x<0
    const settle=()=>{
      for(let i=0;i<(reduced?1:24);i++)walk.step(.05,0,0,0,0,reduced)
      walk.root.updateMatrixWorld(true)
    }
    const part=(name:string)=>new Box3().setFromObject(walk.root.getObjectByName(name)!,true)
    walk.root.position.set(chair.x,0,chair.approach.z)
    walk.toggleSeat()
    settle()
    assert.equal(walk.seatAction,'stand')
    assert.ok(Math.abs(part('Left leg').min.y-.4)<.02)
    assert.ok(part('Left shoe').min.y>0)
    walk.toggleSeat()
    settle()
    assert.ok(Math.abs(part('Left shoe').min.y)<.001)
  }
})

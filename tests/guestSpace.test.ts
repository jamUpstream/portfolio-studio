import test from 'node:test'
import assert from 'node:assert/strict'
import { projects } from '../src/data/content.ts'
import { createLayout } from '../src/world/layout.ts'
import { guestLanding } from '../src/player/guestSpace.ts'
import { type Position } from '../src/player/collision.ts'
import { nearestDesk } from '../src/player/triggers.ts'
import { entry } from '../src/player/travel.ts'
import { createStudio } from '../src/world/studio.ts'
import { createWalk } from '../src/player/walk.ts'
import { defaultLook } from '../src/player/look.ts'

const peer={x:.8,z:0,id:'b',room:0}
const room=createLayout(projects,0,2)
const separation=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)

test('occupied desk and entrance destinations choose nearby clear space in the same room',()=>{
  for(const desk of room.desks) {
    const other={...peer,...desk.approach}
    const spot=guestLanding(desk.approach,[other],room)
    assert.ok(separation(spot,other)>.8)
    assert.equal(nearestDesk(room,spot),desk)
  }
  const visitors=[{...peer,...entry,room:1}]
  assert.deepEqual(guestLanding(entry,visitors,room),entry)
  const second=createLayout([],1,2)
  assert.ok(separation(guestLanding(entry,visitors,second),entry)>.8)
})

function setup(t: test.TestContext) {
  const context={beginPath(){},roundRect(){},fill(){},fillRect(){},fillText(){}}
  Object.defineProperty(globalThis,'document',{
    value:{createElement:()=>({getContext:()=>context})},configurable:true,
  })
  t.after(()=>{Reflect.deleteProperty(globalThis,'document')})
  const second=createLayout([],1,2)
  const studio=createStudio(room)
  const walk=createWalk(studio,[room,second])
  const pos=walk.root.position
  const local={...entry,id:'a',name:'A',seat:0,look:defaultLook,owner:false,room:0,updated_at:''}
  const visitor={...local,id:'b',x:1.05}
  return {walk,pos,local,visitor,second}
}

test('walk straight through another guest and still stop at furniture',t=>{
  const {walk,pos,local,visitor}=setup(t)
  walk.setGuests(local,[visitor])
  for(let i=0;i<12;i++)walk.step(.05,1,0,0,0,true)
  assert.ok(pos.x>visitor.x)
  assert.equal(pos.z,visitor.z)
  for(let i=0;i<40;i++)walk.step(.05,1,0,0,0,true)
  assert.ok(pos.x>2.5 && pos.x<room.timeline.x-room.timeline.width/2)
})

test('overlapping player updates never push an idle visitor',t=>{
  const {walk,pos,local,visitor}=setup(t)
  walk.setGuests(local,[{...visitor,x:local.x}])
  for(let i=0;i<60;i++)walk.step(.016,0,0,0,0,true)
  assert.equal(pos.x,local.x)
  assert.equal(pos.z,local.z)
})

test('live roster keeps room arrivals and bench exits clear',t=>{
  const {walk,pos,local,visitor,second}=setup(t)
  const guest={...visitor,room:1,x:0}
  walk.setGuests(local,[guest])
  walk.visit(1)
  assert.ok(separation(pos,guest)>.8)
  const bench=second.benches[0]!
  pos.set(bench.x,0,bench.approach.z)
  walk.toggleSeat()
  walk.step(.05,0,0,0,0,true)
  assert.equal(walk.seatAction,'stand')
  const waiting={...guest,x:bench.x,z:bench.z-1.06}
  walk.setGuests(local,[waiting])
  walk.toggleSeat()
  walk.step(.05,0,0,0,0,true)
  assert.equal(walk.seatSide,0)
  assert.ok(separation(pos,waiting)>=.8)
})

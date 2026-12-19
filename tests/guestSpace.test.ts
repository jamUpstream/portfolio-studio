import test from 'node:test'
import assert from 'node:assert/strict'
import { projects } from '../src/data/content.ts'
import { createLayout } from '../src/world/layout.ts'
import { avoidGuests, guestLanding } from '../src/player/guestSpace.ts'
import { type Position } from '../src/player/collision.ts'
import { nearestDesk } from '../src/player/triggers.ts'
import { entry } from '../src/player/travel.ts'
import { createStudio } from '../src/world/studio.ts'
import { createWalk } from '../src/player/walk.ts'
import { defaultLook } from '../src/player/look.ts'

const origin={x:0,z:0}
const peer={x:.8,z:0,id:'b',room:0}
const room=createLayout(projects,0,2)
const separation=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)

test('direct approach stops, oblique walking slides and visitors can still walk away',()=>{
  const move=(x:number,z:number)=>avoidGuests(origin,{x,z},[peer],'a',.05,room)
  assert.ok(separation(move(.1,0),origin)<1e-8)
  const side=move(.06,.06)
  assert.ok(side.z>=.06 && separation(side,peer)>=.8-1e-8)
  assert.deepEqual(move(-.1,0),{x:-.1,z:0})
  assert.equal(peer.x,.8)
})

test('coincident arrivals separate gently in opposite directions even while idle',()=>{
  let a=origin,b=origin
  for(let i=0;i<60;i++){
    const next=avoidGuests(a,a,[{...b,id:'b',room:0}],'a',.016,room)
    const other=avoidGuests(b,b,[{...a,id:'a',room:0}],'b',.016,room)
    assert.ok(separation(next,a)<.03 && separation(other,b)<.03)
    a=next
    b=other
  }
  assert.ok(separation(a,b)>=.799)
  assert.ok(separation(a,b)<=.86)
})

test('an incoming position cannot force the player into a table or through a second guest',()=>{
  const box={minX:-1,maxX:1,minZ:-2,maxZ:-.39}
  const here={...room,obstacles:[box]}
  const beset=avoidGuests(origin,origin,[{...peer,x:0,z:.1}],'a',.05,here)
  assert.ok(beset.z>=-1e-9)
  const squeezed=avoidGuests(origin,origin,[peer,{...peer,id:'c',x:-.5}],'a',.05,here)
  assert.ok(separation(squeezed,peer)>=.799)
})

test('occupied desk and entrance destinations choose nearby clear space in the same room',()=>{
  for(const desk of room.desks) {
    const other={...peer,...desk.approach}
    const spot=guestLanding(desk.approach,[other],room)
    assert.ok(separation(spot,other)>.8)
    assert.equal(nearestDesk(room,spot),desk)
  }
  const visitors=[{...peer,...entry,room:1}]
  assert.deepEqual(guestLanding(entry,visitors,room),entry)
  assert.deepEqual(avoidGuests(entry,entry,visitors,'a',.016,room),entry)
  const second=createLayout([],1,2)
  assert.ok(separation(guestLanding(entry,visitors,second),entry)>.8)
})

test('live roster blocks walking, releases on departure, and keeps bench exits clear',t=>{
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
  walk.setGuests(local,[visitor])
  for(let i=0;i<12;i++)walk.step(.05,1,0,0,0,true)
  assert.ok(Math.abs(pos.x-.25)<1e-6)
  walk.setGuests(undefined,[])
  for(let i=0;i<12;i++)walk.step(.05,1,0,0,0,true)
  assert.ok(pos.x>visitor.x)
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

import assert from 'node:assert/strict'
import test from 'node:test'
import { partyId, projects } from '../src/data/content.ts'
import { createRooms, createPartyLayout, doorSide, doorZ, connectingRoom } from '../src/world/layout.ts'
import { nearBench, standSpot } from '../src/player/seating.ts'
import { createStudio } from '../src/world/studio.ts'
import { createWalk } from '../src/player/walk.ts'
import { readPlayer } from '../src/player/presence.ts'
import { defaultLook } from '../src/player/look.ts'

test('two-way party door is independent of numbered project rooms',()=>{
  for(const n of [0,5,6,11,31]){
    const rooms=createRooms(Array.from({length:n},()=>projects[0]!))
    const party=createPartyLayout(rooms.length)
    assert.equal(rooms.length,Math.max(2,Math.ceil(n/5)))
    assert.equal(party.index,partyId)
    assert.equal(party.desks.length,0)
    assert.equal(doorSide({x:-5.14,z:doorZ},rooms[0]!),-1)
    assert.equal(connectingRoom(rooms[0]!,-1),partyId)
    assert.equal(connectingRoom(party,1),0)
    assert.equal(doorSide({x:5.15,z:doorZ},party),0)
    assert.equal(doorSide({x:8.14,z:doorZ},party),1)
    assert.equal(doorSide({x:-8.14,z:doorZ},party),-1)
  }
})

test('all eight seat anchors match the live bounds, expose clear exits and unique claims',()=>{
  const room=createPartyLayout(2)
  assert.equal(room.benches.length,8)
  const studio={...createStudio(),layout:room}
  const walk=createWalk(studio)
  const seats=new Set<number>()
  for(const bench of room.benches){
    assert.equal(nearBench(room,bench.approach),bench)
    assert.ok(standSpot(room,bench,[]))
    walk.root.position.set(bench.x,0,bench.approach.z)
    walk.toggleSeat()
    walk.step(.1,0,0,0,0,true)
    const seat=walk.seatSide
    const x=Math.sign(seat)*(1.7+1.8*(Math.abs(seat)-1))
    assert.ok(Math.abs(x-walk.root.position.x)<.001)
    const player={room:partyId,seat,x,z:3.4,yaw:0,name:'Guest',look:defaultLook,owner:false,
      id:'00000000-0000-4000-8000-000000000021',updated_at:new Date().toISOString()}
    assert.ok(readPlayer(player))
    assert.equal(readPlayer({...player,seat:5}),undefined)
    if(Math.abs(seat)>1)assert.equal(readPlayer({...player,room:1}),undefined)
    seats.add(seat)
    walk.toggleSeat()
    walk.step(.1,0,0,0,0,true)
    assert.equal(walk.seatSide,0)
  }
  assert.equal(seats.size,8)
})
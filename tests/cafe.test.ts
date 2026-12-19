import test from 'node:test'
import assert from 'node:assert/strict'
import { cafeId, courtId } from '../src/data/content.ts'
import { createCafeLayout,createCourtLayout,connectingRoom,doorSide,doorZ } from '../src/world/layout.ts'
import { nearBench,standSpot } from '../src/player/seating.ts'
import { defaultLook } from '../src/player/look.ts'
import { readPlayer } from '../src/player/presence.ts'
import { remoteWalk } from '../src/player/remoteWalk.ts'
import { atCounter } from '../src/player/coffee.ts'

test('the rooftop connects to Half Court and the workshop, with an unobstructed route down the center',()=>{
  const cafe=createCafeLayout(2),court=createCourtLayout(2)
  assert.equal(connectingRoom(court,-1),cafeId)
  assert.equal(connectingRoom(cafe,1),courtId)
  assert.equal(doorSide({x:5.14,z:doorZ},cafe),1)
  assert.equal(doorSide({x:-5.14,z:doorZ},cafe),-1)
  assert.equal(cafe.desks.length,0)
  assert.equal(cafe.pots.length,0)
  for(const b of cafe.obstacles)assert.ok(b.maxX<-.39||b.minX>.39||b.maxZ<-3.7)
})
test('four café seats agree across the floor plan, claims and visible guest coordinates',()=>{
  const cafe=createCafeLayout(2)
  assert.deepEqual(cafe.benches.map(b=>b.x),[-3.8,-1.6,1.6,3.8])
  for(const b of cafe.benches){
    assert.equal(nearBench(cafe,b.approach),b)
    const exit=standSpot(cafe,b,[])
    assert.ok(exit)
    assert.equal(nearBench(cafe,exit),b)
    const guest={id:'00000000-0000-4000-8000-000000000001',owner:false,name:'Mango',look:defaultLook,
      room:cafeId,x:b.x,z:3.4,yaw:0,seat:b.seat,updated_at:new Date().toISOString()}
    assert.ok(readPlayer(guest))
    for(const update of [{room:1005},{seat:3},{x:5.51},{z:4.1}])assert.equal(readPlayer({...guest,...update}),undefined)
    const other=remoteWalk(guest).pose
    assert.equal(other.x,b.x)
    assert.equal(other.z,3.4)
  }
})
test('coffee is served at the counter and never in another room',()=>{
  const counter={x:-3.15,z:-1.35}
  assert.ok(atCounter(cafeId,counter))
  assert.ok(!atCounter(courtId,counter))
  assert.ok(!atCounter(cafeId,{x:0,z:-1.5}))
  assert.ok(!atCounter(cafeId,{x:-3.15,z:-3.8}))
})

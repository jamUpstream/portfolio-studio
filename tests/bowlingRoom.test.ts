import test from 'node:test'
import assert from 'node:assert/strict'
import { bowlingId,cinemaId,studioLabel } from '../src/data/content.ts'
import { connectingRoom,createBowlingLayout,createCinemaLayout,doorSide,doorZ } from '../src/world/layout.ts'
import { nearCabinet } from '../src/player/arcade.ts'
import { readPlayer } from '../src/player/presence.ts'
import { defaultLook } from '../src/player/look.ts'

test('the bowling approach is clear and reached through the cinema',()=>{
  const room=createBowlingLayout(2)
  assert.equal(connectingRoom(createCinemaLayout(2),-1),bowlingId)
  assert.equal(connectingRoom(room,1),cinemaId)
  assert.equal(studioLabel(room.index+1),'Bowling Alley')
  assert.equal(doorSide({x:5.15,z:doorZ},room),1)
  assert.equal(doorSide({x:-5.15,z:doorZ},room),-1)
  assert.equal(room.benches.length,0)
  assert.ok(room.obstacles.some(b=>b.minX<0 && b.maxX>0 && b.maxZ>=1.38 && b.maxZ<1.42))
  for(const x of [-1.55,0,1.55])for(const z of [1.8,2.65,3.55])assert.equal(nearCabinet(room.index,{x,z}),4)
  for(const [x,z] of [[1.56,2.5],[-1.56,2.5],[0,1.64],[0,3.56]] as const)assert.equal(nearCabinet(room.index,{x,z}),0)
})
test('live bowling indicator only appears on a standing visitor at the alley',()=>{
  const row={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',name:'Mango',owner:false,look:defaultLook,
    room:bowlingId,x:0,z:2.5,yaw:0,seat:0,arcade:4,updated_at:new Date().toISOString()}
  assert.equal(readPlayer(row)?.arcade,4)
  assert.equal(readPlayer({...row,arcade:0})?.room,1006)
  for(const patch of [{room:1009},{room:1004},{arcade:1},{arcade:5},{x:5.51},{z:4.01},{seat:1}])
    assert.equal(readPlayer({...row,...patch}),undefined)
})

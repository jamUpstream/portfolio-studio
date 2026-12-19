import test from 'node:test'
import assert from 'node:assert/strict'
import { bowlingId,golfId,studioLabel } from '../src/data/content.ts'
import { connectingRoom,createBowlingLayout,createGolfLayout,doorSide,doorZ } from '../src/world/layout.ts'
import { golfTees,golfStart,nearCabinet } from '../src/player/arcade.ts'
import { readPlayer } from '../src/player/presence.ts'
import { defaultLook } from '../src/player/look.ts'
import { movePlayer } from '../src/player/controller.ts'

const room=createGolfLayout(2)
test('a visitor can cross the entire garden, enter all six tees and walk back to bowling',()=>{
  assert.equal(connectingRoom(createBowlingLayout(2),-1),golfId)
  assert.equal(connectingRoom(room,1),bowlingId)
  assert.equal(studioLabel(room.index+1),'Mini Golf Garden')
  assert.equal(doorSide({x:14.15,z:doorZ},room),1)
  assert.equal(doorSide({x:-14.15,z:doorZ},room),-1)
  assert.equal(room.halfWidth,15)
  assert.equal(room.halfDepth,11)
  const go=(x:number,z:number,dx:number,dz:number)=>movePlayer({x,z},dx,-dz,0,Math.hypot(dx,dz)/3.7,room.obstacles,room.halfWidth,undefined,room.halfDepth)
  assert.ok(go(13.45,0,-27,0).x< -13)
  assert.ok(go(4.2,-8,0,18).z>9.9)
  assert.equal(golfTees.length,6)
  for(const [i,p] of golfTees.entries()){
    assert.equal(golfStart(p),i)
    assert.equal(nearCabinet(room.index,p),5)
    const side=p.x>=0?4.2:-4.2
    const end=go(side,p.z,p.x-side,0)
    assert.ok(Math.hypot(end.x-p.x,end.z-p.z)<1e-6)
    assert.ok(go(p.x,p.z,0,-4).z>p.z-1)
  }
  for(const [x,z] of [[1.66,9.1],[0,10.06],[0,8.14],[8.4,.76],[6.74,0],[0,-1.16]] as const)
    assert.equal(nearCabinet(room.index,{x,z}),0)
})
test('live golf bounds are limited to standing visitors in the garden',()=>{
  const row={id:'00000000-0000-4000-8000-000000000001',name:'Guest',owner:false,look:defaultLook,
    room:golfId,x:14.5,z:-10.5,yaw:0,seat:0,arcade:5,updated_at:new Date().toISOString()}
  assert.equal(readPlayer(row)?.arcade,5)
  for(const patch of [{room:1009},{room:1006},{arcade:4},{arcade:6},{x:14.51},{z:10.51},{seat:1}])
    assert.equal(readPlayer({...row,...patch}),undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { createGolfLayout,createTrophyLayout,connectingRoom,doorSide,doorZ } from '../src/world/layout.ts'
import { nearTrophy } from '../src/player/trophy.ts'
import { readPlayer } from '../src/player/presence.ts'
import { defaultLook } from '../src/player/look.ts'
import { golfId,trophyId,studioLabel } from '../src/data/content.ts'

const room=createTrophyLayout(2)
test('the gallery connects to golf on the east only and fits all three cases',()=>{
  const garden=createGolfLayout(2)
  assert.equal(connectingRoom(garden,-1),trophyId)
  assert.equal(doorSide({x:-14.2,z:doorZ},garden),-1)
  assert.equal(connectingRoom(room,1),golfId)
  assert.equal(doorSide({x:-6.3,z:doorZ},room),0)
  assert.equal(doorSide({x:6.3,z:doorZ},room),1)
  assert.equal(studioLabel(trophyId+1),'Trophy Room')
  assert.equal(room.obstacles.length,6)
  for(const c of room.cases){
    assert.equal(nearTrophy(room,c.approach)?.section,c.section)
    assert.equal(nearTrophy(room,c),undefined)
    assert.equal(nearTrophy(garden,c.approach),undefined)
  }
  for(let i=0;i<5;i++)assert.equal(nearTrophy(room,{x:(i-2)*1.24,z:-2})?.game,i+1)
  assert.equal(nearTrophy(room,{x:0,z:2.58}),undefined)
})
test('only standing visitors within the gallery bounds are accepted',()=>{
  const row={id:'00000000-0000-4000-8000-000000000001',name:'Guest',owner:false,look:defaultLook,
    room:trophyId,x:6.5,z:4,yaw:0,seat:0,arcade:0,updated_at:new Date().toISOString()}
  assert.equal(readPlayer(row)?.room,trophyId)
  for(const patch of [{room:1009},{arcade:1},{x:-6.51},{z:4.01},{seat:1}])
    assert.equal(readPlayer({...row,...patch}),undefined)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { arcadeId, workshopId } from '../src/data/content.ts'
import { defaultLook } from '../src/player/look.ts'
import { createRoster } from '../src/player/roster.ts'
import { readPlayer } from '../src/player/presence.ts'
import { createArcadeLayout, createWorkshopLayout, connectingRoom, doorSide, doorZ } from '../src/world/layout.ts'
import { nearCabinet, readScores } from '../src/player/arcade.ts'

test('arcade connects to workshop and each cabinet has a clear approach',()=>{
  const layout=createArcadeLayout(2)
  assert.equal(connectingRoom(createWorkshopLayout(2),-1),arcadeId)
  assert.equal(connectingRoom(layout,1),workshopId)
  assert.equal(doorSide({x:-5.15,z:doorZ},layout),-1)
  assert.equal(doorSide({x:5.15,z:doorZ},layout),1)
  assert.equal(layout.benches.length,0)
  for(const [i,x] of [-3.4,0,3.4].entries()){
    assert.equal(nearCabinet(arcadeId,{x,z:-1}),i+1)
    assert.equal(nearCabinet(arcadeId,{x,z:0}),0)
    assert.equal(nearCabinet(workshopId,{x,z:-1}),0)
    assert.ok(layout.obstacles.some(b=>x>b.minX && x<b.maxX && -2.95>b.minZ && -2.95<b.maxZ))
  }
  assert.equal(nearCabinet(arcadeId,{x:1.7,z:-1}),0)
})
test('only standing guests in arcade can have a playing indicator',()=>{
  const row={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',name:'Mango',owner:false,look:defaultLook,
    room:arcadeId,x:0,z:-1,yaw:0,seat:0,arcade:2,updated_at:new Date().toISOString()}
  assert.equal(readPlayer(row)?.arcade,2)
  const roster=createRoster()
  roster.receive({...row,arcade:0})
  roster.receive(row)
  assert.equal(roster.list('')[0]?.arcade,2)
  roster.receive({...row,arcade:0})
  assert.equal(roster.list('')[0]?.arcade,undefined)
  for(const patch of [{arcade:4},{arcade:-1},{room:workshopId},{seat:1},{x:5.51},{z:-4.01}])
    assert.equal(readPlayer({...row,...patch}),undefined)
})
test('leaderboard excludes malformed rows and caps the list',()=>{
  const good={name:'Jam',score:55}
  assert.deepEqual(readScores([null,{...good,score:-1},{name:3,score:0},good]),[good])
  assert.equal(readScores(Array(25).fill(good)).length,20)
})

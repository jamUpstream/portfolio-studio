import test from 'node:test'
import assert from 'node:assert/strict'
import { bowlingId, golfId, partyId, projects } from '../src/data/content.ts'
import { golfStart } from '../src/player/arcade.ts'
import { defaultLook } from '../src/player/look.ts'
import { destinations, entry } from '../src/player/travel.ts'
import { createWalk } from '../src/player/walk.ts'
import { connectingRoom, createRooms, doorSide, doorZ } from '../src/world/layout.ts'
import { createStudio, disposeModels } from '../src/world/studio.ts'

function setup(t:test.TestContext) {
  const context={beginPath(){},roundRect(){},fill(){},fillRect(){},fillText(){}}
  Object.defineProperty(globalThis,'document',{
    value:{createElement:()=>({getContext:()=>context})},configurable:true,
  })
  const rooms=createRooms(projects)
  const studio=createStudio(rooms[0]!)
  const walk=createWalk(studio,rooms)
  t.after(()=>{
    walk.visit(0)
    disposeModels(studio.scene)
    Reflect.deleteProperty(globalThis,'document')
  })
  const position=walk.root.position
  const golf=destinations(rooms).find(stop=>stop.room===golfId)!
  function canMove(right=1) {
    const start=position.clone()
    const room=studio.layout!
    assert.equal(doorSide(start,room),0)
    for(let i=0;i<5;i++)walk.step(.05,right,0,0,0,true)
    assert.ok((position.x-start.x)*right>.2,`Stuck in room ${room.index} at ${start.x}, ${start.z}`)
    assert.equal(studio.layout,room)
  }
  return {studio,walk,position,golf,canMove}
}

for(const route of ['Stations','room arrow']){
  test(route+' reaches a playable tee with room to walk, including when occupied',t=>{
    const {studio,walk,position,golf,canMove}=setup(t)
    const self={...entry,id:'a',name:'A',seat:0,look:defaultLook,owner:false,room:bowlingId,updated_at:''}
    const guest={...self,id:'b',room:golfId,x:golf.x,z:golf.z}
    for(const occupied of [false,true]){
      walk.visit(bowlingId)
      walk.setGuests(self,occupied?[guest]:[])
      if(route==='Stations')walk.travel(golf)
      else walk.visit(connectingRoom(studio.layout!,-1))
      assert.equal(studio.layout?.index,golfId)
      const distance=Math.hypot(position.x-guest.x,position.z-guest.z)
      const tee=golfStart(position)
      canMove()
      assert.equal(tee,0)
      if(occupied)assert.ok(distance>=.84)
    }
  })
}

test('walking through Bowling’s west door enters the east path, away from the tees',t=>{
  const {studio,walk,position,canMove}=setup(t)
  walk.visit(bowlingId)
  walk.root.position.set(-5.05,0,doorZ)
  walk.step(.05,-1,0,0,0,true)
  assert.equal(studio.layout?.index,golfId)
  assert.equal(position.z,doorZ)
  assert.ok(position.x>12)
  canMove(-1)
})

test('top arrows allow immediate movement in the other rooms',t=>{
  const {studio,walk,canMove}=setup(t)
  for(const room of [1,0]) {
    walk.visit(room)
    canMove()
  }
  for(let index=partyId;index<=bowlingId;index++) {
    walk.visit(connectingRoom(studio.layout!,-1))
    assert.equal(studio.layout?.index,index)
    canMove()
  }
})

test('garden scenery keeps its proportions through landscape and room changes',t=>{
  const {studio,walk}=setup(t)
  walk.visit(golfId)
  for(const id of ['hills','coast','city'] as const){
    studio.setScenery(id)
    const {x,y,z}=studio.outlook.scale
    assert.equal(y,x,id+' height')
    assert.equal(z,x,id+' depth')
    const room=studio.layout!
    assert.ok(x*8.6>Math.hypot(room.halfWidth,room.halfDepth),'coast crosses the garden fence')
  }
  walk.visit(bowlingId)
  assert.deepEqual(studio.outlook.scale.toArray(),[1,1,1])
  walk.visit(partyId)
  assert.deepEqual(studio.outlook.scale.toArray(),[1.5,1,1])
})

test('outdoor travel skips hidden shells and restores matching indoor surfaces',t=>{
  const {studio,walk}=setup(t)
  const shell=()=>studio.scene.getObjectByName('Studio shell')!
  const floor=()=>studio.scene.getObjectByName('Floor')!
  const first=[shell().uuid,floor().uuid]
  walk.visit(golfId)
  assert.deepEqual([shell().uuid,floor().uuid],first)
  assert.ok(!floor().visible && !shell().visible)
  walk.visit(bowlingId)
  assert.deepEqual([shell().uuid,floor().uuid],first)
  assert.ok(floor().visible && !shell().visible)
  walk.visit(0)
  assert.ok(shell().visible && floor().visible)
  walk.visit(partyId)
  const wide=[shell().uuid,floor().uuid]
  assert.notEqual(wide[0],first[0])
  assert.notEqual(wide[1],first[1])
  walk.visit(golfId)
  assert.deepEqual([shell().uuid,floor().uuid],wide)
  walk.visit(bowlingId)
  assert.equal(shell().uuid,wide[0])
  assert.notEqual(floor().uuid,wide[1])
  walk.visit(0)
  assert.ok(shell().visible && floor().visible)
  assert.notEqual(shell().uuid,wide[0])
  assert.equal(studio.sun.shadow.camera.right,8)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { courtId,partyId } from '../src/data/content.ts'
import { createCourtLayout,createPartyLayout,connectingRoom,doorSide,doorZ } from '../src/world/layout.ts'
import { defaultLook } from '../src/player/look.ts'
import { readPlayer } from '../src/player/presence.ts'
import { practice,spots,nearSpot,aimLevel,launch,path,flight } from '../src/player/shots.ts'

test('court west of party has only an east door, clear spots and no seats',()=>{
  const court=createCourtLayout(3),party=createPartyLayout(3)
  assert.equal(connectingRoom(party,-1),courtId)
  assert.equal(connectingRoom(court,1),partyId)
  assert.equal(doorSide({x:8.14,z:doorZ},court),1)
  assert.equal(doorSide({x:-8.14,z:doorZ},court),0)
  assert.equal(court.benches.length,0)
  assert.equal(court.desks.length,0)
  for(const p of spots){
    assert.equal(nearSpot(p),p)
    for(const b of court.obstacles)assert.ok(p.x<b.minX-.39||p.x>b.maxX+.39||p.z<b.minZ-.39||p.z>b.maxZ+.39)
  }
  assert.equal(nearSpot({x:4,z:2}),undefined)
})
test('court presence accepts full width and rejects seats, out-of-bounds and unknown rooms',()=>{
  const guest={id:'00000000-0000-4000-8000-000000000001',owner:false,name:'Mango',look:defaultLook,room:courtId,x:8.49,z:3.99,yaw:0,seat:0,updated_at:new Date().toISOString()}
  assert.ok(readPlayer(guest))
  for(const values of [{room:1002},{seat:1},{x:-8.51},{z:4.1}])assert.equal(readPlayer({...guest,...values}),undefined)
})
test('timing repeats and every good shot drops through the hoop while early and late shots deflect',()=>{
  assert.equal(aimLevel(0),0)
  assert.ok(Math.abs(aimLevel(.6)-.5)<.001)
  assert.equal(aimLevel(2.4),0)
  for(const point of spots)for(const timing of [0,.5,1]){
    const shot=launch(point,timing)
    assert.equal(shot.made,timing===.5)
    const at=path(shot,flight)
    assert.ok(Math.abs(at.y-(shot.made?2.65:2.82))<.001)
    assert.ok(path(shot,flight-.1).y>at.y)
    assert.ok(path(shot,flight+.1).y<at.y || !shot.made)
    assert.ok(Math.abs(at.x-(shot.made?0:Math.sign(timing-.5)*.34))<.001)
    assert.ok(Math.abs(at.z+2.95)<.001)
    for(let i=0;i<200;i++){
      const p=path(shot,i*.01)
      assert.ok(p.y>=.162 && p.y<4.64)
    }
  }
})

test('aim cancels safely, each shot scores once, misses reset the streak and leave the best',()=>{
  const game=practice(0), p=spots[0]!
  game.press({x:0,z:3.8})
  assert.equal(game.aiming,false)
  game.press(p)
  game.cancel()
  assert.equal(game.aiming,false)
  for(const delay of [.6,.6,.1,1]){
    game.press(p)
    game.step(delay)
    game.press(p)
    game.press(p)
    assert.equal(game.aiming,false)
    assert.equal(game.step(flight),delay===.6?'made':delay<.6?'early':'late')
    assert.equal(game.step(.15),undefined)
    game.step(1)
    assert.equal(game.shot,undefined)
  }
  assert.equal(game.streak,0)
  assert.equal(game.best,2)
})

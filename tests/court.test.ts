import test from 'node:test'
import assert from 'node:assert/strict'
import { courtId,partyId } from '../src/data/content.ts'
import { createCourtLayout,createPartyLayout,connectingRoom,doorSide,doorZ } from '../src/world/layout.ts'
import { defaultLook } from '../src/player/look.ts'
import { readPlayer } from '../src/player/presence.ts'
import { practice,spots,nearSpot,aimLevel,launch,path,flight } from '../src/player/shots.ts'

test('court links the café and party, clear spots and no seats',()=>{
  const court=createCourtLayout(3),party=createPartyLayout(3)
  assert.equal(connectingRoom(party,-1),courtId)
  assert.equal(connectingRoom(court,1),partyId)
  assert.equal(doorSide({x:8.14,z:doorZ},court),1)
  assert.equal(doorSide({x:-8.14,z:doorZ},court),-1)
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
  for(const values of [{room:1005},{seat:1},{x:-8.51},{z:4.1}])assert.equal(readPlayer({...guest,...values}),undefined)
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

test('each release starts at its actual hand position, even if the hand moves afterwards',()=>{
  for(const p of spots){
    const game=practice(0)
    game.press(p)
    game.step(.6)
    const ball={x:p.x+.12,y:1.49,z:p.z-.43},origin={...ball}
    game.press(p,ball)
    ball.y=0
    assert.deepEqual(path(game.shot!,0),origin)
    assert.deepEqual(path(game.shot!,flight),{x:0,y:2.65,z:-2.95})
  }
})

test('both edges count and outside shots miss the visible green zone',()=>{
  for(const level of [.3799,.38,.62,.6201]){
    const game=practice(0),p=spots[0]!
    game.press(p)
    game.step(1.2*level)
    game.press(p)
    assert.equal(game.step(flight),level<.38?'early':level>.62?'late':'made')
  }
})

test('streaks cycle through narrow, moving and recovery shots using the displayed target',()=>{
  for(const reduced of [false,true]){
    const game=practice(90,reduced),p=spots[0]!
    function score(){
      game.press(p)
      for(let frame=0;frame<72;frame++){
        game.step(1/60)
        const {center,width}=game.zone
        assert.ok(center>=width/2 && center<=1-width/2)
        if(Math.abs(game.level-center)<width/4)break
      }
      game.press(p)
      assert.equal(game.step(flight),'made')
      game.step(1.1)
    }
    for(const [i,width] of [.24,.24,.18,.22,.16,.24,.18,.22,.16,.24].entries()){
      game.press(p)
      assert.equal(game.zone.width,width)
      const start=game.zone.center
      game.step(.6)
      const moving=width===.22 || width===.16
      if(moving){
        assert.equal(game.zone.center===start,reduced)
        assert.ok(Math.abs(game.zone.center-game.level)>width/2)
      }else assert.equal(game.zone.center,.5)
      game.cancel()
      score()
      assert.equal(game.streak,i+1)
    }
    // Release in the old center during each offset stage.
    for(const [streak,miss] of [[11,'early'],[4,'late']] as const){
      for(let i=game.streak;i<streak;i++)score()
      game.press(p)
      game.step(.6)
      game.press(p)
      assert.equal(game.step(flight),miss)
      assert.deepEqual(game.zone,{center:.5,width:.24})
      assert.equal(game.streak,0)
      game.step(1.1)
    }
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {ballRadius,createGolf,holes,obstacleX,putt,stepGolf,stepSeconds,type Golf} from '../src/player/golf.ts'

function play(game:Golf,angle:number,power:number){
  putt(game,angle,power)
  assert.ok(game.moving)
  for(let i=0;i<5/stepSeconds && game.moving;i++)stepGolf(game)
  assert.ok(!game.moving,'putt must settle')
  assert.equal(game.vx,0)
  assert.equal(game.vz,0)
}

test('a straight opening putt drops, ignores double input and stays in the cup',()=>{
  const game=createGolf(holes[0]!)
  putt(game,0,65)
  putt(game,90,100)
  assert.equal(game.vx,0)
  for(let i=0;i<2/stepSeconds;i++)stepGolf(game)
  assert.ok(game.sunk)
  assert.equal(game.x,game.hole.cup.x)
  assert.equal(game.z,game.hole.cup.z)
  putt(game,30,25)
  assert.ok(!game.moving)
})

test('a hard putt skips the lip and rebounds, soft taps stop short',()=>{
  const game=createGolf(holes[0]!)
  putt(game,0,100)
  for(let i=0;i<1/stepSeconds;i++)stepGolf(game)
  assert.ok(!game.sunk && game.vz>0)
  const tap=createGolf(holes[0]!)
  play(tap,90,15)
  assert.ok(tap.x>0 && tap.x<.5)
  assert.equal(tap.z,tap.hole.tee.z)
})

test('both circular bumpers and flat gates deflect the ball',()=>{
  for(const shape of [{radius:.42},{width:1.7,depth:.38}]){
    const game=createGolf({...holes[0]!,obstacles:[{x:0,z:0,...shape}]})
    putt(game,0,65)
    for(let i=0;i<.5/stepSeconds;i++)stepGolf(game)
    assert.ok(game.vz>0 && game.z>.35)
  }
})

test('moving gates follow the game clock, reduced motion keeps them still',()=>{
  const hole=holes.find(h=>h.obstacles.some(o=>o.travel))!
  const obstacle=hole.obstacles.find(o=>o.travel)!
  const active=createGolf(hole),still=createGolf(hole,true)
  for(let i=0;i<.5/stepSeconds;i++){
    stepGolf(active)
    stepGolf(still)
  }
  assert.notEqual(obstacleX(obstacle,active.time),obstacle.x)
  assert.equal(obstacleX(obstacle,still.time),obstacle.x)
  assert.ok(!active.moving && !still.moving)
})

test('each of the six cups is reachable with moving gates and reduced motion',()=>{
  const aces=[[0,65],[40,80],[-5,70],[-40,90],[5,70],[20,90]] as const
  assert.equal(holes.length,aces.length)
  for(const [i,hole] of holes.entries())for(const reduced of [true,false]){
    const game=createGolf(hole,reduced)
    const [angle,power]=!reduced && i===4 ? [38,85] as const : aces[i]!
    play(game,angle,power)
    assert.ok(game.sunk,hole.name)
  }
})

test('repeated putts stay on the green, settle and leave a clear shot',()=>{
  for(const hole of holes){
    let game=createGolf(hole)
    for(let i=0;i<120;i++){
      if(game.sunk)game=createGolf(hole)
      play(game,i*137%360-180,i*31%100+1)
      for(let j=0;j<150;j++)stepGolf(game)
      assert.ok(!game.moving)
      assert.ok(Math.abs(game.x)<=2.7-ballRadius && Math.abs(game.z)<=3.3-ballRadius)
      for(const o of hole.obstacles){
        const dx=Math.abs(obstacleX(o,game.time)-game.x),dz=Math.abs(o.z-game.z)
        const gap='radius' in o?Math.hypot(dx,dz)-o.radius:
          Math.hypot(Math.max(0,dx-o.width/2),Math.max(0,dz-o.depth/2))
        assert.ok(gap>=ballRadius-1e-8,hole.name)
      }
    }
  }
})

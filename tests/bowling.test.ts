import test from 'node:test'
import assert from 'node:assert/strict'
import {createBowling,scoreBowling} from '../src/player/bowling.ts'

const nineOpen=Array<number>(18).fill(0)
test('ten pin scoring applies only earned bonuses and stops at ten frames',()=>{
  assert.deepEqual(scoreBowling([]),{frame:1,score:0,remaining:10,over:false})
  assert.deepEqual(scoreBowling([10,10,3,4]),{frame:4,score:47,remaining:10,over:false})
  assert.equal(scoreBowling([4,6,5,0]).score,20)
  assert.equal(scoreBowling(Array(21).fill(5)).score,150)
  assert.deepEqual(scoreBowling([...nineOpen,2,7]),{frame:10,score:9,remaining:1,over:true})
  assert.deepEqual(scoreBowling([...nineOpen,2,8]),{frame:10,score:10,remaining:10,over:false})
  assert.deepEqual(scoreBowling([...nineOpen,2,8,9]),{frame:10,score:19,remaining:1,over:true})
  assert.deepEqual(scoreBowling([...nineOpen,10,7]),{frame:10,score:17,remaining:3,over:false})
  assert.deepEqual(scoreBowling([...nineOpen,10,7,3]),{frame:10,score:20,remaining:0,over:true})
  assert.deepEqual(scoreBowling([...nineOpen,10,10]),{frame:10,score:20,remaining:10,over:false})
  assert.deepEqual(scoreBowling(Array(12).fill(10)),{frame:10,score:300,remaining:0,over:true})
})

test('the ball rolls into the gutter and stays there, double input is ignored',()=>{
  const game=createBowling()
  game.roll(1.5,.6)
  game.roll(0,1)
  game.step(.76)
  assert.ok(game.rolling && game.ball.gutter && game.ball.x>1.2)
  game.step(1.2)
  assert.deepEqual(game.rolls,[0])
  assert.equal(game.frame,1)
  game.roll(-1.5,1)
  game.step(2)
  assert.equal(game.frame,2)
  assert.equal(game.score,0)
  assert.equal(game.remaining,10)
})

test('a glance deflects the ball and the second throw keeps surviving pins',()=>{
  const game=createBowling()
  game.roll(.44,.6)
  game.step(.8)
  assert.ok(game.pins.some(p=>p.fall>0))
  assert.ok(Math.abs(game.ball.x-(1.05-game.ball.z)*.44/3.55)>.005)
  game.step(1.1)
  assert.ok(game.score>0 && game.score<10)
  assert.equal(game.remaining,10-game.score)
  assert.equal(game.pins.filter(p=>p.visible).length,game.remaining)
  game.roll(-1.5,.8)
  game.step(2)
  assert.equal(game.frame,2)
  assert.equal(game.remaining,10)
  assert.equal(game.pins.filter(p=>p.visible).length,10)
})

test('frame rate does not affect play, and resetting a throw restores the rack',()=>{
  const games=[30,60,120].map(rate=>{
    const game=createBowling()
    game.roll(.15,.82)
    for(let i=0;i<rate;i++)game.step(1/rate)
    return game
  })
  for(const game of games){
    assert.deepEqual(game.pins,games[0]!.pins)
    assert.deepEqual(game.ball,games[0]!.ball)
  }
  const game=games[0]!
  game.reset()
  assert.deepEqual(game.pins,createBowling().pins)
  assert.deepEqual(game.rolls,[])
  assert.equal(game.rolling,false)
  assert.equal(game.ball.z,1.05)
})

test('a firm pocket hit topples all ten, finishes with two bonus shots and locks the score',()=>{
  const game=createBowling()
  for(let i=0;i<12;i++){
    game.roll(i%2===0?.15:-.15,1)
    game.step(1.5)
    assert.ok(game.pins.every(p=>p.visible && p.fall>1.5))
    assert.equal(game.remaining,0)
    game.step(.35)
    assert.equal(game.rolling,false)
    assert.equal(game.over,i===11)
    assert.equal(game.frame,Math.min(i+2,10))
    assert.equal(game.remaining,game.over?0:10)
  }
  assert.equal(game.score,300)
  game.roll(.15,1)
  assert.equal(game.rolling,false)
  assert.equal(game.rolls.length,12)
})

test('a slower pocket hit leaves pins, spare clears them and final gutter gets no bonus points',()=>{
  const game=createBowling()
  for(let i=0;i<10;i++){
    game.roll(.15,0)
    game.step(2)
    assert.ok(game.remaining>0 && game.remaining<10)
    game.roll(0,1)
    game.step(2)
    assert.equal(game.remaining,10)
  }
  assert.equal(game.over,false)
  const before=game.score
  game.roll(-1.5,1)
  game.step(2)
  assert.equal(game.over,true)
  assert.equal(game.remaining,10)
  assert.equal(game.score,before)
  assert.equal(game.rolls.length,21)
})

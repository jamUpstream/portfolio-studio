import test from 'node:test'
import assert from 'node:assert/strict'
import { byDeck, guideMove, readMusic, canUpload, remaining } from '../src/player/music.ts'
import { partyId } from '../src/data/content.ts'

test('the DJ is only reachable in front of the Party Room turntables',()=>{
  assert.ok(byDeck(partyId,{x:0,z:-2.24}))
  assert.ok(!byDeck(0,{x:0,z:-2.2}))
  assert.ok(!byDeck(partyId,{x:2.6,z:-2}))
  assert.ok(!byDeck(partyId,{x:0,z:0}))
})
test('the guide dances occasionally when idle and stops while moving or in reduced motion',()=>{
  for(const party of [false,true]){
    const moves=Array.from({length:120},(_,i)=>guideMove(i*1000,party,0,false))
    assert.ok(moves.filter(Boolean).length>=12 && moves.filter(Boolean).length<65)
    assert.ok(new Set(moves).size>=4)
    for(let i=0;i<120;i++){
      assert.equal(guideMove(i*1000,party,.4,false),0)
      assert.equal(guideMove(i*1000,party,0,true),0)
    }
  }
})
test('shared track metadata is bounded and playback uses only remaining time',()=>{
  const row={track:'upload',revision:8,duration:61,started_at:new Date(1000).toISOString()}
  const song=readMusic(row)!
  assert.equal(remaining(song,2000),60)
  assert.equal(remaining(song,999999),0)
  assert.equal(remaining(song,500),61)
  for(const delta of [{duration:361},{duration:null},{revision:-1},{started_at:'garbage'},{track:'https://invalid'}]){
    assert.equal(readMusic({...row,...delta}),undefined)
  }
  for (const track of ['studio','party','house','island','arcade']) {
    assert.equal(readMusic({...row,track,duration:null})?.track,track)
    assert.equal(readMusic({...row,track}),undefined)
  }
  assert.equal(readMusic({...row,track:'unknown',duration:null}),undefined)
  assert.ok(canUpload(5*1024*1024,360))
  for (const [size,duration] of [[0,0],[5242881,60],[10,NaN],[1024,361]] as const) assert.ok(!canUpload(size,duration))
})

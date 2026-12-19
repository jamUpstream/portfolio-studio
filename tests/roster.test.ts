import test from 'node:test'
import assert from 'node:assert/strict'
import { createRoster } from '../src/player/roster.ts'
import { defaultLook } from '../src/player/look.ts'

const player = {id:'fc8d7952-88bb-402e-8192-f4b0aeddb559',owner:false,look:defaultLook,name:'Pixel Pickle',
  x:0,z:2.58,room:0,yaw:0,seat:0,updated_at:new Date(1000).toISOString()}

test('roster merges snapshots without rewinding a realtime update and handles departure',()=>{
  const roster=createRoster()
  roster.receive(player)
  const newer={...player,x:2,updated_at:new Date(1200).toISOString()}
  roster.receive(newer)
  roster.receive(player)
  assert.deepEqual(roster.list('other'),[newer])
  assert.deepEqual(roster.list(player.id),[])
  roster.remove(player.id)
  assert.deepEqual(roster.list('other'),[])
})

test('roster drops stale entries exactly at lease expiry and rejects spoofed owner rows',()=>{
  const roster=createRoster()
  roster.receive(player)
  roster.receive({...player,owner:true,id:'ac8d7952-88bb-402e-8192-f4b0aeddb559'})
  roster.expire(30999)
  assert.equal(roster.list('other').length,1)
  roster.expire(31000)
  assert.equal(roster.list('other').length,0)
})

test('a delayed snapshot cannot bring back a departure or undo a live update',async()=>{
  const roster=createRoster()
  const departed={...player,id:'ab8d7952-88bb-402e-8192-f4b0aeddb559'}
  const missed={...player,id:'aa8d7952-88bb-402e-8192-f4b0aeddb559'}
  const fresh={...player,id:'fa8d7952-88bb-402e-8192-f4b0aeddb559'}
  const moved={...player,x:1,updated_at:new Date(1200).toISOString()}
  for(const row of [player,missed])roster.receive(row)
  const reading=roster.refresh(async()=>[departed,player,fresh])
  roster.remove(departed.id)
  roster.receive(moved)
  assert.equal(await reading,true)
  assert.deepEqual(roster.list(''),[moved,fresh])
})

test('a live cabinet change wins at equal heartbeat and failed reads preserve guests',async()=>{
  const roster=createRoster()
  const idle={...player,room:1004}
  const playing={...idle,arcade:2}
  roster.receive(idle)
  const reading=roster.refresh(async()=>[idle])
  roster.receive(playing)
  await reading
  assert.equal(await roster.refresh(async()=>undefined),false)
  assert.deepEqual(roster.list(''),[playing])
  await roster.refresh(async()=>[])
  assert.deepEqual(roster.list(''),[])
})

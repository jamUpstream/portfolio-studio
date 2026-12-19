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

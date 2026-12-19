import test from 'node:test'
import assert from 'node:assert/strict'
import { createWalk } from '../src/player/walk.ts'
import { createStudio } from '../src/world/studio.ts'
import { createRooms } from '../src/world/layout.ts'
import { defaultLook } from '../src/player/look.ts'
import { movement, readPlayer } from '../src/player/presence.ts'
import { entry } from '../src/player/travel.ts'

const guest={...entry,room:0,seat:0,look:defaultLook,id:'00000000-0000-4000-8000-000000000005',
  owner:false,name:'Pixel',updated_at:'2026-12-19T02:10:10Z'}

test('live dances accept legacy rows and never combine sitting with dancing',()=>{
  assert.deepEqual(readPlayer(guest),guest)
  for(const dance of [0,1,2,3,4,5,6,7,8]){
    assert.equal(readPlayer({...guest,dance})?.dance,dance)
    assert.equal(movement({...guest,dance}).p_dance,dance)
    assert.equal(movement({...guest,dance,seat:1}).p_dance,0)
  }
  for(const dance of [-1,9,1.5,NaN,'2',null]) assert.equal(readPlayer({...guest,dance}),undefined)
  assert.equal(readPlayer({...guest,dance:5,seat:-1})?.dance,0)
})

test('dance stays in place through orbit and wardrobe and ends on travel, walk, sit or stop',()=>{
  const rooms=createRooms([])
  const studio={...createStudio(),layout:rooms[0]!,setRoom(next:typeof rooms[number]){studio.layout=next}}
  const walk=createWalk(studio,rooms)
  const start=walk.root.position.clone()
  walk.dance(4)
  for(let i=0;i<180;i++) walk.step(1/60,0,0,.02,0,false)
  assert.equal(walk.move,4)
  assert.ok(walk.root.position.equals(start))
  walk.dress(defaultLook)
  assert.equal(walk.move,4)
  walk.dance(0)
  assert.equal(walk.move,0)
  walk.dance(7)
  walk.step(.02,0,1,0,0,false)
  assert.equal(walk.move,0)
  walk.dance(8)
  walk.visit(1)
  assert.equal(walk.move,0)
  walk.dance(2)
  walk.travel({id:'entry',kind:'entry',label:'Test',room:1,x:3.75,z:2.58,yaw:0})
  assert.equal(walk.move,0)
  walk.dance(5)
  walk.toggleSeat()
  assert.equal(walk.move,0)
  walk.dance(3)
  assert.equal(walk.move,0)
  walk.step(.1,0,0,0,0,true)
  walk.toggleSeat()
  walk.step(.1,0,0,0,0,true)
  walk.dance(3)
  assert.equal(walk.move,3)
})
import assert from 'node:assert/strict'
import test from 'node:test'
import { projects } from '../src/data/content.ts'
import { defaultLook } from '../src/player/look.ts'
import { createTrail, roam } from '../src/player/trail.ts'
import { golfTees } from '../src/player/arcade.ts'
import { destinations, entry } from '../src/player/travel.ts'
import { createTrophyLayout,createGolfLayout,createBowlingLayout,createCinemaLayout,createArcadeLayout, createWorkshopLayout, createCafeLayout, createCourtLayout, createPartyLayout, createRooms, doorSide, doorZ, type Layout } from '../src/world/layout.ts'
import type { Player } from '../src/player/presence.ts'
import type { Position } from '../src/player/collision.ts'

const guest:Player={...entry,id:'1',name:'Visitor',owner:false,room:0,seat:0,look:defaultLook,updated_at:''}
const rooms=createRooms([...projects,...projects,projects[0]!])
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)
function safe(room:Layout,p:Position) {
  assert.equal(doorSide(p,room),0)
  assert.ok(Math.abs(p.x)<=room.halfWidth-.59 && (room.golf ? Math.abs(p.z)<=10.49 : p.z>=-3.74 && p.z<=3.99))
  for (const b of room.obstacles) assert.ok(Math.hypot(
    Math.max(0,b.minX-p.x,p.x-b.maxX), Math.max(0,b.minZ-p.z,p.z-b.maxZ)
  )>=.39-1e-8,'furniture at '+JSON.stringify(p))
}

test('after the welcome, trail to one side and yield to other guests',()=>{
  const trail=createTrail(), room=rooms[0]!
  const first=trail.step(room,guest,[],0)
  assert.equal(distance(first,{x:0,z:0}),0)
  assert.ok(Math.cos(first.yaw)<-.99)
  const settle=(others:Player[])=>{
    for(let i=0;i<180;i++) trail.step(room,guest,others,1/60)
    return trail.step(room,guest,others,1/60)
  }
  const alone=settle([])
  assert.ok(Math.abs(alone.x)>.88)
  assert.ok(alone.speed<.01)
  const visitor={...guest,id:'2',x:alone.x,z:alone.z}
  const together=settle([guest,visitor])
  assert.ok(distance(together,visitor)>.83)
  assert.ok(distance(together,guest)>1.1)
  assert.equal(distance(settle([{...visitor,room:1}]),alone)<.01,true)
  trail.reset()
  assert.deepEqual(trail.step(room,guest,[],0),first)
})

test('fast travel, doors and seats remain reachable without crossing furniture',()=>{
  const trail=createTrail()
  for(const room of rooms) {
    const stops:Player[]=[
      ...destinations(rooms).filter(s=>s.room===room.index).map(s=>({...guest,...s})),
      ...room.benches.map(b=>({...guest,room:room.index,seat:Math.sign(b.x),x:b.x,z:b.z-.24})),
      ...[-1,1].map(side=>({...guest,room:room.index,x:4.45*side,z:doorZ,yaw:side*Math.PI/2})),
    ]
    for(const target of stops) {
      let pose=trail.step(room,target,[],0)
      for(let i=0;i<180;i++) {
        const next=trail.step(room,target,[],1/30)
        safe(room,next)
        assert.ok(distance(next,pose)<.14)
        pose=next
      }
      assert.ok(distance(pose,target)>1 && distance(pose,target)<2.2,JSON.stringify([target,pose]))
      assert.ok(pose.speed<.01)
      const angle=Math.atan2(pose.x-target.x,pose.z-target.z)
      assert.ok(Math.cos(pose.yaw-angle)>.99)
    }
  }
})

test('long walks and direction changes preserve clearance and bounded speed',()=>{
  for(const hz of [30,60,120]) {
    const trail=createTrail(), room=rooms[1]!
    for(let i=0;i<24*hz;i++) {
      const t=i/hz
      const target={...guest,room:1,x:4.2*Math.sin(t/2),z:.85,yaw:-Math.sign(Math.cos(t/2))*Math.PI/2}
      const pose=trail.step(room,target,[],1/hz)
      safe(room,pose)
      assert.ok(pose.speed<=4 && pose.speed>=0)
      assert.ok(distance(pose,target)>=.77,'too close '+JSON.stringify([t,pose,target]))
      assert.ok(distance(pose,target)<2.3,'too far '+JSON.stringify([t,pose,target]))
    }
  }
})

test('the roaming guide visits every studio through the doors and clears furniture',()=>{
  for(const numbered of [rooms,createRooms([]),createRooms([...projects,...projects])]){
    const visited=new Set<number>()
    let last:Position|undefined
    const list=[createTrophyLayout(numbered.length),createGolfLayout(numbered.length),createBowlingLayout(numbered.length),createCinemaLayout(numbered.length),createArcadeLayout(numbered.length),createWorkshopLayout(numbered.length),createCafeLayout(numbered.length),createCourtLayout(numbered.length),createPartyLayout(numbered.length),...numbered]
    for(let ms=0;ms<=30000*(numbered.length+8);ms+=50){
      let current:Position|undefined
      for(const room of list){
        const pose=roam(room,ms)
        if (!pose) continue
        assert.equal(current,undefined)
        current=pose
        visited.add(room.index)
        safe(room,pose)
        if(last && distance(last,pose)>.14) {
          assert.ok(Math.abs(pose.x)>5 && Math.abs(last.x)>5)
          assert.equal(pose.z,doorZ)
        }
      }
      assert.ok(current)
      last=current
    }
    assert.equal(visited.size,list.length)
  }
})

test('dismissal walks to the connecting door when the route is in another room',()=>{
  const trail=createTrail(), room=rooms[0]!
  let last:Position={x:0,z:0}
  for(let i=0;i<260;i++){
    const pose=trail.wander(room,15000+i*1000/60,1/60,i===0)
    if(!pose) break
    safe(room,pose)
    assert.ok(distance(last,pose)<.05)
    last=pose
  }
  assert.ok(last.x>5 && Math.abs(last.z-doorZ)<.01)
})

test('garden paths take the guide around every green to all six tees and the exit',()=>{
  const room=createGolfLayout(2),trail=createTrail()
  const player={...guest,room:room.index}
  let pose=trail.step(room,{...player,x:13.45,z:doorZ},[],0)
  for(const {x,z} of [...golfTees,{x:-12.4,z:-9.1}]){
    const target={...player,x,z}
    for(let i=0;i<360;i++){
      const next=trail.step(room,target,[],1/30)
      safe(room,next)
      assert.ok(distance(next,pose)<.11)
      pose=next
    }
    assert.ok(distance(pose,target)>1 && distance(pose,target)<2.2,JSON.stringify([target,pose]))
  }
  for(let i=0;i<540;i++){
    const next=trail.wander(room,i*1000/30,1/30,false)
    if(!next)break
    safe(room,next)
    assert.ok(distance(next,pose)<.09)
    pose=next
  }
  assert.ok(distance(pose,{x:room.halfWidth-.92,z:doorZ})<.1)
})

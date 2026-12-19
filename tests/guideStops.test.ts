import assert from 'node:assert/strict'
import test from 'node:test'
import { projects } from '../src/data/content.ts'
import { defaultLook } from '../src/player/look.ts'
import { createTrail,roam } from '../src/player/trail.ts'
import { createGolfLayout,createBowlingLayout,createCinemaLayout,createRooms,createCafeLayout,createCourtLayout,createPartyLayout,createWorkshopLayout,createArcadeLayout } from '../src/world/layout.ts'

const visitor={id:'1',name:'Visitor',room:0,x:0,z:1.7,yaw:0,seat:0,look:defaultLook,updated_at:'',owner:false}
const stops=[
  [createGolfLayout(2),'dance'],
  [createBowlingLayout(2),'bowling'],
  [createCinemaLayout(2),'cinema'],
  [createRooms(projects)[0]!,'browse'],[createCafeLayout(2),'cafe'],[createCourtLayout(2),'basketball'],
  [createArcadeLayout(2),'arcade'],[createWorkshopLayout(2),'browse'],[createPartyLayout(2),'dance']
] as const

test('solo breaks start after following, stop at the correct activity and return to the visitor',()=>{
  for(const [room,kind] of stops){
    const trail=createTrail(),guest={...visitor,room:room.index,z:room.golf ? -.2 : room.bowling ? 2.68 : visitor.z}
    let active=0,returned=false
    for(let i=0;i<20*30;i++){
      const pose=trail.step(room,guest,[],1/30,true)
      if(pose.activity){
        assert.ok(i>60)
        assert.equal(pose.activity.kind,kind)
        assert.equal(pose.speed,0)
        assert.ok(Math.hypot(pose.x-guest.x,pose.z-guest.z)>.95)
        active++
      }else if(active>0 && pose.speed<.1 && Math.hypot(pose.x-guest.x,pose.z-guest.z)<2) returned=true
    }
    assert.ok(active>120,kind+' never settled')
    assert.ok(returned,kind+' never returned')
  }
})

test('solo guide leaves an occupied chair and returns to normal turns as soon as another visitor joins',()=>{
  const room=createCafeLayout(2),trail=createTrail(),guest={...visitor,room:room.index,seat:1,x:1.6,z:3.4}
  let used=0
  for(let i=0;i<260;i++){
    const pose=trail.step(room,guest,[],1/30,true)
    if(pose.activity){
      used=pose.activity.slot
      assert.notEqual(used,1)
    }
  }
  assert.ok(used)
  assert.equal(trail.step(room,guest,[{...guest,id:'2'}],1/30,false).activity,undefined)
})

test('the shared clock yields to visitors occupying the planned activity',()=>{
  const room=createCafeLayout(2),ms=75000
  const planned=roam(room,ms)!
  assert.equal(planned.activity?.kind,'cafe')
  const guest={...visitor,room:room.index,seat:planned.activity!.slot,x:planned.x,z:3.4}
  const trail=createTrail()
  const pose=trail.wander(room,ms,.02,false,[guest])!
  assert.equal(pose.activity,undefined)
  assert.ok(Math.hypot(pose.x-guest.x,pose.z-guest.z)>.95)
  const empty=createTrail().wander(room,ms,.02,false,[])!
  assert.equal(empty.activity?.slot,planned.activity!.slot)
})

test('the guide never plays on top of an active visitor or takes the visitor’s cabinet',()=>{
  const room=createArcadeLayout(2)
  const guest={...visitor,room:room.index,x:-3.4,z:-1.2,arcade:1}
  const trail=createTrail()
  const slots=new Set<number>()
  for(let i=0;i<30*52;i++){
    const pose=trail.step(room,guest,[],1/30,true)
    if(pose.activity)slots.add(pose.activity.slot)
  }
  assert.deepEqual([...slots].sort(),[2,3])
})

test('the roaming guide actually reaches every activity from a moving route',()=>{
  for(const [layout,kind] of stops){
    if(kind==='browse')continue
    const trail=createTrail()
    let active=0
    for(let frame=0;frame<270*30;frame++){
      const pose=trail.wander(layout,frame*1000/30,1/30,false)
      const scheduled=roam(layout,frame*1000/30)
      if(scheduled && pose)assert.ok(Math.hypot(scheduled.x-pose.x,scheduled.z-pose.z)<.02,kind+' off route')
      if(pose?.activity?.kind===kind)active++
    }
    assert.ok(active>105,kind+' visited for only '+active+' frames')
  }
})

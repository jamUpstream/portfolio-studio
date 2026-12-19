import assert from 'node:assert/strict'
import test from 'node:test'
import { activityRoute } from '../src/player/guideRoute.ts'
import { nearCabinet } from '../src/player/arcade.ts'
import { nearSpot } from '../src/player/shots.ts'
import { nearBench } from '../src/player/seating.ts'
import { createTrophyLayout,createGolfLayout,createBowlingLayout,createCinemaLayout,createArcadeLayout,createCafeLayout,createCourtLayout,createPartyLayout,createRooms,createWorkshopLayout,doorSide,doorZ } from '../src/world/layout.ts'

const games=[createTrophyLayout(2),createGolfLayout(2),createBowlingLayout(2),createCinemaLayout(2),createCourtLayout(2),createCafeLayout(2),createArcadeLayout(2),createPartyLayout(2)]

test('activity routes enter and leave through the correct doors and never intersect furniture',()=>{
  for(const room of games)for(const reverse of [true,false])for(let lap=0;lap<4;lap++){
    const door=room.halfWidth-.92
    const start=activityRoute(room,0,reverse,lap)!
    const end=activityRoute(room,15,reverse,lap)!
    assert.equal(start.x,reverse||room.trophy ? door : -door)
    assert.equal(end.x,reverse&&!room.trophy ? -door : door)
    assert.equal(start.z,doorZ)
    assert.ok(Math.abs(end.z-doorZ)<1e-8)
    let previous=start, stationary=0
    for(let i=1;i<=900;i++){
      const pose=activityRoute(room,i/60,reverse,lap)!
      assert.ok(Math.hypot(pose.x-previous.x,pose.z-previous.z)<=2.6/60)
      assert.ok(pose.speed>=0 && pose.speed<=2.6 && Number.isFinite(pose.yaw))
      assert.equal(doorSide(pose,room),0)
      for(const b of room.obstacles)assert.ok(Math.hypot(
        Math.max(0,b.minX-pose.x,pose.x-b.maxX),Math.max(0,b.minZ-pose.z,pose.z-b.maxZ)
      )>=.42)
      if(pose.activity){
        stationary++
        assert.equal(pose.speed,0)
        assert.ok(pose.activity.seconds>=0)
        if(previous.activity) {
          assert.equal(pose.x,previous.x)
          assert.equal(pose.z,previous.z)
          assert.ok(Math.abs(pose.activity.seconds-previous.activity.seconds-1/60)<1e-8)
        }
      }
      previous=pose
    }
    assert.ok(stationary>=(room.golf?195:240))
  }
})

test('shared tour varies activities by lap and leaves the project and workshop routes unchanged',()=>{
  for(const layout of [...createRooms([]),createWorkshopLayout(2)])assert.equal(activityRoute(layout,7.5,false,0),undefined)
  for(const room of games){
    const slots=new Set<number>()
    for(let lap=0;lap<4;lap++)for(const reverse of [false,true]){
      const pose=activityRoute(room,7.5,reverse,lap)!
      const {kind,slot}=pose.activity!
      slots.add(slot)
      if(room.trophy){
        assert.equal(kind,'browse')
        assert.ok(Math.abs(pose.x)<=1 && pose.z< -1)
      }else if(room.golf){
        assert.equal(kind,'dance')
        assert.equal(nearCabinet(room.index,pose),5)
        assert.deepEqual(pose,activityRoute(room,7.5,!reverse,lap))
      }else if(room.bowling){
        assert.equal(kind,'bowling')
        assert.equal(nearCabinet(room.index,pose),4)
      }else if(room.arcade){
        assert.equal(kind,'arcade')
        assert.equal(nearCabinet(room.index,pose),slot)
        assert.equal(pose.yaw,0)
      }else if(room.cinema){
        assert.equal(kind,'cinema')
        assert.equal(nearBench(room,pose)?.seat,slot)
      }else if(room.cafe){
        assert.equal(kind,'cafe')
        assert.equal(nearBench(room,pose)?.seat,slot)
        assert.equal(pose.yaw,0)
      }else if(room.court){
        assert.equal(kind,'basketball')
        assert.equal(nearSpot(pose)?.x,slot*3.5)
        assert.equal(pose.yaw,Math.atan2(pose.x,pose.z+2.95))
      }else{
        assert.equal(kind,'dance')
        assert.ok(slot>=1 && slot<=8)
      }
    }
    assert.equal(slots.size,room.arcade?3:room.golf?4:room.party?8:2)
  }
})
